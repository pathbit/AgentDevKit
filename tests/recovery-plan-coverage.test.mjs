import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import nodeTest from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { applyPlan, derivePruneCandidates, planInstallation } from '../src/install.mjs';
import { inspectSyncEffects, synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { prepareRecoveryBackup, verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
import { captureRecoverySnapshot, inspectRecoveryTarget } from './fixtures/recovery-capture.mjs';

function test(name, options, run) {
  const skip = process.platform === 'win32' ? 'The legacy fixtures observe effects on POSIX and still need instrumentation for the native Windows operations.' : false;
  if (typeof options === 'function') return nodeTest(name, { skip }, options);
  return nodeTest(name, { ...options, skip: options.skip || skip }, run);
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const posix = path => path.split(sep).join('/');
function fixture(t) {
  const root = fs.mkdtempSync(join(fs.realpathSync(tmpdir()), 'adk-plan-coverage-'));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  const result = spawnSync('git', ['init', '-q', root], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return root;
}
function put(root, path, content) {
  const file = join(root, path); fs.mkdirSync(dirname(file), { recursive: true }); fs.writeFileSync(file, content);
}
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout;
}
function safeStat(path) {
  try { return fs.lstatSync(path); } catch (error) { if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null; throw error; }
}

for (const scenario of ['update-without-content', 'remove-with-content', 'invalid-content', 'unknown-action',
  'create-existing', 'update-missing', 'remove-missing', 'invalid-hash']) {
  nodeTest(`an inconsistent plan (${scenario}) is refused without changing the project`, { timeout: 120000 }, t => {
    const root = fixture(t), human = '# Human instructions\n';
    put(root, 'AGENTS.md', human); put(root, '.gitignore', '# human rule\n');
    git(root, 'add', '--', 'AGENTS.md', '.gitignore');
    const index = fs.readFileSync(join(root, '.git/index'));
    const exclude = fs.readFileSync(join(root, '.git/info/exclude'));
    const before = fs.lstatSync(join(root, 'AGENTS.md'), { bigint: true });
    const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
    const change = plan.changes.find(item => scenario.endsWith('-missing')
      ? item.action === 'create' : item.path === 'AGENTS.md' && item.action === 'update');
    assert.ok(change);
    if (scenario === 'update-without-content') change.content = null;
    if (scenario === 'remove-with-content') change.action = 'remove';
    if (scenario === 'invalid-content') change.content = 'text';
    if (scenario === 'unknown-action') change.action = 'unknown';
    if (scenario === 'create-existing') change.action = 'create';
    if (scenario === 'update-missing') change.action = 'update';
    if (scenario === 'remove-missing') { change.action = 'remove'; change.content = null; }
    if (scenario === 'invalid-hash') change.beforeHash = 'invalid';
    assert.throws(() => applyPlan(plan), error => error.code === 'E_PLAN');
    const after = fs.lstatSync(join(root, 'AGENTS.md'), { bigint: true });
    assert.equal(fs.readFileSync(join(root, 'AGENTS.md'), 'utf8'), human);
    assert.equal(after.dev, before.dev); assert.equal(after.ino, before.ino);
    assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
    assert.deepEqual(fs.readFileSync(join(root, '.git/info/exclude')), exclude);
    assert.equal(fs.readFileSync(join(root, '.gitignore'), 'utf8'), '# human rule\n');
    assert.equal(fs.existsSync(join(root, '.pbai4devs/.local')), false);
  });
}

nodeTest('a plan accepts empty and non-UTF-8 binary content in valid creations', { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.gitignore', '# human rule\n');
  git(root, 'add', '--', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index'));
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  plan.changes.push({ path: 'empty.bin', action: 'create', beforeHash: null, content: Buffer.alloc(0) });
  plan.changes.push({ path: 'binary.bin', action: 'create', beforeHash: null, content: Buffer.from([0, 255, 128]) });
  applyPlan(plan);
  assert.deepEqual(fs.readFileSync(join(root, 'empty.bin')), Buffer.alloc(0));
  assert.deepEqual(fs.readFileSync(join(root, 'binary.bin')), Buffer.from([0, 255, 128]));
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.equal(fs.readFileSync(join(root, '.gitignore'), 'utf8'), '# human rule\n');
});

for (const action of ['update', 'create', 'remove', 'mixed']) nodeTest(`a plan with a duplicate ${action} path is refused before writing`, { timeout: 120000 }, t => {
  const root = fixture(t), human = '# Human instructions\n';
  put(root, 'AGENTS.md', human); put(root, '.gitignore', '# human rule\n');
  git(root, 'add', '--', 'AGENTS.md', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index'));
  const exclude = fs.readFileSync(join(root, '.git/info/exclude'));
  const before = fs.lstatSync(join(root, 'AGENTS.md'), { bigint: true });
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const offset = plan.changes.findIndex(change => action === 'remove' || action === 'mixed'
    ? change.action === 'update' && change.path === 'AGENTS.md'
    : change.action === action && (action !== 'update' || change.path === 'AGENTS.md'));
  assert.ok(offset >= 0, `fixture has no ${action} action`);
  if (action === 'remove') plan.changes[offset] = { ...plan.changes[offset], action, content: null };
  const duplicate = { ...plan.changes[offset] };
  if (action === 'mixed') { duplicate.action = 'remove'; duplicate.content = null; }
  plan.changes.splice(offset, 0, duplicate);
  assert.throws(() => applyPlan(plan), error => error.code === 'E_PLAN');
  const after = fs.lstatSync(join(root, 'AGENTS.md'), { bigint: true });
  assert.equal(fs.readFileSync(join(root, 'AGENTS.md'), 'utf8'), human);
  assert.equal(after.dev, before.dev); assert.equal(after.ino, before.ino);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, '.git/info/exclude')), exclude);
  assert.equal(fs.readFileSync(join(root, '.gitignore'), 'utf8'), '# human rule\n');
  assert.equal(fs.existsSync(join(root, '.pbai4devs/.local')), false, 'an invalid plan must not create a backup');
});

test("changing the actions during the backup is refused before public changes", { timeout: 120000 }, t => {
  const root = fixture(t), human = '# Human instructions\n';
  put(root, 'AGENTS.md', human); put(root, '.gitignore', '# human rule\n');
  git(root, 'add', '--', 'AGENTS.md', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index'));
  const exclude = fs.readFileSync(join(root, '.git/info/exclude'));
  const before = fs.lstatSync(join(root, 'AGENTS.md'), { bigint: true });
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const change = plan.changes.find(item => item.path === 'AGENTS.md' && item.action === 'update');
  assert.ok(change);
  const write = fs.writeFileSync; let changed = false;
  t.mock.method(fs, 'writeFileSync', (path, ...args) => {
    const result = write(path, ...args);
    if (!changed && typeof path === 'string' && path.includes(`${sep}.pbai4devs${sep}.local${sep}agentdevkit${sep}backups${sep}`)) {
      changed = true; plan.changes.push({ ...change });
    }
    return result;
  });
  syncBuiltinESMExports();
  let error; try { applyPlan(plan); } catch (caught) { error = caught; }
  assert.equal(changed, true);
  assert.equal(error?.code, 'E_CHANGED');
  const after = fs.lstatSync(join(root, 'AGENTS.md'), { bigint: true });
  assert.equal(fs.readFileSync(join(root, 'AGENTS.md'), 'utf8'), human);
  assert.equal(after.dev, before.dev); assert.equal(after.ino, before.ino);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, '.git/info/exclude')), exclude);
  assert.equal(fs.readFileSync(join(root, '.gitignore'), 'utf8'), '# human rule\n');
});

nodeTest('pruning candidates respect the limits and include conditional legacy directories', () => {
  const plan = {
    changes: [
      { action: 'remove', path: '.claude/skills/demo/SKILL.md' },
      { action: 'remove', path: '.pbai4devs/adapters/README.md' },
      { action: 'remove', path: 'notes/human-file.md' },
      { action: 'update', path: '.claude/skills/kept/SKILL.md' },
    ],
    retiredRoots: ['.claude', 'notes'],
  };
  const effects = derivePruneCandidates(plan), paths = effects.chains.flat();
  assert.ok(effects.chains.some(chain => chain.join(',') === '.claude/skills/demo,.claude/skills'));
  assert.ok(paths.includes('.pbai4devs/adapters/antigravity/agents'));
  assert.ok(paths.includes('.pbai4devs/adapters/antigravity'));
  assert.ok(!paths.includes('.pbai4devs') && !paths.includes('.claude'));
  assert.ok(!paths.some(path => path.startsWith('notes') || path.includes('kept')));
  assert.deepEqual(effects.retiredRoots, ['.claude']);
});

test("changing the plan during the backup blocks pruning before public changes", { timeout: 120000 }, t => {
  const root = fixture(t), human = Buffer.from('# Team instructions\n');
  put(root, 'AGENTS.md', human); put(root, '.gitignore', '# human rule\n');
  git(root, 'add', '--', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index'));
  const ignore = fs.readFileSync(join(root, '.gitignore'));
  fs.mkdirSync(join(root, '.claude'));
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  plan.retiredRoots.push('.claude');
  assert.ok(plan.changes.some(change => change.path === 'AGENTS.md' && change.action === 'update'));
  const write = fs.writeFileSync; let changed = false;
  t.mock.method(fs, 'writeFileSync', (path, ...args) => {
    if (!changed && typeof path === 'string' && path.includes(`${sep}.pbai4devs${sep}.local${sep}agentdevkit${sep}backups${sep}`)) {
      changed = true; plan.retiredRoots.length = 0;
    }
    return write(path, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED' && /pruning plan changed/.test(error.message));
  assert.equal(changed, true);
  assert.equal(fs.existsSync(join(root, '.claude')), true);
  assert.deepEqual(fs.readFileSync(join(root, 'AGENTS.md')), human);
  assert.deepEqual(fs.readFileSync(join(root, '.gitignore')), ignore);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
});

test("a single-use iterator is refused before creating a backup or changing the project", { timeout: 120000 }, t => {
  const root = fixture(t), human = Buffer.from('# Team instructions\n');
  put(root, 'AGENTS.md', human); put(root, '.gitignore', '# human rule\n');
  git(root, 'add', '--', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index'));
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const makeIterator = () => (function* () { yield '.claude'; })();
  const shared = makeIterator();
  for (const retiredRoots of [makeIterator(), { [Symbol.iterator]: () => shared }]) {
    plan.retiredRoots = retiredRoots;
    assert.throws(() => applyPlan(plan), error => error.code === 'E_PLAN' && /array or Set/.test(error.message));
  }
  assert.deepEqual(fs.readFileSync(join(root, 'AGENTS.md')), human);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.equal(fs.existsSync(join(root, '.pbai4devs/.local')), false);
});

test("changing the retired roots during pruning prevents removing that root", { timeout: 120000 }, t => {
  const root = fixture(t);
  applyPlan(planInstallation({ target: root, mode: 'init', clients: ['claude'] }));
  const plan = planInstallation({ target: root, mode: 'agents', clients: ['codex'] });
  assert.ok(plan.retiredRoots.includes('.claude'));
  const remove = fs.rmdirSync; let changed = false, rootRemovalAttempted = false;
  t.mock.method(fs, 'rmdirSync', (path, ...args) => {
    if (path === join(root, '.claude')) rootRemovalAttempted = true;
    if (!changed && typeof path === 'string' && path.startsWith(join(root, '.claude') + sep)) {
      changed = true; plan.retiredRoots.length = 0;
    }
    return remove(path, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED' && /pruning plan changed/.test(error.message));
  assert.equal(changed, true);
  assert.equal(rootRemovalAttempted, false);
  assert.equal(fs.statSync(join(root, '.claude')).isDirectory(), true);
});

test("a change between two root removals prevents pruning the next root", { timeout: 120000 }, t => {
  const root = fixture(t);
  // Claude keeps its rules for review. Use two roots that can really be removed.
  applyPlan(planInstallation({ target: root, mode: 'init', clients: ['cursor', 'opencode'] }));
  const plan = planInstallation({ target: root, mode: 'agents', clients: ['codex'] });
  assert.ok(plan.retiredRoots.includes('.cursor') && plan.retiredRoots.includes('.opencode'));
  const [first, second] = plan.retiredRoots;
  const remove = fs.rmdirSync; let changed = false, secondAttempted = false;
  t.mock.method(fs, 'rmdirSync', (path, ...args) => {
    if (path === join(root, second)) secondAttempted = true;
    if (!changed && path === join(root, first)) { changed = true; plan.retiredRoots.length = 0; }
    return remove(path, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED' && /pruning plan changed/.test(error.message));
  assert.equal(changed, true);
  assert.equal(secondAttempted, false);
  assert.equal(fs.statSync(join(root, second)).isDirectory(), true);
});

// An investigative over-approximation, not production capture. It records
// ancestors that may be created or pruned, not an exact prediction of pruning.
function candidate(root, plan) {
  const changes = new Map(plan.changes.map(change => [change.path, change]));
  const paths = new Set(changes.keys()), possibleRemoval = new Set();
  const include = (path, removal = false) => {
    if (!path || path === '.') return;
    paths.add(path); if (removal) possibleRemoval.add(path);
    let parent = posix(dirname(path));
    while (parent !== '.') { paths.add(parent); if (removal) possibleRemoval.add(parent); parent = posix(dirname(parent)); }
  };
  for (const change of plan.changes) include(change.path, change.action === 'remove');
  for (const directory of plan.migration?.directories || []) {
    include(directory.path, true);
    include(directory.path.replace(/^\.pbai4devs\/estado/, '.pbai4devs/state'));
  }
  for (const item of plan.migration?.files || []) { include(item.path, true); include(item.target); }
  for (const path of plan.retiredRoots || []) include(path, true);
  if (changes.get('.pbai4devs/adapters/README.md')?.action === 'remove') {
    include('.pbai4devs/adapters/antigravity', true); include('.pbai4devs/adapters/antigravity/agents', true);
  }
  return [...paths].sort().map(path => {
    const file = join(root, path), info = safeStat(file), planned = changes.get(path);
    if (!info) return { path, action: 'create', type: 'absent', mode: null };
    assert.equal(info.isSymbolicLink(), false, `unexpected fixture: ${path}`);
    if (info.isDirectory()) return { path, action: possibleRemoval.has(path) ? 'remove' : 'retain', type: 'directory', mode: info.mode & 0o777 };
    assert.equal(info.isFile(), true, `unexpected fixture: ${path}`);
    const data = fs.readFileSync(file);
    if (planned) assert.equal(sha(data), planned.beforeHash, `file changed after planning: ${path}`);
    return { path, action: planned?.action || 'retain', type: 'file', mode: info.mode & 0o777, data };
  });
}

// Only calls through these Node fs bindings are observed. Git subprocesses,
// lower-level syscalls, concurrent writers and uninstrumented APIs are not.
function traceRun(t, root, operation, { captureRecursiveParents = false } = {}) {
  const names = ['writeFileSync', 'appendFileSync', 'rmSync', 'unlinkSync', 'mkdirSync', 'rmdirSync', 'chmodSync', 'renameSync', 'linkSync', 'symlinkSync', 'cpSync', 'copyFileSync', 'truncateSync', 'openSync', 'closeSync'];
  const originals = Object.fromEntries(names.map(name => [name, fs[name]]));
  const events = [], writable = new Map();
  const local = value => {
    if (typeof value !== 'string') return null;
    const path = resolve(value), prefix = root + sep;
    if (path !== root && !path.startsWith(prefix)) return null;
    return posix(relative(root, path));
  };
  for (const name of names) t.mock.method(fs, name, (...args) => {
    const missingParents = [];
    if (captureRecursiveParents && name === 'mkdirSync' && typeof args[0] === 'string') {
      let current = resolve(args[0]);
      while ((current === root || current.startsWith(root + sep)) && !fs.existsSync(current)) {
        missingParents.push(current);
        current = dirname(current);
      }
    }
    const flags = args[1], writeOpen = name === 'openSync' && (typeof flags === 'number'
      ? Boolean(flags & (fs.constants.O_WRONLY | fs.constants.O_RDWR | fs.constants.O_CREAT | fs.constants.O_TRUNC | fs.constants.O_APPEND))
      : typeof flags === 'string' && /[wax+]/.test(flags));
    if (name !== 'closeSync' && (name !== 'openSync' || writeOpen)) {
      const pathArgs = ['renameSync', 'linkSync', 'symlinkSync', 'copyFileSync', 'cpSync'].includes(name) ? args.slice(0, 2) : args.slice(0, 1);
      for (const [argument, arg] of pathArgs.entries()) {
        const path = typeof arg === 'number' ? writable.get(arg) : local(arg);
        if (path !== null && path !== undefined) {
          events.push({ operation: name, path, argument, ...(name === 'openSync' ? { flags } : {}) });
        }
      }
    }
    const result = originals[name](...args);
    for (const path of missingParents) if (fs.existsSync(path)) {
      events.push({ operation: 'mkdir-created', path: local(path), argument: 0 });
    }
    if (name === 'closeSync') writable.delete(args[0]);
    if (name === 'openSync' && typeof result === 'number') {
      writable.delete(result);
      const path = local(args[0]); if (writeOpen && path !== null) writable.set(result, path);
    }
    return result;
  });
  syncBuiltinESMExports();
  try { operation(); } finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  return events;
}

function syncPublicEvents(events) {
  const recovery = '.pbai4devs/.local/agentdevkit/recovery';
  return events.filter(({ path }) => path !== '.pbai4devs/.local' && path !== '.pbai4devs/.local/.gitignore' && path !== '.pbai4devs/.local/agentdevkit'
    && path !== recovery && !path.startsWith(recovery + '/'));
}

function syncLogicalAction(event) {
  if (event.operation === 'rmSync' && event.argument === 0) return 'remove';
  if (event.operation === 'openSync' && event.argument === 0 && event.flags === 'wx') return 'write';
  if (event.operation === 'renameSync' && event.argument === 1) return 'write';
  return null;
}

function assertSyncLogicalOperations(events, operations) {
  const observed = events.map(event => ({ path: event.path, action: syncLogicalAction(event) })).filter(item => item.action);
  assert.deepEqual(observed, operations.map(({ path, action }) => ({ path, action })));
}

function assertCoverage(events, entries, { allowRoot = false } = {}) {
  const paths = new Set(entries.map(entry => entry.path));
  assert.ok(events.length > 0, 'instrumentation observed no calls');
  const relevant = events.filter(event => event.path !== '.pbai4devs/.local' && !event.path.startsWith('.pbai4devs/.local/') && !(allowRoot && event.path === ''));
  const missing = relevant.filter(event => {
    const logical = event.path.replace(/\.agentdevkit-[0-9a-f-]{36}$/i, '');
    return !paths.has(event.path) && !paths.has(logical);
  });
  assert.deepEqual(missing.slice(0, 15), [], `calls observed outside the candidate: ${JSON.stringify(missing.slice(0, 15))}`);
  return relevant;
}

function verifyCandidate(t, root, plan, { missingRoot = false } = {}) {
  const expected = candidate(root, plan);
  const operations = expected.map(entry => ({ path: entry.path, action: entry.action,
    ...(entry.type === 'file' ? { beforeHash: sha(entry.data) } : {}) }));
  let entries;
  if (missingRoot) {
    assert.throws(() => captureRecoverySnapshot(root, operations), { code: 'E_RECOVERY_CAPTURE_ROOT' });
    entries = expected; // Synthetic candidate: does not represent root creation.
  } else {
    entries = captureRecoverySnapshot(root, operations);
    assert.deepEqual(entries, expected);
  }
  const backup = fs.mkdtempSync(join(fs.realpathSync(tmpdir()), 'adk-plan-backup-'));
  t.after(() => fs.rmSync(backup, { recursive: true, force: true }));
  const result = prepareRecoveryBackup(backup, entries);
  assert.deepEqual(verifyRecoveryBackup(backup, result.manifest), result);
  const data = JSON.parse(fs.readFileSync(join(backup, 'manifest.json')));
  return { entries, backup, data, result };
}

test("real init: the candidate covers the observed calls and keeps previous content and the index", { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.gitignore', '# human\nsecrets/\n'); put(root, 'AGENTS.md', '# Team guidance\n');
  put(root, '.claude/settings.json', '{"human":true}\n'); git(root, 'add', '--', '.gitignore', 'AGENTS.md', '.claude/settings.json');
  put(root, 'AGENTS.md', '# Guidance edited after staging\n');
  const index = fs.readFileSync(join(root, '.git/index')), config = fs.readFileSync(join(root, '.git/config'));
  const ignore = fs.readFileSync(join(root, '.gitignore')), human = fs.readFileSync(join(root, 'AGENTS.md'));
  const plan = planInstallation({ target: root, mode: 'init', clients: ['claude'] });
  assert.equal(plan.canApply, true);
  const snapshot = verifyCandidate(t, root, plan), saved = snapshot.data.entries.find(entry => entry.path === 'AGENTS.md');
  assert.ok(saved); assert.deepEqual(fs.readFileSync(join(snapshot.backup, 'blobs', saved.blob)), human);
  const observed = traceRun(t, root, () => applyPlan(plan));
  assert.ok(observed.filter(event => event.path === '').every(event => event.operation === 'mkdirSync'));
  const events = assertCoverage(observed, snapshot.entries, { allowRoot: true });
  assert.throws(() => assertCoverage(events, snapshot.entries.filter(entry => plan.changes.some(change => change.path === entry.path))), /calls observed outside the candidate/);
  assert.ok(events.some(event => event.operation === 'mkdirSync' && !plan.changes.some(change => change.path === event.path)), 'the file plan does not cover every observed directory');
  assert.ok(events.some(event => event.operation === 'mkdirSync'));
  assert.ok(events.some(event => event.operation === 'linkSync' || event.operation === 'renameSync'));
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, '.git/config')), config);
  assert.deepEqual(fs.readFileSync(join(root, '.gitignore')), ignore);
  assert.ok(fs.readFileSync(join(root, 'AGENTS.md'), 'utf8').includes(human.toString('utf8').trim()));
  assert.equal(fs.readFileSync(join(root, '.claude/settings.json'), 'utf8'), '{"human":true}\n');
});

test("real migration: candidate covers files, old directories and observed destinations", { timeout: 120000 }, t => {
  const root = fixture(t); put(root, '.gitignore', '# human\n');
  applyPlan(planInstallation({ target: root, mode: 'init', clients: ['codex'] }));
  const state = join(root, '.pbai4devs/state/agentdevkit.json'), value = JSON.parse(fs.readFileSync(state));
  value.version = '0.0.16';
  for (const key of Object.keys(value.files || {})) if (key.startsWith('.pbai4devs/state/')) {
    value.files[key.replace('.pbai4devs/state/', '.pbai4devs/estado/')] = value.files[key]; delete value.files[key];
  }
  fs.writeFileSync(state, `${JSON.stringify(value, null, 2)}\n`);
  put(root, '.pbai4devs/state/team/notes.txt', 'team data\n');
  fs.renameSync(join(root, '.pbai4devs/state'), join(root, '.pbai4devs/estado'));
  git(root, 'add', '--', '.gitignore', '.pbai4devs/estado/team/notes.txt');
  const index = fs.readFileSync(join(root, '.git/index')), plan = planInstallation({ target: root, mode: 'update' });
  assert.ok(plan.migration?.directories.length); assert.ok(plan.migration.files.length);
  const snapshot = verifyCandidate(t, root, plan);
  assert.ok(snapshot.entries.some(entry => entry.path === '.pbai4devs/estado/team/notes.txt' && entry.type === 'file'));
  assert.ok(snapshot.entries.some(entry => entry.path === '.pbai4devs/state/team' && entry.type === 'absent'));
  const observed = traceRun(t, root, () => applyPlan(plan));
  assert.ok(observed.filter(event => event.path === '').every(event => event.operation === 'mkdirSync'));
  const events = assertCoverage(observed, snapshot.entries, { allowRoot: true });
  assert.ok(events.some(event => event.operation === 'rmdirSync' && (event.path === '.pbai4devs/estado' || event.path.startsWith('.pbai4devs/estado/'))));
  assert.equal(fs.readFileSync(join(root, '.pbai4devs/state/team/notes.txt'), 'utf8'), 'team data\n');
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
});

test("real obsolete removal: the candidate includes directories that may be removed", { timeout: 120000 }, t => {
  const root = fixture(t); applyPlan(planInstallation({ target: root, mode: 'init', clients: ['codex'] }));
  const obsolete = '.pbai4devs/skills/team/obsolete/SKILL.md';
  const content = '---\nname: obsolete\ndescription: Old resource.\n---\n\n# Obsolete\n'; put(root, obsolete, content);
  const state = join(root, '.pbai4devs/state/agentdevkit.json'), value = JSON.parse(fs.readFileSync(state));
  value.files[obsolete] = sha(Buffer.from(content)); fs.writeFileSync(state, `${JSON.stringify(value, null, 2)}\n`);
  const plan = planInstallation({ target: root, mode: 'update', force: true });
  assert.ok(plan.changes.some(change => change.path === obsolete && change.action === 'remove'));
  const prunePaths = new Set(derivePruneCandidates(plan).chains.flat());
  const snapshot = verifyCandidate(t, root, plan);
  assert.ok(snapshot.entries.some(entry => entry.path === '.pbai4devs/skills/team/obsolete' && entry.type === 'directory'));
  const saved = snapshot.data.entries.find(entry => entry.path === obsolete);
  assert.ok(saved);
  const observed = traceRun(t, root, () => applyPlan(plan));
  assert.ok(observed.filter(event => event.path === '').every(event => event.operation === 'mkdirSync'));
  const events = assertCoverage(observed, snapshot.entries, { allowRoot: true });
  assert.ok(events.some(event => event.operation === 'rmdirSync' && event.path === '.pbai4devs/skills/team/obsolete'));
  assert.ok(events.filter(event => event.operation === 'rmdirSync').every(event => prunePaths.has(event.path)), 'observed pruning must be among the candidates');
  assert.equal(fs.readFileSync(join(snapshot.backup, 'blobs', saved.blob), 'utf8'), content);
  assert.deepEqual(verifyRecoveryBackup(snapshot.backup, snapshot.result.manifest), snapshot.result);
});

test("obsolete removal keeps a human file in the same directory", { timeout: 120000 }, t => {
  const root = fixture(t); applyPlan(planInstallation({ target: root, mode: 'init', clients: ['codex'] }));
  const obsolete = '.pbai4devs/skills/team/obsolete/SKILL.md', human = '.pbai4devs/skills/team/obsolete/human-note.txt';
  const content = '---\nname: obsolete\ndescription: Fixture.\n---\n\n# Obsolete\n';
  put(root, obsolete, content); put(root, human, 'keep\n');
  const state = join(root, '.pbai4devs/state/agentdevkit.json'), value = JSON.parse(fs.readFileSync(state));
  value.files[obsolete] = sha(Buffer.from(content)); fs.writeFileSync(state, `${JSON.stringify(value, null, 2)}\n`);
  const plan = planInstallation({ target: root, mode: 'update', force: true });
  assert.ok(plan.changes.some(change => change.path === obsolete && change.action === 'remove'));
  const snapshot = verifyCandidate(t, root, plan), observed = traceRun(t, root, () => applyPlan(plan));
  assert.ok(observed.filter(event => event.path === '').every(event => event.operation === 'mkdirSync'));
  assertCoverage(observed, snapshot.entries, { allowRoot: true });
  assert.equal(fs.existsSync(join(root, obsolete)), false);
  assert.equal(fs.readFileSync(join(root, human), 'utf8'), 'keep\n');
});

test("missing project: the planned files do not represent creating the root", { timeout: 120000 }, t => {
  const parent = fixture(t), root = join(parent, 'new-project');
  assert.equal(fs.existsSync(root), false);
  const targetBefore = inspectRecoveryTarget(root);
  assert.equal(targetBefore.status, 'missing'); assert.deepEqual(targetBefore.missing, ['new-project']);
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  assert.deepEqual(inspectRecoveryTarget(root), targetBefore);
  const snapshot = verifyCandidate(t, root, plan, { missingRoot: true });
  assert.ok(snapshot.entries.length > 0);
  assert.ok(snapshot.entries.every(entry => entry.type === 'absent'));
  assert.ok(!snapshot.entries.some(entry => entry.path === '.' || entry.path === ''));
  const events = traceRun(t, root, () => applyPlan(plan));
  assert.ok(events.some(event => event.path === '' && event.operation === 'mkdirSync'), 'creating the root must be observed');
  assertCoverage(events, snapshot.entries, { allowRoot: true });
  assert.equal(fs.statSync(root).isDirectory(), true);
  assert.equal(inspectRecoveryTarget(root).status, 'existing');
});

test("direct sync: new observed outputs need the plan before writing", { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    const source = new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url);
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(source));
  }
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  put(root, '.claude/settings.json', '{"team":true}\n'); put(root, '.gitignore', '# human\n');
  git(root, 'add', '--', '.claude/settings.json', '.gitignore');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  put(root, '.pbai4devs/skills/added/SKILL.md', '---\nname: added\ndescription: Another resource.\n---\n\n# Added\n');
  const index = fs.readFileSync(join(root, '.git/index')), settings = fs.readFileSync(join(root, '.claude/settings.json'));
  const expected = join(root, '.claude/skills/added/SKILL.md');
  assert.equal(fs.existsSync(expected), false);
  let preview;
  const checkEvents = traceRun(t, root, () => { preview = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output() {} }); });
  assert.deepEqual(checkEvents, [], 'check must not write through the instrumented APIs');
  assert.equal(preview.exitCode, 1);
  assert.equal(Object.hasOwn(preview, 'plan'), false, 'the current query returns a summary, not the action plan');
  assert.equal(Object.hasOwn(preview, 'logicalEffects'), false, 'the existing output must not change');
  let described;
  const descriptionEvents = traceRun(t, root, () => { described = inspectSyncEffects({ root, localIgnores: false, generateEntrypoints: false, output() {} }); });
  assert.deepEqual(descriptionEvents, [], 'effect inspection must be read-only');
  assert.equal(described.logicalEffects.completeness, 'incomplete');
  assert.equal(described.logicalEffects.mutationAuthorized, false);
  assert.ok(described.logicalEffects.exclusions.includes('temporary-files'));
  assert.ok(described.logicalEffects.exclusions.includes('backups'));
  assert.ok(described.logicalEffects.exclusions.includes('rollback'));
  const actions = described.logicalEffects.operations;
  assert.ok(actions.some(item => item.path === '.claude/skills/added/SKILL.md' && item.action === 'write'));
  assert.ok(actions.every(item => !Object.hasOwn(item, 'content')));
  assert.ok(!JSON.stringify(described.logicalEffects).includes('Another resource.'));
  assert.equal(fs.existsSync(expected), false);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  const events = traceRun(t, root, () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }));
  const publicEvents = syncPublicEvents(events);
  assert.ok(events.some(event => event.operation === 'linkSync' && event.argument === 1
    && event.path.startsWith('.pbai4devs/.local/agentdevkit/recovery/journal/records/')), 'the fixture must observe the excluded journal');
  assert.ok(publicEvents.some(event => event.operation === 'openSync' && event.flags === 'wx' && event.path === '.claude/skills/added/SKILL.md'));
  assert.ok(publicEvents.some(event => event.operation === 'writeFileSync' && event.path === '.claude/skills/added/SKILL.md'));
  const allowed = new Set(actions.flatMap(item => [item.path, ...(item.parents || [])]));
  assert.deepEqual(publicEvents.filter(event => !allowed.has(event.path)), [], 'the observed fixture has effects outside the list and the parents');
  const omitted = actions.filter(item => item.path !== '.claude/skills/added/SKILL.md');
  const omittedPaths = new Set(omitted.flatMap(item => [item.path, ...(item.parents || [])]));
  assert.throws(() => assert.deepEqual(publicEvents.filter(event => !omittedPaths.has(event.path)), []), 'the negative control must detect an omitted action');
  assertSyncLogicalOperations(publicEvents, actions);
  assert.throws(() => assertSyncLogicalOperations(publicEvents, actions.filter(item => item.path !== '.claude/skills/added/SKILL.md')));
  assert.equal(fs.existsSync(expected), true);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, '.claude/settings.json')), settings);
});

test("effect inspection cannot be enabled in write mode", t => {
  const root = fixture(t); put(root, 'README.md', '# Team\n'); git(root, 'add', '--', 'README.md');
  const index = fs.readFileSync(join(root, '.git/index'));
  const before = fs.readdirSync(root).sort();
  assert.throws(() => synchronize({ root, inspectEffects: true, output() {} }), /Effect inspection requires check mode/);
  assert.deepEqual(fs.readdirSync(root).sort(), before);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
});

test("the sync effect description covers the observed creation, update and removal", t => {
  const root = fixture(t);
  const trickyParent = '.claude/skills/hub.sync.123e4567-e89b-42d3-a456-426614174000';
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\nnative|.claude/skills/demo.sync.approved/SKILL.md|.pbai4devs/skills/demo/SKILL.md\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  for (const name of ['old', 'demo']) put(root, `.pbai4devs/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Original.\n---\n\n# ${name}\n`);
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  synchronize(options);
  fs.rmSync(join(root, '.pbai4devs/skills/old'), { recursive: true });
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Updated.\n---\n\n# Demo\n');
  put(root, '.pbai4devs/skills/added/SKILL.md', '---\nname: added\ndescription: Created.\n---\n\n# Added\n');
  const configFile = join(root, '.pbai4devs/mirrors.conf');
  fs.appendFileSync(configFile, `native|${trickyParent}/SKILL.md|.pbai4devs/skills/demo/SKILL.md\n`);
  put(root, '.claude/settings.json', '{"team":true}\n'); put(root, '.gitignore', '# human\n');
  git(root, 'add', '--', '.claude/settings.json', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index')), config = fs.readFileSync(join(root, '.git/config'));
  const effects = inspectSyncEffects(options).logicalEffects, operations = effects.operations;
  assert.ok(operations.every(item => Object.hasOwn(item, 'beforeHash')));
  const recoveryOperations = operations.map(item => ({ path: item.path,
    action: item.action === 'remove' ? 'remove' : item.beforeHash === null ? 'create' : 'update',
    beforeHash: item.beforeHash }));
  const captured = captureRecoverySnapshot(root, recoveryOperations);
  const updatedBefore = captured.find(item => item.path === '.claude/skills/demo/SKILL.md');
  const removedBefore = captured.find(item => item.path === '.claude/skills/old/SKILL.md');
  assert.equal(updatedBefore?.action, 'update'); assert.equal(removedBefore?.action, 'remove');
  assert.ok(captured.some(item => item.path === '.claude/skills/added/SKILL.md' && item.type === 'absent'));
  assert.equal(sha(updatedBefore.data), operations.find(item => item.path === updatedBefore.path).beforeHash);
  const stale = recoveryOperations.map(item => item.path === updatedBefore.path ? { ...item, beforeHash: '0'.repeat(64) } : item);
  assert.throws(() => captureRecoverySnapshot(root, stale), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  const updatedPath = join(root, updatedBefore.path), originalBytes = fs.readFileSync(updatedPath);
  fs.writeFileSync(updatedPath, 'Edited between planning and capture.\n');
  assert.throws(() => captureRecoverySnapshot(root, recoveryOperations), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.equal(fs.readFileSync(updatedPath, 'utf8'), 'Edited between planning and capture.\n');
  fs.writeFileSync(updatedPath, originalBytes);
  const expected = [
    ['.claude/skills/old/SKILL.md', 'remove'],
    ['.claude/skills/demo/SKILL.md', 'write'],
    ['.claude/skills/added/SKILL.md', 'write'],
    ['.claude/skills/demo.sync.approved/SKILL.md', 'write'],
  ];
  for (const [path, action] of expected) assert.ok(operations.some(item => item.path === path && item.action === action));
  const observed = traceRun(t, root, () => synchronize(options));
  const publicEvents = syncPublicEvents(observed);
  const positions = expected.map(([path, action]) => publicEvents.findIndex(event => event.path === path && syncLogicalAction(event) === action));
  assert.ok(positions.every(position => position >= 0));
  assert.ok(positions[0] < positions[1] && positions[0] < positions[2]);
  const allowed = new Set(operations.flatMap(item => [item.path, ...(item.parents || [])]));
  assert.deepEqual(publicEvents.filter(event => !allowed.has(event.path)), []);
  assert.ok(observed.some(event => event.operation === 'mkdirSync' && event.path === trickyParent));
  const missingParent = new Set([...allowed].filter(path => path !== trickyParent));
  assert.throws(() => assert.deepEqual(publicEvents.filter(event => !missingParent.has(event.path)), []));
  assert.ok(publicEvents.some(event => event.operation === 'openSync' && event.flags === 'wx' && event.path === '.claude/skills/added/SKILL.md'));
  assert.ok(observed.some(event => event.operation === 'renameSync' && event.argument === 1 && event.path === '.claude/skills/demo/SKILL.md'));
  assertSyncLogicalOperations(publicEvents, operations);
  assert.throws(() => assertSyncLogicalOperations(publicEvents, operations.filter(item => item.path !== '.claude/skills/demo.sync.approved/SKILL.md')));
  const changedAction = operations.map(item => item.path === '.claude/skills/demo/SKILL.md' ? { ...item, action: 'remove' } : item);
  assert.throws(() => assertSyncLogicalOperations(publicEvents, changedAction));
  assert.throws(() => assertSyncLogicalOperations(publicEvents, [...operations].reverse()));
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, '.git/config')), config);
  assert.equal(fs.readFileSync(join(root, '.claude/settings.json'), 'utf8'), '{"team":true}\n');
});

// Laboratory description only: candidates do not prove a complete snapshot,
// authorization, metadata preservation or a durable recovery protocol.
function describeCandidate(root, plan) {
  return {
    completeness: 'incomplete',
    mutationAuthorized: false,
    exclusions: [
      'temporary-files', 'backup-and-journal', 'target-root', 'rollback',
      'conditional-directory-outcomes', 'local-ignore', 'external-callbacks',
      'git-subprocesses', 'acl-xattr-and-flags', 'absent-kind',
    ],
    entries: candidate(root, plan),
  };
}

test("init Codex: candidate covers observed directories and explicit exclusions", { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.gitignore', '# team\n');
  put(root, 'HUMAN.txt', 'staged\n');
  put(root, 'AGENTS.md', '# human instructions\n');
  const agentsBefore = fs.readFileSync(join(root, 'AGENTS.md'));
  git(root, 'add', '--', '.gitignore', 'HUMAN.txt');
  fs.appendFileSync(join(root, 'HUMAN.txt'), 'unstaged\n');
  const protectedFiles = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'HUMAN.txt'];
  const protectedBefore = protectedFiles.map(path => fs.readFileSync(join(root, path)));
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  assert.equal(plan.canApply, true);
  const report = describeCandidate(root, plan);
  assert.equal(report.completeness, 'incomplete');
  assert.equal(report.mutationAuthorized, false);
  const paths = new Map(report.entries.map(entry => [entry.path, entry]));
  let applied;
  const events = traceRun(t, root, () => { applied = applyPlan(plan); }, { captureRecursiveParents: true });
  const privatePath = path => path === '.pbai4devs/.local' || path.startsWith('.pbai4devs/.local/');
  const mkdirs = [...new Set(events.filter(event => event.operation === 'mkdir-created' && event.path && !privatePath(event.path)).map(event => event.path))];
  const missing = mkdirs.filter(path => !paths.has(path));
  assert.deepEqual(missing, []);
  const newlyCreated = mkdirs.filter(path => paths.get(path)?.type === 'absent' && fs.lstatSync(join(root, path)).isDirectory());
  assert.ok(newlyCreated.length > 0, 'the fixture must create directories outside the planned files');
  assert.ok(newlyCreated.some(path => !plan.changes.some(change => change.path === path)));
  const omitted = new Set([...paths.keys()].filter(path => path !== newlyCreated[0]));
  assert.ok(mkdirs.some(path => !omitted.has(path)), 'the negative control must detect an omitted directory');
  const temporaries = [...new Set(events.filter(event => /\.agentdevkit-[0-9a-f-]{36}$/i.test(event.path)).map(event => event.path))];
  assert.ok(temporaries.length > 0, 'the fixture must observe physical temporary names');
  assert.ok(temporaries.every(path => !paths.has(path)), 'the candidate must not pretend that a temporary name is the final destination');
  assert.equal(typeof applied.backup, 'string', 'apply must report the backup it created');
  assert.match(applied.backup, /^\.pbai4devs\/\.local\/agentdevkit\/backups\/[^/]+$/);
  const backupFile = `${applied.backup}/AGENTS.md`;
  assert.ok(events.some(event => event.path === backupFile && event.operation === 'writeFileSync'), 'the instrumentation must observe the write of that specific backup');
  assert.deepEqual(fs.readFileSync(join(root, ...backupFile.split('/'))), agentsBefore);
  for (const exclusion of ['temporary-files', 'backup-and-journal', 'target-root', 'rollback', 'conditional-directory-outcomes', 'local-ignore', 'external-callbacks', 'git-subprocesses', 'acl-xattr-and-flags', 'absent-kind']) assert.ok(report.exclusions.includes(exclusion));
  assert.deepEqual(protectedFiles.map(path => fs.readFileSync(join(root, path))), protectedBefore);
  const agentsAfter = fs.readFileSync(join(root, 'AGENTS.md'));
  assert.ok(agentsAfter.includes(agentsBefore));
  assert.notDeepEqual(agentsAfter, agentsBefore, 'the fixture must append the managed block');
  t.diagnostic(JSON.stringify({ candidateEntries: report.entries.length, newlyCreatedDirectories: newlyCreated.length, physicalTemporaries: temporaries.length, backupBytesMatch: true, agentsUpdated: true, completeness: report.completeness }));
});

test("a missing root stays excluded from the incomplete description", { timeout: 120000 }, t => {
  const parent = fixture(t), root = join(parent, 'new-project');
  put(parent, '.gitignore', '# team\n');
  put(parent, 'HUMAN.txt', 'staged\n');
  git(parent, 'add', '--', '.gitignore', 'HUMAN.txt');
  fs.appendFileSync(join(parent, 'HUMAN.txt'), 'unstaged\n');
  const paths = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'HUMAN.txt'];
  const before = paths.map(path => fs.readFileSync(join(parent, path)));
  assert.equal(fs.existsSync(root), false);
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  const report = describeCandidate(root, plan);
  assert.equal(report.completeness, 'incomplete');
  assert.equal(report.mutationAuthorized, false);
  assert.ok(report.exclusions.includes('target-root'));
  assert.ok(!report.entries.some(entry => entry.path === '' || entry.path === '.'));
  const events = traceRun(t, root, () => applyPlan(plan), { captureRecursiveParents: true });
  assert.ok(events.some(event => event.operation === 'mkdir-created' && event.path === ''));
  assert.equal(fs.statSync(root).isDirectory(), true);
  assert.deepEqual(paths.map(path => fs.readFileSync(join(parent, path))), before);
});

test("the installer can read an external target if an ancestor becomes a symlink between validation and read", { timeout: 120000 }, t => {
  const root = fs.realpathSync(fs.mkdtempSync(join('/tmp', 'adk-install-ancestor-race-')));
  const outside = fs.realpathSync(fs.mkdtempSync(join('/tmp', 'adk-install-ancestor-outside-')));
  t.after(() => {
    t.mock.restoreAll(); syncBuiltinESMExports();
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });
  git(root, 'init', '-q');
  const parent = join(root, 'swap'), moved = join(root, 'swap-original');
  const path = join(parent, 'secret.txt'), external = join(outside, 'secret.txt');
  const internalBytes = Buffer.from('synthetic internal content\n');
  const externalBytes = Buffer.from('synthetic external sentinel\n');
  fs.mkdirSync(parent); fs.writeFileSync(path, internalBytes); fs.writeFileSync(external, externalBytes);

  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  assert.equal(plan.canApply, true);
  plan.changes.push({ path: 'swap/secret.txt', action: 'update', beforeHash: sha(internalBytes), content: Buffer.from('new content\n') });

  const readFile = fs.readFileSync;
  let swapped = false, externalRead = false;
  t.mock.method(fs, 'readFileSync', (file, ...args) => {
    if (!swapped && file === path) {
      // applyPlan has passed safePath/stat for this file and is about to read
      // the snapshot by name. Replace only the ancestor at that boundary.
      swapped = true;
      fs.renameSync(parent, moved);
      fs.symlinkSync(outside, parent, 'dir');
    }
    const bytes = readFile(file, ...args);
    if (file === path && Buffer.isBuffer(bytes) && bytes.equals(externalBytes)) externalRead = true;
    return bytes;
  });
  syncBuiltinESMExports();

  assert.throws(() => applyPlan(plan));
  assert.equal(swapped, true, 'the fixture must swap the ancestor right before the read');
  assert.equal(externalRead, true, 'the read by path must reach the synthetic external file');
  assert.deepEqual(readFile(external), externalBytes, 'the external file stays intact');
  assert.deepEqual(readFile(join(moved, 'secret.txt')), internalBytes, 'the original file stays intact');
  assert.equal(fs.existsSync(join(root, '.pbai4devs/.local')), false, 'apply must fail before creating the backup');
});
