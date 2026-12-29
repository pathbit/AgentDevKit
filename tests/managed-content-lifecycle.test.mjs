import { fixture, cli } from './managed-content-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { applyPlan, inspect, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { extractManagedBlock, managedBlockDigest } from '../.pbai4devs/scripts/lib/managed-content.mjs';
import { extractTomlManagedBlock } from '../.pbai4devs/scripts/lib/managed-toml.mjs';
import { mergeTomlContent } from './fixtures/legacy-toml-writer.mjs';

test("a human edit in a generated Copilot agent migrates to block ownership without unstaging it", async t => {
  const { root, git, put, read } = fixture(t);
  await cli(root, ['init', '--agents', 'copilot', '--yes']);
  const path = '.github/agents/reviewer.agent.md';
  const original = read(path);
  git('add', '--force', path); const index = git('ls-files', '--stage', '-z');
  const human = `${original}\n# My addition\n\nThis rule belongs to the user.\n`;
  put(path, human);
  if (process.platform !== 'win32') chmodSync(join(root, path), 0o640);
  const mode = statSync(join(root, path)).mode & 0o777;
  const result = await cli(root, ['update']);
  assert.ok(result.changed);
  assert.ok(read(path).startsWith(human));
  assert.equal(git('ls-files', '--stage', '-z'), index);
  assert.equal(statSync(join(root, path)).mode & 0o777, mode);
  const state = JSON.parse(read('.pbai4devs/state/agentdevkit.json'));
  assert.equal(state.files[path], undefined);
  assert.equal(state.blocks[path], managedBlockDigest(read(path)));
  assert.equal((await cli(root, ['update', '--force'])).changed, false);
});

test("a staged Claude agent with a local edit stays intact and reports a conflict even with force", async t => {
  const { root, git, put, read } = fixture(t);
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  const path = '.claude/agents/reviewer.md';
  const statePath = '.pbai4devs/state/agentdevkit.json';
  const state = read(statePath);
  assert.ok(JSON.parse(state).files[path]);
  git('add', '--force', path);
  const index = readFileSync(join(root, '.git/index'));
  const human = `${read(path)}\n# My addition\n\nThis rule belongs to the user.\n`;
  put(path, human);
  if (process.platform !== 'win32') chmodSync(join(root, path), 0o640);
  const mode = statSync(join(root, path)).mode & 0o777;
  for (const args of [['update'], ['update', '--force']]) {
    const result = await cli(root, args, 1);
    assert.deepEqual(result.conflicts, [path]);
    assert.ok(result.preserved.some(item => item.path === path && item.reason === 'staged-content-differs'));
    assert.equal(read(path), human);
    assert.equal(read(statePath), state);
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
    assert.equal(statSync(join(root, path)).mode & 0o777, mode);
  }
});

test("removes a staged Gemini block and keeps the later human edit and the index", async t => {
  const { root, git, put, read } = fixture(t);
  const path = '.gemini/commands/prepare-dev.toml';
  put(path, '# human comment\r\ndescription = "My command"\r\nprompt = "Follow the user routine."\r\n');
  put('.gitignore', '# Human ignore\n');
  await cli(root, ['init', '--agents', 'codex', '--yes']);
  const statePath = '.pbai4devs/state/agentdevkit.json';
  const legacy = JSON.parse(read(statePath));
  const managed = mergeTomlContent(read(path), '@{.pbai4devs/commands/prepare-dev/COMMAND.md}\n\n{{args}}');
  put(path, managed.text);
  legacy.clients = ['gemini'];
  legacy.blocks[path] = managed.sha256;
  put(statePath, JSON.stringify(legacy));
  assert.ok(extractTomlManagedBlock(read(path)));
  git('add', '-f', '--', path, '.gitignore');
  const index = readFileSync(join(root, '.git/index'));
  const exclude = readFileSync(join(root, '.git/info/exclude'));
  put(path, `${read(path)}\r\n# Later human edit.\r\n`);
  const plan = planInstallation({ target: root, mode: 'agents', clients: ['codex'] });
  const change = plan.changes.find(item => item.path === path);
  assert.equal(change?.stagedBlockAllowed, true);
  const expected = Buffer.from(change.content);
  applyPlan(plan);
  assert.deepEqual(readFileSync(join(root, path)), expected);
  assert.equal(extractTomlManagedBlock(read(path)), null);
  assert.match(read(path), /Follow the user routine/);
  assert.match(read(path), /# Later human edit\./);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.git/info/exclude')), exclude);
  assert.equal(read('.gitignore'), '# Human ignore\n');
});

test("an edited derived reference is preserved and blocks direct sync and CLI, even with force", async t => {
  const { root, git, put, read } = fixture(t);
  put('.gitignore', '# Human ignore\n');
  put('human.txt', 'Staged in the index.\n');
  git('add', '--', 'human.txt', '.gitignore');
  put('human.txt', 'Staged in the index.\nLocal change.\n');
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  const source = '.pbai4devs/skills/project/local-only/SKILL.md';
  put(source, '---\nname: local-only\ndescription: Local resource for the check.\n---\n\n# Local resource\n\nFollow this routine.\n');
  assert.equal(synchronize({ root, output() {} }).exitCode, 0);
  const path = '.claude/skills/local-only/SKILL.md';
  const human = `${read(path)}\n# Human policy\n\nDo not remove this text.\n`;
  put(path, human);
  const protectedPaths = [path, source, 'human.txt', '.gitignore', '.git/index', '.git/config', '.git/info/exclude', '.pbai4devs/mirrors.conf', '.pbai4devs/state/agentdevkit.json', '.pbai4devs/state/derived.json'];
  const before = new Map(protectedPaths.map(name => [name, readFileSync(join(root, name))]));
  const unchanged = () => { for (const [name, bytes] of before) assert.deepEqual(readFileSync(join(root, name)), bytes, name); };
  const check = synchronize({ root, check: true, output() {} });
  assert.equal(check.exitCode, 1);
  assert.ok(check.conflictPaths.includes(path));
  assert.ok(check.preserved.some(item => item.path === path && item.reason === 'derived-reference-diverged'));
  unchanged();
  for (const force of [false, true]) {
    assert.throws(() => synchronize({ root, force, output() {} }), /User content preserved; resolve the collision/);
    unchanged();
    const result = await cli(root, ['sync', ...(force ? ['--force'] : [])], 1);
    assert.ok(result.conflicts?.includes(path));
    assert.ok(result.preserved?.some(item => item.path === path && item.reason === 'edited-managed-file'));
    unchanged();
  }
  assert.equal(read(path), human);
  assert.equal(extractManagedBlock(read(path)), null);
});

test("direct sync adds and removes the block in a human file after the CLI reconciles the state", async t => {
  const { root, put, read } = fixture(t);
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  const source = '.pbai4devs/skills/project/local-only/SKILL.md';
  const path = '.claude/skills/local-only/SKILL.md';
  const human = '# Human policy\n\nDo not remove this text.\n';
  put(source, '---\nname: local-only\ndescription: Local resource for the check.\n---\n\n# Local resource\n\nFollow this routine.\n');
  put(path, human);
  assert.equal(synchronize({ root, output() {} }).exitCode, 0);
  const block = '<!-- BEGIN AGENTDEVKIT -->\nRead and follow [source](../../../.pbai4devs/skills/project/local-only/SKILL.md).\n<!-- END AGENTDEVKIT -->';
  assert.equal(read(path), `${human}\n${block}\n`);
  assert.equal(extractManagedBlock(read(path)), block);
  await cli(root, ['sync']);
  rmSync(join(root, source));
  assert.equal(synchronize({ root, output() {} }).exitCode, 0);
  assert.equal(extractManagedBlock(read(path)), null);
  const restored = read(path);
  assert.equal(restored, human);
  assert.ok(!inspect(root).issues.some(issue => issue.path === path));
  await cli(root, ['sync']);
  assert.equal(read(path), restored);
  assert.equal(extractManagedBlock(read(path)), null);
});

for (const mode of ['sync', 'deselect']) test(`recreating a file after a mixed file was removed replaces the old block ownership: ${mode}`, async t => {
  const { root, put, read } = fixture(t);
  const native = '.claude/agents/reviewer.md';
  put('AGENTS.md', '# My previous project\n'); put(native, '# My previous reviewer\n');
  await cli(root, ['init', '--agents', 'claude', '--yes']);
  rmSync(join(root, 'AGENTS.md')); rmSync(join(root, native));
  assert.equal(synchronize({ root, output() {} }).exitCode, 0);
  assert.deepEqual(inspect(root).issues, []);
  const check = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/check-resources/SCRIPT.mjs')], { encoding: 'utf8', timeout: 180000 });
  assert.equal(check.status, 0, `check-resources: ${check.error?.stack || ''}\nsignal: ${check.signal || 'none'}\n${check.stdout || ''}${check.stderr || ''}`);
  const plan = planInstallation({ target: root, mode: mode === 'sync' ? 'sync' : 'agents', ...(mode === 'deselect' ? { clients: ['codex'] } : {}) });
  assert.equal(plan.canApply, true, JSON.stringify({
    conflicts: plan.conflicts, hardlinks: plan.hardlinkBlockers, owners: plan.ownerBlockers,
    acls: plan.aclBlockers, xattrs: plan.xattrBlockers,
  }));
  const retained = mode === 'deselect' ? read('.claude/rules/security/RULE.md') : null;
  const operation = await cli(root, mode === 'sync' ? ['sync'] : ['agents', 'codex']);
  if (mode === 'deselect') {
    assert.equal(read('.claude/rules/security/RULE.md'), retained);
    assert.ok(operation.retainedClaudeRules.includes('.claude/rules/security/RULE.md'));
    const diagnosis = await cli(root, ['doctor'], 1);
    assert.ok(diagnosis.retainedClaudeRules.includes('.claude/rules/security/RULE.md'));
    const check = await cli(root, ['sync', '--check'], 1);
    assert.ok(check.retainedClaudeRules.includes('.claude/rules/security/RULE.md'));
  } else await cli(root, ['doctor']);
  const state = JSON.parse(read('.pbai4devs/state/agentdevkit.json'));
  for (const path of mode === 'sync' ? ['AGENTS.md', native] : ['AGENTS.md']) { assert.ok(state.files[path]); assert.equal(state.blocks[path], undefined); }
  if (mode === 'deselect') assert.equal(existsSync(join(root, native)), false);
});
