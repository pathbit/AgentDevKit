import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, chmodSync, linkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import childProcess, { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { planLocalIgnore, checkLocalIgnore, applyLocalIgnore, planUntrack } from '../.pbai4devs/scripts/lib/gitignore.mjs';
import { safeGitEnvironment, gitOutputLines, gitPathsOverlap } from '../.pbai4devs/scripts/lib/git-environment.mjs';
import { attachErrorDiagnostics, collectErrorDiagnostics, markDiagnosticsBoundary, primaryDiagnosticError } from '../.pbai4devs/scripts/lib/error-reporting.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { planInstallation, applyPlan, inspect } from '../src/install.mjs';
import { main as cliMain } from '../src/cli.mjs';
import { inspectProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
const repo = fileURLToPath(new URL('..', import.meta.url));

function observePublicCreates(t, root, { beforeOpen, afterClose } = {}) {
  const open = fs.openSync, close = fs.closeSync, descriptors = new Map(), closed = [];
  t.mock.method(fs, 'openSync', (path, flags, ...rest) => {
    const name = typeof path === 'string' && path.startsWith(root + sep) ? relative(root, path).split(sep).join('/') : '';
    if (flags !== 'wx' || !name || name.startsWith('.pbai4devs/.local/') || name.startsWith('.git/')) return open(path, flags, ...rest);
    beforeOpen?.(path, name);
    const fd = open(path, flags, ...rest);
    descriptors.set(fd, path);
    return fd;
  });
  t.mock.method(fs, 'closeSync', fd => {
    const path = descriptors.get(fd);
    close(fd);
    if (path) {
      descriptors.delete(fd); closed.push(path);
      afterClose?.(path, closed.length);
    }
  });
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
  return { descriptors, closed };
}

function observeBackupName(t) {
  const randomUUID = crypto.randomUUID;
  let nextBackup = true;
  t.mock.method(crypto, 'randomUUID', (...args) => {
    if (!nextBackup) return randomUUID(...args);
    nextBackup = false;
    return '12345678-1234-4234-8234-123456789abc';
  });
  syncBuiltinESMExports();
  return () => { nextBackup = true; };
}

function creationPath(args, options) {
  if (!args?.includes('-EncodedCommand') || typeof options?.input !== 'string') return;
  const path = JSON.parse(options.input).create;
  return typeof path === 'string' ? path.replace(/^\\\\\?\\/, '') : undefined;
}

function observePrivateStage(t, created) {
  const temporary = fs.realpathSync(tmpdir());
  if (process.platform === 'win32') {
    const spawn = childProcess.spawnSync;
    t.mock.method(childProcess, 'spawnSync', (program, args, options) => {
      const result = spawn(program, args, options);
      const path = creationPath(args, options);
      if (result.status === 0 && path && dirname(path) === temporary && basename(path).startsWith('agentdevkit-')) created(fs.realpathSync(path));
      return result;
    });
  } else {
    const mkdtemp = fs.mkdtempSync;
    t.mock.method(fs, 'mkdtempSync', (prefix, ...args) => {
      const path = mkdtemp(prefix, ...args);
      if (dirname(prefix) === temporary && basename(prefix) === 'agentdevkit-') created(fs.realpathSync(path));
      return path;
    });
  }
}

function observeReplacement(t, destination, published) {
  if (process.platform === 'win32') {
    const spawn = childProcess.spawnSync;
    t.mock.method(childProcess, 'spawnSync', (program, args, options) => {
      const result = spawn(program, args, options);
      if (options?.env?.AGENTDEVKIT_DESTINATION === destination && result.status === 0) published();
      return result;
    });
  } else {
    const rename = fs.renameSync;
    t.mock.method(fs, 'renameSync', (from, to) => {
      const result = rename(from, to);
      if (to === destination) published();
      return result;
    });
  }
}

function recoveryFixture() {
  mkdirSync(join(repo, 'tmp'), { recursive: true });
  const root = fs.realpathSync(mkdtempSync(join(repo, 'tmp/installer-failure-')));
  git(root, 'init', '-q', '-b', 'main');
  return root;
}

function checkRecoverablePartial(root, plan) {
  const state = inspectProjectRecovery(root);
  assert.equal(state.status, 'pending'); assert.equal(state.phase, 'begin');
  verifyRecoveryBackup(state.backup, state.backupManifest);
  if (plan) assert.throws(() => applyPlan(plan), error => error.code === 'E_RECOVERY_PENDING');
  return state;
}
const bin = join(repo, 'bin/agentdevkit.mjs');
const sync = join(repo, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');

test("truncated diagnostics stay truncated after aggregation and a new collection", () => {
  const original = new Error('original');
  original.uncertainPaths = Array.from({ length: 4100 }, (_, index) => `path-${index}`);
  attachErrorDiagnostics(original);
  assert.equal(original.diagnosticsTruncated, true);
  const wrapper = new Error('outer', { cause: original });
  assert.equal(collectErrorDiagnostics(wrapper).truncated, true);
  const summarized = Object.assign(new Error('summary'), { diagnosticsTruncated: true });
  assert.equal(collectErrorDiagnostics(summarized).truncated, true);
});

test("the diagnostics boundary keeps the cause and hides unmapped diagnostics", () => {
  const cause = Object.assign(new Error('stage error'), { uncertainPaths: ['relative/path'], cleanupFailures: [{ path: 'temporary/relative', message: 'failure' }] });
  const retained = markDiagnosticsBoundary(Object.assign(new Error('outer error', { cause }), {
    uncertainPaths: ['/tmp/stage/relative/path'],
    cleanupFailures: [{ path: '/tmp/stage/temporary/relative', message: 'failure' }],
    diagnosticsTruncated: true,
  }));
  const outer = new AggregateError([retained], 'another error');
  const result = collectErrorDiagnostics(outer);
  assert.deepEqual(result.preservedPaths, ['/tmp/stage/relative/path']);
  assert.deepEqual(result.cleanupFailures, [{ path: '/tmp/stage/temporary/relative', message: 'failure' }]);
  assert.equal(result.truncated, true); assert.equal(retained.cause, cause);
  const removed = markDiagnosticsBoundary(new Error('removed stage', { cause }));
  assert.deepEqual(collectErrorDiagnostics(new AggregateError([removed], 'outer')).preservedPaths, []);
  assert.equal(removed.cause, cause);
});
const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_CONFIG_NOSYSTEM: '1' };
const run = (cwd, command, args) => spawnSync(command, args, { cwd, env, encoding: 'utf8', timeout: 180000, maxBuffer: 20 * 1024 * 1024 });
const git = (root, ...args) => { const r = run(root, 'git', args); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const put = (root, path, contents) => { const file = join(root, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, contents); };

test("the diagnosis recognizes a legacy marker with a BOM without changing excludes or the index", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-legacy-bom-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q');
  put(root, 'human.txt', 'prepared\n'); git(root, 'add', 'human.txt');
  const index = readFileSync(join(root, '.git/index'));
  for (const ending of ['\n', '\r\n']) {
    const exclude = '\uFEFF# BEGIN AGENTDEVKIT LOCAL 1234567890abcdef' + ending + '/.claude/' + ending + '# END AGENTDEVKIT LOCAL 1234567890abcdef' + ending;
    put(root, '.git/info/exclude', exclude);
    const plan = planLocalIgnore(root, { templateRoot: repo }), result = checkLocalIgnore(plan);
    assert.ok(result.pending.some(item => item.code === 'shared-ignore-legacy'));
    assert.equal(result.ok, false);
    assert.equal(readFileSync(join(root, '.git/info/exclude'), 'utf8'), exclude);
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  }
});
const stageSynthetic = (root, path, contents) => {
  const blob = spawnSync('git', ['-C', root, 'hash-object', '-w', '--stdin'], { env, input: contents, encoding: 'utf8' });
  assert.equal(blob.status, 0, blob.stderr);
  git(root, 'update-index', '--add', '--cacheinfo', `100644,${blob.stdout.trim()},${path}`);
};
test("Git output keeps spaces and handles CRLF on Windows", () => {
  assert.deepEqual(gitOutputLines('/repo with space \n', 'linux'), ['/repo with space ']);
  assert.deepEqual(gitOutputLines('C:\\repo with space \r\n', 'win32'), ['C:\\repo with space ']);
  assert.deepEqual(gitOutputLines('/repo with CR\r\n', 'linux'), ['/repo with CR\r']);
  assert.deepEqual(gitOutputLines('C:\\repo \r\nC:\\repo \\.git\\info\\exclude\r\n', 'win32'), ['C:\\repo ', 'C:\\repo \\.git\\info\\exclude']);
});

test("diagnostics walk aggregates and cycles with limits and deduplication", () => {
  const primary = new Error('primary'); primary.rollbackPreservedPaths = ['first', 'first'];
  primary.cleanupFailures = [{ path: 'tmp', message: 'EACCES' }, { path: 'tmp', message: 'EACCES' }];
  const aggregate = new AggregateError([primary], 'aggregate', { cause: primary }); primary.cause = aggregate;
  const result = collectErrorDiagnostics(aggregate);
  assert.deepEqual(result.preservedPaths, ['first']); assert.deepEqual(result.cleanupFailures, [{ path: 'tmp', message: 'EACCES' }]);
  assert.equal(result.truncated, false);
  primary.cleanupFailures.push(null);
  const partial = collectErrorDiagnostics(aggregate);
  assert.equal(partial.truncated, true);
  assert.deepEqual(partial.preservedPaths, ['first']);
  assert.deepEqual(partial.cleanupFailures, [{ path: 'tmp', message: 'EACCES' }]);
  const malformed = {}; Object.defineProperty(malformed, 'cause', { get() { throw new Error('getter'); } });
  assert.equal(collectErrorDiagnostics(malformed).truncated, true);
  const huge = new AggregateError(Array.from({ length: 4200 }, () => new Error('x')));
  assert.equal(collectErrorDiagnostics(huge).truncated, true);
});

test("init/update/sync run in a repository whose name ends with a space", {
  skip: process.platform === 'win32' ? 'The Win32 API used by the fixture strips trailing spaces from names.' : false,
  timeout: 120000,
}, t => {
  const space = mkdtempSync(join(tmpdir(), 'adk-trailing-space-')); t.after(() => rmSync(space, { recursive: true, force: true }));
  const root = join(space, 'repo '); mkdirSync(root); git(root, 'init', '-q', '-b', 'main');
  put(root, 'human.txt', 'staged content\n'); git(root, 'add', 'human.txt');
  const paths = ['.git/index', '.git/config', '.git/info/exclude'];
  const before = paths.map(path => readFileSync(join(root, path)));
  for (const command of ['init', 'update', 'sync']) {
    const args = command === 'init' ? ['init', '--agents', 'codex'] : [command];
    const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    paths.forEach((path, i) => assert.deepEqual(readFileSync(join(root, path)), before[i], path));
  }
});
for (const targetName of ['main', 'linked']) test(`init/update/sync keep Git and existing ignore files in ${targetName}`, { timeout: 180000 }, t => {
  const dir = mkdtempSync(join(tmpdir(), 'adk-git-configuration-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const main = join(dir, 'main'), linked = join(dir, 'linked'); mkdirSync(main);
  git(main, 'init', '-q', '-b', 'main'); git(main, 'config', 'user.name', 'Test'); git(main, 'config', 'user.email', 'test@example.invalid');
  put(main, 'tracked.txt', 'before\n'); git(main, 'add', 'tracked.txt'); git(main, 'commit', '-qm', 'base'); git(main, 'worktree', 'add', '-qb', 'other', linked);
  put(main, 'tracked.txt', 'staged main\n'); git(main, 'add', 'tracked.txt'); put(linked, 'tracked.txt', 'staged linked\n'); git(linked, 'add', 'tracked.txt');
  const current = targetName === 'main' ? main : linked, other = targetName === 'main' ? linked : main;
  put(current, '.gitignore', '# human root\n/tmp/\n'); put(current, '.claude/.gitignore', '# human staged\n');
  git(current, 'add', '-f', '.claude/.gitignore'); put(current, '.claude/.gitignore', '# human agent\n/secret\n');
  put(current, '.pbai4devs/.gitignore', '# human kit\n/private\n');
  put(other, '.claude/settings.json', '{"human": true}\n');
  const files = [join(main, '.git/config'), join(main, '.git/info/exclude'), join(main, '.git/index'), join(main, '.git/worktrees/linked/index'), join(current, '.gitignore'), join(current, '.claude/.gitignore'), join(current, '.pbai4devs/.gitignore'), join(other, '.claude/settings.json')];
  const before = files.map(file => readFileSync(file)); const otherStatus = git(other, 'status', '--short', '--untracked-files=all');
  // A .pbai4devs folder that records no language counts as an earlier, Portuguese hub. Ask for English.
  for (const args of [['init', '--agents', 'claude', '--lang', 'en'], ['update'], ['sync']]) {
    const r = run(current, process.execPath, [bin, ...args, '--target', current, '--json']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const result = JSON.parse(r.stdout); assert.ok(result.warnings.some(w => w.includes('visible to Git')));
    files.forEach((file, i) => assert.deepEqual(readFileSync(file), before[i], `${args[0]} changed ${file}`));
    assert.equal(git(other, 'status', '--short', '--untracked-files=all'), otherStatus);
    assert.equal(existsSync(join(current, '.claude/skills/.gitignore')), false);
  }
  const standalone = run(current, process.execPath, [sync, '--root', current]);
  assert.equal(standalone.status, 0, standalone.stdout + standalone.stderr);
  files.forEach((file, i) => assert.deepEqual(readFileSync(file), before[i], `direct sync changed ${file}`));
  assert.equal(git(other, 'status', '--short', '--untracked-files=all'), otherStatus);
});

test("a new project creates only the kit ignore file and does not touch the Git configuration", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-git-new-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); git(root, 'config', 'user.name', 'Test'); git(root, 'config', 'user.email', 'test@example.invalid');
  put(root, 'tracked.txt', 'base\n'); git(root, 'add', 'tracked.txt'); git(root, 'commit', '-qm', 'base');
  put(root, '.claude/settings.json', '{"human": true}\n');
  assert.equal(run(root, 'git', ['check-ignore', '-q', '--', '.claude/settings.json']).status, 1);
  const snapshots = ['.git/config', '.git/info/exclude', '.git/index'].map(path => readFileSync(join(root, path)));
  const r = run(root, process.execPath, [bin, 'init', '--agents', 'claude', '--target', root, '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(existsSync(join(root, '.gitignore')), false);
  assert.equal(existsSync(join(root, '.claude/.gitignore')), false);
  assert.equal(existsSync(join(root, '.claude/skills/.gitignore')), false);
  assert.equal(existsSync(join(root, '.pbai4devs/.gitignore')), true);
  assert.equal(readFileSync(join(root, '.claude/settings.json'), 'utf8'), '{"human": true}\n');
  assert.equal(run(root, 'git', ['check-ignore', '-q', '--', '.claude/settings.json']).status, 1);
  ['.git/config', '.git/info/exclude', '.git/index'].forEach((path, i) => assert.deepEqual(readFileSync(join(root, path)), snapshots[i]));
  const status = git(root, 'status', '--short', '--untracked-files=all');
  assert.ok(status.includes('AGENTS.md')); assert.ok(status.includes('.claude/skills/'));
  for (const args of [['sync', '--check'], ['doctor']]) {
    const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const data = JSON.parse(result.stdout);
    assert.equal(data.ok, true);
    assert.ok(data.warnings.some(value => value.includes('private data')));
    assert.ok(data.localIgnore.pending.some(item => item.code === 'output-visible'));
  }
  const directCheck = run(root, process.execPath, [sync, '--root', root, '--check']);
  assert.equal(directCheck.status, 0, directCheck.stdout + directCheck.stderr);
  assert.match(directCheck.stdout, /private data may remain visible/);
  const exclude = join(root, '.git/info/exclude'), originalExclude = readFileSync(exclude);
  const oldBlock = '# BEGIN AGENTDEVKIT LOCAL 1234567890abcdef\n/.claude/\n# END AGENTDEVKIT LOCAL 1234567890abcdef\n';
  for (const content of [oldBlock, `\uFEFF${oldBlock}`]) {
    writeFileSync(exclude, content);
    for (const args of [['sync', '--check'], ['doctor']]) {
      const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
      assert.equal(result.status, 1, result.stdout + result.stderr);
      const data = JSON.parse(result.stdout); assert.equal(data.ok, false);
      assert.ok(data.issues?.some(item => item.code === 'shared-ignore-legacy') || data.localIgnore?.pending.some(item => item.code === 'shared-ignore-legacy'));
      assert.equal(readFileSync(exclude, 'utf8'), content);
    }
  }
  writeFileSync(exclude, originalExclude);
  put(root, '.claude/auth.json', '{"test":"no real credentials"}\n');
  for (const args of [['sync', '--check'], ['doctor']]) {
    const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    const data = JSON.parse(result.stdout);
    assert.ok(data.issues?.some(item => item.code === 'private-file-visible' && item.path === '.claude/auth.json') || data.localIgnore?.pending.some(item => item.code === 'private-file-visible' && item.path === '.claude/auth.json'));
  }
  rmSync(join(root, '.claude/auth.json'));
  put(root, 'test-results/confidential.txt', 'artifact\n'); git(root, 'add', '-f', 'test-results/confidential.txt');
  for (const args of [['sync', '--check'], ['doctor']]) {
    const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    const data = JSON.parse(result.stdout);
    assert.equal(data.ok, false);
    assert.ok(data.issues?.some(item => item.code === 'tracked-local-output') || data.localIgnore?.trackedOutputs.includes('test-results/confidential.txt'));
  }
});

test("JSON commands accept generic negations and keep Git and ignore files byte for byte", { timeout: 180000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-generic-ignore-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  put(root, 'tracked.txt', 'human staged\n'); git(root, 'add', 'tracked.txt');
  put(root, '.gitignore', '# human\r\n!*.md\r\n!docs/*.md\r\n!**/*.mdx\r\n!*.json\r\n!*.yaml\r\n!docs/*.json\r\n');
  put(root, '.claude/.gitignore', '# human client\r\n');
  put(root, '.pbai4devs/.gitignore', '# human kit\r\n');
  const paths = ['.git/config', '.git/info/exclude', '.git/index', '.gitignore', '.claude/.gitignore', '.pbai4devs/.gitignore'];
  const before = paths.map(path => readFileSync(join(root, path)));
  // The human .pbai4devs/.gitignore makes this look like an earlier, Portuguese hub. Ask for English.
  for (const args of [['init', '--agents', 'claude', '--lang', 'en'], ['update'], ['sync'], ['sync', '--check'], ['doctor']]) {
    const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
    const winCheck = process.platform === 'win32' && (args[0] === 'doctor' || args.includes('--check'));
    assert.equal(result.status, winCheck ? 1 : 0, result.stdout + result.stderr);
    const data = JSON.parse(result.stdout); assert.equal(data.ok, !winCheck);
    const ambiguous = data.localIgnore?.pending.filter(item => item.code === 'ignore-ambiguous') || [];
    if (process.platform === 'win32') {
      for (const rule of ['!docs/*.md', '!docs/*.json']) assert.ok(ambiguous.some(item => item.path.endsWith(rule)), rule);
    } else assert.equal(ambiguous.length, 0);
    assert.ok(data.warnings.some(warning => warning.includes('visible to Git')), args.join(' '));
    paths.forEach((path, i) => assert.deepEqual(readFileSync(join(root, path)), before[i], `${args.join(' ')}: ${path}`));
  }
  const credentials = ['.claude/.env.secret.md', '.claude/auth.json', '.claude/.env.secret.yaml'];
  for (const path of credentials) {
    put(root, path, 'fixture with no real credential\n');
    const result = run(root, process.execPath, [bin, 'doctor', '--target', root, '--json']);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    const data = JSON.parse(result.stdout);
    assert.ok(data.issues?.some(item => item.code === 'private-file-visible' && item.path === path) || data.localIgnore?.pending.some(item => item.code === 'private-file-visible' && item.path === path), path);
    paths.forEach((item, i) => assert.deepEqual(readFileSync(join(root, item)), before[i], item));
  }
  git(root, 'add', '-f', ...credentials);
  const stagedIndex = readFileSync(join(root, '.git/index'));
  const result = run(root, process.execPath, [bin, 'doctor', '--target', root, '--json']);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const data = JSON.parse(result.stdout);
  for (const path of credentials) assert.ok(data.issues?.some(item => item.code === 'tracked-local-output' && item.path === path) || data.localIgnore?.trackedOutputs.includes(path), path);
  assert.deepEqual(readFileSync(join(root, '.git/index')), stagedIndex);
  paths.filter(path => path !== '.git/index').forEach(path => assert.deepEqual(readFileSync(join(root, path)), before[paths.indexOf(path)], path));
});

test("without Git installed, init does not create or overwrite agent ignore files", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-without-git-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  put(root, '.claude/.gitignore', '# human file\n');
  const r = spawnSync(process.execPath, [bin, 'init', '--agents', 'claude', '--target', root, '--json'], { cwd: root, env: { ...env, PATH: '' }, encoding: 'utf8', timeout: 120000, maxBuffer: 20 * 1024 * 1024 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readFileSync(join(root, '.claude/.gitignore'), 'utf8'), '# human file\n');
  assert.equal(existsSync(join(root, '.gitignore')), false);
  assert.equal(existsSync(join(root, '.claude/skills/.gitignore')), false);
});

test('old helpers refuse plans that write to Git or change the index', t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-git-refuse-write-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, 'tracked.txt', 'human staged\n'); git(root, 'add', 'tracked.txt');
  const index = join(root, '.git/index'), exclude = join(root, '.git/info/exclude');
  const beforeIndex = readFileSync(index), beforeExclude = readFileSync(exclude);
  assert.throws(() => applyLocalIgnore({ edits: [{ path: exclude, before: beforeExclude.toString(), after: 'replaced' }] }), /is disabled/);
  assert.deepEqual(readFileSync(index), beforeIndex); assert.deepEqual(readFileSync(exclude), beforeExclude);
});

test("an upgrade and a selection removal keep unknown files that were marked as managed", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-old-ignore-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); git(root, 'config', 'user.name', 'Test'); git(root, 'config', 'user.email', 'test@example.invalid');
  put(root, 'tracked.txt', 'base\n'); git(root, 'add', 'tracked.txt'); git(root, 'commit', '-qm', 'base');
  let result = run(root, process.execPath, [bin, 'init', '--agents', 'claude', '--target', root, '--json']); assert.equal(result.status, 0, result.stdout + result.stderr);
  const paths = ['.claude/.gitignore', '.claude/skills/.gitignore'];
  const blocks = ['# BEGIN AGENT IGNORE\n/*\n# END AGENT IGNORE', '# BEGIN AGENTDEVKIT WORKTREE LOCAL\n/demo\n# END AGENTDEVKIT WORKTREE LOCAL'];
  const statePath = join(root, '.pbai4devs/state/agentdevkit.json'), state = JSON.parse(readFileSync(statePath));
  const digest = text => createHash('sha256').update(text).digest('hex');
  paths.forEach((path, i) => { put(root, path, `${blocks[i]}\n`); state.files[path] = digest(`${blocks[i]}\n`); });
  state.blocks ||= {}; state.blocks[paths[0]] = digest(blocks[0]);
  writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n');
  const before = paths.map(path => readFileSync(join(root, path))), index = readFileSync(join(root, '.git/index')), exclude = readFileSync(join(root, '.git/info/exclude'));
  result = run(root, process.execPath, [bin, 'agents', 'codex', '--target', root, '--json']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  paths.forEach((path, i) => assert.deepEqual(readFileSync(join(root, path)), before[i], path));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(readFileSync(join(root, '.git/info/exclude')), exclude);
});

for (const [name, rules] of [
  ['no rules', ''], ['literal negation', '!/.claude/\n'], ['BOM negation', '\uFEFF!/.claude/\n'],
  ['glob and later negation', '/.claude/*\n!/.claude/settings.json\n'],
  ['credential exception', '/.claude/*\n!/.claude/auth.json\n'],
  ['nested', '/other/\n!/other/human\n'],
]) test(`the plan respects the human configuration: ${name}`, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-ignore-policy-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, '.gitignore', rules);
  put(root, '.claude/settings.json', '{"human": true}\n'); put(root, 'tracked.txt', 'staged\n'); git(root, 'add', '-f', 'tracked.txt');
  const paths = ['.gitignore', '.git/config', '.git/info/exclude', '.git/index', '.claude/settings.json'];
  const before = paths.map(path => readFileSync(join(root, path)));
  const ignored = run(root, 'git', ['check-ignore', '--no-index', '-q', '--', '.claude/settings.json']).status;
  const plan = planLocalIgnore(root, { outputs: ['.claude/skills/demo/SKILL.md', 'AGENTS.md'] });
  assert.deepEqual(plan.edits, []); applyLocalIgnore(plan);
  paths.forEach((path, i) => assert.deepEqual(readFileSync(join(root, path)), before[i], path));
  assert.equal(run(root, 'git', ['check-ignore', '--no-index', '-q', '--', '.claude/settings.json']).status, ignored);
});

test("visible Playwright output and results are reported in any letter case", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-visible-artifacts-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const samples = ['.playwright-mcp/session.json', '.PLAYWRIGHT-CACHE/data.json', 'playwright-report/index.html', 'TestResults/result.xml'];
  samples.forEach(path => put(root, path, 'local\n'));
  const result = checkLocalIgnore(planLocalIgnore(root));
  for (const [index, sample] of samples.entries()) {
    assert.equal(run(root, 'git', ['check-ignore', '--no-index', '-q', '--', sample]).status, 1);
    const prefix = index < 2 ? '**/.[Pp][Ll][Aa][Yy]' : index === 2 ? '**/[Pp][Ll][Aa][Yy]' : '**/[Tt][Ee][Ss][Tt][Rr]';
    assert.ok(result.pending.some(item => item.code === 'artifact-unprotected' && item.pattern?.startsWith(prefix)), sample);
  }
});

test("the Git environment drops variables in any letter case before a query", () => {
  const source = { git_dir: 'outside', GIT_WORK_TREE: 'outside', Git_Common_Dir: 'outside', git_index_file: 'outside', GIT_EXTERNAL_DIFF: 'outside', Git_Optional_Locks: '1', git_trace: 'outside', GIT_TRACE2_EVENT: 'outside', PATH: '/bin' };
  assert.deepEqual(safeGitEnvironment(source), { PATH: '/bin', GIT_OPTIONAL_LOCKS: '0', GIT_TRACE2: '0', GIT_TRACE2_EVENT: '0', GIT_TRACE2_PERF: '0' });
  assert.equal(source.git_dir, 'outside');
});

test("Git queries create no trace files from the inherited environment or global configuration", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-git-trace-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = join(root, 'gitconfig');
  const configured = ['normalTarget', 'eventTarget', 'perfTarget'].map(name => ({ name, path: join(root, `${name}.log`) }));
  writeFileSync(config, `[trace2]\n${configured.map(item => `\t${item.name} = ${JSON.stringify(item.path.replaceAll('\\', '/'))}`).join('\n')}\n`);
  const base = { ...safeGitEnvironment(process.env), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: config };
  for (const key of ['GIT_TRACE', 'GIT_TRACE2', 'GIT_TRACE2_EVENT', 'GIT_TRACE2_PERF']) {
    const path = join(root, `${key}.log`), raw = { ...base, [key]: path };
    const control = spawnSync('git', ['version'], { cwd: root, env: raw, encoding: 'utf8' });
    assert.equal(control.status, 0, control.stderr);
    assert.ok(existsSync(path), `${key} should create a trace in the control run`);
    rmSync(path);
    const check = spawnSync('git', ['version'], { cwd: root, env: safeGitEnvironment(raw), encoding: 'utf8' });
    assert.equal(check.status, 0, check.stderr);
    assert.equal(existsSync(path), false, `${key} created a trace in the isolated query`);
  }
  const globalControl = { ...base };
  for (const key of ['GIT_TRACE2', 'GIT_TRACE2_EVENT', 'GIT_TRACE2_PERF']) delete globalControl[key];
  const control = spawnSync('git', ['version'], { cwd: root, env: globalControl, encoding: 'utf8' });
  assert.equal(control.status, 0, control.stderr);
  for (const item of configured) {
    assert.ok(existsSync(item.path), `${item.name} must create a trace in the control run`);
    rmSync(item.path);
  }
  const check = spawnSync('git', ['version'], { cwd: root, env: safeGitEnvironment(base), encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  for (const item of configured) assert.equal(existsSync(item.path), false, `${item.name} must not create a trace`);
});

test("the private file diagnosis follows the real precedence of the global ignore file", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-private-global-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, 'global-ignore', '/.claude/auth.json\n');
  git(root, 'config', '--local', 'core.excludesFile', join(root, 'global-ignore'));
  put(root, '.claude/auth.json', '{"fixture": true}\n');
  const config = readFileSync(join(root, '.git/config'));
  assert.equal(run(root, 'git', ['check-ignore', '--no-index', '-q', '--', '.claude/auth.json']).status, 0);
  const check = checkLocalIgnore(planLocalIgnore(root));
  assert.equal(check.pending.some(item => item.code === 'private-file-visible' && item.path === '.claude/auth.json'), false);
  assert.deepEqual(readFileSync(join(root, '.git/config')), config);
});

test("the diagnosis covers visible and staged credentials in the hub and in client aliases", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-private-alias-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  put(root, '.pbai4devs/.gitignore', '# human ignore\n');
  const secrets = ['.pbai4devs/.env', '.CLAUDE/auth.json'];
  secrets.forEach(path => put(root, path, 'fixture with no real credential\n'));
  const ignore = readFileSync(join(root, '.pbai4devs/.gitignore'));
  let plan = planLocalIgnore(root), diagnostics = checkLocalIgnore(plan);
  for (const path of secrets) assert.ok(diagnostics.pending.some(item => item.code === 'private-file-visible' && item.path === path), path);
  git(root, 'add', '-f', ...secrets); const index = readFileSync(join(root, '.git/index'));
  plan = planLocalIgnore(root); diagnostics = checkLocalIgnore(plan);
  for (const path of secrets) assert.ok(diagnostics.trackedOutputs.includes(path), path);
  assert.deepEqual(readFileSync(join(root, '.pbai4devs/.gitignore')), ignore);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("Unicode aliases and staged ancestors are detected conservatively", t => {
  const windows = { platform: 'win32', identity: () => 'distinct', allowMissingTarget: true };
  assert.equal(gitPathsOverlap('.codex/commands/ſync/COMMAND.md', '.codex/commands/sync/COMMAND.md', windows), true);
  assert.equal(gitPathsOverlap('.codex/commands/ſync/COMMAND.md', '.codex/commands/help/COMMAND.md', windows), false);
  assert.equal(gitPathsOverlap('straße/README.md', 'STRASSE/README.md', windows), true);
  assert.equal(gitPathsOverlap('.claude/skills/ſync/SKILL.md', '.claude/skills/sync/SKILL.md'), true);
  assert.equal(gitPathsOverlap('.claude/skills/ſync', '.claude/skills/sync/SKILL.md'), true);
  assert.equal(gitPathsOverlap('.claude/skills/straße', '.claude/skills/STRASSE/SKILL.md'), true);
  assert.equal(gitPathsOverlap('.agents/skills/quality/aẞess-performance/SKILL.md', '.agents/skills/quality/assess-performance/SKILL.md'), true);
  assert.equal(gitPathsOverlap('résumé-notes.txt', '.pbai4devs/SKILL.md'), false);
  assert.equal(gitPathsOverlap('.claude/straße/SKILL.md', '.claude/other/SKILL.md', { platform: 'darwin' }), false);
  assert.equal(gitPathsOverlap('.claude/straße/SKILL.md', '.claude/other/SKILL.md', { platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('.claude/straße/SKILL.md', '.claude/other/SKILL.md', { platform: 'win32', identity: () => 'distinct' }), false);
  assert.equal(gitPathsOverlap('.claude/skills/demo./SKILL.md', '.claude/skills/demo/SKILL.md', { platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('.claude/PROGRA~1/SKILL.md', '.claude/Program Files/SKILL.md', { platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('.claude/PROGRA~1.con', '.claude/Program Files.config', { platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('statement~1.txt', '.pbai4devs/SKILL.md'), false);
  assert.equal(gitPathsOverlap('statement.txt.', '.pbai4devs/SKILL.md'), false);
  for (const ancestor of [false, true]) {
    const root = mkdtempSync(join(tmpdir(), 'adk-unicode-index-')); t.after(() => rmSync(root, { recursive: true, force: true }));
    git(root, 'init', '-q', '-b', 'main');
    const alias = ancestor ? '.claude/skills/ſync' : '.claude/skills/ſync/SKILL.md';
    const canonical = '.claude/skills/sync/SKILL.md';
    put(root, alias, 'own staged content\n'); git(root, 'add', '-f', alias);
    const index = readFileSync(join(root, '.git/index'));
    if (ancestor) rmSync(join(root, alias));
    const expected = { [canonical]: createHash('sha256').update('generated content\n').digest('hex') };
    assert.ok(planUntrack(root, expected).conflicts.includes(canonical), alias);
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  }
});

test("Windows keeps arbitrary short aliases and discards them only for a proven distinct identity", () => {
  for (const [a, b] of [['Z~1.TXT', 'README.md'], ['longfile.txt', 'longfilename.txt'], ['AGENTS.md.', 'AGENTS.md']]) {
    assert.equal(gitPathsOverlap(a, b, { platform: 'win32' }), true);
    assert.equal(gitPathsOverlap(a, b, { platform: 'win32', identity: () => 'same' }), true);
    assert.equal(gitPathsOverlap(a, b, { platform: 'win32', identity: () => 'distinct' }), false);
    assert.equal(gitPathsOverlap(a, b, { platform: 'win32', identity: () => { throw new Error('inaccessible'); } }), true);
  }
  assert.equal(gitPathsOverlap('AGENTS.md.', 'AGENTS.md', { platform: 'darwin' }), false);
  assert.equal(gitPathsOverlap('AGENTS~1', '.agents', { platform: 'darwin' }), false);
  assert.equal(gitPathsOverlap('longfile.txt', 'longfilename.txt', { platform: 'darwin' }), false);
  assert.equal(gitPathsOverlap('README.md::$DATA', 'README.md', { platform: 'win32' }), true);
});

test("simulated physical identity on Windows requires existing and distinct files", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-file-identity-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  put(root, 'README.md', 'one\n'); put(root, 'Z~1.TXT', 'other\n');
  assert.equal(gitPathsOverlap('README.md', 'Z~1.TXT', { root, platform: 'win32' }), false);
  rmSync(join(root, 'Z~1.TXT'));
  assert.equal(gitPathsOverlap('README.md', 'Z~1.TXT', { root, platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('README.md', 'Z~1.TXT', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap('absent.md', 'Z~1.TXT', { root, platform: 'win32', allowMissingTarget: true }), true);
  linkSync(join(root, 'README.md'), join(root, 'Z~1.TXT'));
  assert.equal(gitPathsOverlap('README.md', 'Z~1.TXT', { root, platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('README.md', 'Z~1.TXT', { root, platform: 'win32', allowMissingTarget: true }), true);
  put(root, '.pbai4devs/state/agentdevkit.json', '{}');
  const old = '.pbai4devs/estado/other/my-notes.txt', current = '.pbai4devs/state/agentdevkit.json';
  assert.equal(gitPathsOverlap(old, current, { root, platform: 'win32' }), true);
  assert.equal(gitPathsOverlap(old, current, { root, platform: 'win32', allowMissingTarget: true }), false);
  rmSync(join(root, '.pbai4devs/state'), { recursive: true });
  assert.equal(gitPathsOverlap(old, current, { root, platform: 'win32', allowMissingTarget: true }), true);
});

test("a missing staged source stays ambiguous without a reliable physical identity", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-uncertain-identity-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  put(root, '.pbai4devs/state/agentdevkit.json', '{}');
  const old = '.pbai4devs/estado/other/notes.txt', current = '.pbai4devs/state/agentdevkit.json';
  const original = fs.lstatSync;
  for (const mode of ['zero-inode', 'symlink', 'denied']) {
    t.mock.method(fs, 'lstatSync', (path, options) => {
      if (path === join(root, mode === 'symlink' ? '.pbai4devs' : '.pbai4devs/state')) {
        if (mode === 'denied') throw Object.assign(new Error('no access'), { code: 'EACCES' });
        const info = original(path, options);
        return { dev: info.dev, ino: mode === 'zero-inode' ? 0n : info.ino, isSymbolicLink: () => mode === 'symlink' };
      }
      return original(path, options);
    });
    syncBuiltinESMExports();
    try { assert.equal(gitPathsOverlap(old, current, { root, platform: 'win32', allowMissingTarget: true }), true, mode); }
    finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  }
});

test("staged links stay ambiguous for an equal identity, a zero inode, or a read error", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-symlink-identity-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  put(root, 'AGENTS.md', 'human\n'); mkdirSync(join(root, '.agents'));
  try { fs.symlinkSync('AGENTS.md', join(root, 'HUMAN.md')); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) return t.skip('Symbolic links are unavailable.'); throw error; }
  const source = fs.lstatSync(join(root, 'HUMAN.md'), { bigint: true });
  const candidate = '.agents/agents/reviewer.md', options = { root, platform: 'win32', allowMissingTarget: true };
  assert.equal(gitPathsOverlap('HUMAN.md', candidate, options), false, `dev=${source.dev} ino=${source.ino}`);
  const original = fs.lstatSync;
  for (const mode of ['same-inode', 'zero-inode', 'denied']) {
    t.mock.method(fs, 'lstatSync', (path, statOptions) => {
      if (path === join(root, '.agents')) {
        if (mode === 'denied') throw Object.assign(new Error('no access'), { code: 'EACCES' });
        const info = original(path, statOptions);
        return { dev: mode === 'same-inode' ? source.dev : info.dev, ino: mode === 'same-inode' ? source.ino : 0n, isSymbolicLink: () => false };
      }
      return original(path, statOptions);
    });
    syncBuiltinESMExports();
    try { assert.equal(gitPathsOverlap('HUMAN.md', candidate, options), true, mode); }
    finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  }
});

test("Windows does not confuse existing staged folders with missing ancestors of other destinations", { timeout: 120000 }, t => {
  const outer = mkdtempSync(join(tmpdir(), 'adk-win-nested-')); t.after(() => rmSync(outer, { recursive: true, force: true }));
  git(outer, 'init', '-q');
  const root = join(outer, '.agent-tests', 'development-ecosystem-fixture'); mkdirSync(root, { recursive: true });
  git(root, 'init', '-q');
  const humans = ['.claude/skills/plan-qa/SKILL.md', '.cursor/skills/project/create-spec/SKILL.md', '.github/skills/plan-qa/SKILL.md'];
  for (const human of humans) put(root, human, 'human staged content\n');
  git(root, 'add', '-f', ...humans);
  const index = readFileSync(join(root, '.git/index'));
  const config = readFileSync(join(root, '.git/config'));
  const human = humans[0];
  assert.equal(gitPathsOverlap(human, '.claude/agents/reviewer.md', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap(human, '.claude/skills/git-diff/SKILL.md', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap(humans[1], '.cursor/agents/reviewer.md', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap(humans[2], '.github/skills/git-diff/SKILL.md', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap(human, '.claude/skills/plan-qa/SKILL.md', { root, platform: 'win32', allowMissingTarget: true }), true);
  assert.equal(gitPathsOverlap('.claude/agents/reviewer.md', human, { root, platform: 'win32', allowMissingTarget: true }), false);
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex', 'claude', 'copilot', 'cursor'] });
  for (const path of ['.claude/agents/reviewer.md', '.claude/skills/git-diff/SKILL.md', '.cursor/agents/reviewer.md', '.github/agents/reviewer.agent.md', '.github/skills/git-diff/SKILL.md']) {
    assert.ok(plan.changes.some(change => change.path === path && change.action === 'create'), path);
  }
  for (const path of humans) assert.equal(readFileSync(join(root, path), 'utf8'), 'human staged content\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.git/config')), config);
  stageSynthetic(root, '.github/agents/reviewer.agent.md', 'human content only staged\n');
  const stagedIndex = readFileSync(join(root, '.git/index'));
  assert.throws(() => planInstallation({ target: root, mode: 'init', clients: ['copilot'] }), error => error.code === 'E_STAGED' && error.message.includes('.github/agents/reviewer.agent.md'));
  assert.deepEqual(readFileSync(join(root, '.git/index')), stagedIndex);
  assert.deepEqual(readFileSync(join(root, '.git/config')), config);
  const legacy = '.pbai4devs/estado/other/my-notes.txt';
  put(root, legacy, 'human state\n');
  assert.equal(gitPathsOverlap(legacy, '.pbai4devs/state/other/my-notes.txt', { root, platform: 'win32', allowMissingTarget: true }), false);
});

test("the index is protected when the temporary path and Git use different physical names", { timeout: 120000 }, t => {
  // A macOS runner can set TMPDIR to a physical path. Exercise the system
  // alias explicitly so this check still observes two names for the index.
  const prefix = process.platform === 'darwin' ? '/tmp/adk-system-alias-' : join(tmpdir(), 'adk-physical-git-');
  const outer = mkdtempSync(prefix);
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const physical = fs.realpathSync.native(outer);
  if (outer.toLowerCase() === physical.toLowerCase()) return t.skip('The temporary folder has no physical alias on this system.');
  git(outer, 'init', '-q');
  const root = join(outer, 'nested'); mkdirSync(root);
  const path = 'nested/.github/agents/reviewer.agent.md';
  stageSynthetic(outer, path, 'human content only staged\n');
  const index = readFileSync(join(outer, '.git/index'));
  assert.throws(() => planInstallation({ target: root, mode: 'init', clients: ['copilot'] }), error => error.code === 'E_STAGED' && error.message.includes('.github/agents/reviewer.agent.md'));
  assert.deepEqual(readFileSync(join(outer, '.git/index')), index);
  assert.equal(existsSync(join(root, '.github/agents/reviewer.agent.md')), false);
});

for (const marker of ['directory', 'file']) for (const committed of [false, true]) {
  test(`init refuses a target inside a ${committed ? 'committed' : 'staged'} gitlink with a .git ${marker}`, { timeout: 120000 }, t => {
    const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-nested-git-')));
    t.after(() => rmSync(outer, { recursive: true, force: true }));
    const root = join(outer, 'project'), nested = join(root, '.agents'); mkdirSync(nested, { recursive: true });
    git(root, 'init', '-q', '-b', 'main');
    if (marker === 'file') git(nested, 'init', '-q', '--separate-git-dir', join(outer, 'nested.git'));
    else git(nested, 'init', '-q');
    git(nested, 'config', 'user.name', 'Fixture'); git(nested, 'config', 'user.email', 'fixture@example.invalid');
    put(nested, 'seed.txt', 'base\n'); git(nested, 'add', 'seed.txt'); git(nested, 'commit', '-qm', 'base');
    const oid = git(nested, 'rev-parse', 'HEAD');
    git(root, 'update-index', '--add', '--cacheinfo', `160000,${oid},.agents`);
    git(root, 'config', 'diff.ignoreSubmodules', 'all');
    if (committed) {
      git(root, 'config', 'user.name', 'Fixture'); git(root, 'config', 'user.email', 'fixture@example.invalid'); git(root, 'commit', '-qm', 'submodule');
    }
    const target = 'agents/performance-analyst.md'; put(nested, target, '# Only staged\n'); git(nested, 'add', '-f', target); rmSync(join(nested, target));
    const topIndex = readFileSync(join(root, '.git/index')), innerIndexPath = git(nested, 'rev-parse', '--git-path', 'index');
    const innerIndex = readFileSync(isAbsolute(innerIndexPath) ? innerIndexPath : join(nested, innerIndexPath));
    assert.throws(() => planInstallation({ target: root, mode: 'init', clients: ['codex'] }), error => error.code === 'E_STAGED');
    assert.equal(existsSync(join(nested, target)), false);
    assert.deepEqual(readFileSync(join(root, '.git/index')), topIndex);
    assert.deepEqual(readFileSync(isAbsolute(innerIndexPath) ? innerIndexPath : join(nested, innerIndexPath)), innerIndex);
    assert.equal(git(nested, 'show', `:${target}`), '# Only staged');
  });
}

test("init refuses a project under an outer gitlink that is not initialized", { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-gitlink-parent-')));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const root = join(outer, 'repository'), source = join(outer, 'source'), project = join(root, '.agents/project');
  mkdirSync(project, { recursive: true }); mkdirSync(source);
  git(root, 'init', '-q', '-b', 'main'); git(source, 'init', '-q');
  git(source, 'config', 'user.name', 'Fixture'); git(source, 'config', 'user.email', 'fixture@example.invalid');
  put(source, 'seed', 'base\n'); git(source, 'add', 'seed'); git(source, 'commit', '-qm', 'base');
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(source, 'rev-parse', 'HEAD')},.agents`);
  const index = readFileSync(join(root, '.git/index'));
  assert.throws(() => planInstallation({ target: project, mode: 'init', clients: ['codex'] }), error => error.code === 'E_STAGED');
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(existsSync(join(project, '.pbai4devs')), false);
});

test("sync refuses a project under an outer gitlink that is not initialized", { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-gitlink-parent-')));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const root = join(outer, 'repository'), source = join(outer, 'source'), project = join(root, '.agents/project');
  mkdirSync(project, { recursive: true }); mkdirSync(source);
  git(root, 'init', '-q'); git(source, 'init', '-q');
  git(source, 'config', 'user.name', 'Fixture'); git(source, 'config', 'user.email', 'fixture@example.invalid');
  put(source, 'seed', 'base\n'); git(source, 'add', 'seed'); git(source, 'commit', '-qm', 'base');
  put(project, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(project, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(project, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(source, 'rev-parse', 'HEAD')},.agents`);
  const index = readFileSync(join(root, '.git/index'));
  const options = { root: project, localIgnores: false, generateEntrypoints: false, output() {} };
  assert.equal(synchronize({ ...options, check: true }).exitCode, 1);
  assert.throws(() => synchronize(options), /Git index/);
  assert.equal(existsSync(join(project, '.claude/skills/demo/SKILL.md')), false);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("a project inside an initialized submodule uses its own index", { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-initialized-submodule-')));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const root = join(outer, 'repository'), project = join(root, 'module'); mkdirSync(project, { recursive: true });
  git(root, 'init', '-q'); git(project, 'init', '-q');
  git(project, 'config', 'user.name', 'Fixture'); git(project, 'config', 'user.email', 'fixture@example.invalid');
  put(project, 'seed', 'base\n'); git(project, 'add', 'seed'); git(project, 'commit', '-qm', 'base');
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(project, 'rev-parse', 'HEAD')},module`);
  put(project, 'human.txt', 'staged content\n'); git(project, 'add', 'human.txt');
  const outerIndex = readFileSync(join(root, '.git/index')), innerIndex = readFileSync(join(project, '.git/index'));
  applyPlan(planInstallation({ target: project, mode: 'init', clients: ['codex'] }));
  assert.ok(existsSync(join(project, '.agents/skills/project/create-skill/SKILL.md')));
  assert.deepEqual(readFileSync(join(root, '.git/index')), outerIndex);
  assert.deepEqual(readFileSync(join(project, '.git/index')), innerIndex);
  assert.equal(git(project, 'show', ':human.txt'), 'staged content');
});

test("an unrelated gitlink does not block the selected client", { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-gitlink-unrelated-')));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const root = join(outer, 'project'), nested = join(root, 'vendor'); mkdirSync(nested, { recursive: true });
  git(root, 'init', '-q', '-b', 'main'); git(nested, 'init', '-q');
  git(nested, 'config', 'user.name', 'Fixture'); git(nested, 'config', 'user.email', 'fixture@example.invalid');
  put(nested, 'human.txt', 'preserve\n'); git(nested, 'add', 'human.txt'); git(nested, 'commit', '-qm', 'base');
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(nested, 'rev-parse', 'HEAD')},vendor`);
  const index = readFileSync(join(root, '.git/index')), inner = readFileSync(join(nested, '.git/index'));
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] }); applyPlan(plan);
  assert.equal(readFileSync(join(nested, 'human.txt'), 'utf8'), 'preserve\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(nested, '.git/index')), inner);
  assert.ok(existsSync(join(root, '.agents/skills/project/create-skill/SKILL.md')));
});

test("an uninitialized gitlink does not allow adding a block to a file inside it", { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-gitlink-block-')));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const root = join(outer, 'project'), source = join(outer, 'source'); mkdirSync(root); mkdirSync(source);
  git(root, 'init', '-q', '-b', 'main'); git(source, 'init', '-q');
  git(source, 'config', 'user.name', 'Fixture'); git(source, 'config', 'user.email', 'fixture@example.invalid');
  put(source, 'seed', 'base\n'); git(source, 'add', 'seed'); git(source, 'commit', '-qm', 'base');
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(source, 'rev-parse', 'HEAD')},.agents`);
  const file = '.agents/skills/project/create-skill/SKILL.md', content = '# Human document\n'; put(root, file, content);
  const index = readFileSync(join(root, '.git/index'));
  assert.throws(() => planInstallation({ target: root, mode: 'init', clients: ['codex'] }), error => error.code === 'E_STAGED');
  assert.equal(readFileSync(join(root, file), 'utf8'), content);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

for (const operation of ['init', 'sync']) test(`${operation} refuses a backup inside a nested Git repository`, { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-nested-backup-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, '.gitignore', '# human\n'); git(root, 'add', '.gitignore');
  const syncOptions = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  if (operation === 'init') put(root, 'AGENTS.md', '# Human instructions\n');
  else {
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
    for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
    put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
    synchronize(syncOptions);
    put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
  }
  const nested = join(root, '.pbai4devs/.local'); mkdirSync(nested, { recursive: true }); git(nested, 'init', '-q');
  put(nested, 'human.txt', 'preserve\n'); git(nested, 'add', 'human.txt');
  const contents = fs.readdirSync(nested).sort(), recovery = inspectProjectRecovery(root);
  const topIndex = readFileSync(join(root, '.git/index')), innerIndex = readFileSync(join(nested, '.git/index'));
  const action = operation === 'init' ? () => { const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] }); applyPlan(plan); }
    : () => synchronize(syncOptions);
  assert.throws(action, error => error.code === 'E_NESTED_GIT');
  assert.deepEqual(fs.readdirSync(nested).sort(), contents);
  assert.deepEqual(inspectProjectRecovery(root), recovery);
  assert.equal(readFileSync(join(nested, 'human.txt'), 'utf8'), 'preserve\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), topIndex); assert.deepEqual(readFileSync(join(nested, '.git/index')), innerIndex);
  if (operation === 'sync') {
    assert.throws(() => synchronize({ ...syncOptions, force: false }), error => error.code === 'E_NESTED_GIT');
    assert.deepEqual(fs.readdirSync(nested).sort(), contents);
    assert.deepEqual(inspectProjectRecovery(root), recovery);
    assert.deepEqual(readFileSync(join(nested, '.git/index')), innerIndex);
  }
});

for (const operation of ['init', 'sync']) test(`${operation} refuses a backup under an uninitialized gitlink`, { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-gitlink-')));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const root = join(outer, 'project'), source = join(outer, 'source'); mkdirSync(root); mkdirSync(source);
  git(root, 'init', '-q', '-b', 'main'); git(source, 'init', '-q');
  git(source, 'config', 'user.name', 'Fixture'); git(source, 'config', 'user.email', 'fixture@example.invalid');
  put(source, 'seed', 'base\n'); git(source, 'add', 'seed'); git(source, 'commit', '-qm', 'base');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  if (operation === 'init') put(root, 'AGENTS.md', '# Human\n');
  else {
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
    for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
    put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
    put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  }
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(source, 'rev-parse', 'HEAD')},.pbai4devs/.local`);
  const artifactRoot = join(root, '.pbai4devs/.local');
  mkdirSync(artifactRoot, { recursive: true });
  const contents = fs.readdirSync(artifactRoot).sort(), recovery = inspectProjectRecovery(root);
  const index = readFileSync(join(root, '.git/index'));
  const action = operation === 'init' ? () => { const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] }); applyPlan(plan); }
    : () => synchronize(options);
  assert.throws(action, /Git submodule/);
  assert.deepEqual(fs.readdirSync(artifactRoot).sort(), contents);
  assert.deepEqual(inspectProjectRecovery(root), recovery);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

for (const location of ['sibling', 'candidate', 'descendant', 'alias']) test(`sync identifies a ${location} gitlink of the exclusive backup folder`, { timeout: 120000 }, t => {
  const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-gitlink-specific-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(outer, { recursive: true, force: true }); });
  const root = join(outer, 'project'), source = join(outer, 'source'); mkdirSync(root); mkdirSync(source);
  git(root, 'init', '-q'); git(source, 'init', '-q');
  git(source, 'config', 'user.name', 'Fixture'); git(source, 'config', 'user.email', 'fixture@example.invalid');
  put(source, 'seed', 'base\n'); git(source, 'add', 'seed'); git(source, 'commit', '-qm', 'base');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const candidate = '.pbai4devs/.local/sync-backup.12345678-1234-4234-8234-123456789abc';
  const link = location === 'sibling' ? '.pbai4devs/.local/unrelated' : location === 'candidate' ? candidate : location === 'alias' ? candidate.toUpperCase() : `${candidate}/inner`;
  git(root, 'update-index', '--add', '--cacheinfo', `160000,${git(source, 'rev-parse', 'HEAD')},${link}`);
  if (location === 'sibling') put(root, `${link}/sentinel`, 'human content\n');
  const index = readFileSync(join(root, '.git/index'));
  const recovery = inspectProjectRecovery(root);
  const repeatBackupName = observeBackupName(t);
  if (location === 'sibling') {
    const result = synchronize(options);
    assert.ok(result.backupRoot); assert.equal(readFileSync(join(root, link, 'sentinel'), 'utf8'), 'human content\n');
  } else {
    assert.equal(synchronize({ ...options, check: true }).exitCode, 1);
    repeatBackupName();
    assert.throws(() => synchronize(options), /Git submodule/);
    assert.equal(existsSync(join(root, candidate)), false);
    assert.deepEqual(inspectProjectRecovery(root), recovery);
  }
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("sync keeps a backup folder that was created concurrently", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-exclusive-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const candidate = join(root, '.pbai4devs/.local/sync-backup.12345678-1234-4234-8234-123456789abc'), mkdir = fs.mkdirSync;
  observeBackupName(t);
  const createCompetingDirectory = () => {
    if (existsSync(candidate)) return;
    mkdir(candidate);
    writeFileSync(join(candidate, 'sentinel'), 'human\n');
  };
  if (process.platform === 'win32') {
    const spawn = childProcess.spawnSync;
    t.mock.method(childProcess, 'spawnSync', (program, args, options) => {
      if (creationPath(args, options) === candidate) createCompetingDirectory();
      return spawn(program, args, options);
    });
  } else {
    t.mock.method(fs, 'mkdirSync', (path, ...args) => {
      if (resolve(path) === candidate) createCompetingDirectory();
      return mkdir(path, ...args);
    });
  }
  syncBuiltinESMExports();
  let failure; try { synchronize(options); } catch (error) { failure = error; }
  assert.equal(failure?.code, 'EEXIST', failure?.stack);
  assert.equal(readFileSync(join(candidate, 'sentinel'), 'utf8'), 'human\n');
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(candidate));
});

test("sync does not overwrite a file created concurrently inside the backup", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-file-exclusive-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const backupRoot = join(root, '.pbai4devs/.local/sync-backup.12345678-1234-4234-8234-123456789abc'), open = fs.openSync;
  let collision;
  observeBackupName(t);
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    if (!collision && typeof path === 'string' && resolve(path).startsWith(backupRoot + sep) && flags === 'wx+') {
      collision = resolve(path); writeFileSync(path, 'human sentinel\n', { flag: 'wx' });
    }
    return open(path, flags, ...args);
  });
  syncBuiltinESMExports();
  let failure; try { synchronize(options); } catch (error) { failure = error; }
  assert.ok(collision, `the fixture must create the file at the moment of the exclusive attempt (cwd=${process.cwd()})`);
  assert.equal(failure?.code, 'EEXIST');
  assert.equal(readFileSync(collision, 'utf8'), 'human sentinel\n');
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(backupRoot));
});

test('a frozen failure during a partial backup reports the preserved folder', { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-partial-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const backupRoot = join(root, '.pbai4devs/.local/sync-backup.12345678-1234-4234-8234-123456789abc');
  const originalOpen = fs.openSync, originalWrite = fs.writeSync, originalClose = fs.closeSync;
  const failure = Object.freeze(Object.assign(new Error('synthetic failure'), { code: 'EIO' }));
  let fd, partial;
  observeBackupName(t);
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const result = originalOpen(path, flags, ...args);
    if (typeof path === 'string' && resolve(path).startsWith(backupRoot + sep) && flags === 'wx+') { fd = result; partial = resolve(path); }
    return result;
  });
  t.mock.method(fs, 'writeSync', (path, data, ...args) => {
    if (path === fd && partial) { originalWrite(fd, 'partial'); throw failure; }
    return originalWrite(path, data, ...args);
  });
  t.mock.method(fs, 'closeSync', value => {
    originalClose(value);
    if (value === fd) throw Object.assign(new Error('synthetic close failure'), { code: 'ENOSPC' });
  });
  syncBuiltinESMExports();
  let error; try { synchronize(options); } catch (caught) { error = caught; }
  assert.ok(partial); assert.equal(error?.code, 'EIO'); assert.equal(error.cause, failure);
  assert.equal(readFileSync(partial, 'utf8'), 'partial');
  assert.ok(collectErrorDiagnostics(error).preservedPaths.includes(backupRoot));
  assert.ok(collectErrorDiagnostics(error).cleanupFailures.some(item => item.path === partial));
});

test("a sync failure after publication reports the backup without changing the index or ignore files", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-backup-diagnostic-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  put(root, '.gitignore', '# human rule\n'); put(root, 'human.txt', 'prepared content\n');
  git(root, 'add', '--', '.gitignore', 'human.txt');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  const cause = Object.freeze(Object.assign(new Error('failure after publication'), { code: 'EIO' }));
  let injected = false, failure;
  observeReplacement(t, join(root, '.pbai4devs/catalog.json'), () => {
    if (!injected) { injected = true; throw cause; }
  });
  syncBuiltinESMExports();
  try { synchronize(options); } catch (error) { failure = error; }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  assert.ok(injected && failure); assert.equal(failure.code, 'EIO');
  const backups = fs.readdirSync(join(root, '.pbai4devs/.local')).filter(name => name.startsWith('sync-backup.'));
  assert.equal(backups.length, 1);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(join(root, '.pbai4devs/.local', backups[0])));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
});

test("sync run directly asks for a review after a publication failure", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-direct-diagnostic-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q'); put(root, '.gitignore', '# human rule\n'); put(root, 'human.txt', 'prepared sentinel\n');
  git(root, 'add', '--', '.gitignore', 'human.txt');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  const hook = join(root, 'inject-failure.mjs');
  writeFileSync(hook, `
import fs from 'node:fs';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
const destination = process.env.ADK_TEST_DESTINATION;
function fail() { throw Object.assign(new Error('synthetic failure after publication'), { code: 'EIO' }); }
if (process.platform === 'win32') {
  const spawn = childProcess.spawnSync;
  childProcess.spawnSync = (program, args, options) => {
    const result = spawn(program, args, options);
    if (result.status === 0 && options?.env?.AGENTDEVKIT_DESTINATION === destination) fail();
    return result;
  };
} else {
  const rename = fs.renameSync;
  fs.renameSync = (from, to) => {
    const result = rename(from, to);
    if (to === destination) fail();
    return result;
  };
}
syncBuiltinESMExports();
`);
  const child = spawnSync(process.execPath, ['--import', pathToFileURL(hook).href, sync, '--root', root, '--force'], {
    env: { ...env, ADK_TEST_DESTINATION: join(root, '.pbai4devs/catalog.json') }, encoding: 'utf8', timeout: 120000,
  });
  assert.equal(child.status, 2, child.stderr);
  assert.match(child.stderr, /Cause: EIO/);
  assert.match(child.stderr, /may have left changes/);
  assert.match(child.stderr, /partial data or data from another source/);
  assert.match(child.stderr, /sync-backup\./);
  assert.match(child.stdout, /integrity not verified/);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.equal(readFileSync(join(root, 'human.txt'), 'utf8'), 'prepared sentinel\n');
});

test('the sync backup copies a large file in blocks and keeps its mode and bytes', { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-stream-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', `---\nname: demo\ndescription: ${'A'.repeat(200000)}\n---\n\n# Demo\n`); synchronize(options);
  const name = '.pbai4devs/catalog.json', source = join(root, name);
  const bytes = readFileSync(source);
  // Special bits are rejected before backup; sync-special-mode tests that guard.
  const requestedMode = process.platform === 'win32' ? 0o666 : 0o755; chmodSync(source, requestedMode);
  const beforeMode = fs.statSync(source).mode & 0o7777;
  fs.utimesSync(source, new Date(Date.now() - 86400000), new Date(Date.now() + 86400000));
  const beforeAtime = fs.statSync(source, { bigint: true }).atimeNs;
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const open = fs.openSync, read = fs.readSync, close = fs.closeSync; let sourceFd, reads = 0, maximum = 0;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const result = open(path, flags, ...args);
    if (path === source && typeof flags === 'number') sourceFd = result;
    return result;
  });
  t.mock.method(fs, 'readSync', (fd, buffer, offset, length, position) => {
    if (fd === sourceFd) { reads++; maximum = Math.max(maximum, length); }
    return read(fd, buffer, offset, length, position);
  });
  t.mock.method(fs, 'closeSync', fd => { if (fd === sourceFd) sourceFd = undefined; return close(fd); });
  syncBuiltinESMExports();
  const result = synchronize(options), copy = join(result.backupRoot, name);
  const atimeDifference = fs.statSync(copy, { bigint: true }).atimeNs - beforeAtime;
  assert.ok(atimeDifference > -1000000n && atimeDifference < 1000000n, 'the backup must keep the access time from before planning');
  assert.deepEqual(readFileSync(copy), bytes);
  assert.equal(fs.statSync(copy).mode & 0o7777, beforeMode);
  assert.ok(reads >= 4); assert.equal(maximum, 65536);
});

test('the sync backup refuses a source swapped for a link before it opens', {
  skip: process.platform === 'win32' ? 'The fixture creates a file symlink, which needs a special privilege on Windows.' : false,
  timeout: 120000,
}, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-source-link-')));
  const external = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-source-external-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); rmSync(external, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const source = join(root, '.pbai4devs/catalog.json'), sentinel = join(external, 'sentinel');
  writeFileSync(sentinel, 'do not copy\n'); const expected = readFileSync(source), open = fs.openSync;
  let injected = false;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    if (!injected && path === source && typeof flags === 'number') {
      injected = true; fs.renameSync(source, `${source}.saved`); fs.symlinkSync(sentinel, source);
    }
    return open(path, flags, ...args);
  });
  syncBuiltinESMExports();
  let failure; try { synchronize(options); } catch (error) { failure = error; }
  assert.equal(injected, true); assert.ok(failure);
  assert.equal(readFileSync(sentinel, 'utf8'), 'do not copy\n'); assert.deepEqual(readFileSync(`${source}.saved`), expected);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.some(path => path.includes('sync-backup.')));
});

for (const variant of ['equal', 'different']) test(`sync stops when the backup is replaced after opening, with ${variant} bytes`, { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-replaced-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q'); put(root, '.gitignore', '# human\n'); git(root, 'add', '.gitignore');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const source = join(root, '.pbai4devs/catalog.json'), before = readFileSync(source), index = readFileSync(join(root, '.git/index'));
  const open = fs.openSync, write = fs.writeSync; let fd, backup, changed = false, human;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const result = open(path, flags, ...args);
    if (typeof path === 'string' && resolve(path).startsWith(join(root, '.pbai4devs/.local') + sep) && flags === 'wx+') { fd = result; backup = resolve(path); }
    return result;
  });
  t.mock.method(fs, 'writeSync', (descriptor, ...args) => {
    const result = write(descriptor, ...args);
    if (!changed && descriptor === fd && backup) {
      changed = true; human = variant === 'equal' ? before : Buffer.from('human replacement\n');
      fs.unlinkSync(backup); writeFileSync(backup, human, { flag: 'wx' });
    }
    return result;
  });
  syncBuiltinESMExports();
  let failure; try { synchronize(options); } catch (error) { failure = error; }
  assert.ok(changed && backup, `the fixture must intercept the backup (cwd=${process.cwd()}, backup=${backup})`); assert.ok(failure, 'a replaced backup must stop the operation');
  assert.deepEqual(readFileSync(backup), human); assert.deepEqual(readFileSync(source), before);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.some(path => backup.startsWith(path + sep)));
});

test("sync limits the backup when the source grows during the copy", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-growing-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const source = join(root, '.pbai4devs/catalog.json'), originalSize = fs.statSync(source).size, appended = Buffer.alloc(131072, 'x');
  const open = fs.openSync, read = fs.readSync; let sourceFd, backup, injected = false;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const result = open(path, flags, ...args);
    if (path === source && typeof flags === 'number') sourceFd = result;
    if (typeof path === 'string' && resolve(path).startsWith(join(root, '.pbai4devs/.local') + sep) && flags === 'wx+') backup = resolve(path);
    return result;
  });
  t.mock.method(fs, 'readSync', (fd, ...args) => {
    if (!injected && fd === sourceFd && backup) { injected = true; fs.appendFileSync(source, appended); }
    return read(fd, ...args);
  });
  syncBuiltinESMExports();
  let failure; try { synchronize(options); } catch (error) { failure = error; }
  assert.ok(injected && backup && failure); assert.equal(fs.statSync(source).size, originalSize + appended.length);
  assert.ok(fs.statSync(backup).size <= originalSize, 'a partial copy must not include bytes beyond the captured size');
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.some(path => backup.startsWith(path + sep)));
});

test("sync detects backup corruption when the size is unchanged", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-backup-corrupt-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q');
  const options = { root, force: true, localIgnores: false, generateEntrypoints: false, output() {} };
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Before.\n---\n\n# Demo\n'); synchronize(options);
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: After.\n---\n\n# Demo\n');
  const source = join(root, '.pbai4devs/catalog.json'), before = readFileSync(source), open = fs.openSync, write = fs.writeSync;
  let fd, backup, corrupted = false;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const result = open(path, flags, ...args);
    if (typeof path === 'string' && resolve(path).startsWith(join(root, '.pbai4devs/.local') + sep) && flags === 'wx+') { fd = result; backup = resolve(path); }
    return result;
  });
  t.mock.method(fs, 'writeSync', (target, data, offset, length, position) => {
    if (!corrupted && target === fd && Buffer.isBuffer(data) && length > 0) {
      corrupted = true; const changed = Buffer.from(data.subarray(offset, offset + length)); changed[0] ^= 1;
      return write(target, changed, 0, changed.length, position);
    }
    return write(target, data, offset, length, position);
  });
  syncBuiltinESMExports();
  let failure; try { synchronize(options); } catch (error) { failure = error; }
  assert.ok(corrupted && backup && failure); assert.deepEqual(readFileSync(source), before);
  assert.equal(fs.statSync(backup).size, before.length); assert.notDeepEqual(readFileSync(backup), before);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.some(path => backup.startsWith(path + sep)));
});

test("stage planning queries sync without creating backups", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-stage-readonly-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q'); put(root, '.gitignore', '# human\n'); git(root, 'add', '.gitignore');
  applyPlan(planInstallation({ target: root, mode: 'init', clients: ['codex'] }));
  const skill = '.pbai4devs/skills/project/configure-project/SKILL.md';
  put(root, skill, readFileSync(join(root, skill), 'utf8').replace(/^description:.*$/m, 'description: human edit.'));
  const before = readFileSync(join(root, skill)), index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  const recovery = inspectProjectRecovery(root);
  const open = fs.openSync; let backupOpens = 0;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    if (typeof path === 'string' && path.includes('sync-backup.') && flags === 'wx+') backupOpens++;
    return open(path, flags, ...args);
  });
  syncBuiltinESMExports();
  const plan = planInstallation({ target: root, mode: 'agents', clients: ['claude'] });
  assert.ok(plan); assert.equal(backupOpens, 0, 'a read-only preview must not start the backup copy');
  assert.deepEqual(readFileSync(join(root, skill)), before);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.deepEqual(inspectProjectRecovery(root), recovery);
});

for (const entry of ['planner', 'CLI JSON', 'doctor JSON', 'doctor human']) for (const language of entry.startsWith('doctor') ? ['pt', 'en', 'es'] : ['en']) test(`a grouped error in a removed stage keeps its code and cause (${entry}, ${language})`, { timeout: 120000 }, async t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-stage-aggregate-'))); let stage;
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); if (stage && existsSync(stage)) rmSync(stage, { recursive: true, force: true }); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q'); put(root, '.gitignore', '# human rule\n'); put(root, 'human.txt', 'prepared sentinel\n');
  git(root, 'add', '--', '.gitignore', 'human.txt');
  const doctor = entry.startsWith('doctor'), human = entry === 'doctor human';
  if (doctor) {
    applyPlan(planInstallation({ target: root, mode: 'init', clients: ['codex'] }));
    const skill = '.pbai4devs/skills/project/configure-project/SKILL.md';
    put(root, skill, readFileSync(join(root, skill), 'utf8').replace(/^description:.*$/m, 'description: Synthetic human content.'));
    assert.ok(inspect(root).issues.length > 0, 'doctor must start with another finding');
  }
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  const primary = Object.freeze(Object.assign(new Error('synthetic primary failure'), { code: 'EIO' }));
  const failure = Object.freeze(new AggregateError([primary], 'synthetic grouped failure'));
  const read = fs.readFileSync; let injected = false;
  observePrivateStage(t, path => { stage = path; });
  t.mock.method(fs, 'readFileSync', (path, ...args) => {
    // The synchronizer captures the config as bytes before it plans any
    // output writes. The preceding manifest writer reads it as UTF-8.
    if (!injected && stage && path === join(stage, '.pbai4devs/mirrors.conf') && !args.length) {
      injected = true;
      throw failure;
    }
    return read(path, ...args);
  });
  syncBuiltinESMExports();
  let error, details;
  if (entry === 'planner') {
    try { planInstallation({ target: root, mode: 'init', clients: ['claude'] }); } catch (caught) { error = caught; }
    details = error?.message;
  } else {
    let text = '';
    const argv = doctor ? ['doctor', '--target', root, '--lang', language] : ['init', '--agents', 'claude', '--target', root];
    if (!human) argv.push('--json');
    const exit = await cliMain(argv, { cwd: root, stdout: { write: value => { text += value; } } });
    assert.notEqual(exit, 0);
    if (human) {
      assert.match(text, /planejamento falhou em um estágio temporário|planning failed in a temporary stage|planificación falló en un área temporal/i);
      assert.doesNotMatch(text, /pode ter deixado caminhos temporários|may have left temporary paths|puede haber dejado rutas temporales/i);
      assert.match(text, /claude-inspection-unverified: \.claude\/rules \(EIO\)/);
    } else {
      const result = JSON.parse(text); assert.equal(result.ok, false);
      error = result.error; details = result.error.detail;
      assert.equal(error.scope, 'staging');
      if (doctor) {
        assert.match(result.next[0].label, /planejamento falhou em um estágio temporário|planning failed in a temporary stage|planificación falló en un área temporal/i);
        assert.ok(!result.error.preservedPaths?.length, 'no path of a removed stage must be listed');
        assert.ok(result.issues.some(item => item.causeCode === 'EIO'));
      }
    }
  }
  assert.ok(injected && stage); assert.equal(existsSync(stage), false);
  if (!human) assert.equal(error?.code, 'EIO');
  if (!doctor) assert.match(details, /synthetic primary failure/);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.equal(readFileSync(join(root, 'human.txt'), 'utf8'), 'prepared sentinel\n');
});

test("migration refuses a nested Git repository before reading its files", { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-nested-legacy-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q', '-b', 'main'); put(root, '.gitignore', '# human\n'); git(root, 'add', '.gitignore');
  applyPlan(planInstallation({ target: root, mode: 'init', clients: ['codex'] }));
  fs.renameSync(join(root, '.pbai4devs/state'), join(root, '.pbai4devs/estado'));
  const nested = join(root, '.pbai4devs/estado/custom'); mkdirSync(nested); git(nested, 'init', '-q');
  put(nested, '.git/sentinel', 'synthetic private data\n'); const index = readFileSync(join(root, '.git/index'));
  const read = fs.readFileSync; let exposed = false;
  t.mock.method(fs, 'readFileSync', (path, ...args) => { if (String(path).startsWith(join(nested, '.git') + sep)) exposed = true; return read(path, ...args); });
  syncBuiltinESMExports();
  assert.throws(() => planInstallation({ target: root, mode: 'update' }), error => error.code === 'E_NESTED_GIT');
  assert.equal(exposed, false); assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(fs.existsSync(join(root, '.pbai4devs/state')), false);
});

for (const marker of ['directory', 'file']) for (const operation of ['init', 'sync']) {
  test(`${operation} refuses an independent nested Git repository with a .git ${marker}`, { timeout: 120000 }, t => {
    const outer = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-nested-independent-')));
    t.after(() => rmSync(outer, { recursive: true, force: true }));
    const root = join(outer, 'project'), nested = join(root, '.agents'); mkdirSync(nested, { recursive: true });
    git(root, 'init', '-q', '-b', 'main'); put(root, '.gitignore', '# human ignore\n'); git(root, 'add', '.gitignore');
    if (marker === 'file') git(nested, 'init', '-q', '--separate-git-dir', join(outer, 'nested.git'));
    else git(nested, 'init', '-q');
    const item = operation === 'init' ? 'agents/performance-analyst.md' : 'skills/demo/SKILL.md';
    put(nested, item, '# Only staged\n'); git(nested, 'add', '-f', item); rmSync(join(nested, item));
    if (operation === 'sync') {
      put(root, '.pbai4devs/mirrors.conf', 'agent|.agents|flat\n');
      for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
      put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
    }
    const topIndex = readFileSync(join(root, '.git/index')), indexPath = git(nested, 'rev-parse', '--git-path', 'index');
    const innerIndex = isAbsolute(indexPath) ? indexPath : join(nested, indexPath), beforeInner = readFileSync(innerIndex);
    const beforeIgnore = readFileSync(join(root, '.gitignore'));
    if (operation === 'sync') {
      const preview = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output() {} });
      assert.equal(preview.exitCode, 1);
      assert.ok(preview.preserved.some(item => item.path === '.agents' && item.reason === 'nested-git'));
      assert.equal(existsSync(join(nested, item)), false);
    }
    const action = operation === 'init' ? () => planInstallation({ target: root, mode: 'init', clients: ['codex'] })
      : () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
    assert.throws(action, error => error.code === 'E_NESTED_GIT');
    assert.equal(existsSync(join(nested, item)), false);
    assert.deepEqual(readFileSync(join(root, '.git/index')), topIndex); assert.deepEqual(readFileSync(innerIndex), beforeInner);
    assert.deepEqual(readFileSync(join(root, '.gitignore')), beforeIgnore);
    assert.equal(git(nested, 'show', `:${item}`), '# Only staged');
  });
}

for (const operation of ['init', 'sync']) test(`${operation} does not revert files after it detects a nested Git repository created while applying`, { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-nested-late-'))), nested = join(root, '.agents');
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q', '-b', 'main'); let action;
  if (operation === 'init') {
    const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] }); action = () => applyPlan(plan);
  } else {
    put(root, '.pbai4devs/mirrors.conf', 'agent|.agents|flat\n');
    for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
    for (const name of ['demo', 'second']) put(root, `.pbai4devs/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Fixture.\n---\n\n# Demo\n`);
    action = () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  }
  let injected = false, first, stagedBytes, stagedIndex;
  function trackPublished(to) {
    if (!injected && typeof to === 'string' && to.startsWith(nested + sep)) {
      injected = true; first = to; git(nested, 'init', '-q');
      const name = relative(nested, to).split(sep).join('/'); git(nested, 'add', '-f', '--', name);
      stagedBytes = readFileSync(first); stagedIndex = readFileSync(join(nested, '.git/index'));
    }
  }
  observePublicCreates(t, root, { afterClose: trackPublished });
  syncBuiltinESMExports();
  let failure; try { action(); } catch (error) { failure = error; }
  assert.equal(failure?.code, 'E_NESTED_GIT'); assert.ok(injected && first && stagedBytes && stagedIndex);
  assert.deepEqual(readFileSync(first), stagedBytes); assert.deepEqual(readFileSync(join(nested, '.git/index')), stagedIndex);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.some(path => first === join(root, path) || first.startsWith(join(root, path) + sep)));
  assert.equal(git(nested, 'show', `:${relative(nested, first).split(sep).join('/')}`), stagedBytes.toString('utf8').trim());
});

test("the installer refuses to create over a human file that appeared after validation", { timeout: 120000 }, t => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const selected = plan.changes.find(change => change.action === 'create' && change.path.startsWith('.pbai4devs/'));
  const destination = join(root, selected.path);
  const open = fs.openSync;
  let identity;
  observePublicCreates(t, root, { beforeOpen(path) {
    if (path === destination) {
      const fd = open(path, 'wx', 0o600);
      try { writeFileSync(fd, 'concurrent human\n'); } finally { fs.closeSync(fd); }
      identity = fs.statSync(path, { bigint: true });
    }
  } });
  assert.throws(() => applyPlan(plan), error => error.code === 'EEXIST');
  checkRecoverablePartial(root, plan);
  assert.equal(readFileSync(destination, 'utf8'), 'concurrent human\n');
  assert.equal(fs.statSync(destination, { bigint: true }).ino, identity.ino);
});

for (const format of ['json', 'human']) test(`init without hardlinks in the journal reports an uncertain publication in ${format}`, { timeout: 120000 }, async t => {
  const root = recoveryFixture();
  put(root, 'human.txt', 'human staged\n'); git(root, 'add', 'human.txt');
  const index = readFileSync(join(root, '.git/index')), link = fs.linkSync;
  let stage;
  t.mock.method(fs, 'linkSync', (from, to) => {
    if (from.startsWith(join(root, '.pbai4devs', '.local', 'agentdevkit', 'recovery', 'journal', 'staging') + sep)) {
      stage = from; throw Object.assign(new Error('hardlink unavailable'), { code: 'ENOTSUP' });
    }
    return link(from, to);
  });
  syncBuiltinESMExports();
  try {
    let output = ''; const writer = { write: chunk => { output += chunk; } };
    const status = await cliMain(['init', '--agents', 'codex', '--target', root, '--yes', ...(format === 'json' ? ['--json'] : [])], { stdout: writer, stderr: writer });
    assert.notEqual(status, 0); assert.ok(stage && existsSync(stage));
    assert.deepEqual(fs.readdirSync(join(root, '.pbai4devs')), ['.local']);
    assert.equal(existsSync(join(root, '.agent-tests')), false);
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
    assert.equal(readFileSync(join(root, 'human.txt'), 'utf8'), 'human staged\n');
    const journal = dirname(dirname(stage));
    if (format === 'json') {
      const result = JSON.parse(output);
      assert.equal(result.error.code, 'E_RECOVERY_UNCERTAIN');
      assert.equal(result.error.operation.kind, 'claim');
      assert.equal(result.error.operation.publication, 'possible');
      assert.equal(result.recovery.journal, journal);
    } else {
      assert.match(output, /E_RECOVERY_UNCERTAIN/);
      assert.ok(output.includes(JSON.stringify(journal))); assert.match(output, /Generation 1/);
    }
  } finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
});

test("a stage cleanup failure reports the real temporary folder and keeps the primary error", { timeout: 120000 }, async t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-stage-cleanup-'))); let stage;
  const remove = fs.rmSync, originalRead = fs.readFileSync;
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); if (stage) remove(stage, { recursive: true, force: true }); remove(root, { recursive: true, force: true }); });
  git(root, 'init', '-q', '-b', 'main'); put(root, 'human.txt', 'human staged\n'); git(root, 'add', 'human.txt');
  const index = readFileSync(join(root, '.git/index'));
  observePrivateStage(t, path => { stage = path; });
  t.mock.method(fs, 'readFileSync', (path, ...args) => {
    if (stage && String(path).startsWith(stage + sep) && String(path).endsWith(`${sep}mirrors.conf`)) throw Object.assign(new Error('stage read failure'), { code: 'EIO' });
    return originalRead(path, ...args);
  });
  t.mock.method(fs, 'rmSync', (path, ...args) => { if (path === stage) throw Object.assign(new Error('stage busy'), { code: 'EACCES' }); return remove(path, ...args); });
  syncBuiltinESMExports();
  let output = ''; const writer = { write: chunk => { output += chunk; }, isTTY: false };
  const status = await cliMain(['init', '--agents', 'codex', '--target', root, '--yes', '--json'], { cwd: root, stdout: writer, stderr: writer, stdin: { isTTY: false } });
  const result = JSON.parse(output); assert.notEqual(status, 0); assert.equal(result.error.code, 'EIO'); assert.match(result.error.detail, /stage read failure/);
  assert.ok(existsSync(stage)); assert.ok(result.error.cleanupFailures.some(item => item.path === stage && item.message === 'cleanup failed'));
  assert.ok((result.error.preservedPaths || []).every(path => {
    const local = relative(stage, path);
    return local && !isAbsolute(local) && local !== '..' && !local.startsWith(`..${sep}`);
  }));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(fs.readdirSync(root).sort(), ['.git', 'human.txt']);
});

test("a volume without hardlinks stops the reservation and keeps the human file and index", { timeout: 120000 }, t => {
  const root = recoveryFixture();
  put(root, 'human.txt', 'human staged\n'); git(root, 'add', 'human.txt');
  const index = readFileSync(join(root, '.git/index')), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  t.mock.method(fs, 'linkSync', () => { throw Object.assign(new Error('volume without hardlinks'), { code: 'ENOTSUP' }); });
  syncBuiltinESMExports();
  try { assert.throws(() => applyPlan(plan), error => error.code === 'E_RECOVERY_UNCERTAIN' && error.operation.kind === 'claim'); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(readFileSync(join(root, 'human.txt'), 'utf8'), 'human staged\n');
  assert.deepEqual(fs.readdirSync(join(root, '.pbai4devs')), ['.local']);
  assert.equal(existsSync(join(root, '.agent-tests')), false);
});

test("a failure after exclusive publication keeps the published bytes and their identity", { timeout: 120000 }, t => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const selected = plan.changes.find(change => change.action === 'create'), target = join(root, selected.path);
  let before;
  observePublicCreates(t, root, { afterClose(path) {
    if (path === target) { before = fs.statSync(path, { bigint: true }); throw new Error('ambiguous result'); }
  } });
  assert.throws(() => applyPlan(plan), /ambiguous result/);
  checkRecoverablePartial(root, plan);
  assert.deepEqual(readFileSync(target), selected.content);
  const after = fs.statSync(target, { bigint: true });
  assert.equal(after.ino, before.ino); assert.equal(after.dev, before.dev); assert.equal(after.mode, before.mode);
});

test("an error after replacement keeps the original error, the publication, and the backup", { timeout: 120000 }, () => {
  const root = recoveryFixture(); put(root, 'AGENTS.md', '# Human\n');
  const target = join(root, 'AGENTS.md'), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const change = plan.changes.find(change => change.path === 'AGENTS.md' && change.action === 'update');
  const primary = Object.assign(new Error('failure after update'), { code: 'EIO' });
  let identity;
  plan.changes.push({ path: 'fault.txt', action: 'create', beforeHash: null, get content() {
    identity = fs.statSync(target, { bigint: true }); throw primary;
  } });
  assert.throws(() => applyPlan(plan), error => error === primary);
  const state = checkRecoverablePartial(root, plan), entries = JSON.parse(readFileSync(join(state.backup, 'manifest.json'))).entries;
  const original = entries.find(entry => entry.path === 'AGENTS.md');
  assert.equal(readFileSync(join(state.backup, 'blobs', original.blob), 'utf8'), '# Human\n');
  assert.deepEqual(readFileSync(target), change.content);
  assert.equal(fs.statSync(target, { bigint: true }).ino, identity.ino);
});

test("a failure after publication does not erase a concurrent human edit", { timeout: 120000 }, t => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const selected = plan.changes.find(change => change.action === 'create' && change.path.startsWith('.pbai4devs/'));
  const target = join(root, selected.path); let identity;
  observePublicCreates(t, root, { afterClose(path) {
    if (path === target) { writeFileSync(path, 'concurrent human\n'); identity = fs.statSync(path, { bigint: true }); throw new Error('ambiguous result'); }
  } });
  assert.throws(() => applyPlan(plan), /ambiguous result/);
  checkRecoverablePartial(root, plan);
  assert.equal(readFileSync(target, 'utf8'), 'concurrent human\n');
  assert.equal(fs.statSync(target, { bigint: true }).ino, identity.ino);
});

for (const format of ['json', 'human']) test(`an uncertain publication keeps and reports the target and backup in ${format}`, { timeout: 120000 }, async t => {
  const root = recoveryFixture(); let destination, identity, removalAttempted = false;
  const remove = fs.rmSync;
  t.mock.method(fs, 'rmSync', (path, ...rest) => { if (destination && path === destination) removalAttempted = true; return remove(path, ...rest); });
  observePublicCreates(t, root, { afterClose(path) {
    if (!destination) { destination = path; identity = fs.statSync(path, { bigint: true }); throw Object.assign(new Error('PRIVATE_OPERATION_MARKER'), { code: 'EIO' }); }
  } });
  let output = ''; const writer = { write: chunk => { output += chunk; } };
  const status = await cliMain(['init', '--agents', 'codex', '--target', root, '--yes', ...(format === 'json' ? ['--json'] : [])], { stdout: writer, stderr: writer });
  assert.notEqual(status, 0); assert.equal(removalAttempted, false);
  assert.equal(fs.statSync(destination, { bigint: true }).ino, identity.ino);
  const path = relative(root, destination).split(sep).join('/'), pending = checkRecoverablePartial(root);
  assert.ok(!output.includes('PRIVATE_OPERATION_MARKER'));
  if (format === 'json') {
    const result = JSON.parse(output);
    assert.equal(result.error.code, 'EIO'); assert.ok(result.error.preservedPaths.includes(path));
    assert.equal(result.recovery.backup, pending.backup);
    assert.ok(result.next.every(step => step.stage === 'review' && !step.command));
  } else {
    assert.ok(output.includes(path)); assert.ok(output.includes(JSON.stringify(pending.backup)));
    assert.match(output, /may have left/i);
  }
});

for (const [language, wording] of [['pt', /pode ter deixado/i], ['en', /may have left/i], ['es', /puede haber dejado/i]]) test(`a failure after publication asks for a review before another change (${language})`, { timeout: 120000 }, async t => {
  const root = recoveryFixture(); let published;
  observePublicCreates(t, root, { afterClose(path) {
    published = path;
    throw Object.assign(new Error('failure after publication'), { code: 'EIO' });
  } });
  let output = ''; const writer = { write: chunk => { output += chunk; } };
  const status = await cliMain(['init', '--target', root, '--agents', 'codex', '--yes', '--lang', language, '--json'], { stdout: writer, stderr: writer });
  assert.notEqual(status, 0); assert.ok(published && existsSync(published));
  const result = JSON.parse(output);
  assert.equal(result.error.code, 'EIO'); assert.equal(result.recovery.status, 'pending');
  assert.ok(result.error.preservedPaths.includes(relative(root, published).split(sep).join('/')));
  assert.ok(result.next.every(step => step.stage === 'review' && !step.command)); assert.match(result.next[0].label, wording);
});

for (const format of ['api', 'json', 'human']) test(`an aggregate error keeps the primary cause, files, and backup in ${format}`, { timeout: 120000 }, async t => {
  const root = recoveryFixture(), primary = Object.assign(new Error('original failure'), { code: 'EIO' });
  const secondary = Object.assign(new Error('PRIVATE_SECONDARY_MARKER'), { code: 'EACCES' });
  const aggregate = new AggregateError([primary, secondary], 'publication interrupted', { cause: primary });
  const plan = format === 'api' ? planInstallation({ target: root, mode: 'init', clients: ['codex'] }) : null;
  const states = new Map();
  observePublicCreates(t, root, { afterClose(path) {
    states.set(path, { bytes: readFileSync(path), identity: fs.statSync(path, { bigint: true }) });
    if (states.size === 2) throw aggregate;
  } });
  if (format === 'api') {
    assert.throws(() => applyPlan(plan), error => error === aggregate && error.errors.includes(primary) && error.errors.includes(secondary));
  } else {
    let output = ''; const writer = { write: chunk => { output += chunk; } };
    const status = await cliMain(['init', '--target', root, '--agents', 'codex', '--yes', ...(format === 'json' ? ['--json'] : [])], { stdout: writer, stderr: writer });
    assert.notEqual(status, 0); assert.ok(!output.includes(secondary.message));
    if (format === 'json') {
      const result = JSON.parse(output); assert.equal(result.error.code, 'EIO'); assert.equal(result.recovery.status, 'pending');
      assert.ok(result.error.preservedPaths.includes(result.recovery.backup));
    } else { assert.match(output, /EIO/); assert.match(output, /Backup/); }
  }
  checkRecoverablePartial(root, plan);
  assert.equal(states.size, 2);
  for (const [path, observed] of states) {
    assert.deepEqual(readFileSync(path), observed.bytes);
    const current = fs.statSync(path, { bigint: true });
    assert.equal(current.ino, observed.identity.ino); assert.equal(current.mode, observed.identity.mode);
  }
});


for (const format of ['json', 'human']) test(`an isolated installer cleanup failure reports the stage in ${format}`, { timeout: 120000 }, async t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-cleanup-output-')));
  git(root, 'init', '-q', '-b', 'main');
  const remove = fs.rmSync;
  let stage;
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
    if (stage) remove(stage, { recursive: true, force: true });
    remove(root, { recursive: true, force: true });
  });
  observePrivateStage(t, path => { stage = path; });
  t.mock.method(fs, 'rmSync', (path, ...args) => {
    if (path === stage) throw Object.assign(new Error('cleanup unavailable'), { code: 'EACCES' });
    return remove(path, ...args);
  });
  syncBuiltinESMExports();
  let output = '';
  const writer = { write: chunk => { output += chunk; }, isTTY: false };
  const status = await cliMain(['init', '--agents', 'codex', '--target', root, '--yes', ...(format === 'json' ? ['--json'] : [])], { cwd: root, stdout: writer, stderr: writer, stdin: { isTTY: false } });
  assert.notEqual(status, 0); assert.ok(stage && existsSync(stage));
  assert.deepEqual(fs.readdirSync(root), ['.git']);
  if (format === 'json') {
    const result = JSON.parse(output);
    assert.equal(result.error.code, 'EACCES');
    assert.equal(result.error.detail, 'Cleanup failed in private staging.');
    assert.ok(result.error.cleanupFailures.some(item => item.path === stage && item.message === 'cleanup failed'));
  } else {
    assert.match(output, /Review preserved paths/);
    assert.ok(output.includes(stage));
  }
});

for (const format of ['json', 'human']) test(`a failure closing a private sync file reports the leftover in ${format}`, { timeout: 120000 }, async t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-stage-close-')));
  git(root, 'init', '-q', '-b', 'main');
  let stage, descriptor, temporary, failed = false;
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
    if (stage) rmSync(stage, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  });
  observePrivateStage(t, path => { stage = path; });
  const open = fs.openSync, close = fs.closeSync;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const fd = open(path, flags, ...args);
    if (!temporary && flags === 'wx' && typeof path === 'string' && stage && path.startsWith(join(stage, '.agents') + sep)) {
      temporary = path;
      descriptor = fd;
    }
    return fd;
  });
  t.mock.method(fs, 'closeSync', fd => {
    close(fd);
    if (!failed && fd === descriptor) {
      failed = true;
      throw Object.assign(new Error('stage file close failure'), { code: 'EIO' });
    }
  });
  syncBuiltinESMExports();
  let output = '';
  const writer = { write: chunk => { output += chunk; }, isTTY: false };
  const status = await cliMain(['init', '--agents', 'codex', '--target', root, '--yes', ...(format === 'json' ? ['--json'] : [])], { cwd: root, stdout: writer, stderr: writer, stdin: { isTTY: false } });
  assert.notEqual(status, 0);
  assert.ok(stage && temporary && failed);
  assert.ok(readFileSync(temporary).length > 0);
  assert.deepEqual(fs.readdirSync(root), ['.git']);
  if (format === 'json') {
    const result = JSON.parse(output);
    assert.equal(result.error.code, 'EIO');
    assert.match(result.error.detail, /stage file close failure/);
    assert.ok(result.error.preservedPaths.includes(stage));
    assert.ok(result.error.preservedPaths.includes(temporary));
  } else {
    assert.match(output, /Review preserved paths/);
    assert.ok(output.includes(stage));
    assert.ok(output.includes(temporary));
  }
});

for (const doubleFailure of [false, true]) test(`sync keeps the file after a ${doubleFailure ? 'write and close' : 'close'} failure`, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-cleanup-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q', '-b', 'main');
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  const destination = join(root, '.claude/skills/demo/SKILL.md');
  const open = fs.openSync, close = fs.closeSync, write = fs.writeFileSync;
  const primary = Object.assign(new Error('original failure'), { code: 'EIO' });
  const secondaryMarker = 'CLOSE_FAILURE_SENTINEL';
  const closing = Object.assign(new Error(doubleFailure ? secondaryMarker : 'close failure'), { code: 'EACCES' });
  let descriptor, written;
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const fd = open(path, flags, ...args);
    if (path === destination && flags === 'wx') descriptor = fd;
    return fd;
  });
  t.mock.method(fs, 'writeFileSync', (path, data, ...args) => {
    write(path, data, ...args);
    if (path === descriptor) {
      written = Buffer.from(data);
      if (doubleFailure) throw primary;
    }
  });
  t.mock.method(fs, 'closeSync', fd => {
    close(fd);
    if (fd === descriptor) {
      descriptor = undefined;
      throw closing;
    }
  });
  syncBuiltinESMExports();
  let failure;
  assert.throws(() => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }), error => {
    failure = error;
    assert.equal(primaryDiagnosticError(error), doubleFailure ? primary : closing);
    if (doubleFailure) {
      assert.ok(error.errors.includes(closing));
      assert.ok(!error.message.includes(secondaryMarker));
    }
    return true;
  });
  assert.ok(written);
  assert.deepEqual(readFileSync(destination), written);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes('.claude/skills/demo/SKILL.md'));
  assert.equal(failure.recovery.phase, 'begin');
});

test("the installer keeps a human replacement with identical bytes and mode after a failure", { timeout: 120000 }, t => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const first = join(root, plan.changes.find(change => change.action === 'create').path);
  let humanIdentity, bytes, mode;
  observePublicCreates(t, root, { afterClose(path, count) {
    if (count === 2) {
      bytes = readFileSync(first); mode = fs.statSync(first).mode & 0o777;
      const replacement = join(root, 'human-replacement.txt'); writeFileSync(replacement, bytes, { mode });
      fs.renameSync(replacement, first); humanIdentity = fs.statSync(first, { bigint: true });
      throw new Error('later failure');
    }
  } });
  assert.throws(() => applyPlan(plan), /later failure/); checkRecoverablePartial(root, plan);
  assert.deepEqual(readFileSync(first), bytes); assert.equal(fs.statSync(first).mode & 0o777, mode);
  assert.equal(fs.statSync(first, { bigint: true }).ino, humanIdentity.ino);
});

for (const fail of [false, true]) test(`the installer closes creation descriptors after ${fail ? 'a failure' : 'success'}`, { timeout: 120000 }, t => {
  const root = recoveryFixture();
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const { closed, descriptors } = observePublicCreates(t, root, { afterClose(path, count) {
    if (fail && count === 2) throw new Error('later failure');
  } });
  if (fail) { assert.throws(() => applyPlan(plan), /later failure/); checkRecoverablePartial(root, plan); }
  else { applyPlan(plan); assert.equal(inspectProjectRecovery(root).terminal, 'done'); }
  assert.ok(closed.length >= 2); assert.equal(descriptors.size, 0);
  for (const path of closed.slice(0, 2)) assert.ok(existsSync(path));
});

for (const prior of [1, 2]) test(`descriptor pressure keeps ${prior} completed creations`, { timeout: 120000 }, t => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const creates = plan.changes.filter(change => change.action === 'create');
  const failedPath = join(root, creates[prior].path), identities = new Map();
  const { closed, descriptors } = observePublicCreates(t, root, {
    beforeOpen(path) { if (path === failedPath) throw Object.assign(new Error('out of descriptors'), { code: 'EMFILE' }); },
    afterClose(path) { identities.set(path, fs.statSync(path, { bigint: true })); },
  });
  let failure; assert.throws(() => applyPlan(plan), error => { failure = error; return error.code === 'EMFILE'; });
  const state = checkRecoverablePartial(root, plan), reported = collectErrorDiagnostics(failure).preservedPaths;
  assert.ok(reported.includes(state.backup)); assert.ok(reported.includes(creates[prior].path));
  assert.equal(closed.length, prior); assert.equal(descriptors.size, 0); assert.equal(existsSync(failedPath), false);
  for (const change of creates.slice(0, prior)) {
    const path = join(root, change.path);
    assert.deepEqual(readFileSync(path), change.content); assert.equal(fs.statSync(path, { bigint: true }).ino, identities.get(path).ino);
  }
});

test("the installer keeps an existing file with two names before a planned creation", { timeout: 120000 }, () => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const change = plan.changes.find(item => item.action === 'create'), target = join(root, change.path), original = join(root, 'human-original.txt');
  writeFileSync(original, 'human file\n'); mkdirSync(dirname(target), { recursive: true });
  linkSync(original, target);
  const before = fs.statSync(original, { bigint: true });
  assert.throws(() => applyPlan(plan), error => ['E_CHANGED', 'E_HARDLINK', 'E_CONFLICT', 'E_PROTECTED_METADATA'].includes(error.code));
  for (const path of [original, target]) {
    assert.equal(readFileSync(path, 'utf8'), 'human file\n');
    const current = fs.statSync(path, { bigint: true });
    assert.equal(current.ino, before.ino); assert.equal(current.nlink, before.nlink); assert.equal(current.mode, before.mode);
  }
});

test("seventeen completed creations survive a later operational error", { timeout: 120000 }, t => {
  const root = recoveryFixture(), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const creates = plan.changes.filter(item => item.action === 'create');
  assert.ok(creates.length > 17);
  const { closed, descriptors } = observePublicCreates(t, root, { beforeOpen(path) {
    if (path === join(root, creates[17].path)) throw Object.assign(new Error('descriptor limit'), { code: 'EMFILE' });
  } });
  let failure; assert.throws(() => applyPlan(plan), error => { failure = error; return error.code === 'EMFILE'; });
  checkRecoverablePartial(root, plan);
  assert.equal(closed.length, 17); assert.equal(descriptors.size, 0);
  for (const item of creates.slice(0, 17)) assert.deepEqual(readFileSync(join(root, item.path)), item.content);
  assert.equal(existsSync(join(root, creates[17].path)), false);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(creates[17].path));
});


test("a sync creation failure does not try to remove public paths already written", t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-no-rollback-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  git(root, 'init', '-q', '-b', 'main');
  put(root, '.gitignore', '# human\n'); put(root, 'human.txt', 'staged\n');
  git(root, 'add', '.gitignore', 'human.txt');
  fs.appendFileSync(join(root, 'human.txt'), 'unstaged\n');
  const index = readFileSync(join(root, '.git/index'));
  const ignore = readFileSync(join(root, '.gitignore')), human = readFileSync(join(root, 'human.txt'));
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  const remove = fs.rmSync;
  const primary = Object.assign(new Error('synthetic original failure'), { code: 'EIO' });
  let first, failureInjected = false, cleanupAttempted = false;
  observePublicCreates(t, root, {
    afterClose(path) { first ||= path; },
    beforeOpen() { if (first) { failureInjected = true; throw primary; } },
  });
  t.mock.method(fs, 'rmSync', (path, ...args) => {
    if (path === first) cleanupAttempted = true;
    return remove(path, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }), error => error === primary);
  assert.ok(failureInjected && first);
  assert.equal(cleanupAttempted, false);
  assert.ok(existsSync(first));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
});

test("sync keeps an identical replacement created after publication", t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-published-'))); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  const open = fs.openSync;
  let first, bytes, originalIdentity, humanIdentity;
  observePublicCreates(t, root, {
    afterClose(path) { first ||= path; },
    beforeOpen() {
      if (!first) return;
      bytes = readFileSync(first);
      const metadata = fs.statSync(first, { bigint: true });
      originalIdentity = metadata.ino;
      const replacement = join(root, 'human-file');
      const fd = open(replacement, 'wx', Number(metadata.mode & 0o777n));
      try { writeFileSync(fd, bytes); } finally { fs.closeSync(fd); }
      fs.renameSync(replacement, first);
      humanIdentity = fs.statSync(first, { bigint: true }).ino;
      throw new Error('failure after publication');
    },
  });
  assert.throws(() => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }), /failure after publication/);
  assert.ok(humanIdentity); assert.notEqual(humanIdentity, originalIdentity);
  assert.equal(fs.statSync(first, { bigint: true }).ino, humanIdentity);
  assert.deepEqual(readFileSync(first), bytes);
});

for (const failedCreation of [0, 2, 18]) test(`sync closes descriptors ${failedCreation ? `after creation ${failedCreation} fails` : 'after success'}`, { timeout: 120000 }, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-sync-guards-'))); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  for (let i = 0; i < Math.max(failedCreation, 1); i++) {
    const name = `demo-${String(i).padStart(3, '0')}`;
    put(root, `.pbai4devs/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Fixture.\n---\n\n# Demo\n`);
  }
  let attempts = 0, blocked;
  const { closed, descriptors } = observePublicCreates(t, root, {
    beforeOpen(path) {
      if (++attempts === failedCreation) {
        blocked = path;
        throw Object.assign(new Error('out of descriptors'), { code: 'EMFILE' });
      }
    },
  });
  const run = () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  if (failedCreation) {
    assert.throws(run, error => error.code === 'EMFILE' && collectErrorDiagnostics(error).preservedPaths.includes(relative(root, blocked).split(sep).join('/')));
    assert.equal(closed.length, failedCreation - 1);
    assert.equal(existsSync(blocked), false);
  } else {
    run();
    assert.ok(closed.length > 0);
  }
  assert.equal(descriptors.size, 0);
  for (const path of closed) assert.ok(existsSync(path));
});

for (const kind of ['EEXIST', 'ambiguous open failure', 'EEXIST with different human content']) test(`sync keeps the data and identity of an existing file: ${kind}`, t => {
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'adk-identical-sync-'))); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  const destination = join(root, '.claude/skills/demo/SKILL.md');
  const open = fs.openSync;
  const bytes = Buffer.from(kind.includes('different') ? 'another human edit\n' : 'human edit\n');
  let identity;
  observePublicCreates(t, root, { beforeOpen(path) {
    if (path !== destination) return;
    const fd = open(path, 'wx', 0o600);
    try { writeFileSync(fd, bytes); } finally { fs.closeSync(fd); }
    identity = fs.statSync(path, { bigint: true });
    if (!kind.startsWith('EEXIST')) throw Object.assign(new Error(kind), { code: 'EIO' });
  } });
  assert.throws(() => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }), { code: kind.startsWith('EEXIST') ? 'EEXIST' : 'EIO' });
  assert.ok(identity);
  const current = fs.statSync(destination, { bigint: true });
  assert.equal(current.ino, identity.ino);
  assert.equal(current.mode, identity.mode);
  assert.deepEqual(readFileSync(destination), bytes);
});

test("NTFS protects existing and removed arbitrary short names", {
  skip: process.platform !== 'win32' ? 'The test needs native NTFS aliases.' : false,
  timeout: 120000,
}, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-ntfs-short-name-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const content = 'human NTFS fixture\n'; put(root, 'README.md', content);
  const script = String.raw`
$ErrorActionPreference = 'Stop'
$file = $env:ADK_TEST_FILE
$drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($file))
if ($drive.DriveFormat -ne 'NTFS') { throw 'The short name fixture needs an NTFS volume.' }
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class AdkShortName {
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)] public static extern SafeFileHandle CreateFile(string n, uint a, uint s, IntPtr sa, uint c, uint f, IntPtr t);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)] public static extern bool SetFileShortName(SafeFileHandle h, string n);
}
'@
$handle = [AdkShortName]::CreateFile($file, 0x10000, 7, [IntPtr]::Zero, 3, 0x02000000, [IntPtr]::Zero)
if ($handle.IsInvalid) { throw "CreateFile: $([Runtime.InteropServices.Marshal]::GetLastWin32Error())" }
try { if (-not [AdkShortName]::SetFileShortName($handle, 'ZFILE.TXT')) { throw "SetFileShortName: $([Runtime.InteropServices.Marshal]::GetLastWin32Error())" } } finally { $handle.Dispose() }
`;
  const systemRoot = process.env.SystemRoot;
  assert.ok(systemRoot, 'SystemRoot is required to find Windows PowerShell.');
  const powershell = join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const set = spawnSync(powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], {
    env: { SystemRoot: systemRoot, TEMP: tmpdir(), TMP: tmpdir(), ADK_TEST_FILE: join(root, 'README.md') },
    encoding: 'utf8', windowsHide: true, timeout: 30000,
  });
  assert.ifError(set.error);
  assert.equal(set.status, 0, set.stderr?.trim() || set.signal || 'Could not create the NTFS short name.');
  assert.equal(readFileSync(join(root, 'ZFILE.TXT'), 'utf8'), content, 'The short name must point to the fixture file.');
  stageSynthetic(root, 'ZFILE.TXT', 'different staged content\n');
  const index = readFileSync(join(root, '.git/index'));
  const expected = { 'README.md': createHash('sha256').update(content).digest('hex') };
  assert.ok(planUntrack(root, expected).conflicts.includes('README.md'));
  assert.deepEqual(readFileSync(join(root, 'README.md'), 'utf8'), content);
  rmSync(join(root, 'README.md'));
  assert.ok(planUntrack(root, expected).conflicts.includes('README.md'));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("an unrelated staged Unicode file does not stop init or change the index", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-unrelated-unicode-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  put(root, 'résumé-notes.txt', 'human content\n'); git(root, 'add', '--', 'résumé-notes.txt');
  const index = readFileSync(join(root, '.git/index'));
  const init = run(root, process.execPath, [bin, 'init', '--agents', 'codex', '--target', root, '--json']);
  assert.equal(init.status, 0, init.stdout + init.stderr);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(readFileSync(join(root, 'résumé-notes.txt'), 'utf8'), 'human content\n');
});

for (const name of ['statement~1.txt', 'statement.txt.']) test(`an unrelated staged file ${name} does not stop init`, {
  skip: process.platform === 'win32' && name.endsWith('.') ? 'The Win32 API used by the fixture strips the trailing dot from names.' : false,
  timeout: 120000,
}, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-unrelated-alias-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  put(root, name, 'human content\n'); git(root, 'add', '--', name);
  const index = readFileSync(join(root, '.git/index'));
  const init = run(root, process.execPath, [bin, 'init', '--agents', 'codex', '--target', root, '--json']);
  assert.equal(init.status, 0, init.stdout + init.stderr);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(readFileSync(join(root, name), 'utf8'), 'human content\n');
});

test("the human sync error is truncated and CLI JSON keeps the full detail", () => {
  const argument = `--${'x'.repeat(2000)}`;
  const direct = run(repo, process.execPath, [sync, argument]);
  assert.notEqual(direct.status, 0);
  assert.ok(direct.stderr.length < 1300);
  assert.match(direct.stderr, /more characters/);
  const structured = run(repo, process.execPath, [bin, '--json', argument]);
  assert.notEqual(structured.status, 0);
  assert.ok(JSON.parse(structured.stdout).error.detail.includes(argument));
});

for (const command of ['init', 'update', 'sync']) test(`${command} keeps a staged index with a Unicode ẞ alias`, { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-sharp-s-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const canonical = '.agents/skills/quality/assess-performance/SKILL.md', alias = '.agents/skills/quality/aẞess-performance/SKILL.md';
  if (command !== 'init') {
    const init = run(root, process.execPath, [bin, 'init', '--agents', 'codex', '--target', root, '--json']);
    assert.equal(init.status, 0, init.stdout + init.stderr);
    rmSync(join(root, canonical));
  }
  stageSynthetic(root, alias, 'human staged content\n');
  const index = readFileSync(join(root, '.git/index'));
  const args = command === 'init' ? ['init', '--agents', 'codex'] : [command, '--force'];
  const result = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(existsSync(join(root, canonical)), false, result.stdout + result.stderr);
});

test("a nested prefix with a staged alias is diagnosed and protected", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-nested-index-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const sub = join(root, 'SubProject'); mkdirSync(sub);
  const alias = 'subproject/.claude/auth.json';
  stageSynthetic(root, alias, 'private fixture\n');
  const index = readFileSync(join(root, '.git/index'));
  const diagnostics = checkLocalIgnore(planLocalIgnore(sub));
  assert.equal(diagnostics.ok, false);
  assert.ok(diagnostics.trackedOutputs.includes(alias), JSON.stringify(diagnostics.trackedOutputs));
  const canonical = '.claude/auth.json';
  const expected = { [canonical]: createHash('sha256').update('generated\n').digest('hex') };
  assert.ok(planUntrack(sub, expected).conflicts.includes(canonical));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("a nested update keeps the index when the prefix differs only in letter case", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-nested-update-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const sub = join(root, 'SubProject'); mkdirSync(sub);
  const init = run(root, process.execPath, [bin, 'init', '--agents', 'codex', '--target', sub, '--json']);
  assert.equal(init.status, 0, init.stdout + init.stderr);
  const canonical = '.codex/commands/next-steps/COMMAND.md';
  rmSync(join(sub, canonical));
  stageSynthetic(root, `subproject/${canonical}`, 'human staged content\n');
  const index = readFileSync(join(root, '.git/index'));
  const update = run(root, process.execPath, [bin, 'update', '--target', sub, '--force', '--json']);
  assert.equal(existsSync(join(sub, canonical)), false, update.stdout + update.stderr);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("direct sync blocks Unicode aliases in the index", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-sharp-s-direct-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  const source = '.pbai4devs/skills/assess-performance/SKILL.md';
  put(root, source, '---\nname: assess-performance\ndescription: Before.\n---\n\n# Before\n');
  const execute = () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  assert.equal(execute().exitCode, 0);
  const canonical = '.claude/skills/assess-performance/SKILL.md', alias = '.claude/skills/aẞess-performance/SKILL.md';
  const original = readFileSync(join(root, canonical));
  stageSynthetic(root, alias, 'human staged content\n');
  const index = readFileSync(join(root, '.git/index'));
  put(root, source, '---\nname: assess-performance\ndescription: After.\n---\n\n# After\n');
  assert.throws(execute, /Git index/);
  assert.deepEqual(readFileSync(join(root, canonical)), original);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("sync keeps the pointer and index with staged Unicode aliases", t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-unicode-sync-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  const source = '.pbai4devs/skills/sync/SKILL.md';
  put(root, source, '---\nname: sync\ndescription: Before.\n---\n\n# Sync\n');
  const syncFixture = () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  assert.equal(syncFixture().exitCode, 0);
  const canonical = '.claude/skills/sync/SKILL.md', alias = '.claude/skills/ſync/SKILL.md';
  const original = readFileSync(join(root, canonical));
  put(root, alias, Buffer.concat([original, Buffer.from('\nOwn staged content.\n')])); git(root, 'add', '-f', alias);
  writeFileSync(join(root, canonical), original);
  const index = readFileSync(join(root, '.git/index')), aliasBytes = readFileSync(join(root, alias));
  put(root, source, '---\nname: sync\ndescription: After.\n---\n\n# Sync\n');
  assert.throws(syncFixture, /Git index/);
  assert.deepEqual(readFileSync(join(root, canonical)), original);
  assert.deepEqual(readFileSync(join(root, alias)), aliasBytes);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("update does not recreate a pointer over a staged Unicode alias", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-unicode-update-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const init = run(root, process.execPath, [bin, 'init', '--agents', 'codex', '--target', root, '--json']);
  assert.equal(init.status, 0, init.stdout + init.stderr);
  const canonical = '.codex/commands/sync/COMMAND.md', alias = '.codex/commands/ſync/COMMAND.md';
  put(root, alias, 'human staged content\n'); git(root, 'add', '-f', alias);
  rmSync(join(root, canonical));
  const index = readFileSync(join(root, '.git/index'));
  const aliasBytes = existsSync(join(root, alias)) ? readFileSync(join(root, alias)) : null;
  const update = run(root, process.execPath, [bin, 'update', '--target', root, '--force', '--json']);
  assert.notEqual(update.status, 0, update.stdout + update.stderr);
  assert.equal(existsSync(join(root, canonical)), false);
  assert.deepEqual(existsSync(join(root, alias)) ? readFileSync(join(root, alias)) : null, aliasBytes);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("an alternate Git index is refused before sync, update, or plan application", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-alternate-index-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); git(root, 'config', 'user.name', 'Test'); git(root, 'config', 'user.email', 'test@example.invalid');
  put(root, 'seed.txt', 'base\n'); git(root, 'add', 'seed.txt'); git(root, 'commit', '-qm', 'base');
  let result = run(root, process.execPath, [bin, 'init', '--agents', 'codex', '--target', root, '--json']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const pointer = '.codex/commands/sync/COMMAND.md', file = join(root, pointer), original = readFileSync(file);
  const alternate = join(root, '.git/alternate-index'), altEnv = { ...env, GIT_INDEX_FILE: alternate };
  let gitResult = spawnSync('git', ['-C', root, 'read-tree', 'HEAD'], { env: altEnv, encoding: 'utf8' }); assert.equal(gitResult.status, 0, gitResult.stderr);
  writeFileSync(file, Buffer.concat([original, Buffer.from('\nStaged human content.\n')]));
  gitResult = spawnSync('git', ['-C', root, 'add', '-f', '--', pointer], { env: altEnv, encoding: 'utf8' }); assert.equal(gitResult.status, 0, gitResult.stderr);
  writeFileSync(file, original);
  const source = '.pbai4devs/commands/sync/COMMAND.md';
  writeFileSync(join(root, source), readFileSync(join(root, source), 'utf8').replace('description:', 'description: changed '));
  const watched = ['.git/index', '.git/alternate-index', '.git/config', '.git/info/exclude', pointer, source].map(path => join(root, path));
  const before = watched.map(path => readFileSync(path));
  const redirects = [['GIT_INDEX_FILE', alternate], ['git_index_file', alternate], ['GIT_DIR', join(root, '.git')], ['GIT_WORK_TREE', root], ['GIT_COMMON_DIR', join(root, '.git')]];
  for (const [key, value] of redirects) for (const args of [['init', '--agents', 'codex'], ['init', '--dry-run'], ['update', '--force'], ['sync', '--force'], ['sync', '--check'], ['doctor']]) {
    const polluted = { ...env, [key]: value };
    result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], { cwd: root, env: polluted, encoding: 'utf8', timeout: 120000, maxBuffer: 20 * 1024 * 1024 });
    assert.equal(result.status, 1, result.stdout + result.stderr); assert.equal(JSON.parse(result.stdout).error.code, 'E_GIT_ENV');
    watched.forEach((path, index) => assert.deepEqual(readFileSync(path), before[index], path));
  }
  result = spawnSync(process.execPath, [sync, '--root', root, '--force'], { cwd: root, env: altEnv, encoding: 'utf8', timeout: 120000 });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /Git is redirected/);
  watched.forEach((path, index) => assert.deepEqual(readFileSync(path), before[index], path));
  const plan = planInstallation({ target: root, mode: 'update' });
  process.env.GIT_INDEX_FILE = alternate;
  try { assert.throws(() => applyPlan(plan), { code: 'E_GIT_ENV' }); }
  finally { delete process.env.GIT_INDEX_FILE; }
  watched.forEach((path, index) => assert.deepEqual(readFileSync(path), before[index], path));
});

test(".local filtering in any letter case never removes or unstages human files", { timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-private-local-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  const paths = ['.claude/skills/.LoCaL/human.md', '.pbai4devs/skills/.LoCaL/human.md'];
  paths.forEach(path => put(root, path, '# Own content\n')); git(root, 'add', '-f', paths[0]);
  const index = readFileSync(join(root, '.git/index'));
  for (const args of [['init', '--agents', 'claude'], ['update', '--force'], ['sync']]) {
    const r = run(root, process.execPath, [bin, ...args, '--target', root, '--json']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const path of paths) assert.equal(readFileSync(join(root, path), 'utf8'), '# Own content\n');
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  }
  const statePath = join(root, '.pbai4devs/state/agentdevkit.json'), state = JSON.parse(readFileSync(statePath));
  const wrapper = readFileSync(join(root, '.claude/skills/prepare-dev/SKILL.md'));
  writeFileSync(join(root, paths[0]), wrapper);
  state.files[paths[0]] = createHash('sha256').update(wrapper).digest('hex');
  writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n');
  const direct = run(root, process.execPath, [sync, '--root', root, '--force']);
  assert.equal(direct.status, 0, direct.stdout + direct.stderr);
  assert.deepEqual(readFileSync(join(root, paths[0])), wrapper);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  const r = run(root, process.execPath, [bin, 'update', '--force', '--target', root, '--json']);
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.equal(JSON.parse(r.stdout).error.code, 'E_STATE');
  assert.deepEqual(readFileSync(join(root, paths[0])), wrapper);
  assert.equal(readFileSync(join(root, paths[1]), 'utf8'), '# Own content\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("init, update, and check queries do not run a user-configured fsmonitor", {
  skip: process.platform === 'win32' ? 'The fixture runs a hook with a /bin/sh shebang and POSIX permissions.' : false,
  timeout: 120000,
}, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-fsmonitor-')); t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main'); git(root, 'config', 'user.name', 'Test'); git(root, 'config', 'user.email', 'test@example.invalid');
  put(root, 'tracked.txt', 'base\n'); git(root, 'add', 'tracked.txt'); git(root, 'commit', '-qm', 'base');
  const sentinel = join(root, 'fsmonitor-invoked'), hook = join(root, 'fsmonitor.sh');
  writeFileSync(hook, `#!/bin/sh\nprintf called > '${sentinel}'\nexit 0\n`); chmodSync(hook, 0o755);
  git(root, 'config', '--local', 'core.fsmonitor', hook);
  git(root, 'status', '--short'); assert.ok(existsSync(sentinel), 'the test hook must be executable'); rmSync(sentinel);
  const files = ['.git/config', '.git/index', '.git/info/exclude'], before = files.map(path => readFileSync(join(root, path)));
  for (const args of [['init', '--agents', 'claude'], ['update'], ['sync', '--check'], ['doctor']]) {
    const r = run(root, process.execPath, [bin, ...args, '--target', root, '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(existsSync(sentinel), false, args.join(' '));
    files.forEach((path, i) => assert.deepEqual(readFileSync(join(root, path)), before[i], `${args[0]} changed ${path}`));
  }
  const direct = run(root, process.execPath, [sync, '--root', root, '--check']); assert.equal(direct.status, 0, direct.stdout + direct.stderr);
  assert.equal(existsSync(sentinel), false);
});
