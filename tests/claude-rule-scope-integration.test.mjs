import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { parseClaudePaths } from '../.pbai4devs/scripts/lib/claude-rule-scope.mjs';

// localIgnores:false isolates the rules; index and excludes continue to be measured.
const pendingTest = test;
const source = '.pbai4devs/rules/demo/RULE.md';
const native = '.claude/rules/demo/RULE.md';
const metadata = '.pbai4devs/rules/demo/claude.yaml';
const file = (root, relative) => join(root, relative);
const put = (root, relative, content) => { mkdirSync(dirname(file(root, relative)), { recursive: true }); writeFileSync(file(root, relative), content); };
const read = (root, relative) => readFileSync(file(root, relative));
const run = (root, options = {}) => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {}, ...options });
const rule = (trigger, extra = '') => `---\ntrigger: ${trigger}\n${extra}description: Synthetic rule.\n---\n\n# Synthetic rule\n\nOriginal rule content.\n`;

function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  return result.stdout;
}

function snapshot(root) {
  const items = [];
  function walk(relative = '') {
    const directory = relative ? file(root, relative) : root;
    for (const name of readdirSync(directory).sort()) {
      const path = relative ? `${relative}/${name}` : name;
      const entry = lstatSync(file(root, path));
      const mode = entry.mode & 0o777;
      if (entry.isSymbolicLink()) items.push([path, 'link', mode, readlinkSync(file(root, path))]);
      else if (entry.isDirectory()) { items.push([path, 'directory', mode]); walk(path); }
      else if (entry.isFile()) items.push([path, 'file', mode, createHash('sha256').update(read(root, path)).digest('hex')]);
      else throw Error(`Unexpected entry type in the fixture: ${path}`);
    }
  }
  walk();
  return items;
}

function protectedGit(root) {
  return { index: read(root, '.git/index'), head: read(root, '.git/HEAD'), config: read(root, '.git/config'), exclude: read(root, '.git/info/exclude'), gitignore: read(root, '.gitignore'), human: read(root, 'human.txt') };
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'adk-claude-scope-integration-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '--quiet');
  put(root, '.gitignore', '# Human rule\nprivate/\n');
  put(root, 'human.txt', 'staged human\n');
  git(root, 'add', '--', '.gitignore', 'human.txt');
  put(root, 'human.txt', 'staged human\nunstaged human edit\n');
  writeFileSync(file(root, '.git/info/exclude'), '# Human exclude\nprivate-local/\n');
  put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
  put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
  put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n/tools/*/.local/\n');
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
  const before = protectedGit(root);
  assert.equal(run(root).exitCode, 0);
  assert.deepEqual(protectedGit(root), before);
  return root;
}

test("existing global rule Claude is generated without paths and check does not change Git", t => {
  const root = fixture(t), gitBefore = protectedGit(root);
  put(root, source, rule('always_on'));
  assert.equal(run(root).exitCode, 0);
  assert.match(read(root, native).toString(), /Read and follow \[source\]/);
  assert.doesNotMatch(read(root, native).toString(), /^paths:/m);
  const beforeCheck = snapshot(root);
  assert.equal(run(root, { check: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), beforeCheck);
  assert.deepEqual(protectedGit(root), gitBefore);
});

test("glob with explicit native mapping uses paths and preserves index and excludes", t => {
  const root = fixture(t), gitBefore = protectedGit(root);
  put(root, source, rule('glob', 'globs: "src/**/*.ts"\n'));
  put(root, metadata, '---\npaths: ["src/**/*.ts"]\n---\n');
  put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${native}|${source}|${metadata}\n`);
  assert.equal(run(root).exitCode, 0);
  assert.deepEqual(parseClaudePaths(read(root, native).toString(), { metadataOnly: false }), {
    ok: true, paths: ['src/**/*.ts'],
  });
  assert.match(read(root, native).toString(), /Read and follow \[source\]/);
  const beforeCheck = snapshot(root);
  assert.equal(run(root, { check: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), beforeCheck);
  assert.deepEqual(protectedGit(root), gitBefore);
});

test("valid alternative Claude mapping is not announced as just explicit reading", t => {
  const root = fixture(t), gitBefore = protectedGit(root), alternate = '.claude/rules/custom-scope.md';
  put(root, source, rule('glob', 'globs: "source/**/*.ts"\n'));
  put(root, metadata, '---\npaths: ["target/**/*.ts"]\n---\n');
  put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${alternate}|${source}|${metadata}\n`);
  const result = run(root);
  assert.equal(result.exitCode, 0);
  assert.equal(result.scopeOmissions.some(item => item.source === source), false);
  assert.ok(result.claudeRetiredTargets.some(item => item.source === source && item.target === native));
  assert.deepEqual(parseClaudePaths(read(root, alternate).toString(), { metadataOnly: false }), { ok: true, paths: ['target/**/*.ts'] });
  assert.equal(existsSync(file(root, native)), false);
  assert.deepEqual(protectedGit(root), gitBefore);
});

test("alternative mapping does not hide global rule legacy in default destination", t => {
  const root = fixture(t), alternate = '.claude/rules/custom-scope.md';
  put(root, source, rule('glob', 'globs: "source/**/*.ts"\n'));
  put(root, metadata, '---\npaths: ["target/**/*.ts"]\n---\n');
  put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${alternate}|${source}|${metadata}\n`);
  put(root, native, '# Old global human rule\n');
  const before = snapshot(root), gitBefore = protectedGit(root);
  assert.notEqual(run(root, { check: true }).exitCode, 0);
  assert.throws(() => run(root, { force: true }), /preserved|conflict/i);
  assert.deepEqual(snapshot(root), before);
  assert.deepEqual(protectedGit(root), gitBefore);
});

for (const trigger of ['manual', 'model_decision']) {
  pendingTest(`${trigger} must not create a file in .claude/rules and keeps its own source`, t => {
    const root = fixture(t), gitBefore = protectedGit(root), content = rule(trigger);
    put(root, source, content);
    const beforeCheck = snapshot(root);
    assert.notEqual(run(root, { check: true }).exitCode, 0);
    assert.deepEqual(snapshot(root), beforeCheck);
    run(root);
    assert.deepEqual(protectedGit(root), gitBefore);
    assert.equal(read(root, source).toString(), content);
    assert.equal(existsSync(file(root, native)), false, 'the rule must not be loaded globally');
    // Does not require fallback to create file in references/rules.
  });
}

pendingTest('a glob without a Claude mapping is not activated globally by default', t => {
  const root = fixture(t), gitBefore = protectedGit(root);
  put(root, source, rule('glob', 'globs: "src/**/*.ts"\n'));
  run(root);
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.equal(existsSync(file(root, native)), false, 'a missing Claude scope requires an explicit fallback');
});

pendingTest('malformed Claude YAML blocks the whole transaction without touching Git', t => {
  const root = fixture(t);
  put(root, source, rule('glob', 'globs: "src/**/*.ts"\n'));
  put(root, metadata, '---\npaths: ["src/**/*.ts"\n---\n');
  put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${native}|${source}|${metadata}\n`);
  const before = snapshot(root), gitBefore = protectedGit(root);
  assert.notEqual(run(root, { check: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), before, 'check must be read-only');
  let error;
  try { run(root); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before, 'invalid YAML must fail before anything is written');
  assert.ok(error, 'invalid YAML must be refused');
});

pendingTest('a collision with different human paths is preserved even with force', t => {
  const root = fixture(t), human = '---\npaths: ["docs/**/*.md"]\n---\n\n# Human\n\nKeep all of it.\n';
  put(root, source, rule('glob', 'globs: "src/**/*.ts"\n'));
  put(root, metadata, '---\npaths: ["src/**/*.ts"]\n---\n');
  put(root, native, human);
  put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${native}|${source}|${metadata}\n`);
  const gitBefore = protectedGit(root), beforeCheck = snapshot(root);
  assert.notEqual(run(root, { check: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), beforeCheck);
  let result, error;
  try { result = run(root, { force: true }); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.equal(read(root, native).toString(), human, 'force must not widen a human instruction');
  if (error) assert.match(error.message, /scope|conflict|preserved|paths/i);
  else assert.ok(result.preserved.some(item => item.path === native), 'the preserved collision must be reported');
});

pendingTest('migration does not delete a legacy reference based on a content hash alone', t => {
  const root = fixture(t);
  put(root, source, rule('always_on'));
  run(root);
  assert.ok(existsSync(file(root, native)));
  put(root, source, rule('manual'));
  const before = snapshot(root), gitBefore = protectedGit(root);
  assert.notEqual(run(root, { check: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), before);
  let result, error;
  try { result = run(root); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before, 'a byte hash does not prove current metadata or ownership');
  assert.ok(error || result.exitCode !== 0, 'the potentially global reference must be reported');
  assert.ok(existsSync(file(root, source)));
});

pendingTest('migration preserves a human file mode on a legacy reference with managed bytes', t => {
  if (process.platform === 'win32') { t.skip('a POSIX mode is not equivalent to an ACL on Windows'); return; }
  const root = fixture(t);
  put(root, source, rule('always_on'));
  run(root);
  chmodSync(file(root, native), 0o700);
  put(root, source, rule('manual'));
  const before = snapshot(root), gitBefore = protectedGit(root);
  let result, error;
  try { result = run(root, { force: true }); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before, 'the changed mode must be preserved');
  assert.ok(error || result.exitCode !== 0, 'the potentially global reference must be reported');
});

pendingTest('migration preserves a human replacement with identical bytes on a legacy reference', t => {
  const root = fixture(t);
  put(root, source, rule('always_on'));
  run(root);
  const original = lstatSync(file(root, native), { bigint: true }), bytes = read(root, native);
  const replacement = `${native}.human`;
  put(root, replacement, bytes);
  renameSync(file(root, replacement), file(root, native));
  const human = lstatSync(file(root, native), { bigint: true });
  if (original.ino && human.ino) assert.notEqual(human.ino, original.ino);
  put(root, source, rule('manual'));
  const before = snapshot(root), gitBefore = protectedGit(root);
  let result, error;
  try { result = run(root, { force: true }); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before, 'the replacement with identical bytes must be preserved');
  const after = lstatSync(file(root, native), { bigint: true });
  if (human.ino) { assert.equal(after.ino, human.ino); assert.equal(after.dev, human.dev); }
  assert.ok(error || result.exitCode !== 0, 'the potentially global reference must be reported');
});

pendingTest('migration preserves an old native target removed from the manifest', t => {
  const root = fixture(t), custom = '.claude/rules/custom.md';
  put(root, source, rule('always_on'));
  put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${custom}|${source}\n`);
  run(root);
  const bytes = read(root, custom), original = lstatSync(file(root, custom), { bigint: true });
  put(root, `${custom}.human`, bytes);
  renameSync(file(root, `${custom}.human`), file(root, custom));
  const human = lstatSync(file(root, custom), { bigint: true });
  if (original.ino && human.ino) assert.notEqual(human.ino, original.ino);
  rmSync(file(root, native));
  put(root, source, rule('manual'));
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
  const before = snapshot(root), gitBefore = protectedGit(root);
  let result, error;
  try { result = run(root, { force: true }); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before, 'cleanup must not remove a human target');
  const after = lstatSync(file(root, custom), { bigint: true });
  if (human.ino) { assert.equal(after.ino, human.ino); assert.equal(after.dev, human.dev); }
  assert.ok(error || result.exitCode !== 0, 'the old pointer must be reported');
});

pendingTest('migration blocks a tracked reference without changing the index or the file, even with force', t => {
  const root = fixture(t);
  put(root, source, rule('always_on'));
  run(root);
  git(root, 'add', '-f', '--', native);
  put(root, source, rule('model_decision'));
  const before = snapshot(root), gitBefore = protectedGit(root);
  assert.notEqual(run(root, { check: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), before);
  let error;
  try { run(root, { force: true }); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before, 'the tracked file and the transaction must stay intact');
  assert.ok(error, 'removing a tracked file must be blocked');
});

test("divergent staged content blocks change of native rule even with force", t => {
  const root = fixture(t);
  put(root, source, rule('always_on'));
  run(root);
  const generated = read(root, native);
  put(root, native, Buffer.concat([generated, Buffer.from('\nStaged human content.\n')]));
  git(root, 'add', '-f', '--', native);
  put(root, native, generated);
  put(root, source, rule('manual'));
  const before = snapshot(root), gitBefore = protectedGit(root);
  assert.notEqual(run(root, { check: true, force: true }).exitCode, 0);
  assert.deepEqual(snapshot(root), before);
  assert.throws(() => run(root, { force: true }), /conflicts|index/i);
  assert.deepEqual(protectedGit(root), gitBefore);
  assert.deepEqual(snapshot(root), before);
});

pendingTest('an unowned legacy file is neither removed nor adopted, even with force', t => {
  // The pointer keeps the words that earlier versions wrote.
  const root = fixture(t), human = '---\ntrigger: manual\ndescription: Human.\n---\n\n# Human\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).\n';
  put(root, source, rule('manual'));
  put(root, native, human);
  git(root, 'add', '-f', '--', native);
  const gitBefore = protectedGit(root);
  let result, error;
  try { result = run(root, { force: true }); } catch (caught) { error = caught; }
  assert.deepEqual(protectedGit(root), gitBefore);
  const derived = JSON.parse(read(root, '.pbai4devs/state/derived.json').toString());
  assert.equal(Object.hasOwn(derived.files ?? {}, native), false, 'equal bytes do not prove full ownership');
  assert.equal(Object.hasOwn(derived.blocks ?? {}, native), false, 'human content must not be adopted as a block');
  assert.equal(read(root, native).toString(), human);
  if (error) assert.match(error.message, /scope|conflict|preserved|ownership/i);
  else assert.ok(result.preserved.some(item => item.path === native), 'the unowned reference must be reported');
});

test("diagnosis does not affirm explicit reading when legacy can carry globally", t => {
  const root = fixture(t); put(root, source, rule('manual'));
  put(root, native, '---\ndescription: legacy\n---\n\n# Global legacy\n');
  const before = snapshot(root), messages = [];
  const result = run(root, { check: true, output: message => messages.push(message) });
  assert.equal(result.exitCode, 1);
  assert.equal(result.scopeOmissions.find(item => item.source === source)?.status, 'activation-unverified');
  assert.match(messages.join('\n'), /may still load globally/);
  assert.deepEqual(snapshot(root), before);
});
