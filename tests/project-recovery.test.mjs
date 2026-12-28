import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';
import { completeProjectRecovery, inspectProjectRecovery, resolveProjectRecovery, startProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { createPrivateRecoveryDirectory } from '../.pbai4devs/scripts/lib/recovery-privacy.mjs';

const noHistory = { status: 'ready', generation: 0, head: null };
const absentReadme = { path: 'README.md', type: 'absent', action: 'create', mode: null };
const run = promisify(execFile);

function fixture(t) {
  const temporary = fileURLToPath(new URL('../tmp/', import.meta.url));
  mkdirSync(temporary, { recursive: true });
  const root = realpathSync(mkdtempSync(join(temporary, 'project-recovery-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test("a missing root keeps the reservation and the history after the project is created", t => {
  const parent = fixture(t), target = join(parent, 'apps', 'new');
  assert.deepEqual(inspectProjectRecovery(target), noHistory);
  assert.deepEqual(readdirSync(parent), []);
  const tx = startProjectRecovery(target, [absentReadme]);
  assert.equal(dirname(tx.store), parent);
  assert.equal(existsSync(target), false);
  assert.deepEqual(tx.originalRoot.missing, ['apps', 'new']);
  assert.equal(tx.originalRoot.anchor, parent);
  assert.deepEqual(readdirSync(tx.stage), []);
  assert.deepEqual(readdirSync(tx.backup).sort(), ['blobs', 'manifest.json']);
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, 'README.md'), 'created by the operator');
  const pending = inspectProjectRecovery(target);
  assert.equal(pending.status, 'pending');
  assert.equal(pending.stage, tx.stage);
  assert.equal(pending.backup, tx.backup);
  assert.throws(() => startProjectRecovery(target, []), { code: 'E_RECOVERY_PENDING' });
  assert.equal(completeProjectRecovery(tx).phase, 'done');
  const next = startProjectRecovery(target, []);
  assert.equal(next.store, tx.store);
  assert.equal(next.generation, 2);
  assert.deepEqual(next.originalRoot.missing, []);
  assert.deepEqual(inspectProjectRecovery(target).originalRoot.missing, []);
  assert.equal(resolveProjectRecovery(target, next.generation, next.id).phase, 'resolved');
  assert.equal(existsSync(join(target, '.agent-tests')), false);
  assert.equal(readFileSync(join(target, 'README.md'), 'utf8'), 'created by the operator');
});

test("each generation records which root components are still missing", t => {
  const parent = fixture(t), intermediate = join(parent, 'apps'), target = join(intermediate, 'new');
  const first = startProjectRecovery(target, []);
  mkdirSync(intermediate);
  resolveProjectRecovery(target, first.generation, first.id);
  const second = startProjectRecovery(target, []);
  assert.equal(second.store, first.store);
  assert.deepEqual(inspectProjectRecovery(target).originalRoot.missing, ['new']);
  assert.equal(second.originalRoot.anchor, intermediate);
  assert.notEqual(second.manifest, first.manifest);
  assert.equal(second.backupManifest, first.backupManifest);
  resolveProjectRecovery(target, second.generation, second.id);
});

test("an existing project binds the bytes from before the start and keeps later changes after resolution", t => {
  const target = fixture(t);
  const original = Buffer.from('earlier version');
  const document = join(target, 'README.md');
  writeFileSync(document, original);
  assert.deepEqual(inspectProjectRecovery(target), noHistory);
  assert.deepEqual(readdirSync(target), ['README.md']);
  const tx = startProjectRecovery(target, [{ path: 'README.md', type: 'file', action: 'update', mode: 0o644, data: original }]);
  assert.equal(tx.store, join(target, '.pbai4devs', '.local', 'agentdevkit', 'recovery'));
  const begin = JSON.parse(readFileSync(join(tx.journal, 'records', '000000000001.begin.json'), 'utf8'));
  assert.equal(begin.manifest, tx.manifest);
  assert.deepEqual(readFileSync(join(tx.backup, 'blobs', '00000001.bin')), original);
  writeFileSync(document, 'current edit');
  assert.throws(() => resolveProjectRecovery(target, tx.generation + 1, tx.id), { code: 'E_RECOVERY_STATE' });
  assert.equal(resolveProjectRecovery(target, tx.generation, tx.id).phase, 'resolved');
  assert.equal(inspectProjectRecovery(target).resolvedCount, 1);
  assert.equal(readFileSync(document, 'utf8'), 'current edit');
  assert.throws(() => completeProjectRecovery(tx), { code: 'E_RECOVERY_STATE' });
});

test("failure to prepare the copy keeps the reservation pending until explicit resolution", t => {
  const target = fixture(t);
  const document = join(target, 'README.md');
  writeFileSync(document, 'original');
  assert.throws(() => startProjectRecovery(target, [{ ...absentReadme, mode: 0o644 }]), error =>
    error.code === 'E_RECOVERY_BACKUP_INPUT' && error.recovery.generation === 1);
  const state = inspectProjectRecovery(target);
  assert.equal(state.phase, 'claim');
  assert.throws(() => startProjectRecovery(target, []), { code: 'E_RECOVERY_PENDING' });
  resolveProjectRecovery(target, state.generation, state.id);
  assert.equal(inspectProjectRecovery(target).status, 'ready');
  assert.equal(readFileSync(document, 'utf8'), 'original');
});

test("an incomplete origin record blocks a new reservation and stays available for review", t => {
  const target = fixture(t);
  const tx = startProjectRecovery(target, []);
  completeProjectRecovery(tx);
  const origin = join(tx.store, 'origin.json');
  writeFileSync(origin, '{"version":');
  assert.equal(inspectProjectRecovery(target).status, 'invalid');
  assert.throws(() => startProjectRecovery(target, []), { code: 'E_RECOVERY_STORE' });
  assert.equal(readFileSync(origin, 'utf8'), '{"version":');
});

const recordedTarget = root => JSON.parse(readFileSync(join(root, '.pbai4devs/.local/agentdevkit/recovery/origin.json'), 'utf8')).target;

test('a moved or copied folder with an idle journal is accepted and re-anchored by the next operation', t => {
  const parent = fixture(t), target = join(parent, 'project'), copy = join(parent, 'copy'), moved = join(parent, 'moved');
  mkdirSync(target);
  completeProjectRecovery(startProjectRecovery(target, []));
  assert.equal(recordedTarget(target), target);
  // Windows copies inherit destination permissions. Keep the copied journal private.
  createPrivateRecoveryDirectory(copy);
  cpSync(target, copy, { recursive: true });
  const copied = inspectProjectRecovery(copy);
  assert.equal(copied.status, 'ready'); assert.equal(copied.generation, 1); assert.equal(copied.movedFrom, target);
  assert.equal(recordedTarget(copy), target, 'the query writes nothing');
  const tx = startProjectRecovery(copy, []);
  assert.equal(tx.generation, 2); assert.equal(tx.originalRoot.target, copy);
  assert.equal(recordedTarget(copy), copy);
  assert.equal(inspectProjectRecovery(copy).status, 'pending');
  completeProjectRecovery(tx);
  assert.equal(inspectProjectRecovery(copy).movedFrom, undefined);
  assert.deepEqual(readdirSync(join(copy, '.pbai4devs/.local/agentdevkit/recovery')).sort(), ['backups', 'journal', 'origin.json']);
  assert.equal(inspectProjectRecovery(target).generation, 1, 'the original project does not change');
  assert.equal(recordedTarget(target), target);
  renameSync(target, moved);
  assert.equal(inspectProjectRecovery(moved).movedFrom, target);
  completeProjectRecovery(startProjectRecovery(moved, []));
  assert.equal(recordedTarget(moved), moved);
  assert.equal(inspectProjectRecovery(moved).movedFrom, undefined);
});

test('a moved folder with a pending operation stays refused until it returns to the recorded path', t => {
  const parent = fixture(t), target = join(parent, 'project'), moved = join(parent, 'moved');
  mkdirSync(target);
  const tx = startProjectRecovery(target, []);
  renameSync(target, moved);
  const refused = inspectProjectRecovery(moved);
  assert.equal(refused.status, 'invalid'); assert.equal(refused.movedFrom, target);
  assert.throws(() => startProjectRecovery(moved, []), { code: 'E_RECOVERY_STORE' });
  assert.equal(recordedTarget(moved), target, 'the refusal does not rewrite the origin record');
  renameSync(moved, target);
  assert.equal(inspectProjectRecovery(target).status, 'pending');
  assert.equal(resolveProjectRecovery(target, tx.generation, tx.id).phase, 'resolved');
  renameSync(target, moved);
  const idle = inspectProjectRecovery(moved);
  assert.equal(idle.status, 'ready'); assert.equal(idle.movedFrom, target);
});

test("a diverging backup manifest blocks completion and resolution of the start", t => {
  const target = fixture(t);
  const tx = startProjectRecovery(target, [absentReadme]);
  const manifest = join(tx.backup, 'manifest.json');
  writeFileSync(manifest, '{"version":1,"entries":[]}\n');
  assert.equal(inspectProjectRecovery(target).status, 'invalid');
  assert.throws(() => completeProjectRecovery(tx), { code: 'E_RECOVERY_STORE' });
  assert.throws(() => resolveProjectRecovery(target, tx.generation, tx.id), { code: 'E_RECOVERY_STORE' });
  assert.equal(readdirSync(join(tx.journal, 'records')).length, 2);
});

test("two competing installers get a single reservation", async t => {
  const parent = fixture(t), target = join(parent, 'project');
  const source = new URL('../.pbai4devs/scripts/lib/project-recovery.mjs', import.meta.url).href;
  const child = `
    const { startProjectRecovery } = await import(process.argv[1]);
    try {
      const { generation, id } = startProjectRecovery(process.argv[2], []);
      console.log(JSON.stringify({ generation, id }));
    } catch (error) {
      console.log(JSON.stringify({ code: error.code }));
    }
  `;
  const options = { timeout: 120000, windowsHide: true };
  const results = await Promise.all([1, 2].map(() => run(process.execPath, ['--input-type=module', '-e', child, source, target], options)));
  const attempts = results.map(result => JSON.parse(result.stdout));
  assert.equal(attempts.filter(attempt => attempt.id).length, 1);
  assert.ok(attempts.some(attempt => ['E_RECOVERY_BUSY', 'E_RECOVERY_PENDING', 'E_RECOVERY_STORE'].includes(attempt.code)));
  const state = inspectProjectRecovery(target);
  assert.equal(state.id, attempts.find(attempt => attempt.id).id);
  assert.equal(state.phase, 'begin');
  assert.equal(existsSync(target), false);
});
