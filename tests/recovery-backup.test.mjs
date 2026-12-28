import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import nodeTest from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareRecoveryBackup, verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
import { inspectRecoveryJournal, reserveRecovery, beginRecovery } from '../.pbai4devs/scripts/lib/recovery-store.mjs';
import { assertPrivateRecoveryPaths, createPrivateRecoveryDirectory } from '../.pbai4devs/scripts/lib/recovery-privacy.mjs';

function test(name, options, run) {
  const skip = process.platform === 'win32' ? 'The legacy backup fixtures use POSIX modes. Private storage on Windows requires a DACL setup.' : false;
  if (typeof options === 'function') return nodeTest(name, { skip }, options);
  return nodeTest(name, { ...options, skip: options.skip || skip }, run);
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const code = expected => error => error?.code === expected;
function fixture(t) {
  const root = fs.mkdtempSync(join(fs.realpathSync(tmpdir()), 'adk-recovery-backup-'));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  return root;
}
function snapshots() {
  return [
    { path: 'new/created', action: 'create', type: 'absent', mode: null },
    { path: 'private/binary', action: 'remove', type: 'file', mode: 0o640, data: Buffer.from([0, 255, 254, 128, 10]) },
    { path: 'private', action: 'retain', type: 'directory', mode: 0o700 },
    { path: 'private/empty', action: 'update', type: 'file', mode: 0o400, data: Buffer.alloc(0) },
  ];
}

test("the backup keeps bytes, absences, directories and modes in the manifest", t => {
  const parent = fixture(t), root = join(parent, 'backup'), publicFile = join(parent, 'human-file');
  fs.mkdirSync(root, { mode: 0o700 }); fs.writeFileSync(publicFile, 'human content');
  const oldMask = process.umask(0o000); let result;
  try { result = prepareRecoveryBackup(root, snapshots()); } finally { process.umask(oldMask); }
  assert.deepEqual(result, verifyRecoveryBackup(root, result.manifest));
  assert.equal(result.entries, 4); assert.equal(result.files, 2);
  const manifestBytes = fs.readFileSync(join(root, 'manifest.json')), manifest = JSON.parse(manifestBytes);
  assert.equal(result.manifest, sha(manifestBytes));
  assert.deepEqual(manifest.entries.map(entry => [entry.path, entry.action, entry.type, entry.mode]), [
    ['new/created', 'create', 'absent', null], ['private', 'retain', 'directory', 0o700],
    ['private/binary', 'remove', 'file', 0o640], ['private/empty', 'update', 'file', 0o400],
  ]);
  const binary = manifest.entries.find(entry => entry.path.endsWith('binary'));
  const empty = manifest.entries.find(entry => entry.path.endsWith('empty'));
  assert.deepEqual(fs.readFileSync(join(root, 'blobs', binary.blob)), Buffer.from([0, 255, 254, 128, 10]));
  assert.deepEqual(fs.readFileSync(join(root, 'blobs', empty.blob)), Buffer.alloc(0));
  for (const path of [join(root, 'manifest.json'), join(root, 'blobs', binary.blob), join(root, 'blobs', empty.blob)]) assert.equal(fs.statSync(path).mode & 0o777, 0o600);
  assert.equal(fs.statSync(join(root, 'blobs')).mode & 0o777, 0o700);
  assert.equal(fs.readFileSync(publicFile, 'utf8'), 'human content');
});

nodeTest('invalid entries, getters and aliases fail before writing', t => {
  const root = fixture(t); let invoked = false;
  const getter = { action: 'update', type: 'file', mode: 0o600, data: Buffer.from('x'), get path() { invoked = true; throw Error('secret'); } };
  const valid = { path: 'file', action: 'update', type: 'file', mode: 0o600, data: Buffer.from('x') };
  const bad = [
    null, {}, [getter], [{ ...valid, path: '../outside' }], [{ ...valid, path: '.git/config' }],
    [{ ...valid, path: '.AGENT-TESTS/secret' }], [{ ...valid, path: '/absolute' }],
    [{ ...valid, path: '.agent-teſts/secret' }],
    [{ ...valid, path: 'folder\\file' }], [{ ...valid, path: 'folder/CON.txt' }],
    [{ ...valid, path: 'folder/name.' }], [{ ...valid, path: 'folder/name ' }],
    [{ ...valid, path: 'folder/invalid?' }], [{ ...valid, path: 'folder/COM¹.txt' }],
    [{ ...valid, path: 'folder/CONOUT$' }], [{ ...valid, path: 'folder/a\u202eb' }],
    [{ ...valid, path: 'CONıN$/secret' }],
    ...['NUL .txt', 'CON  .log', 'COM1 .txt'].map(path => [{ ...valid, path }]),
    [{ ...valid, path: 'a'.repeat(256) }],
    [{ ...valid, path: 'file\ud800' }], [{ ...valid, mode: 0o1000 }], [{ ...valid, mode: 0o1777 }],
    [{ ...valid, action: 'create' }], [{ ...valid, extra: 'secret' }],
    [valid, { ...valid }], [valid, { ...valid, path: 'FILE/other' }], [valid, { ...valid, path: 'file/other' }],
    [{ ...valid, path: 'Folder/a' }, { ...valid, path: 'folder/b' }],
    [{ ...valid, path: 'Straße.md' }, { ...valid, path: 'STRASSE.md' }],
    [{ ...valid, path: 'Σ/a' }, { ...valid, path: 'ς/b' }],
    [{ ...valid, path: 'ſ/a' }, { ...valid, path: 's/b' }],
    [{ ...valid, path: 'i.md' }, { ...valid, path: 'ı.md' }],
    [{ path: 'missing', action: 'create', type: 'absent', mode: null }, { ...valid, path: 'missing/child' }],
    [{ ...valid, data: Buffer.alloc(32 * 1024 * 1024 + 1) }],
    new Array(4097).fill(valid),
  ];
  if (typeof SharedArrayBuffer !== 'undefined') bad.push([{ ...valid, data: new Uint8Array(new SharedArrayBuffer(1)) }]);
  for (const entries of bad) {
    assert.throws(() => prepareRecoveryBackup(root, entries), error => error.code === 'E_RECOVERY_BACKUP_INPUT' && !error.message.includes('secret'));
    assert.deepEqual(fs.readdirSync(root), []);
  }
  assert.equal(invoked, false);
});

for (const alteration of ['an extra file', 'a mode change', 'a change to an earlier blob', 'a change to the manifest']) test(`verification detects ${alteration} during a blob read`, t => {
  const root = fixture(t), result = prepareRecoveryBackup(root, snapshots());
  const blob = join(root, 'blobs', '00000002.bin'), blobDir = join(root, 'blobs');
  const open = fs.openSync, read = fs.readSync; let selected, changed = false;
  t.mock.method(fs, 'openSync', (path, ...args) => {
    const fd = open(path, ...args);
    if (path === blob) selected = fd;
    return fd;
  });
  t.mock.method(fs, 'readSync', (fd, ...args) => {
    if (fd === selected && !changed) {
      changed = true;
      if (alteration === 'an extra file') fs.writeFileSync(join(blobDir, 'extra'), 'synthetic');
      else if (alteration === 'a mode change') fs.chmodSync(blobDir, 0o755);
      else {
        const previous = alteration === 'a change to an earlier blob' ? join(blobDir, '00000001.bin') : join(root, 'manifest.json');
        const bytes = fs.readFileSync(previous); bytes[0] ^= 1; fs.writeFileSync(previous, bytes);
      }
    }
    return read(fd, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => verifyRecoveryBackup(root, result.manifest), code('E_RECOVERY_BACKUP_INVALID'));
  assert.equal(changed, true);
});

test("the entry limit accepts the maximum and the total limit stops writing", t => {
  const root = fixture(t);
  const atLimit = Array.from({ length: 4096 }, (_, i) => ({ path: `created/item-${String(i).padStart(4, '0')}`, action: 'create', type: 'absent', mode: null }));
  const result = prepareRecoveryBackup(root, atLimit);
  assert.equal(result.entries, 4096); assert.deepEqual(verifyRecoveryBackup(root, result.manifest), result);
  const other = fixture(t), buffer = Buffer.alloc(32 * 1024 * 1024);
  const overTotal = Array.from({ length: 5 }, (_, i) => ({ path: `large-${i}`, action: 'update', type: 'file', mode: 0o600, data: buffer }));
  assert.throws(() => prepareRecoveryBackup(other, overTotal), code('E_RECOVERY_BACKUP_INPUT'));
  assert.deepEqual(fs.readdirSync(other), []);
});

test("a file within the 32 MiB limit is copied and verified", { timeout: 60000 }, t => {
  const root = fixture(t), bytes = Buffer.alloc(32 * 1024 * 1024, 0x5a);
  const result = prepareRecoveryBackup(root, [{ path: 'limit.bin', action: 'update', type: 'file', mode: 0o600, data: bytes }]);
  assert.equal(verifyRecoveryBackup(root, result.manifest).files, 1);
  assert.equal(fs.statSync(join(root, 'blobs', '00000001.bin')).size, bytes.length);
});

test("a manifest above 4 MiB is refused before creating files", t => {
  const root = fixture(t), prefix = Array(6).fill('界'.repeat(70)).join('/');
  const entries = Array.from({ length: 4096 }, (_, i) => ({ path: `${prefix}/item-${String(i).padStart(4, '0')}`, action: 'create', type: 'absent', mode: null }));
  const control = fixture(t), valid = prepareRecoveryBackup(control, [entries[0]]);
  assert.equal(verifyRecoveryBackup(control, valid.manifest).entries, 1);
  assert.throws(() => prepareRecoveryBackup(root, entries), code('E_RECOVERY_BACKUP_INPUT'));
  assert.deepEqual(fs.readdirSync(root), []);
});

test("a widely readable backup folder is refused without changing existing files", t => {
  const root = fixture(t), sentinel = join(root, 'human'); fs.writeFileSync(sentinel, 'preserve');
  fs.chmodSync(root, 0o755);
  assert.throws(() => prepareRecoveryBackup(root, snapshots()), code('E_RECOVERY_BACKUP_STORE'));
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve');
  assert.equal(fs.statSync(root).mode & 0o777, 0o755);
});

test("a umask that removes owner access leaves residue and stops preparation", t => {
  const root = fixture(t), blobs = join(root, 'blobs'), previous = process.umask(0o100);
  try { assert.throws(() => prepareRecoveryBackup(root, snapshots()), code('E_RECOVERY_BACKUP_STORE')); }
  finally { process.umask(previous); }
  assert.equal(fs.statSync(blobs).mode & 0o777, 0o600);
  fs.chmodSync(blobs, 0o700); // Only the fixture directory is adjusted for cleanup.
  assert.deepEqual(fs.readdirSync(blobs), []);
  assert.equal(fs.existsSync(join(root, 'manifest.json')), false);
});

test("a folder and a copy with a different owner are refused", {
  skip: typeof process.geteuid !== 'function' ? 'Comparing owners requires the POSIX effective UID.' : false,
}, t => {
  const root = fixture(t), lstat = fs.lstatSync;
  const forged = info => new Proxy(info, { get(target, key, receiver) {
    if (key === 'uid') return typeof target.uid === 'bigint' ? target.uid + 1n : target.uid + 1;
    return Reflect.get(target, key, receiver);
  } });
  t.mock.method(fs, 'lstatSync', (path, ...args) => path === root ? forged(lstat(path, ...args)) : lstat(path, ...args));
  syncBuiltinESMExports();
  try { assert.throws(() => prepareRecoveryBackup(root, snapshots()), code('E_RECOVERY_BACKUP_STORE')); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  assert.deepEqual(fs.readdirSync(root), []);
  const result = prepareRecoveryBackup(root, snapshots()), blob = join(root, 'blobs', '00000001.bin');
  t.mock.method(fs, 'lstatSync', (path, ...args) => path === blob ? forged(lstat(path, ...args)) : lstat(path, ...args));
  syncBuiltinESMExports();
  try { assert.throws(() => verifyRecoveryBackup(root, result.manifest), code('E_RECOVERY_BACKUP_INVALID')); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
});

for (const alteration of ['content', 'truncation', 'removal', 'an extra file', 'a link', 'mode', 'a restrictive mode', 'an executable mode', 'a special bit', 'manifest']) test(`verification detects tampering: ${alteration}`, t => {
  const root = fixture(t), result = prepareRecoveryBackup(root, snapshots());
  const blob = join(root, 'blobs', '00000001.bin'), manifest = join(root, 'manifest.json');
  if (alteration === 'content') fs.writeFileSync(blob, 'other');
  if (alteration === 'truncation') fs.truncateSync(blob, 1);
  if (alteration === 'removal') fs.unlinkSync(blob);
  if (alteration === 'an extra file') fs.writeFileSync(join(root, 'blobs', 'extra'), 'other');
  if (alteration === 'mode') fs.chmodSync(blob, 0o644);
  if (alteration === 'a restrictive mode') fs.chmodSync(blob, 0o400);
  if (alteration === 'an executable mode') fs.chmodSync(blob, 0o700);
  if (alteration === 'a special bit') fs.chmodSync(blob, 0o4600);
  if (alteration === 'a link') {
    const external = fixture(t), sentinel = join(external, 'sentinel'); fs.writeFileSync(sentinel, 'external');
    fs.unlinkSync(blob); fs.symlinkSync(sentinel, blob);
  }
  if (alteration === 'manifest') fs.writeFileSync(manifest, '{"invalid":true}\n');
  assert.throws(() => verifyRecoveryBackup(root, result.manifest), code('E_RECOVERY_BACKUP_INVALID'));
});

test("a non-canonical manifest is refused even with a matching hash", t => {
  const root = fixture(t); prepareRecoveryBackup(root, snapshots());
  const path = join(root, 'manifest.json'), original = fs.readFileSync(path, 'utf8');
  const altered = Buffer.from(original.replace('{"version":1', '{"version":1,"version":1'));
  fs.writeFileSync(path, altered);
  assert.throws(() => verifyRecoveryBackup(root, sha(altered)), code('E_RECOVERY_BACKUP_INVALID'));
});

test("Unicode aliases are refused even with a manifest and a matching hash", t => {
  for (const paths of [['Straße.md', 'STRASSE.md'], ['Σ/a', 'ς/b'], ['ſ/a', 's/b'], ['.agent-teſts/secret', 'other'], ['CONıN$/secret', 'other'], ['NUL .txt', 'other'], ['CON  .log', 'other'], ['COM1 .txt', 'other']]) {
    const root = fixture(t);
    prepareRecoveryBackup(root, [
      { path: 'first', action: 'create', type: 'absent', mode: null },
      { path: 'second', action: 'create', type: 'absent', mode: null },
    ]);
    const file = join(root, 'manifest.json'), value = JSON.parse(fs.readFileSync(file));
    value.entries[0].path = paths[0]; value.entries[1].path = paths[1];
    value.entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    const bytes = Buffer.from(`${JSON.stringify(value)}\n`); fs.writeFileSync(file, bytes);
    assert.throws(() => verifyRecoveryBackup(root, sha(bytes)), code('E_RECOVERY_BACKUP_INVALID'));
  }
});

for (const alteration of ['an external blob', 'the wrong order', 'an extra field', 'an invalid hash', 'an inconsistent type', 'invalid UTF-8']) test(`a manifest with ${alteration} is rejected even with a matching hash`, t => {
  const root = fixture(t); prepareRecoveryBackup(root, snapshots());
  const path = join(root, 'manifest.json'), value = JSON.parse(fs.readFileSync(path));
  if (alteration === 'an external blob') value.entries.find(entry => entry.type === 'file').blob = '../external';
  if (alteration === 'the wrong order') value.entries.reverse();
  if (alteration === 'an extra field') value.secret = 'synthetic';
  if (alteration === 'an invalid hash') value.entries.find(entry => entry.type === 'file').sha256 = 'A'.repeat(64);
  if (alteration === 'an inconsistent type') value.entries.find(entry => entry.type === 'absent').action = 'remove';
  const bytes = alteration === 'invalid UTF-8' ? Buffer.from([0xff, 0xfe]) : Buffer.from(`${JSON.stringify(value)}\n`);
  fs.writeFileSync(path, bytes);
  assert.throws(() => verifyRecoveryBackup(root, sha(bytes)), error => error.code === 'E_RECOVERY_BACKUP_INVALID' && !JSON.stringify(error).includes('synthetic'));
});

nodeTest('a hardlinked copy is refused without changing the second name', t => {
  const root = join(fixture(t), 'backup'), external = fixture(t);
  createPrivateRecoveryDirectory(root);
  const result = prepareRecoveryBackup(root, snapshots());
  assert.deepEqual(verifyRecoveryBackup(root, result.manifest), result);
  const source = join(root, 'blobs', '00000001.bin'), other = join(external, 'other');
  fs.linkSync(source, other);
  assert.equal(fs.statSync(source).nlink, 2);
  const before = fs.readFileSync(other);
  assert.throws(() => verifyRecoveryBackup(root, result.manifest), code('E_RECOVERY_BACKUP_INVALID'));
  assert.deepEqual(fs.readFileSync(source), before);
  assert.deepEqual(fs.readFileSync(other), before);
});

test("a link swap during open does not read or change the external file", t => {
  const root = fixture(t), external = fixture(t), result = prepareRecoveryBackup(root, snapshots());
  const blob = join(root, 'blobs', '00000001.bin'), sentinel = join(external, 'private');
  fs.writeFileSync(sentinel, 'synthetic external content');
  const open = fs.openSync, read = fs.readSync; let replaced = false, openedExternal, externalRead = false;
  t.mock.method(fs, 'openSync', (path, ...args) => {
    if (path === blob && !replaced) {
      replaced = true; fs.unlinkSync(blob); fs.symlinkSync(sentinel, blob);
      openedExternal = open(path, ...args); return openedExternal;
    }
    return open(path, ...args);
  });
  t.mock.method(fs, 'readSync', (fd, ...args) => { if (fd === openedExternal) externalRead = true; return read(fd, ...args); });
  syncBuiltinESMExports();
  try { assert.throws(() => verifyRecoveryBackup(root, result.manifest), code('E_RECOVERY_BACKUP_INVALID')); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  assert.equal(replaced, true); assert.equal(externalRead, false);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'synthetic external content');
});

test("a sync failure keeps residue and does not allow reusing the folder", t => {
  const root = fixture(t), sync = fs.fsyncSync; let count = 0;
  t.mock.method(fs, 'fsyncSync', fd => {
    if (++count === 2) throw Object.assign(new Error('synthetic secret'), { code: 'EIO' });
    return sync(fd);
  });
  syncBuiltinESMExports();
  try { assert.throws(() => prepareRecoveryBackup(root, snapshots()), error => error.code === 'E_RECOVERY_BACKUP_IO' && !error.message.includes('secret')); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  assert.equal(fs.existsSync(join(root, 'manifest.json')), false);
  assert.equal(fs.existsSync(join(root, 'blobs')), true);
  assert.throws(() => prepareRecoveryBackup(root, snapshots()), code('E_RECOVERY_BACKUP_STORE'));
});

test("a failure after the manifest can leave verifiable copies without returning success", t => {
  const root = fixture(t), sync = fs.fsyncSync, identity = fs.statSync(root, { bigint: true }); let rootSyncs = 0;
  t.mock.method(fs, 'fsyncSync', fd => {
    const item = fs.fstatSync(fd, { bigint: true });
    if (item.isDirectory() && item.dev === identity.dev && item.ino === identity.ino && ++rootSyncs === 2) {
      throw Object.assign(new Error('synthetic failure'), { code: 'EIO' });
    }
    return sync(fd);
  });
  syncBuiltinESMExports();
  try { assert.throws(() => prepareRecoveryBackup(root, snapshots()), code('E_RECOVERY_BACKUP_IO')); }
  finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
  const manifest = fs.readFileSync(join(root, 'manifest.json'));
  assert.equal(verifyRecoveryBackup(root, sha(manifest)).entries, 4);
});

for (const point of ['mkdir-blobs', 'open-blob', 'write-blob', 'sync-blob', 'sync-blobs', 'open-manifest', 'write-manifest', 'sync-manifest', 'sync-root-final']) {
  test(`a failure at ${point} does not return success or change the sentinel`, t => {
    const parent = fixture(t), root = join(parent, 'backup'), sentinel = join(parent, 'human');
    fs.mkdirSync(root, { mode: 0o700 }); fs.writeFileSync(sentinel, 'human data');
    const blobs = join(root, 'blobs'), first = join(blobs, '00000001.bin'), manifest = join(root, 'manifest.json');
    const mkdir = fs.mkdirSync, open = fs.openSync, write = fs.writeFileSync, sync = fs.fsyncSync;
    const paths = new Map(); let rootSyncs = 0, injected = false;
    const failure = () => { injected = true; throw Object.assign(new Error('synthetic private failure'), { code: 'EIO' }); };
    t.mock.method(fs, 'mkdirSync', (path, ...args) => { if (point === 'mkdir-blobs' && path === blobs) failure(); return mkdir(path, ...args); });
    t.mock.method(fs, 'openSync', (path, ...args) => {
      if (point === 'open-blob' && path === first || point === 'open-manifest' && path === manifest) failure();
      const fd = open(path, ...args); paths.set(fd, path); return fd;
    });
    t.mock.method(fs, 'writeFileSync', (fd, bytes, ...args) => {
      const path = paths.get(fd);
      if (point === 'write-blob' && path === first || point === 'write-manifest' && path === manifest) {
        write(fd, bytes.subarray(0, 1), ...args); failure();
      }
      return write(fd, bytes, ...args);
    });
    t.mock.method(fs, 'fsyncSync', fd => {
      const path = paths.get(fd);
      if (path === root) rootSyncs++;
      if (point === 'sync-blob' && path === first || point === 'sync-blobs' && path === blobs
        || point === 'sync-manifest' && path === manifest || point === 'sync-root-final' && path === root && rootSyncs === 2) failure();
      return sync(fd);
    });
    syncBuiltinESMExports();
    try { assert.throws(() => prepareRecoveryBackup(root, snapshots()), error => error.code === 'E_RECOVERY_BACKUP_IO' && !error.message.includes('private')); }
    finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
    assert.equal(injected, true); assert.equal(fs.readFileSync(sentinel, 'utf8'), 'human data');
    if (point === 'mkdir-blobs') assert.deepEqual(fs.readdirSync(root), []);
    else assert.equal(fs.existsSync(blobs), true);
    if (['write-blob', 'write-manifest'].includes(point)) {
      const partial = point === 'write-blob' ? first : manifest;
      assert.equal(fs.statSync(partial).size, 1);
    }
  });
}

test("the verified backup hash is recorded in the isolated journal begin record", t => {
  const parent = fixture(t), backup = join(parent, 'backup'), journal = join(parent, 'journal');
  fs.mkdirSync(backup, { mode: 0o700 }); fs.mkdirSync(journal, { mode: 0o700 });
  fs.mkdirSync(join(journal, 'records'), { mode: 0o700 }); fs.mkdirSync(join(journal, 'staging'), { mode: 0o700 });
  const operation = reserveRecovery(journal), result = prepareRecoveryBackup(backup, snapshots());
  verifyRecoveryBackup(backup, result.manifest); beginRecovery(journal, operation.id, result.manifest);
  const begin = JSON.parse(fs.readFileSync(join(journal, 'records', '000000000001.begin.json')));
  assert.equal(begin.manifest, result.manifest); assert.equal(inspectRecoveryJournal(journal).phase, 'begin');
});

test("a snapshot of an existing Git project allows checking content after a synthetic partial apply", t => {
  const parent = fixture(t), project = join(parent, 'project'), backup = join(parent, 'backup'), journal = join(parent, 'journal');
  for (const path of [project, backup, journal]) fs.mkdirSync(path, { mode: 0o700 });
  fs.mkdirSync(join(journal, 'records'), { mode: 0o700 }); fs.mkdirSync(join(journal, 'staging'), { mode: 0o700 });
  fs.mkdirSync(join(project, '.claude'), { mode: 0o700 });
  assert.equal(spawnSync('git', ['init', '-q', project]).status, 0);
  fs.writeFileSync(join(project, 'AGENTS.md'), '# Staged original\n');
  fs.writeFileSync(join(project, '.gitignore'), 'local-secret/\n');
  fs.writeFileSync(join(project, '.claude/settings.json'), '{"user":true}\n');
  assert.equal(spawnSync('git', ['-C', project, 'add', 'AGENTS.md']).status, 0);
  fs.writeFileSync(join(project, 'AGENTS.md'), '# Human edit made after staging\n');
  const tracked = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', '.claude/settings.json'];
  const original = new Map(tracked.map(path => [path, fs.readFileSync(join(project, path))]));
  const userBytes = fs.readFileSync(join(project, 'AGENTS.md'));
  const items = [
    { path: 'AGENTS.md', action: 'update', type: 'file', mode: fs.statSync(join(project, 'AGENTS.md')).mode & 0o777, data: userBytes },
    { path: '.claude', action: 'retain', type: 'directory', mode: fs.statSync(join(project, '.claude')).mode & 0o777 },
    { path: '.claude/settings.json', action: 'retain', type: 'file', mode: fs.statSync(join(project, '.claude/settings.json')).mode & 0o777, data: original.get('.claude/settings.json') },
    { path: 'new.md', action: 'create', type: 'absent', mode: null },
  ];
  const operation = reserveRecovery(journal), saved = prepareRecoveryBackup(backup, items);
  verifyRecoveryBackup(backup, saved.manifest); beginRecovery(journal, operation.id, saved.manifest);
  // Simulate a partial application only in this synthetic project.
  fs.writeFileSync(join(project, 'AGENTS.md'), '# Partial publication\n');
  fs.writeFileSync(join(project, 'new.md'), 'file created by the operation\n');
  const manifest = JSON.parse(fs.readFileSync(join(backup, 'manifest.json')));
  const entry = manifest.entries.find(item => item.path === 'AGENTS.md');
  const recovered = fs.readFileSync(join(backup, 'blobs', entry.blob));
  assert.deepEqual(recovered, userBytes);
  assert.equal(manifest.entries.find(item => item.path === 'new.md').type, 'absent');
  assert.equal(inspectRecoveryJournal(journal).phase, 'begin');
  for (const [path, bytes] of original) assert.deepEqual(fs.readFileSync(join(project, path)), bytes, path);
});

nodeTest('exclusive creation and a verifiable backup keep the existing directory', t => {
  const parent = fixture(t), root = join(parent, 'private copy ü'), publicFile = join(parent, 'human file');
  fs.writeFileSync(publicFile, 'human content');
  assert.throws(() => createPrivateRecoveryDirectory(parent), code('EEXIST'));
  createPrivateRecoveryDirectory(root);
  const saved = prepareRecoveryBackup(root, snapshots());
  assert.deepEqual(verifyRecoveryBackup(root, saved.manifest), saved);
  assertPrivateRecoveryPaths([root, join(root, 'blobs'), join(root, 'blobs', '00000001.bin'), join(root, 'manifest.json')]);
  assert.throws(() => createPrivateRecoveryDirectory(root), code('EEXIST'));
  assert.deepEqual(verifyRecoveryBackup(root, saved.manifest), saved);
  assert.equal(fs.readFileSync(publicFile, 'utf8'), 'human content');
});

nodeTest('Windows refuses a backup that grants access to everyone before writing', {
  skip: process.platform !== 'win32' ? 'The fixture exercises the Windows DACL protection.' : false,
}, t => {
  const parent = fixture(t), root = join(parent, 'fixture acl');
  createPrivateRecoveryDirectory(root);
  const powershell = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const script = `
    $ErrorActionPreference = 'Stop'
    $acl = [IO.Directory]::GetAccessControl($env:ADK_TEST_DIRECTORY)
    $everyone = [Security.Principal.SecurityIdentifier]::new('S-1-1-0')
    $rule = [Security.AccessControl.FileSystemAccessRule]::new($everyone, 'Read', 'Allow')
    $acl.AddAccessRule($rule)
    [IO.Directory]::SetAccessControl($env:ADK_TEST_DIRECTORY, $acl)
  `;
  const changed = spawnSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], {
    env: { ...process.env, ADK_TEST_DIRECTORY: root }, timeout: 30000,
  });
  assert.equal(changed.status, 0);
  assert.throws(() => createPrivateRecoveryDirectory(root), code('EEXIST'));
  assert.throws(() => prepareRecoveryBackup(root, snapshots()), code('E_RECOVERY_BACKUP_STORE'));
  assert.deepEqual(fs.readdirSync(root), []);
});

nodeTest('macOS refuses an inherited ACL on a private 0700 folder before writing data', {
  skip: process.platform !== 'darwin' ? 'The fixture uses an inherited ACL set with macOS chmod +a.' : false,
}, t => {
  const parent = fixture(t), backup = join(parent, 'copy ü'), journal = join(parent, 'journal ü');
  const access = 'everyone allow readattr,readsecurity,file_inherit,directory_inherit';
  assert.equal(spawnSync('/bin/chmod', ['+a', access, parent]).status, 0);
  assert.throws(() => createPrivateRecoveryDirectory(backup), code('E_RECOVERY_ACL_UNSAFE'));
  assert.equal(fs.lstatSync(backup).mode & 0o777, 0o700);
  assert.throws(() => assertPrivateRecoveryPaths([backup]), code('E_RECOVERY_ACL_UNSAFE'));
  assert.throws(() => prepareRecoveryBackup(backup, snapshots()), code('E_RECOVERY_BACKUP_STORE'));
  assert.deepEqual(fs.readdirSync(backup), []);
  fs.mkdirSync(journal, { mode: 0o700 });
  for (const directory of ['records', 'staging']) fs.mkdirSync(join(journal, directory), { mode: 0o700 });
  assert.throws(() => reserveRecovery(journal), code('E_RECOVERY_STORE'));
  assert.deepEqual(fs.readdirSync(join(journal, 'records')), []);
  assert.deepEqual(fs.readdirSync(join(journal, 'staging')), []);
});

nodeTest('macOS refuses an ACL added to a blob or private record', {
  skip: process.platform !== 'darwin' ? 'The fixture adds an ACL with macOS chmod +a.' : false,
}, t => {
  const backup = fixture(t), journal = fixture(t), saved = prepareRecoveryBackup(backup, snapshots());
  const blob = join(backup, 'blobs', '00000001.bin');
  assert.equal(spawnSync('/bin/chmod', ['+a', 'everyone allow readattr', blob]).status, 0);
  assert.throws(() => assertPrivateRecoveryPaths([blob]), code('E_RECOVERY_ACL_UNSAFE'));
  assert.throws(() => verifyRecoveryBackup(backup, saved.manifest), code('E_RECOVERY_BACKUP_INVALID'));
  for (const directory of ['records', 'staging']) fs.mkdirSync(join(journal, directory), { mode: 0o700 });
  const operation = reserveRecovery(journal), recordDir = join(journal, 'records');
  const record = fs.readdirSync(recordDir)[0];
  assert.equal(spawnSync('/bin/chmod', ['+a', 'everyone allow readattr', join(recordDir, record)]).status, 0);
  assert.throws(() => beginRecovery(journal, operation.id, saved.manifest), code('E_RECOVERY_STORE'));
  assert.deepEqual(fs.readdirSync(recordDir), [record]);
});

for (const mode of ['missing', 'invalid', 'throwing']) for (const phase of ['prepare', 'verify']) {
  test(`${mode} UID refuses ${phase} before writing`, t => {
    const root = fixture(t);
    const entries = [{ path: 'file', action: 'update', type: 'file', mode: 0o600, data: Buffer.from('synthetic') }];
    const prepared = phase === 'verify' ? prepareRecoveryBackup(root, entries) : undefined;
    const before = fs.readdirSync(root).sort();
    const descriptor = Object.getOwnPropertyDescriptor(process, 'geteuid');
    assert.ok(descriptor?.configurable);
    let outcome, thrown;
    try {
      Object.defineProperty(process, 'geteuid', {
        ...descriptor,
        value: mode === 'missing' ? undefined : mode === 'invalid' ? () => NaN
          : () => { throw Object.assign(new Error('SYNTHETIC_PRIVATE'), { code: 'EIO' }); },
      });
      try { outcome = phase === 'prepare' ? prepareRecoveryBackup(root, entries) : verifyRecoveryBackup(root, prepared.manifest); }
      catch (error) { thrown = error; }
    } finally { Object.defineProperty(process, 'geteuid', descriptor); }
    assert.deepEqual(fs.readdirSync(root).sort(), before);
    assert.equal(outcome, undefined);
    assert.ok(thrown);
    assert.equal(thrown.code, mode === 'throwing' ? 'E_RECOVERY_BACKUP_IO'
      : phase === 'prepare' ? 'E_RECOVERY_BACKUP_STORE' : 'E_RECOVERY_BACKUP_INVALID');
    assert.ok(!thrown.message.includes('SYNTHETIC_PRIVATE'));
    if (prepared) assert.equal(verifyRecoveryBackup(root, prepared.manifest).files, 1);
  });
}

test("an unavailable UID after validating directories stops the manifest from opening", t => {
  const root = fixture(t);
  const prepared = prepareRecoveryBackup(root, snapshots());
  const manifest = join(root, 'manifest.json');
  const blob = join(root, 'blobs', '00000001.bin');
  const before = [fs.readFileSync(manifest), fs.readFileSync(blob)];
  const descriptor = Object.getOwnPropertyDescriptor(process, 'geteuid');
  assert.ok(descriptor?.configurable);
  const lstat = fs.lstatSync, open = fs.openSync;
  let changed = false, opens = 0, thrown;
  t.mock.method(fs, 'lstatSync', (path, ...args) => {
    const result = lstat(path, ...args);
    if (path === manifest && !changed) {
      changed = true;
      Object.defineProperty(process, 'geteuid', { ...descriptor, value: undefined });
    }
    return result;
  });
  t.mock.method(fs, 'openSync', (path, ...args) => {
    if (path === manifest) opens++;
    return open(path, ...args);
  });
  syncBuiltinESMExports();
  try { verifyRecoveryBackup(root, prepared.manifest); }
  catch (error) { thrown = error; }
  finally {
    Object.defineProperty(process, 'geteuid', descriptor);
    t.mock.restoreAll();
    syncBuiltinESMExports();
  }
  assert.ok(changed, 'the fixture must remove the UID after the directories');
  assert.equal(opens, 0, 'the manifest must not be opened without an effective UID');
  assert.equal(thrown?.code, 'E_RECOVERY_BACKUP_INVALID');
  assert.deepEqual([fs.readFileSync(manifest), fs.readFileSync(blob)], before);
  assert.equal(verifyRecoveryBackup(root, prepared.manifest).files, snapshots().filter(item => item.type === 'file').length);
});
