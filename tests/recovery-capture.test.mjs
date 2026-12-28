import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { captureRecoverySnapshot, inspectRecoveryTarget } from './fixtures/recovery-capture.mjs';
import { prepareRecoveryBackup, verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function fixture(t) {
  const root = fs.mkdtempSync(join(fs.realpathSync(tmpdir()), 'adk-capture-'));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  return root;
}

test("describes an absent root and its ancestors without creating them", t => {
  const root = fixture(t), target = join(root, 'new', 'project');
  const before = fs.statSync(root, { bigint: true });
  const missing = inspectRecoveryTarget(target);
  assert.equal(missing.status, 'missing'); assert.deepEqual(missing.missing, ['new', 'project']);
  assert.equal(missing.anchor.dev, String(before.dev)); assert.equal(missing.anchor.ino, String(before.ino));
  assert.equal(fs.existsSync(join(root, 'new')), false);
  fs.mkdirSync(join(root, 'new'));
  const intermediate = inspectRecoveryTarget(target);
  assert.equal(intermediate.status, 'missing'); assert.deepEqual(intermediate.missing, ['project']);
  assert.notEqual(intermediate.anchor.ino, missing.anchor.ino);
  fs.mkdirSync(target);
  const present = inspectRecoveryTarget(target);
  assert.equal(present.status, 'existing'); assert.deepEqual(present.missing, []);
  assert.equal(present.anchor.ino, String(fs.statSync(target, { bigint: true }).ino));
});

test("refuses a link or a file in a root ancestor without creating the project", t => {
  const root = fixture(t), outside = fixture(t);
  fs.writeFileSync(join(root, 'file'), 'human');
  assert.throws(() => inspectRecoveryTarget(join(root, 'file', 'new')), { code: 'E_RECOVERY_CAPTURE_ROOT' });
  try { fs.symlinkSync(outside, join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create links.'); return; } throw error; }
  assert.throws(() => inspectRecoveryTarget(join(root, 'link', 'new')), { code: 'E_RECOVERY_CAPTURE_ROOT' });
  assert.equal(fs.existsSync(join(outside, 'new')), false);
  assert.equal(fs.readFileSync(join(root, 'file'), 'utf8'), 'human');
});

test("refuses a root created concurrently during inspection", t => {
  const root = fixture(t), target = join(root, 'new', 'project'), firstMissing = join(root, 'new');
  const lstat = fs.lstatSync; let checks = 0;
  t.mock.method(fs, 'lstatSync', (path, ...args) => {
    if (path === firstMissing && ++checks === 2) fs.mkdirSync(firstMissing);
    return lstat(path, ...args);
  });
  syncBuiltinESMExports();
  assert.throws(() => inspectRecoveryTarget(target), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.equal(checks, 2); assert.equal(fs.existsSync(target), false);
});

test("captures actions and ancestors and produces a verifiable backup without changing files", { skip: process.platform === 'win32' && 'the backup fixture requires POSIX modes' }, t => {
  const root = fixture(t), backup = fixture(t);
  fs.mkdirSync(join(root, 'docs'));
  const data = Buffer.from([0, 255, 128, 10]);
  fs.writeFileSync(join(root, 'docs/original.bin'), data, { mode: 0o600 });
  const before = fs.statSync(join(root, 'docs/original.bin'), { bigint: true });
  const entries = captureRecoverySnapshot(root, [
    { path: 'docs/original.bin', action: 'update', beforeHash: sha(data) },
    { path: 'docs/new/name.txt', action: 'create', beforeHash: null },
  ]);
  assert.deepEqual(entries, [
    { path: 'docs', action: 'retain', type: 'directory', mode: Number(fs.statSync(join(root, 'docs')).mode & 0o777) },
    { path: 'docs/new', action: 'create', type: 'absent', mode: null },
    { path: 'docs/new/name.txt', action: 'create', type: 'absent', mode: null },
    { path: 'docs/original.bin', action: 'update', type: 'file', mode: 0o600, data },
  ]);
  const saved = prepareRecoveryBackup(backup, entries);
  assert.deepEqual(verifyRecoveryBackup(backup, saved.manifest), saved);
  const manifest = JSON.parse(fs.readFileSync(join(backup, 'manifest.json'), 'utf8'));
  const entry = manifest.entries.find(item => item.path === 'docs/original.bin');
  assert.deepEqual(fs.readFileSync(join(backup, 'blobs', entry.blob)), data);
  const after = fs.statSync(join(root, 'docs/original.bin'), { bigint: true });
  assert.equal(after.dev, before.dev); assert.equal(after.ino, before.ino);
  assert.equal(after.mode, before.mode); assert.deepEqual(fs.readFileSync(join(root, 'docs/original.bin')), data);
  assert.equal(fs.existsSync(join(root, 'docs/new')), false);
});

test("refuses invalid paths, aliases and state conflicts", t => {
  const root = fixture(t);
  fs.writeFileSync(join(root, 'human.txt'), 'human');
  for (const path of ['../outside', '.git/config', '.agent-tests/test', 'CON', 'directory/../outside', 'a\\b']) {
    assert.throws(() => captureRecoverySnapshot(root, [{ path, action: 'create' }]), { code: 'E_RECOVERY_CAPTURE_INPUT' }, path);
  }
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'A/x', action: 'create' }, { path: 'a/y', action: 'create' }]), { code: 'E_RECOVERY_CAPTURE_INPUT' });
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'straße/x', action: 'create' }, { path: 'STRASSE/y', action: 'create' }]), { code: 'E_RECOVERY_CAPTURE_INPUT' });
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'human.txt', action: 'create' }]), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'missing', action: 'remove' }]), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'human.txt', action: 'update' }]), { code: 'E_RECOVERY_CAPTURE_INPUT' });
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'human.txt', action: 'update', beforeHash: '0'.repeat(64) }]), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.equal(fs.readFileSync(join(root, 'human.txt'), 'utf8'), 'human');
});

test("distinguishes an empty file from a missing path", t => {
  const root = fixture(t); fs.writeFileSync(join(root, 'empty'), Buffer.alloc(0));
  const captured = captureRecoverySnapshot(root, [
    { path: 'empty', action: 'update', beforeHash: sha(Buffer.alloc(0)) },
    { path: 'new', action: 'create', beforeHash: null },
  ]);
  assert.equal(captured.find(item => item.path === 'empty').type, 'file');
  assert.deepEqual(captured.find(item => item.path === 'empty').data, Buffer.alloc(0));
  assert.equal(captured.find(item => item.path === 'new').type, 'absent');
  assert.equal(fs.existsSync(join(root, 'new')), false);
});

test('refuses links and hardlinks without opening or changing the target', t => {
  const root = fixture(t), outside = fixture(t);
  const secret = join(outside, 'external'); fs.writeFileSync(secret, 'preserve');
  try { fs.symlinkSync(outside, join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create links.'); return; } throw error; }
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'link/external', action: 'update' }]), { code: 'E_RECOVERY_CAPTURE_PROTECTED' });
  fs.writeFileSync(join(root, 'file'), 'linked ü'); fs.linkSync(join(root, 'file'), join(root, 'hardlink'));
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'file', action: 'update' }]), { code: 'E_RECOVERY_CAPTURE_PROTECTED' });
  assert.equal(fs.readFileSync(secret, 'utf8'), 'preserve');
  assert.equal(fs.readFileSync(join(root, 'hardlink'), 'utf8'), 'linked ü');
});

test("refuses an edit during the read instead of recording an inconsistent snapshot", t => {
  const root = fixture(t), path = join(root, 'file'); fs.writeFileSync(path, 'original');
  const read = fs.readSync, lstat = fs.lstatSync, fstat = fs.fstatSync;
  const before = lstat(path, { bigint: true });
  const stableTimes = info => {
    if (info?.dev === before.dev && info.ino === before.ino) {
      info.mtimeNs = before.mtimeNs;
      info.ctimeNs = before.ctimeNs;
    }
    return info;
  };
  t.mock.method(fs, 'lstatSync', (...args) => stableTimes(lstat(...args)));
  t.mock.method(fs, 'fstatSync', (...args) => stableTimes(fstat(...args)));
  let changed = false;
  t.mock.method(fs, 'readSync', (...args) => {
    const count = read(...args);
    if (!changed) {
      assert.equal(count, Number(before.size), 'the fixture must read the initial content before the edit');
      changed = true;
      // Same size as the original content.
      fs.writeFileSync(path, 'modified');
    }
    return count;
  });
  syncBuiltinESMExports();
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'file', action: 'update', beforeHash: sha(Buffer.from('original')) }]), { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.equal(changed, true); assert.equal(fs.readFileSync(path, 'utf8'), 'modified');
});

test("an ancestor swapped for a link is detected before reading the external file", { skip: process.platform === 'win32' && 'the link fixture requires a POSIX environment' }, t => {
  const root = fixture(t), outside = fixture(t), directory = join(root, 'docs');
  fs.mkdirSync(directory); fs.writeFileSync(join(directory, 'file'), 'internal');
  const external = join(outside, 'file'); fs.writeFileSync(external, 'external');
  const externalIdentity = fs.statSync(external, { bigint: true });
  const open = fs.openSync, read = fs.readSync; let replaced = false, readCalled = false, openedExternal = false;
  t.mock.method(fs, 'openSync', (path, ...args) => {
    if (path === join(directory, 'file') && !replaced) {
      replaced = true; fs.renameSync(directory, join(root, 'docs-originals')); fs.symlinkSync(outside, directory, 'dir');
    }
    const fd = open(path, ...args);
    const observed = fs.fstatSync(fd, { bigint: true });
    openedExternal ||= observed.dev === externalIdentity.dev && observed.ino === externalIdentity.ino;
    return fd;
  });
  t.mock.method(fs, 'readSync', (...args) => { readCalled = true; return read(...args); });
  syncBuiltinESMExports();
  assert.throws(() => captureRecoverySnapshot(root, [{ path: 'docs/file', action: 'update', beforeHash: sha(Buffer.from('internal')) }]),
    { code: 'E_RECOVERY_CAPTURE_CHANGED' });
  assert.equal(replaced, true); assert.equal(readCalled, false);
  t.diagnostic(`external open observed: ${openedExternal}; refusing before the read does not prove that the open was isolated`);
  assert.equal(fs.readFileSync(external, 'utf8'), 'external');
  assert.equal(fs.readFileSync(join(root, 'docs-originals/file'), 'utf8'), 'internal');
});

const earlySwap = 'a swap before the lstat of the file does not read external content';
if (process.platform === 'win32') {
  test(earlySwap, { skip: 'the link fixture requires a POSIX environment' });
} else {
  test(earlySwap, t => {
    const root = fixture(t), outside = fixture(t), directory = join(root, 'docs');
    fs.mkdirSync(directory); fs.writeFileSync(join(directory, 'file'), 'internal');
    const external = join(outside, 'file'); fs.writeFileSync(external, 'synthetic external');
    const externalIdentity = fs.statSync(external, { bigint: true });
    const lstat = fs.lstatSync, read = fs.readSync; let replaced = false, readExternal = false;
    t.mock.method(fs, 'lstatSync', (path, ...args) => {
      if (path === join(directory, 'file') && !replaced) {
        replaced = true; fs.renameSync(directory, join(root, 'docs-originals')); fs.symlinkSync(outside, directory, 'dir');
      }
      return lstat(path, ...args);
    });
    t.mock.method(fs, 'readSync', (fd, ...args) => {
      const opened = fs.fstatSync(fd, { bigint: true });
      if (opened.dev === externalIdentity.dev && opened.ino === externalIdentity.ino) readExternal = true;
      return read(fd, ...args);
    });
    syncBuiltinESMExports();
    assert.throws(() => captureRecoverySnapshot(root, [{ path: 'docs/file', action: 'update', beforeHash: sha(Buffer.from('internal')) }]));
    assert.equal(replaced, true, 'the fixture must swap the ancestor before the lstat of the file');
    assert.equal(readExternal, false, 'the capture must not read the external target');
    assert.equal(fs.readFileSync(external, 'utf8'), 'synthetic external');
  });
}
