import { fixture, cli } from './managed-content-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { extractManagedBlock } from '../.pbai4devs/scripts/lib/managed-content.mjs';

test("a human edit during planning cannot enter only the snapshot hash", t => {
  const { root, put, read } = fixture(t);
  const path = join(root, 'AGENTS.md'), original = '# Original human rule\n';
  put('AGENTS.md', original);
  const newer = '# Human edit during planning\n';
  const originalRead = fs.readFileSync;
  let reads = 0;
  fs.readFileSync = (file, ...args) => {
    if (String(file) === path && ++reads === 3) writeFileSync(path, newer);
    return originalRead(file, ...args);
  };
  syncBuiltinESMExports();
  try { assert.throws(() => planInstallation({ target: root, clients: ['claude'] }), { code: 'E_CHANGED' }); }
  finally { fs.readFileSync = originalRead; syncBuiltinESMExports(); }
  assert.equal(read('AGENTS.md'), newer);
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
});

for (const window of ['backup', 'temporary-write']) test(`a human edit during ${window} stops the old content from being published`, t => {
  const { root, put, read } = fixture(t);
  const path = join(root, 'AGENTS.md'), original = '# My instructions\n';
  put('AGENTS.md', original);
  const plan = planInstallation({ target: root, clients: ['claude'] });
  const newer = '# Concurrent human change\n';
  const originalWrite = fs.writeFileSync;
  let injected = false;
  fs.writeFileSync = (file, ...args) => {
    const result = originalWrite(file, ...args);
    const value = String(file).replaceAll('\\', '/');
    const selected = window === 'backup' ? value.includes('/.pbai4devs/.local/agentdevkit/backups/') && value.endsWith('/AGENTS.md')
      : value.includes('/stage/AGENTS.md.agentdevkit-');
    if (!injected && selected) { injected = true; originalWrite(path, newer); }
    return result;
  };
  syncBuiltinESMExports();
  try { assert.throws(() => applyPlan(plan), { code: 'E_CHANGED' }); }
  finally { fs.writeFileSync = originalWrite; syncBuiltinESMExports(); }
  assert.equal(injected, true);
  assert.equal(read('AGENTS.md'), newer);
});

test("a human file created after it was seen missing is not overwritten, even with force", t => {
  const { root, read } = fixture(t);
  const path = join(root, 'AGENTS.md'), human = '# Created during planning\n';
  const originalRead = fs.readFileSync;
  let injected = false;
  fs.readFileSync = (file, ...args) => {
    const value = String(file).replaceAll('\\', '/');
    if (!injected && value.endsWith('/AGENTS.md') && value.includes('/agentdevkit-') && String(file) !== path && !value.includes('/.pbai4devs/')) {
      injected = true; writeFileSync(path, human);
    }
    return originalRead(file, ...args);
  };
  syncBuiltinESMExports();
  try { assert.throws(() => planInstallation({ target: root, clients: ['claude'], force: true }), { code: 'E_CHANGED' }); }
  finally { fs.readFileSync = originalRead; syncBuiltinESMExports(); }
  assert.equal(injected, true);
  assert.equal(read('AGENTS.md'), human);
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
});

test("an installer failure keeps the human edit, its identity and the backup", t => {
  const { root, put, read } = fixture(t);
  const path = join(root, 'AGENTS.md'), original = '# My instructions\n', human = '# Human change\n';
  put('AGENTS.md', original);
  const plan = planInstallation({ target: root, clients: ['claude'] });
  const failure = new Error('Failure after AgentDevKit wrote its files.');
  let edited;
  plan.changes.push({ path: 'injected-failure.txt', action: 'create', beforeHash: null, get content() {
    assert.match(read('AGENTS.md'), /BEGIN AGENTDEVKIT/);
    writeFileSync(path, human);
    edited = statSync(path, { bigint: true });
    throw failure;
  } });
  assert.throws(() => applyPlan(plan), error => error === failure);
  assert.throws(() => applyPlan(plan), error => error.code === 'E_RECOVERY_PENDING');
  assert.equal(read('AGENTS.md'), human);
  const previous = JSON.parse(readFileSync(join(failure.recovery.backup, 'manifest.json'))).entries.find(entry => entry.path === 'AGENTS.md');
  assert.equal(readFileSync(join(failure.recovery.backup, 'blobs', previous.blob), 'utf8'), original);
  const remaining = statSync(path, { bigint: true });
  assert.equal(remaining.ino, edited.ino); assert.equal(remaining.dev, edited.dev); assert.equal(remaining.mode, edited.mode);
});

for (const corruption of ['changed', 'duplicated', 'incomplete']) test(`a ${corruption} block is not replaced, even with force`, async t => {
  const { root, put, read } = fixture(t);
  put('AGENTS.md', '# My project\n');
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  const source = read('AGENTS.md');
  const broken = corruption === 'changed' ? source.replace('Read and follow', 'My change: read')
    : corruption === 'duplicated' ? `${source}\n${extractManagedBlock(source)}\n`
      : source.replace('<!-- END AGENTDEVKIT -->', '<!-- human end -->');
  assert.notEqual(broken, source);
  put('AGENTS.md', broken); const state = read('.pbai4devs/state/agentdevkit.json');
  for (const args of [['update'], ['update', '--force']]) {
    const result = await cli(root, args, 1);
    assert.equal(result.error.code, 'E_MANAGED_BLOCK');
    assert.equal(read('AGENTS.md'), broken);
    assert.equal(read('.pbai4devs/state/agentdevkit.json'), state);
  }
});

test("deselecting a client does not remove a tampered block or its human file", async t => {
  const { root, put, read } = fixture(t);
  const path = '.claude/agents/reviewer.md';
  put(path, '# My reviewer\n');
  await cli(root, ['init', '--agents', 'claude,codex', '--yes']);
  const modified = read(path).replace('Read and follow', 'Human text inside the block');
  assert.notEqual(modified, read(path));
  put(path, modified); const before = read('.pbai4devs/state/agentdevkit.json');
  const result = await cli(root, ['agents', 'codex', '--force'], 1);
  assert.equal(result.error.code, 'E_MANAGED_BLOCK');
  assert.equal(read(path), modified);
  assert.equal(read('.pbai4devs/state/agentdevkit.json'), before);
});

test("cleanup keeps human metadata even when the body still looks like a pointer", async t => {
  const { root, put, read } = fixture(t);
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  const source = '.pbai4devs/skills/project/local-known/SKILL.md';
  put(source, '---\nname: local-known\ndescription: My local skill.\n---\n\n# Local skill\n\nUse this routine.\n');
  await cli(root, ['sync']);
  const path = '.claude/skills/local-known/SKILL.md';
  const changed = read(path).replace('description: My local skill.', 'description: Metadata changed by the user.');
  assert.notEqual(changed, read(path));
  put(path, changed); rmSync(join(root, source));
  const plan = planInstallation({ target: root, mode: 'sync', force: true });
  assert.ok(!plan.changes.some(change => change.path === path));
  await cli(root, ['sync', '--force']);
  assert.equal(read(path), changed);
  assert.equal(JSON.parse(read('.pbai4devs/state/agentdevkit.json')).files[path], undefined);
});

test("a marker copied into a file without ownership does not authorize its removal", async t => {
  const { root, put, read } = fixture(t);
  const path = '.claude/skills/existing/SKILL.md';
  const content = '---\nname: existing\ndescription: My definition.\n---\n\n# My definition\n\n<!-- generated: sync-agents -->\nRead and follow [source](../../../.pbai4devs/skills/project/create-skill/SKILL.md).\n';
  put(path, content);
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  await cli(root, ['update', '--force']);
  assert.equal(read(path), content);
  const state = JSON.parse(read('.pbai4devs/state/agentdevkit.json'));
  assert.equal(state.files[path], undefined); assert.equal(state.blocks[path], undefined);
});
