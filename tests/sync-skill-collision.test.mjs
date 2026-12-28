import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(repo, 'bin/agentdevkit.mjs');
const collision = '.claude/skills/fixture-collision/SKILL.md';
const collisionSource = '.pbai4devs/skills/project/fixture-collision/SKILL.md';
const freeSource = '.pbai4devs/skills/project/fixture-free/SKILL.md';
const freeTarget = '.claude/skills/fixture-free/SKILL.md';
const hash = value => createHash('sha256').update(value).digest('hex');

// Compares persistent fixture names, modes and bytes; it does not capture
// ACLs, xattrs, access times or temporary changes later reverted.
function treeHash(root) {
  const rows = [];
  const visit = relative => {
    const path = relative ? join(root, relative) : root;
    const info = lstatSync(path);
    assert.ok(info.isFile() || info.isDirectory(), `unexpected type in fixture: ${relative}`);
    rows.push([relative, info.mode & 0o777, info.isFile() ? hash(readFileSync(path)) : null]);
    if (info.isDirectory()) for (const name of readdirSync(path).sort()) visit(relative ? `${relative}/${name}` : name);
  };
  visit('');
  return hash(JSON.stringify(rows));
}

test("sync preserves human content and the index on a skill collision", { timeout: 240000 }, t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-collision-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (program, args) => spawnSync(program, args, { cwd: root, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
  const git = (...args) => { const result = run('git', args); assert.equal(result.status, 0, result.stderr || result.error?.message); return result.stdout; };
  const put = (path, content) => { const file = join(root, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); };
  const read = path => readFileSync(join(root, path));
  const invoke = (...args) => {
    const result = run(process.execPath, [cli, ...args, '--target', root, '--json']);
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stdout}\n${result.stderr}\n${result.error || ''}`);
    const value = JSON.parse(result.stdout);
    assert.equal(value.ok, true, args.join(' '));
    return value;
  };

  git('init', '--quiet');
  put('.gitignore', '# Human ignore\nprivate/\n');
  put('HUMAN.md', 'Synthetic human document.\n');
  const staged = '---\nname: fixture-collision\ndescription: Staged content.\n---\n\n# Human skill\nStaged version.\n';
  const working = '---\nname: fixture-collision\ndescription: Human content.\n---\n\n# Human skill\nUnstaged version.\n';
  put(collision, staged);
  git('add', '--', '.gitignore', 'HUMAN.md', collision);
  put(collision, working);
  assert.equal(run('git', ['diff', '--cached', '--quiet', '--', collision]).status, 1, 'the collision must have a staged addition');
  assert.equal(run('git', ['diff', '--quiet', '--', collision]).status, 1, 'the working tree must differ from the index');

  const protectedPaths = ['.git/index', '.git/HEAD', '.git/config', '.git/info/exclude', '.gitignore', 'HUMAN.md'];
  const baseline = Object.fromEntries(protectedPaths.map(path => [path, hash(read(path))]));
  const stagedDiff = hash(git('diff', '--cached', '--binary', '--no-ext-diff', '--no-textconv'));
  const protectedState = phase => {
    for (const path of protectedPaths) assert.equal(hash(read(path)), baseline[path], `${phase}: ${path}`);
    assert.equal(hash(git('diff', '--cached', '--binary', '--no-ext-diff', '--no-textconv')), stagedDiff, `${phase}: staged diff`);
    assert.equal(git('show', `:${collision}`), staged, `${phase}: staged blob of the collision`);
  };
  invoke('init', '--agents', 'claude', '--yes');
  protectedState('init');
  assert.equal(read(collision).toString('utf8'), working, 'init preserves the human collision');

  const skill = name => `---\nname: ${name}\ndescription: Synthetic skill for the proof.\n---\n\n# ${name}\n\nHuman fixture content.\n`;
  const collisionDoc = skill('fixture-collision'), freeDoc = skill('fixture-free');
  put(collisionSource, collisionDoc);
  put(freeSource, freeDoc);
  assert.equal(existsSync(join(root, freeTarget)), false, 'the free target must not exist before sync');
  const sourceState = phase => {
    assert.equal(read(collisionSource).toString('utf8'), collisionDoc, `${phase}: source with collision`);
    assert.equal(read(freeSource).toString('utf8'), freeDoc, `${phase}: free source`);
    protectedState(phase);
  };
  const beforePreview = treeHash(root);
  const preview = invoke('sync', '--dry-run');
  assert.equal(treeHash(root), beforePreview, 'dry-run must not change the tree');
  sourceState('dry-run');
  assert.equal(read(collision).toString('utf8'), working);
  assert.ok(preview.plan.some(item => item.path === freeTarget && item.action === 'create'));
  assert.ok(preview.preserved.some(item => item.path === collision && item.reason === 'existing-file-extended'));

  const applied = invoke('sync');
  sourceState('sync');
  assert.ok(applied.preserved.some(item => item.path === collision && item.reason === 'existing-file-extended'));
  const added = '\n<!-- BEGIN AGENTDEVKIT -->\nRead and follow [source](../../../.pbai4devs/skills/project/fixture-collision/SKILL.md).\n<!-- END AGENTDEVKIT -->\n';
  assert.deepEqual(read(collision), Buffer.from(working + added), 'the collision must receive only the expected pointer');
  const expectedFree = '---\nname: fixture-free\ndescription: Synthetic skill for the proof.\n---\n\n# fixture-free\n\n<!-- generated: sync-agents -->\nRead and follow [source](../../../.pbai4devs/skills/project/fixture-free/SKILL.md).\n';
  assert.deepEqual(read(freeTarget), Buffer.from(expectedFree), 'the free resource must hold the expected pointer');

  const beforeCheck = treeHash(root);
  invoke('sync', '--check');
  assert.equal(treeHash(root), beforeCheck, 'check must not change the tree');
  sourceState('check');
  assert.deepEqual(read(collision), Buffer.from(working + added));
});
