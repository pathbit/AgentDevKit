import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const bin = resolve('bin/agentdevkit.mjs');
const cliTimeout = process.platform === 'win32' ? 240000 : 120000;
const legacy = '.claude/rules/git/RULE.md';
// The pointer in the words that earlier versions wrote.
const pointer = '---\ntrigger: model_decision\ndescription: Git.\n---\n\n# Git\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/git/RULE.md).\n';
const sha = data => createHash('sha256').update(data).digest('hex');
const put = (root, file, data) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), data); };
const read = (root, file) => readFileSync(join(root, file));
function linkDirectory(target, path) {
  if (process.platform === 'win32') symlinkSync(resolve(dirname(path), target), path, 'junction');
  else symlinkSync(target, path, 'dir');
}
function linkFile(t, target, path) {
  try {
    symlinkSync(target, path, 'file');
    return true;
  } catch (error) {
    if (process.platform !== 'win32' || !['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.skip('Windows did not allow creating the fixture file symlink.');
    return false;
  }
}
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout;
}
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'adk-claude-cli-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '--quiet');
  put(root, '.gitignore', '# Human\nprivate/\n');
  put(root, 'human.txt', 'staged\n'); git(root, 'add', '--', '.gitignore', 'human.txt');
  put(root, 'human.txt', 'staged\nunstaged\n');
  put(root, '.git/info/exclude', '# Human\nprivate-local/\n');
  return root;
}
function cli(root, ...args) {
  const result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], { encoding: 'utf8', timeout: cliTimeout, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.error, undefined, `${args.join(' ')}: ${result.error?.message || ''}\n${result.stderr}\n${result.stdout}`);
  let body;
  try { body = JSON.parse(result.stdout); } catch { assert.fail(result.stdout + result.stderr); }
  return { status: result.status, body };
}
const protectedGit = root => Object.fromEntries(['.git/index', '.git/info/exclude', '.git/config', '.git/HEAD', '.gitignore', 'human.txt'].map(p => [p, read(root, p)]));
function init(root) { const r = cli(root, 'init', '--agents', 'claude'); assert.equal(r.status, 0, JSON.stringify(r.body)); return r.body; }
function addOwnedLegacy(root, { tracked = false, edited = false } = {}) {
  const statePath = '.pbai4devs/state/agentdevkit.json', state = JSON.parse(read(root, statePath));
  put(root, legacy, pointer); state.files[legacy] = sha(Buffer.from(pointer)); put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  if (tracked) git(root, 'add', '-f', '--', legacy);
  if (edited) put(root, legacy, pointer + '\nHuman change.\n');
}

export { bin, legacy, pointer, sha, put, read, linkDirectory, linkFile, git, fixture, cli, protectedGit, init, addOwnedLegacy };
