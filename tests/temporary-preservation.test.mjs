// Known gaps, still without a fixture: concurrent replacement of the temporary
// file after a successful link that reports no error, full rollback, and two
// actions in the same group. On POSIX, a rename between hardlinks of the same
// inode can leave the original name in place without a warning.
import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import childProcess, { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { collectErrorDiagnostics } from '../.pbai4devs/scripts/lib/error-reporting.mjs';

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'adk-rename-cleanup-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  const git = spawnSync('git', ['init', '-q', root], { encoding: 'utf8' });
  assert.equal(git.status, 0, git.stderr);
  return root;
}

function syncTemporaryFor(path, target, root) {
  return typeof path === 'string' && (path.startsWith(`${target}.sync.`) ||
    path.includes(`${sep}stage${sep}${relative(root, target)}.sync.`));
}

function includesCause(error, expected, seen = new Set()) {
  if (!error || typeof error !== 'object' || seen.has(error)) return false;
  if (error === expected) return true;
  seen.add(error);
  return includesCause(error.cause, expected, seen)
    || (Array.isArray(error.errors) && error.errors.some(item => includesCause(item, expected, seen)));
}

function newFileOperation(root, kind) {
  if (kind === 'install') {
    const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
    const file = plan.changes.find(change => change.action === 'create').path;
    return { file, run: () => applyPlan(plan) };
  }
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  return { file: '.claude/skills/demo/SKILL.md', run: () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }) };
}

for (const kind of ['install', 'sync']) for (const timing of ['before', 'after']) for (const frozen of [false, true]) for (const failureCode of ['EIO', 'EEXIST', 'ENOTSUP', 'EOPNOTSUPP']) {
  test(`${kind}: ${frozen ? 'a frozen ' : ''}${failureCode} ${timing} the exclusive creation keeps the result reviewable`, { timeout: 120000 }, t => {
    const root = fixture(t), { file, run } = newFileOperation(root, kind), target = join(root, file);
    const open = fs.openSync, partial = Buffer.from('partial write\n');
    const injected = Object.assign(new Error('synthetic creation failure'), { code: failureCode });
    let observed = false;
    t.mock.method(fs, 'openSync', (path, flags, ...args) => {
      if (!observed && path === target && flags === 'wx') {
        observed = true;
        if (timing === 'after') {
          const fd = open(path, flags, ...args);
          try { fs.writeFileSync(fd, partial); } finally { fs.closeSync(fd); }
        }
        throw frozen ? Object.freeze(injected) : injected;
      }
      return open(path, flags, ...args);
    });
    syncBuiltinESMExports();
    let error; try { run(); } catch (failure) { error = failure; }
    assert.ok(observed);
    assert.equal(error?.code, failureCode);
    assert.ok(includesCause(error, injected));
    assert.equal(fs.existsSync(target), timing === 'after');
    if (timing === 'after') assert.deepEqual(fs.readFileSync(target), partial);
    assert.ok(collectErrorDiagnostics(error).preservedPaths.some(path => path === file || path === target));
  });
}

for (const kind of ['install', 'sync']) for (const frozen of [false, true]) {
  test(`${kind}: a real${frozen ? ' frozen' : ''} EEXIST keeps the human file at the destination`, { timeout: 120000 }, t => {
    const root = fixture(t), { file, run } = newFileOperation(root, kind), target = join(root, file);
    const open = fs.openSync, bytes = Buffer.from('Human destination.\n');
    let identity, collision;
    t.mock.method(fs, 'openSync', (path, flags, ...args) => {
      if (!identity && path === target && flags === 'wx') {
        const fd = open(path, flags, 0o600);
        try { fs.writeFileSync(fd, bytes); identity = fs.fstatSync(fd, { bigint: true }); } finally { fs.closeSync(fd); }
        try { return open(path, flags, ...args); } catch (error) { collision = error; throw frozen ? Object.freeze(error) : error; }
      }
      return open(path, flags, ...args);
    });
    syncBuiltinESMExports();
    let failure; try { run(); } catch (error) { failure = error; }
    assert.equal(collision?.code, 'EEXIST'); assert.equal(failure?.code, 'EEXIST');
    assert.ok(includesCause(failure, collision));
    assert.deepEqual(fs.readFileSync(target), bytes);
    const after = fs.statSync(target, { bigint: true });
    assert.equal(after.ino, identity.ino); assert.equal(after.dev, identity.dev); assert.equal(after.mode, identity.mode);
    assert.ok(collectErrorDiagnostics(failure).preservedPaths.some(path => path === target || path === file));
  });
}

function updatedFileOperation(root, kind) {
  if (kind === 'install') {
    put(root, 'AGENTS.md', '# Team\n');
    const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
    return { target: join(root, 'AGENTS.md'), run: () => applyPlan(plan) };
  }
  const { file, run } = newFileOperation(root, kind);
  run();
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Updated.\n---\n\n# Demo\n');
  return { target: join(root, file), run };
}

function observeReplacement(t, target, callback) {
  if (process.platform === 'win32') {
    const original = childProcess.spawnSync;
    t.mock.method(childProcess, 'spawnSync', (program, args, options) => {
      const replace = () => original(program, args, options);
      return options?.env?.AGENTDEVKIT_DESTINATION === target
        ? callback(options.env.AGENTDEVKIT_REPLACEMENT, target, replace) : replace();
    });
  } else {
    const original = fs.renameSync;
    t.mock.method(fs, 'renameSync', (from, to) => {
      const replace = () => original(from, to);
      return to === target ? callback(from, to, replace) : replace();
    });
  }
}

for (const kind of ['install', 'sync']) for (const timing of ['before', 'after']) for (const frozen of [false, true]) {
  test(`${kind}: a${frozen ? ' frozen' : ''} error ${timing} the replacement keeps the temporary file`, { timeout: 120000 }, t => {
    const root = fixture(t), { target, run: operation } = updatedFileOperation(root, kind);
    const bytes = Buffer.from('Human temporary file at rename.\n'); let temporary, human, injectedError;
    observeReplacement(t, target, (from, to, replace) => {
      if (!temporary && to === target) {
        temporary = from;
        if (timing === 'after') replace(); else fs.unlinkSync(from);
        fs.writeFileSync(from, bytes, { flag: 'wx', mode: 0o600 });
        const s = fs.statSync(from, { bigint: true }); human = { dev: s.dev, ino: s.ino, mode: s.mode & 0o777n };
        injectedError = Object.assign(new Error('synthetic rename failure'), { code: 'EIO' });
        throw frozen ? Object.freeze(injectedError) : injectedError;
      }
      return replace();
    });
    syncBuiltinESMExports();
    let error; try { operation(); } catch (failure) { error = failure; }
    assert.ok(temporary && human, 'the fixture must replace the temporary file during the rename');
    assert.equal(error?.code, 'EIO'); assert.ok(fs.existsSync(temporary));
    assert.ok(includesCause(error, injectedError), 'the original error must stay reachable');
    assert.deepEqual(fs.readFileSync(temporary), bytes);
    const s = fs.statSync(temporary, { bigint: true });
    assert.deepEqual({ dev: s.dev, ino: s.ino, mode: s.mode & 0o777n }, human);
    assert.ok(collectErrorDiagnostics(error).preservedPaths.includes(temporary));
  });
}

for (const kind of ['install', 'sync']) for (const scenario of ['collision', 'partial-failure', 'frozen-failure']) {
  test(`${kind}: a temporary creation ${scenario} keeps the path with an uncertain result`, { timeout: 120000 }, t => {
    const root = fixture(t), { target: destination, run: operation } = updatedFileOperation(root, kind);
    const original = fs.writeFileSync, bytes = Buffer.from('Existing content or partial write.\n');
    const expected = path => typeof path === 'string' && (kind === 'install'
      ? path.includes(`${sep}stage${sep}${relative(root, destination)}.agentdevkit-`) : syncTemporaryFor(path, destination, root));
    let target, identity;
    t.mock.method(fs, 'writeFileSync', (path, data, options) => {
      if (!target && expected(path)) {
        target = path;
        original(path, bytes, { flag: 'wx', mode: 0o600 });
        const item = fs.statSync(path, { bigint: true });
        identity = { dev: item.dev, ino: item.ino };
        if (scenario !== 'collision') {
          const failure = Object.assign(new Error('synthetic failure after creation'), { code: 'EIO' });
          throw scenario === 'frozen-failure' ? Object.freeze(failure) : failure;
        }
      }
      return original(path, data, options);
    });
    syncBuiltinESMExports();
    let failure;
    try { operation(); } catch (error) { failure = error; }
    assert.ok(target && identity, 'the fixture must intercept the exclusive creation');
    assert.equal(failure?.code, scenario === 'collision' ? 'EEXIST' : 'EIO');
    assert.ok(fs.existsSync(target), 'cleanup removed the path with an uncertain result');
    const current = fs.statSync(target, { bigint: true });
    assert.deepEqual(fs.readFileSync(target), bytes);
    assert.equal(current.dev, identity.dev);
    assert.equal(current.ino, identity.ino);
    assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(target), 'the diagnostic must name the preserved path');
  });
}

function planningStage(path) {
  if (typeof path !== 'string' || !isAbsolute(path)) return null;
  const base = fs.realpathSync(tmpdir());
  const [name] = relative(base, path).split(sep);
  return /^agentdevkit-[a-zA-Z0-9-]+$/.test(name) ? join(base, name) : null;
}

for (const code of ['EEXIST', 'EIO']) for (const frozen of [false, true]) {
  test(`private sync keeps the stage, partial bytes, and the ${frozen ? 'frozen ' : ''}${code} cause`, { timeout: 120000 }, t => {
    const root = fixture(t), bytes = Buffer.from('Partial result in the stage.\n');
    put(root, '.gitignore', '# human rule\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '--', '.gitignore']).status, 0);
    const index = fs.readFileSync(join(root, '.git/index')), ignore = fs.readFileSync(join(root, '.gitignore'));
    const open = fs.openSync;
    let stage, selected, primary, identity;
    t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); if (stage) fs.rmSync(stage, { recursive: true, force: true }); });
    t.mock.method(fs, 'openSync', (path, flags, ...args) => {
      if (!selected && flags === 'wx' && planningStage(path) && /SKILL\.md$/.test(path)) {
        stage = planningStage(path); selected = path;
        const fd = open(path, flags, ...args);
        try { fs.writeFileSync(fd, bytes); identity = fs.fstatSync(fd, { bigint: true }); } finally { fs.closeSync(fd); }
        primary = Object.assign(new Error('Creation failure inside the stage.'), { code });
        throw frozen ? Object.freeze(primary) : primary;
      }
      return open(path, flags, ...args);
    });
    syncBuiltinESMExports();
    let failure;
    try { planInstallation({ target: root, mode: 'init', clients: ['codex'] }); } catch (error) { failure = error; }
    assert.ok(stage && selected, 'the fixture must reach the private sync');
    assert.equal(failure?.code, code); assert.ok(includesCause(failure, primary));
    assert.deepEqual(fs.readFileSync(selected), bytes);
    assert.equal(fs.statSync(selected, { bigint: true }).ino, identity.ino);
    const paths = collectErrorDiagnostics(failure).preservedPaths;
    assert.ok(paths.includes(stage)); assert.ok(paths.includes(selected)); assert.ok(paths.every(isAbsolute));
    assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
    assert.deepEqual(fs.readFileSync(join(root, '.gitignore')), ignore);
  });
}

test("truncated diagnosis in sync preserves stage even without path list", { timeout: 120000 }, t => {
  const root = fixture(t), originalRead = fs.readFileSync;
  let stage, sentinel;
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); if (stage) fs.rmSync(stage, { recursive: true, force: true }); });
  t.mock.method(fs, 'readFileSync', (path, ...args) => {
    if (!sentinel && planningStage(path) && path.endsWith(`${sep}mirrors.conf`)) {
      stage = planningStage(path); sentinel = join(stage, 'sentinel.txt');
      fs.writeFileSync(sentinel, 'preserve\n', { flag: 'wx' });
      throw Object.assign(new Error('incomplete synthetic diagnostic'), { code: 'EIO', diagnosticsTruncated: true });
    }
    return originalRead(path, ...args);
  });
  syncBuiltinESMExports();
  let failure;
  try { planInstallation({ target: root, mode: 'init', clients: ['codex'] }); } catch (error) { failure = error; }
  assert.equal(failure?.code, 'EIO'); assert.ok(stage && sentinel);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve\n');
  const diagnostics = collectErrorDiagnostics(failure);
  assert.equal(diagnostics.truncated, true); assert.ok(diagnostics.preservedPaths.includes(stage));
});

for (const scenario of ['no-file', 'collision', 'partial']) test(`sync does not restore the destination after a pre-publication failure: ${scenario}`, { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  const skill = '.pbai4devs/skills/demo/SKILL.md';
  put(root, skill, '---\nname: demo\ndescription: First description.\n---\n\n# Demo\n');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  put(root, skill, '---\nname: demo\ndescription: Changed description.\n---\n\n# Demo\n');
  const target = join(root, '.claude/skills/demo/SKILL.md'), before = fs.readFileSync(target);
  const previous = fs.statSync(target, { bigint: true }), originalWrite = fs.writeFileSync, originalRemove = fs.rmSync;
  const human = Buffer.from('Human replacement before removal.\n');
  let temporary, attemptedRemoval = false, injected;
  t.mock.method(fs, 'writeFileSync', (path, content, options) => {
    if (!temporary && typeof path === 'string' && syncTemporaryFor(path, target, root)) {
      temporary = path;
      if (scenario !== 'no-file') originalWrite(path, 'uncertain temporary file\n', { flag: 'wx' });
      if (scenario === 'collision') return originalWrite(path, content, options);
      throw Object.assign(new Error('failure before publishing'), { code: scenario === 'partial' ? 'EIO' : 'EACCES' });
    }
    return originalWrite(path, content, options);
  });
  t.mock.method(fs, 'rmSync', (path, ...args) => {
    if (temporary && path === target && !attemptedRemoval) {
      attemptedRemoval = true;
      fs.unlinkSync(target); originalWrite(target, human, { flag: 'wx' });
      const info = fs.statSync(target, { bigint: true });
      injected = { dev: info.dev, ino: info.ino };
    }
    return originalRemove(path, ...args);
  });
  syncBuiltinESMExports();
  let failure;
  try { synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); } catch (error) { failure = error; }
  assert.equal(failure?.code, scenario === 'collision' ? 'EEXIST' : scenario === 'partial' ? 'EIO' : 'EACCES');
  assert.ok(temporary, 'the fixture must fail before publication');
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(temporary));
  if (scenario !== 'no-file') assert.equal(fs.readFileSync(temporary, 'utf8'), 'uncertain temporary file\n');
  if (injected) {
    assert.ok(fs.existsSync(target), 'the restore removed a human replacement');
    const current = fs.statSync(target, { bigint: true });
    assert.deepEqual(fs.readFileSync(target), human);
    assert.equal(current.dev, injected.dev); assert.equal(current.ino, injected.ino);
  } else {
    assert.equal(attemptedRemoval, false, 'an unchanged destination must not be restored');
    const current = fs.statSync(target, { bigint: true });
    assert.deepEqual(fs.readFileSync(target), before);
    assert.equal(current.dev, previous.dev); assert.equal(current.ino, previous.ino);
  }
});

for (const variant of ['equal', 'different', 'planned']) test(`sync keeps a replacement with ${variant} bytes during a pre-publication failure`, { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  const skill = '.pbai4devs/skills/demo/SKILL.md';
  put(root, skill, '---\nname: demo\ndescription: First description.\n---\n\n# Demo\n');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  put(root, skill, '---\nname: demo\ndescription: Changed description.\n---\n\n# Demo\n');
  const target = join(root, '.claude/skills/demo/SKILL.md'), before = fs.readFileSync(target);
  const mode = fs.statSync(target).mode & 0o777, originalWrite = fs.writeFileSync, originalRemove = fs.rmSync;
  let bytes = variant === 'equal' ? before : Buffer.from('Another human edit.\n');
  let replacement, removed = false;
  t.mock.method(fs, 'writeFileSync', (path, content, options) => {
    if (!replacement && typeof path === 'string' && syncTemporaryFor(path, target, root)) {
      if (variant === 'planned') bytes = Buffer.from(content);
      fs.unlinkSync(target); originalWrite(target, bytes, { flag: 'wx', mode }); fs.chmodSync(target, mode);
      const item = fs.statSync(target, { bigint: true });
      replacement = { dev: item.dev, ino: item.ino, mode: item.mode & 0o777n };
      throw Object.assign(new Error('failure before publishing'), { code: 'EACCES' });
    }
    return originalWrite(path, content, options);
  });
  t.mock.method(fs, 'rmSync', (path, ...args) => { if (path === target) removed = true; return originalRemove(path, ...args); });
  syncBuiltinESMExports();
  let failure;
  try { synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); } catch (error) { failure = error; }
  assert.match(failure?.message || '', /failure before publishing/);
  assert.ok(replacement, 'the fixture must replace the destination before it returns an error');
  assert.equal(removed, false, 'a replaced destination must not be removed');
  if (variant !== 'equal') assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes('.claude/skills/demo/SKILL.md'));
  assert.ok(fs.existsSync(target));
  const item = fs.statSync(target, { bigint: true });
  assert.deepEqual(fs.readFileSync(target), bytes);
  assert.equal(item.dev, replacement.dev); assert.equal(item.ino, replacement.ino); assert.equal(item.mode & 0o777n, replacement.mode);
});

// Windows writes through the original file handle. Its staged file has
// no POSIX chmod step.
const syncMetadataChecks = process.platform === 'win32' ? ['lstat'] : ['chmod', 'lstat'];
for (const point of syncMetadataChecks) for (const replacement of ['unchanged', 'planned']) {
  test(`sync keeps the ${replacement} destination when ${point} on the temporary file fails before publication`, { timeout: 120000 }, t => {
    const root = fixture(t);
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
    for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
      put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
    }
    const skill = '.pbai4devs/skills/demo/SKILL.md';
    put(root, skill, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
    synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
    put(root, skill, '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
    const target = join(root, '.claude/skills/demo/SKILL.md'), before = fs.readFileSync(target);
    const originalWrite = fs.writeFileSync, originalChmod = fs.chmodSync, originalLstat = fs.lstatSync, originalRemove = fs.rmSync;
    const beforeStat = fs.statSync(target, { bigint: true }), mode = Number(beforeStat.mode & 0o777n);
    let temporary, planned, expected = { bytes: before, dev: beforeStat.dev, ino: beforeStat.ino }, failed = false, removed = false;
    t.mock.method(fs, 'writeFileSync', (path, content, options) => {
      if (!temporary && typeof path === 'string' && syncTemporaryFor(path, target, root)) { temporary = path; planned = Buffer.from(content); }
      return originalWrite(path, content, options);
    });
    const fail = path => {
      if (path !== temporary || failed) return;
      failed = true;
      if (replacement === 'planned') {
        fs.unlinkSync(target); originalWrite(target, planned, { flag: 'wx', mode }); originalChmod(target, mode);
        const item = fs.statSync(target, { bigint: true }); expected = { bytes: planned, dev: item.dev, ino: item.ino };
      }
      throw Object.assign(new Error(`${point} failure before publishing`), { code: 'EACCES' });
    };
    t.mock.method(fs, 'chmodSync', (path, ...args) => { if (point === 'chmod') fail(path); return originalChmod(path, ...args); });
    t.mock.method(fs, 'lstatSync', (path, ...args) => { if (point === 'lstat') fail(path); return originalLstat(path, ...args); });
    t.mock.method(fs, 'rmSync', (path, ...args) => { if (path === target) removed = true; return originalRemove(path, ...args); });
    syncBuiltinESMExports();
    let error;
    try { synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); } catch (failure) { error = failure; }
    assert.ok(temporary && failed, 'the fixture must fail before publishing');
    assert.equal(error?.code, 'EACCES');
    assert.equal(removed, false, 'rollback must not remove the destination');
    const item = fs.statSync(target, { bigint: true });
    assert.deepEqual(fs.readFileSync(target), expected.bytes);
    assert.equal(item.dev, expected.dev); assert.equal(item.ino, expected.ino);
    if (replacement === 'planned') assert.ok(collectErrorDiagnostics(error).preservedPaths.includes('.claude/skills/demo/SKILL.md'));
  });
}

for (const point of syncMetadataChecks) for (const errorKind of ['normal', 'frozen']) test(`sync keeps a replaced temporary file when ${point} fails with a ${errorKind} error before publication`, { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  const skill = '.pbai4devs/skills/demo/SKILL.md';
  put(root, skill, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  put(root, skill, '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
  const target = join(root, '.claude/skills/demo/SKILL.md'), before = fs.readFileSync(target);
  const originalWrite = fs.writeFileSync, originalChmod = fs.chmodSync, originalLstat = fs.lstatSync;
  const bytes = Buffer.from('Human file under the temporary name.\n');
  let temporary, human, failed = false;
  t.mock.method(fs, 'writeFileSync', (path, content, options) => {
    if (!temporary && typeof path === 'string' && syncTemporaryFor(path, target, root)) temporary = path;
    return originalWrite(path, content, options);
  });
  const fail = path => {
    if (path !== temporary || failed) return;
    failed = true; fs.unlinkSync(path); originalWrite(path, bytes, { flag: 'wx', mode: 0o600 });
    const item = fs.statSync(path, { bigint: true }); human = { dev: item.dev, ino: item.ino };
    const failure = Object.assign(new Error(`${point} failure before publishing`), { code: 'EACCES' });
    throw errorKind === 'frozen' ? Object.freeze(failure) : failure;
  };
  t.mock.method(fs, 'chmodSync', (path, ...args) => { if (point === 'chmod') fail(path); return originalChmod(path, ...args); });
  t.mock.method(fs, 'lstatSync', (path, ...args) => { if (point === 'lstat') fail(path); return originalLstat(path, ...args); });
  syncBuiltinESMExports();
  let error;
  try { synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); } catch (failure) { error = failure; }
  assert.ok(temporary && human && failed, 'the fixture must replace the temporary file before the failure');
  assert.equal(error?.code, 'EACCES');
  assert.ok(fs.existsSync(temporary), 'a replaced temporary file must be preserved');
  const item = fs.statSync(temporary, { bigint: true });
  assert.deepEqual(fs.readFileSync(temporary), bytes);
  assert.equal(item.dev, human.dev); assert.equal(item.ino, human.ino);
  assert.ok(collectErrorDiagnostics(error).preservedPaths.includes(temporary));
  assert.deepEqual(fs.readFileSync(target), before);
});

for (const point of ['chmod', process.platform === 'win32' ? 'native replacement' : 'lstat']) for (const errorKind of ['normal', 'frozen']) test(`the installer keeps a replaced temporary file when ${point} fails with a ${errorKind} error before publication`, { timeout: 120000 }, t => {
  const root = fixture(t), target = join(root, 'AGENTS.md');
  put(root, 'AGENTS.md', '# Human instructions\n');
  const before = fs.readFileSync(target), plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  assert.ok(plan.changes.some(change => change.path === 'AGENTS.md' && change.action === 'update'));
  const originalWrite = fs.writeFileSync, originalChmod = fs.chmodSync, originalLstat = fs.lstatSync;
  const bytes = Buffer.from('Human file under the temporary name.\n');
  let temporary, human, failed = false;
  t.mock.method(fs, 'writeFileSync', (path, content, options) => {
    if (!temporary && typeof path === 'string' && path.includes(`${sep}stage${sep}${relative(root, target)}.agentdevkit-`)) temporary = path;
    return originalWrite(path, content, options);
  });
  const fail = path => {
    if (path !== temporary || failed) return;
    failed = true; fs.unlinkSync(path); originalWrite(path, bytes, { flag: 'wx', mode: 0o600 });
    const item = fs.statSync(path, { bigint: true }); human = { dev: item.dev, ino: item.ino };
    const failure = Object.assign(new Error(`${point} failure before publishing`), { code: 'EACCES' });
    throw errorKind === 'frozen' ? Object.freeze(failure) : failure;
  };
  t.mock.method(fs, 'chmodSync', (path, ...args) => { if (point === 'chmod') fail(path); return originalChmod(path, ...args); });
  t.mock.method(fs, 'lstatSync', (path, ...args) => { if (point === 'lstat') fail(path); return originalLstat(path, ...args); });
  if (point === 'native replacement') observeReplacement(t, target, (source, destination, publish) => { fail(source); return publish(); });
  syncBuiltinESMExports();
  let error;
  try { applyPlan(plan); } catch (failure) { error = failure; }
  assert.ok(temporary && human && failed, 'the fixture must replace the temporary file before the failure');
  assert.equal(error?.code, 'EACCES');
  assert.ok(fs.existsSync(temporary), 'a replaced temporary file must be preserved');
  const item = fs.statSync(temporary, { bigint: true });
  assert.deepEqual(fs.readFileSync(temporary), bytes);
  assert.equal(item.dev, human.dev); assert.equal(item.ino, human.ino);
  assert.ok(collectErrorDiagnostics(error).preservedPaths.includes(temporary));
  assert.deepEqual(fs.readFileSync(target), before);
});

for (const failingRead of [1, 2]) test(`sync keeps the original error when read ${failingRead} after the failure would also fail`, { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  const skill = '.pbai4devs/skills/demo/SKILL.md';
  put(root, skill, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  put(root, skill, '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
  const target = join(root, '.claude/skills/demo/SKILL.md'), originalWrite = fs.writeFileSync, originalRead = fs.readFileSync;
  const primary = Object.assign(new Error('initial temporary file failure'), { code: 'EACCES' });
  let temporary, reads = 0;
  t.mock.method(fs, 'writeFileSync', (path, content, options) => {
    if (!temporary && typeof path === 'string' && syncTemporaryFor(path, target, root)) { temporary = path; throw primary; }
    return originalWrite(path, content, options);
  });
  t.mock.method(fs, 'readFileSync', (path, ...args) => {
    if (temporary && path === target && ++reads === failingRead) throw Object.assign(new Error('secondary read failure'), { code: 'EIO' });
    return originalRead(path, ...args);
  });
  syncBuiltinESMExports();
  let failure;
  try { synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); } catch (error) { failure = error; }
  assert.ok(temporary, 'the fixture must reach the initial failure');
  assert.equal(failure?.code, 'EACCES');
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes(temporary));
  assert.equal(reads, 0, 'no public read after the failure');
  assert.ok(includesCause(failure, primary));
  assert.equal(failure.recovery.status, 'pending');
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes('.claude/skills/demo/SKILL.md'));
});

for (const variant of ['equal', 'different']) test(`sync keeps the record of an earlier publication replaced with ${variant} bytes`, { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  const oldSkill = '.pbai4devs/skills/zeta/SKILL.md', newSkill = '.pbai4devs/skills/alfa/SKILL.md';
  put(root, oldSkill, '---\nname: zeta\ndescription: Old.\n---\n\n# Zeta\n');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  put(root, oldSkill, '---\nname: zeta\ndescription: Changed.\n---\n\n# Zeta\n');
  put(root, newSkill, '---\nname: alfa\ndescription: New.\n---\n\n# Alfa\n');
  const first = join(root, '.claude/skills/alfa/SKILL.md'), second = join(root, '.claude/skills/zeta/SKILL.md');
  const originalWrite = fs.writeFileSync;
  let published = false, replacement, failed = false;
  t.mock.method(fs, 'writeFileSync', (path, content, options) => {
    if (!failed && syncTemporaryFor(path, second, root)) {
      published = fs.existsSync(first); failed = true; assert.equal(published, true, 'the first publication must come before the failure');
      const current = fs.readFileSync(first), mode = fs.statSync(first).mode & 0o777;
      const bytes = variant === 'equal' ? current : Buffer.from('Another human edit.\n');
      fs.unlinkSync(first); originalWrite(first, bytes, { flag: 'wx', mode }); fs.chmodSync(first, mode);
      const item = fs.statSync(first, { bigint: true });
      replacement = { bytes, dev: item.dev, ino: item.ino, mode: item.mode & 0o777n };
      throw Object.assign(new Error('failure before the second publication'), { code: 'EACCES' });
    }
    return originalWrite(path, content, options);
  });
  syncBuiltinESMExports();
  let failure;
  try { synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); } catch (error) { failure = error; }
  assert.ok(published && failed && replacement, 'the fixture must run both events');
  assert.equal(failure?.code, 'EACCES');
  assert.ok(fs.existsSync(first), 'a human edit to an earlier publication must be preserved');
  const item = fs.statSync(first, { bigint: true });
  assert.deepEqual(fs.readFileSync(first), replacement.bytes);
  assert.equal(item.dev, replacement.dev); assert.equal(item.ino, replacement.ino); assert.equal(item.mode & 0o777n, replacement.mode);
  assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes('.claude/skills/alfa/SKILL.md'));
});

function put(root, path, bytes) {
  const file = join(root, path);
  fs.mkdirSync(dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}

for (const action of ['update', 'remove']) for (const force of [false, true]) {
  test(`sync keeps a human hardlink on ${action} of a managed reference (force=${force})`, { timeout: 120000 }, t => {
    const root = fixture(t), skill = '.pbai4devs/skills/demo/SKILL.md';
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
    for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
      put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
    }
    put(root, '.gitignore', '# human\n'); put(root, 'staged.txt', 'original\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'staged.txt']).status, 0);
    fs.appendFileSync(join(root, 'staged.txt'), 'human change\n');
    put(root, skill, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
    const options = { root, force, localIgnores: false, generateEntrypoints: false, output() {} };
    synchronize(options);
    const target = join(root, '.claude/skills/demo/SKILL.md'), human = join(root, 'human.md');
    try { fs.linkSync(target, human); }
    catch (error) {
      if (['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code) || process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip(`Hardlink unavailable (${error.code}).`); return; }
      throw error;
    }
    const original = fs.readFileSync(target), before = fs.statSync(target, { bigint: true });
    assert.ok(before.nlink >= 2n, 'the fixture must keep two names for the same inode');
    const protectedFiles = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'staged.txt'];
    const snapshots = new Map(protectedFiles.map(path => [path, fs.readFileSync(join(root, path))]));
    if (action === 'update') put(root, skill, '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
    else fs.rmSync(join(root, skill));
    assert.throws(() => synchronize(options), error => error.code === 'E_PROTECTED_METADATA' && error.path === '.claude/skills/demo/SKILL.md');
    const after = fs.statSync(target, { bigint: true }), humanAfter = fs.statSync(human, { bigint: true });
    assert.deepEqual(fs.readFileSync(target), original); assert.deepEqual(fs.readFileSync(human), original);
    assert.equal(after.ino, before.ino); assert.equal(humanAfter.ino, before.ino); assert.equal(after.dev, before.dev); assert.equal(humanAfter.dev, before.dev);
    for (const [path, contents] of snapshots) assert.deepEqual(fs.readFileSync(join(root, path)), contents);
  });
}

test("unaltered sync conserves reference with human hardlink", { timeout: 120000 }, t => {
  const root = fixture(t);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  put(root, '.pbai4devs/skills/demo/SKILL.md', '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  synchronize(options);
  const target = join(root, '.claude/skills/demo/SKILL.md'), human = join(root, 'human.md');
  try { fs.linkSync(target, human); }
  catch (error) {
    if (['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code) || process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip(`Hardlink unavailable (${error.code}).`); return; }
    throw error;
  }
  const before = fs.statSync(target, { bigint: true }), contents = fs.readFileSync(target);
  assert.equal(synchronize(options).exitCode, 0);
  const after = fs.statSync(target, { bigint: true }), humanAfter = fs.statSync(human, { bigint: true });
  assert.equal(after.ino, before.ino); assert.equal(humanAfter.ino, before.ino);
  assert.equal(after.dev, before.dev); assert.equal(humanAfter.dev, before.dev);
  assert.deepEqual(fs.readFileSync(target), contents); assert.deepEqual(fs.readFileSync(human), contents);
});

test("sync refuses hardlink created after initial verification and before publication", { timeout: 120000 }, t => {
  const root = fixture(t), skill = '.pbai4devs/skills/demo/SKILL.md';
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  put(root, '.gitignore', '# human\n'); put(root, 'staged.txt', 'staged\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'staged.txt']).status, 0);
  fs.appendFileSync(join(root, 'staged.txt'), 'unstaged\n');
  put(root, skill, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  synchronize(options);
  const target = join(root, '.claude/skills/demo/SKILL.md'), human = join(root, 'human.md');
  try { fs.linkSync(target, human); fs.unlinkSync(human); }
  catch (error) {
    if (['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code) || process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip(`Hardlink unavailable (${error.code}).`); return; }
    throw error;
  }
  const original = fs.readFileSync(target), identity = fs.statSync(target, { bigint: true });
  const index = fs.readFileSync(join(root, '.git/index')), staged = fs.readFileSync(join(root, 'staged.txt'));
  put(root, skill, '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
  const write = fs.writeFileSync; let injected = false;
  t.mock.method(fs, 'writeFileSync', (path, ...args) => {
    const result = write(path, ...args);
    if (!injected && typeof path === 'string' && syncTemporaryFor(path, target, root)) {
      fs.linkSync(target, human); injected = true;
    }
    return result;
  });
  syncBuiltinESMExports();
  let error; try { synchronize(options); } catch (failure) { error = failure; }
  t.mock.restoreAll(); syncBuiltinESMExports();
  assert.ok(injected, 'the fixture must create the hardlink after the initial check');
  assert.equal(error?.code, 'E_PROTECTED_METADATA'); assert.equal(error?.path, '.claude/skills/demo/SKILL.md');
  assert.deepEqual(fs.readFileSync(target), original); assert.deepEqual(fs.readFileSync(human), original);
  assert.equal(fs.statSync(target, { bigint: true }).ino, identity.ino);
  assert.equal(fs.statSync(human, { bigint: true }).ino, identity.ino);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, 'staged.txt')), staged);
});

test("sync refuses hardlink created after initial check and before removal", { timeout: 120000 }, t => {
  const root = fixture(t), skill = '.pbai4devs/skills/demo/SKILL.md';
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  put(root, '.gitignore', '# human\n'); put(root, 'staged.txt', 'staged\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'staged.txt']).status, 0);
  put(root, skill, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  synchronize(options);
  const target = join(root, '.claude/skills/demo/SKILL.md'), human = join(root, 'human.md');
  try { fs.linkSync(target, human); fs.unlinkSync(human); }
  catch (error) {
    if (['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code) || process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip(`Hardlink unavailable (${error.code}).`); return; }
    throw error;
  }
  const original = fs.readFileSync(target), identity = fs.statSync(target, { bigint: true });
  const index = fs.readFileSync(join(root, '.git/index')); fs.rmSync(join(root, skill));
  const lstat = fs.lstatSync; let injected = false;
  t.mock.method(fs, 'lstatSync', (path, ...args) => {
    if (!injected && path === target && new Error().stack.includes('mutate')) { fs.linkSync(target, human); injected = true; }
    return lstat(path, ...args);
  });
  syncBuiltinESMExports();
  let error; try { synchronize(options); } catch (failure) { error = failure; }
  t.mock.restoreAll(); syncBuiltinESMExports();
  assert.ok(injected, 'the fixture must create the hardlink after the initial check');
  assert.equal(error?.code, 'E_PROTECTED_METADATA'); assert.equal(error?.path, '.claude/skills/demo/SKILL.md');
  assert.deepEqual(fs.readFileSync(target), original); assert.deepEqual(fs.readFileSync(human), original);
  assert.equal(fs.statSync(target, { bigint: true }).ino, identity.ino);
  assert.equal(fs.statSync(human, { bigint: true }).ino, identity.ino);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
});

for (const action of ['update', 'remove']) {
  test(`the installer keeps a human hardlink on ${action}`, { timeout: 120000 }, t => {
    const root = fixture(t), target = join(root, 'managed.txt'), human = join(root, 'human.txt');
    put(root, '.gitignore', '# human\n'); put(root, 'staged.txt', 'staged\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'staged.txt']).status, 0);
    fs.appendFileSync(join(root, 'staged.txt'), 'unstaged\n');
    fs.writeFileSync(target, 'original\n');
    try { fs.linkSync(target, human); }
    catch (error) {
      if (['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code) || process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip(`Hardlink unavailable (${error.code}).`); return; }
      throw error;
    }
    const before = fs.readFileSync(target), info = fs.statSync(target, { bigint: true });
    assert.ok(info.nlink >= 2n);
    const paths = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'staged.txt'];
    const snapshots = new Map(paths.map(path => [path, fs.readFileSync(join(root, path))]));
    const plan = { target: root, canApply: true, language: 'en', changes: [{ path: 'managed.txt', action, content: action === 'remove' ? null : Buffer.from('new\n'), beforeHash: createHash('sha256').update(before).digest('hex') }], localIgnore: { edits: [] }, retiredRoots: [] };
    assert.throws(() => applyPlan(plan), error => error.code === 'E_PROTECTED_METADATA' && error.path === 'managed.txt');
    const after = fs.statSync(target, { bigint: true }), other = fs.statSync(human, { bigint: true });
    assert.equal(after.ino, info.ino); assert.equal(other.ino, info.ino);
    assert.equal(after.dev, info.dev); assert.equal(other.dev, info.dev);
    assert.deepEqual(fs.readFileSync(target), before); assert.deepEqual(fs.readFileSync(human), before);
    for (const [path, contents] of snapshots) assert.deepEqual(fs.readFileSync(join(root, path)), contents);
  });
}

test("installer refuses hardlink created after initial verification and before publication", { timeout: 120000 }, t => {
  const root = fixture(t), target = join(root, 'managed.txt'), human = join(root, 'human.txt');
  put(root, '.gitignore', '# human\n'); put(root, 'staged.txt', 'staged\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'staged.txt']).status, 0);
  fs.appendFileSync(join(root, 'staged.txt'), 'unstaged\n'); fs.writeFileSync(target, 'original\n');
  try { fs.linkSync(target, human); fs.unlinkSync(human); }
  catch (error) {
    if (['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(error.code) || process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip(`Hardlink unavailable (${error.code}).`); return; }
    throw error;
  }
  const before = fs.readFileSync(target), identity = fs.statSync(target, { bigint: true });
  const index = fs.readFileSync(join(root, '.git/index')), staged = fs.readFileSync(join(root, 'staged.txt'));
  const plan = { target: root, canApply: true, language: 'en', changes: [{ path: 'managed.txt', action: 'update', content: Buffer.from('new\n'), beforeHash: createHash('sha256').update(before).digest('hex') }], localIgnore: { edits: [] }, retiredRoots: [] };
  const write = fs.writeFileSync; let injected = false;
  t.mock.method(fs, 'writeFileSync', (path, ...args) => {
    const result = write(path, ...args);
    if (!injected && typeof path === 'string' && path.includes(`${sep}stage${sep}${relative(root, target)}.agentdevkit-`)) { fs.linkSync(target, human); injected = true; }
    return result;
  });
  syncBuiltinESMExports();
  let error; try { applyPlan(plan); } catch (failure) { error = failure; }
  t.mock.restoreAll(); syncBuiltinESMExports();
  assert.ok(injected); assert.equal(error?.code, 'E_PROTECTED_METADATA'); assert.equal(error?.path, 'managed.txt');
  assert.deepEqual(fs.readFileSync(target), before); assert.deepEqual(fs.readFileSync(human), before);
  assert.equal(fs.statSync(target, { bigint: true }).ino, identity.ino); assert.equal(fs.statSync(human, { bigint: true }).ino, identity.ino);
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index); assert.deepEqual(fs.readFileSync(join(root, 'staged.txt')), staged);
});

for (const kind of ['install', 'sync']) for (const scenario of ['recreated', 'same-inode']) {
  test(`${kind}: cleanup does not remove the ${scenario} name after an update rename`, { timeout: 120000, skip: scenario === 'same-inode' && process.platform === 'win32' ? 'This variant simulates inode preservation through the POSIX publication.' : false }, t => {
    const root = fixture(t);
    let target, operation;
    if (kind === 'install') {
      target = join(root, 'AGENTS.md');
      put(root, 'AGENTS.md', '# Human instructions\n');
      const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
      assert.ok(plan.changes.some(change => change.path === 'AGENTS.md' && change.action === 'update'));
      operation = () => applyPlan(plan);
    } else {
      put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
      for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
        put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
      }
      const skill = '.pbai4devs/skills/demo/SKILL.md';
      put(root, skill, '---\nname: demo\ndescription: First description.\n---\n\n# Demo\n');
      synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
      put(root, skill, '---\nname: demo\ndescription: Changed description.\n---\n\n# Demo\n');
      target = join(root, '.claude/skills/demo/SKILL.md');
      operation = () => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
    }
    const bytes = Buffer.from('Human file created after the rename.\n');
    let human;
    observeReplacement(t, target, (from, to, publish) => {
      const selected = to === target && !human;
      if (selected && scenario === 'same-inode') { fs.unlinkSync(to); fs.linkSync(from, to); }
      const result = publish();
      if (selected) {
        if (scenario === 'recreated') {
          assert.equal(fs.existsSync(from), false, 'the fixture requires a rename that removes the old name');
          fs.writeFileSync(from, bytes, { flag: 'wx', mode: 0o600 });
        } else assert.equal(fs.existsSync(from), true, 'the fixture requires a rename between hardlinks of the same inode');
        const info = fs.statSync(from, { bigint: true });
        human = { path: from, bytes: fs.readFileSync(from), dev: info.dev, ino: info.ino, mode: info.mode & 0o777n };
      }
      return result;
    });
    syncBuiltinESMExports();
    operation();
    assert.ok(human, 'the fixture must recreate the name after a successful rename');
    assert.ok(fs.existsSync(human.path), 'cleanup removed a file created after the rename');
    const actual = fs.statSync(human.path, { bigint: true });
    assert.deepEqual(fs.readFileSync(human.path), human.bytes);
    assert.equal(actual.dev, human.dev);
    assert.equal(actual.ino, human.ino);
    assert.equal(actual.mode & 0o777n, human.mode);
  });
}

for (const [name, thrown] of [['undefined', undefined], ['null', null], ['false', false], ['zero', 0], ['empty', ''], ['nan', NaN], ['bigint', 0n]]) {
  test(`a valueless failure before publication keeps the temporary file (${name})`, { timeout: 120000 }, t => {
    const root = fixture(t), target = join(root, 'output.txt');
    put(root, '.gitignore', '# human\n'); put(root, 'human.txt', 'staged\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'human.txt']).status, 0);
    fs.appendFileSync(join(root, 'human.txt'), 'unstaged\n');
    const index = fs.readFileSync(join(root, '.git/index'));
    const human = fs.readFileSync(join(root, 'human.txt'));
    const before = Buffer.from('before\n'); put(root, 'output.txt', before);
    const plan = { target: root, canApply: true, language: 'en', changes: [{ path: 'output.txt', action: 'update', content: Buffer.from('new\n'), beforeHash: createHash('sha256').update(before).digest('hex'), beforeMode: fs.statSync(target).mode & 0o777 }], localIgnore: { edits: [] }, retiredRoots: [] };
    const write = fs.writeFileSync, lstat = fs.lstatSync, remove = fs.rmSync;
    let temporary, injected = false, removed = false;
    t.mock.method(fs, 'writeFileSync', (path, ...args) => {
      const result = write(path, ...args);
      if (typeof path === 'string' && path.includes(`${sep}stage${sep}${relative(root, target)}.agentdevkit-`)) temporary = path;
      return result;
    });
    t.mock.method(fs, 'lstatSync', (path, ...args) => {
      if (temporary && !injected && path === target && new Error().stack.includes('assertOriginal')) {
        injected = true; throw thrown;
      }
      return lstat(path, ...args);
    });
    t.mock.method(fs, 'rmSync', (path, ...args) => { if (path === temporary) removed = true; return remove(path, ...args); });
    syncBuiltinESMExports();
    let error;
    try { applyPlan(plan); } catch (failure) { error = failure; }
    t.mock.restoreAll(); syncBuiltinESMExports();
    assert.ok(injected && temporary && fs.existsSync(temporary)); assert.equal(removed, false);
    assert.ok(collectErrorDiagnostics(error).preservedPaths.includes(temporary));
    let current = error, found = false;
    for (let depth = 0; depth < 8 && current && typeof current === 'object'; depth++) {
      if (!Object.hasOwn(current, 'cause')) break;
      current = current.cause;
      if (Object.is(current, thrown)) { found = true; break; }
    }
    assert.equal(found, true); assert.deepEqual(fs.readFileSync(target), before);
    assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
    assert.deepEqual(fs.readFileSync(join(root, 'human.txt')), human);
  });
}

for (const [name, thrown] of [['undefined', undefined], ['null', null], ['false', false], ['zero', 0], ['empty', ''], ['nan', NaN], ['bigint', 0n]]) {
  test(`sync: a valueless failure before publication keeps the temporary file (${name})`, { timeout: 120000 }, t => {
    const root = fixture(t), { run } = updatedFileOperation(root, 'sync');
    put(root, '.gitignore', '# human\n'); put(root, 'human.txt', 'staged\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'human.txt']).status, 0);
    fs.appendFileSync(join(root, 'human.txt'), 'unstaged\n');
    const index = fs.readFileSync(join(root, '.git/index')), human = fs.readFileSync(join(root, 'human.txt'));
    const write = fs.writeFileSync, lstat = fs.lstatSync, remove = fs.rmSync;
    let temporary, injected = false, removed = false;
    t.mock.method(fs, 'writeFileSync', (path, ...args) => {
      const result = write(path, ...args);
      if (!temporary && typeof path === 'string' && /\.sync\.[0-9a-f-]{36}$/i.test(path)) temporary = path;
      return result;
    });
    t.mock.method(fs, 'lstatSync', (path, ...args) => {
      if (temporary && !injected && path === temporary) { injected = true; throw thrown; }
      return lstat(path, ...args);
    });
    t.mock.method(fs, 'rmSync', (path, ...args) => { if (path === temporary) removed = true; return remove(path, ...args); });
    syncBuiltinESMExports();
    let error;
    try { run(); } catch (failure) { error = failure; }
    t.mock.restoreAll(); syncBuiltinESMExports();
    assert.ok(injected && temporary && fs.existsSync(temporary), 'the temporary file must be preserved');
    assert.equal(removed, false);
    assert.ok(collectErrorDiagnostics(error).preservedPaths.includes(temporary));
    let current = error, found = false;
    for (let depth = 0; depth < 8 && current && typeof current === 'object'; depth++) {
      if (!Object.hasOwn(current, 'cause')) break;
      current = current.cause;
      if (Object.is(current, thrown)) { found = true; break; }
    }
    assert.equal(found, true, 'the original cause must be preserved');
    assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
    assert.deepEqual(fs.readFileSync(join(root, 'human.txt')), human);
  });
}
