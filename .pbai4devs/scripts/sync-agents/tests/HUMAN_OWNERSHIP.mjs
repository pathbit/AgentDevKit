import '../../lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import childProcess, { spawnSync } from 'node:child_process';
import { projectRoot } from '../../lib/runtime.mjs';
import { collectErrorDiagnostics } from '../../lib/error-reporting.mjs';
import { isReference, synchronize } from '../SCRIPT.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const source = '.pbai4devs/skills/demo/SKILL.md';
const generated = '.claude/skills/demo/SKILL.md';
const human = '# Title\n\nRead [manual](https://example.com/manual).\n';
// The same shape in the words of an earlier version.
const earlierHuman = '# Título\n\nLeia [manual](https://example.com/manual).\n';
function write(root, path, data) { fs.mkdirSync(dirname(join(root, path)), { recursive: true }); fs.writeFileSync(join(root, path), data); }
function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'agentdevkit-ownership-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  write(root, source, '---\nname: demo\ndescription: Example.\n---\n\n# Demo\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) write(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(join(projectRoot, '.pbai4devs/templates/gitignore', name)));
  const initialized = spawnSync('git', ['-C', root, 'init', '-q'], { encoding: 'utf8' });
  assert.equal(initialized.status, 0, initialized.stderr);
  return root;
}
const run = (root, options = {}) => synchronize({ root, generateEntrypoints: false, localIgnores: false, output() {}, ...options });
function snapshot(root) {
  const files = {};
  function visit(path, prefix = '') {
    for (const entry of fs.readdirSync(path, { withFileTypes: true })) {
      if (entry.name === '.git') continue;
      const next = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) { files[next] = 'directory'; visit(join(path, entry.name), next); }
      else files[next] = hash(fs.readFileSync(join(path, entry.name)));
    }
  }
  visit(root); return files;
}

test('human text shaped like a reference never proves ownership', t => {
  for (const text of [human, earlierHuman]) for (const path of [generated, '.claude/skills/human.md']) {
    const root = fixture(t); write(root, path, text);
    const before = snapshot(root);
    assert.equal(isReference(text), true, 'The format parser stays independent of ownership.');
    assert.equal(run(root, { check: true }).exitCode, 1);
    const result = run(root);
    assert.ok(result.preserved.some(item => item.path === path));
    assert.ok(!result.ownedOutputs.includes(path));
    if (path === generated) {
      assert.ok(fs.readFileSync(join(root, path), 'utf8').startsWith(text));
      assert.match(fs.readFileSync(join(root, path), 'utf8'), /<!-- BEGIN AGENTDEVKIT -->/);
    } else {
      assert.equal(fs.readFileSync(join(root, path), 'utf8'), text);
      assert.equal(snapshot(root)[path], before[path]);
    }
    assert.equal(run(root, { check: true }).exitCode, 0);
    const stable = snapshot(root);
    run(root, { force: true });
    assert.deepEqual(snapshot(root), stable);
  }
});

test('a recorded hash proves an old reference without a marker, and an empty human folder remains', t => {
  const root = fixture(t), stale = '.claude/skills/legacy.md';
  write(root, stale, human);
  write(root, '.pbai4devs/state/agentdevkit.json', JSON.stringify({ schemaVersion: 1, clients: ['claude'], files: { [stale]: hash(human) }, blocks: {} }));
  fs.mkdirSync(join(root, '.claude/skills/user-empty'), { recursive: true });
  run(root);
  assert.equal(fs.existsSync(join(root, stale)), false);
  assert.equal(fs.existsSync(join(root, '.claude/skills/user-empty')), true);
  assert.equal(run(root, { check: true }).exitCode, 0);
});

test('a human ignore negation is preserved and its visibility is reported', t => {
  const root = fixture(t); write(root, '.gitignore', '!/.agent-tests/\n!/.agent-tests/**\n');
  const before = fs.readFileSync(join(root, '.gitignore')), exclude = fs.readFileSync(join(root, '.git/info/exclude')), messages = [];
  assert.equal(run(root, { localIgnores: true, force: true, output: message => messages.push(message) }).exitCode, 0);
  assert.deepEqual(fs.readFileSync(join(root, '.gitignore')), before);
  assert.deepEqual(fs.readFileSync(join(root, '.git/info/exclude')), exclude);
  assert.ok(messages.some(message => /private data may remain visible/.test(message)));
  assert.ok(fs.existsSync(join(root, generated)));
});

test('updating an owned reference keeps its permissions', t => {
  const root = fixture(t); run(root);
  fs.chmodSync(join(root, generated), 0o600);
  const mode = fs.statSync(join(root, generated)).mode & 0o777;
  write(root, source, '---\nname: demo\ndescription: Updated.\n---\n\n# Demo\n');
  run(root);
  assert.equal(fs.statSync(join(root, generated)).mode & 0o777, mode);
});

test('a concurrent ignore change after the write preserves the human rule', t => {
  const root = fixture(t); run(root);
  write(root, source, '---\nname: demo\ndescription: Updated.\n---\n\n# Demo\n');
  const target = join(root, generated);
  let injected = false;
  const editIgnore = () => {
    if (injected) return;
    injected = true;
    write(root, '.git/info/exclude', '# concurrent human change\n');
  };
  if (process.platform === 'win32') {
    const spawn = childProcess.spawnSync;
    t.mock.method(childProcess, 'spawnSync', (program, args, options) => {
      const result = spawn(program, args, options);
      if (options?.env?.AGENTDEVKIT_DESTINATION === target && result.status === 0) editIgnore();
      return result;
    });
  } else {
    const rename = fs.renameSync;
    t.mock.method(fs, 'renameSync', (from, to) => {
      rename(from, to);
      if (to === target) editIgnore();
    });
  }
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  assert.equal(run(root, { localIgnores: true }).exitCode, 0);
  assert.equal(injected, true);
  assert.equal(fs.readFileSync(join(root, '.git/info/exclude'), 'utf8'), '# concurrent human change\n');
});

function afterNewFileCloses(t, target, action) {
  const open = fs.openSync, close = fs.closeSync;
  let targetFd;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const fd = open(path, flags, ...args);
    if (path === target && flags === 'wx') targetFd = fd;
    return fd;
  });
  t.mock.method(fs, 'closeSync', fd => {
    close(fd);
    if (fd === targetFd) { targetFd = undefined; action(); }
  });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
}

test('concurrent human content is preserved when sync fails', t => {
  const root = fixture(t);
  afterNewFileCloses(t, join(root, generated), () => write(root, generated, human));
  assert.throws(() => run(root), /Concurrent change preserved/);
  assert.equal(fs.readFileSync(join(root, generated), 'utf8'), human);
  assert.equal(run(root, { check: true }).recovery.status, 'pending');
});

test('a failure to record a derived removal keeps the fallback in the backup and the index in the project', t => {
  const root = fixture(t), fallback = '.codex/skills/demo/SKILL.md';
  write(root, '.pbai4devs/mirrors.conf', [
    'agent|.agents|grouped', 'agent|.codex|flat',
    'format|.codex|skills|none', 'fallback|.codex|.agents|skills',
  ].join('\n') + '\n');
  write(root, '.agents/skills', 'human obstruction');
  write(root, '.gitignore', '# human ignore\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  run(root);
  const initial = fs.readFileSync(join(root, fallback));
  write(root, '.pbai4devs/state/agentdevkit.json', JSON.stringify({ schemaVersion: 1, files: { [fallback]: hash(initial) }, blocks: {} }));
  fs.rmSync(join(root, '.agents/skills')); // The obstruction belongs to the fixture.
  const index = fs.readFileSync(join(root, '.git/index'));
  const writeFile = fs.writeFileSync, originalRemove = fs.rmSync;
  let injected = false, temporary, temporaryBytes, cleanupAttempted = false;
  t.mock.method(fs, 'writeFileSync', (path, data, ...args) => {
    const result = writeFile(path, data, ...args);
    if (!injected && typeof path === 'string' && path.includes(`${sep}stage${sep}`) &&
        typeof data === 'string' && data.includes('"removedFiles"') && data.includes(fallback)) {
      injected = true; temporary = path; temporaryBytes = fs.readFileSync(path);
      throw new Error('injected failure in the derived record');
    }
    return result;
  });
  t.mock.method(fs, 'rmSync', (path, ...args) => {
    if (path === temporary) cleanupAttempted = true;
    return originalRemove(path, ...args);
  });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  let failure; try { run(root); } catch (error) { failure = error; }
  assert.match(failure?.message || '', /injected failure in the derived record/);
  assert.equal(injected, true); assert.ok(temporary && temporaryBytes);
  assert.equal(cleanupAttempted, false);
  assert.deepEqual(fs.readFileSync(temporary), temporaryBytes);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(temporary));
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.equal(fs.existsSync(join(root, fallback)), false);
  const backup = failure.recovery.backup;
  const manifest = JSON.parse(fs.readFileSync(join(backup, 'manifest.json')));
  const entry = manifest.entries.find(item => item.path === fallback);
  assert.deepEqual(fs.readFileSync(join(backup, 'blobs', entry.blob)), initial);
  assert.throws(() => run(root), { code: 'E_RECOVERY_PENDING' });
});

test('human content is preserved when close reports a failure after the write', t => {
  const root = fixture(t);
  const failure = new Error('failure after close');
  afterNewFileCloses(t, join(root, generated), () => { write(root, generated, human); throw failure; });
  assert.throws(() => run(root), error => error === failure && error.recovery.status === 'pending');
  assert.equal(fs.readFileSync(join(root, generated), 'utf8'), human);
});

test('a catalog failure preserves parent folders and keeps completed removals', { skip: process.platform === 'win32' && 'This fixture compares directory POSIX bits before and after the failure.' }, t => {
  const root = fixture(t); run(root);
  const parent = join(root, '.claude/skills'); fs.chmodSync(parent, 0o700);
  fs.rmSync(join(root, '.pbai4devs/skills/demo'), { recursive: true });
  const original = fs.readFileSync(join(root, generated)), rename = fs.renameSync;
  let injected = false;
  t.mock.method(fs, 'renameSync', (from, to) => {
    rename(from, to);
    if (!injected && to === join(root, '.pbai4devs/catalog.json')) { injected = true; throw new Error('injected catalog failure'); }
  });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  assert.throws(() => run(root, { localIgnores: true }), /injected catalog failure/);
  assert.equal(injected, true);
  assert.equal(fs.existsSync(join(root, generated)), false);
  const backup = run(root, { check: true }).recovery.backup;
  const manifest = JSON.parse(fs.readFileSync(join(backup, 'manifest.json')));
  const entry = manifest.entries.find(item => item.path === generated);
  assert.deepEqual(fs.readFileSync(join(backup, 'blobs', entry.blob)), original);
  assert.equal(fs.statSync(parent).mode & 0o777, 0o700);
});
