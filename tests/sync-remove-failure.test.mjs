import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { collectErrorDiagnostics } from '../.pbai4devs/scripts/lib/error-reporting.mjs';

function put(root, path, content) {
  const file = join(root, path);
  fs.mkdirSync(dirname(file), { recursive: true }); fs.writeFileSync(file, content);
}

test("sync preserves a human folder created in place of the reference before removal", { timeout: 120000 }, t => {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'adk-remove-directory-race-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  assert.equal(spawnSync('git', ['init', '-q', '--template=', root]).status, 0);
  put(root, '.gitignore', '# human\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  const source = '.pbai4devs/skills/demo/SKILL.md', target = join(root, '.claude/skills/demo/SKILL.md');
  put(root, source, '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  synchronize(options);
  fs.rmSync(join(root, source));
  const index = fs.readFileSync(join(root, '.git/index'));
  const remove = fs.rmSync;
  let injected = false;
  t.mock.method(fs, 'rmSync', (file, ...args) => {
    if (!injected && file === target) {
      injected = true;
      remove(target, { force: true });
      fs.mkdirSync(target);
      fs.writeFileSync(join(target, 'human.txt'), 'human content\n');
    }
    return remove(file, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => synchronize({ ...options, force: true }));
  assert.equal(injected, true);
  assert.equal(fs.readFileSync(join(target, 'human.txt'), 'utf8'), 'human content\n');
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
});

for (const variant of ['file', 'folder', 'replaced']) test(`pending sync keeps the human edit made after the failure (${variant})`, { timeout: 120000 }, t => {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'adk-rollback-create-race-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  assert.equal(spawnSync('git', ['init', '-q', '--template=', root]).status, 0);
  put(root, '.gitignore', '# human\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  for (const name of ['alpha', 'beta']) put(root, `.pbai4devs/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Original.\n---\n\n# ${name}\n`);
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  synchronize(options);
  for (const name of ['alpha', 'beta']) put(root, `.pbai4devs/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Changed.\n---\n\n# ${name}\n`);
  const alpha = join(root, '.claude/skills/alpha/SKILL.md');
  const index = fs.readFileSync(join(root, '.git/index')), write = fs.writeFileSync;
  let failed = false;
  t.mock.method(fs, 'writeFileSync', (file, data, ...args) => {
    if (!failed && typeof file === 'string' && file.includes(`${sep}stage${sep}`) &&
        typeof data === 'string' && data.includes('/skills/beta/SKILL.md')) {
      failed = true;
      throw Object.assign(new Error('synthetic failure'), { code: 'EIO' });
    }
    return write(file, data, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => synchronize(options), { code: 'EIO' });
  assert.ok(failed);
  t.mock.restoreAll(); syncBuiltinESMExports();
  if (variant !== 'file') fs.renameSync(alpha, `${alpha}.previous`);
  const humanPath = variant === 'folder' ? join(alpha, 'note.txt') : alpha;
  if (variant === 'folder') fs.mkdirSync(alpha, { mode: 0o700 });
  fs.writeFileSync(humanPath, 'human content\n', { flag: variant === 'file' ? 'w' : 'wx', mode: 0o600 });
  const observed = fs.statSync(humanPath, { bigint: true });
  assert.throws(() => synchronize(options), { code: 'E_RECOVERY_PENDING' });
  const after = fs.statSync(humanPath, { bigint: true });
  assert.equal(after.ino, observed.ino); assert.equal(after.dev, observed.dev); assert.equal(after.mode, observed.mode);
  assert.equal(fs.readFileSync(humanPath, 'utf8'), 'human content\n');
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
});

for (const [name, value] of [['undefined', undefined], ['null', null], ['false', false], ['zero', 0], ['empty', ''], ['nan', NaN], ['bigint', 0n], ['EIO', () => Object.assign(new Error('synthetic failure'), { code: 'EIO' })], ['frozen EIO', () => Object.freeze(Object.assign(new Error('synthetic failure'), { code: 'EIO' }))]]) for (const timing of ['before', 'after', 'replaced']) {
  test(`sync reports a ${name} failure ${timing} removing the reference`, { timeout: 120000 }, t => {
    const thrown = typeof value === 'function' ? value() : value;
    const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'adk-remove-failure-')));
    t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
    assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
    put(root, '.gitignore', '# human\n'); put(root, 'human.txt', 'staged\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'human.txt']).status, 0);
    fs.appendFileSync(join(root, 'human.txt'), 'unstaged\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
    for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
      put(root, `.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
    }
    const source = '.pbai4devs/skills/demo/SKILL.md';
    put(root, source, '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
    const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
    synchronize(options);
    const target = join(root, '.claude/skills/demo/SKILL.md'), original = fs.readFileSync(target);
    const identity = fs.statSync(target, { bigint: true });
    const held = timing === 'replaced' && process.platform !== 'win32' ? fs.openSync(target, 'r') : undefined;
    if (held !== undefined) t.after(() => fs.closeSync(held));
    const paths = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'human.txt'];
    const snapshots = new Map(paths.map(path => [path, fs.readFileSync(join(root, path))]));
    fs.rmSync(join(root, source));
    const remove = fs.rmSync; let injected = false, replacement;
    t.mock.method(fs, 'rmSync', (path, ...args) => {
      if (!injected && path === target) {
        injected = true;
        if (timing === 'after') remove(path, ...args);
        if (timing === 'replaced') {
          remove(path, ...args); fs.writeFileSync(path, original, { flag: 'wx', mode: Number(identity.mode & 0o777n) });
          replacement = fs.statSync(path, { bigint: true });
        }
        throw thrown;
      }
      return remove(path, ...args);
    });
    syncBuiltinESMExports();
    let failure, failed = false;
    try { synchronize(options); } catch (error) { failed = true; failure = error; }
    t.mock.restoreAll(); syncBuiltinESMExports();
    assert.ok(injected, 'the fixture must reach the removal');
    assert.equal(failed, true, 'the removal failure must be reported');
    assert.ok(collectErrorDiagnostics(failure).preservedPaths.includes('.claude/skills/demo/SKILL.md'));
    if (timing === 'after') {
      assert.equal(fs.existsSync(target), false, 'recovery does not recreate a completed removal');
      const dir = failure.recovery.backup;
      const manifest = JSON.parse(fs.readFileSync(join(dir, 'manifest.json')));
      const retained = manifest.entries.find(entry => entry.path === '.claude/skills/demo/SKILL.md');
      assert.deepEqual(fs.readFileSync(join(dir, 'blobs', retained.blob)), original);
    } else assert.deepEqual(fs.readFileSync(target), original);
    if (timing === 'before') {
      const actual = fs.statSync(target, { bigint: true });
      assert.equal(actual.ino, identity.ino, 'a failure before removal must keep the inode');
      assert.equal(actual.dev, identity.dev);
    }
    if (timing === 'replaced') {
      const actual = fs.statSync(target, { bigint: true });
      if (held !== undefined && identity.ino && replacement.ino) assert.notEqual(replacement.ino, identity.ino);
      assert.equal(actual.ino, replacement.ino, 'the human replacement must not be recreated');
      assert.equal(actual.dev, replacement.dev);
    }
    for (const [path, bytes] of snapshots) assert.deepEqual(fs.readFileSync(join(root, path)), bytes);
    let current = failure, found = Object.is(failure, thrown);
    for (let depth = 0; depth < 8 && current && typeof current === 'object'; depth++) {
      if (!Object.hasOwn(current, 'cause')) break;
      current = current.cause;
      if (Object.is(current, thrown)) { found = true; break; }
    }
    assert.equal(found, true, 'the original cause must be preserved');
    if (name.endsWith('EIO')) assert.equal(failure.code, 'EIO');
  });
}
