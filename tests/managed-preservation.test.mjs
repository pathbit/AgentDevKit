import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { mergeManagedContent } from '../.pbai4devs/scripts/lib/managed-content.mjs';
import { mergeTomlContent } from './fixtures/legacy-toml-writer.mjs';
import { planLocalIgnore, applyLocalIgnore, checkLocalIgnore } from '../.pbai4devs/scripts/lib/gitignore.mjs';
import { checkManagedBlocks } from '../.pbai4devs/scripts/check-resources/SCRIPT.mjs';

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'agentdevkit-preservation-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  const git = (...args) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  return { root, put, git };
}

test("visible clients keep instructions and index; credentials are diagnosed", t => {
  const { root, put, git } = fixture(t);
  assert.equal(git('init', '--quiet').status, 0);
  put('.claude/skills/my-skill/SKILL.md', '# My skill\n');
  assert.equal(git('add', '.claude/skills/my-skill/SKILL.md').status, 0);
  const index = git('ls-files', '--stage', '-z').stdout;
  const outputs = ['.claude/skills/kit/SKILL.md', '.agents/agents/kit.md'];
  applyLocalIgnore(planLocalIgnore(root, { outputs }));
  assert.equal(checkLocalIgnore(planLocalIgnore(root, { outputs })).ok, true);
  for (const path of [...outputs, '.agent-tests/result.json', '.PLAYWRIGHT-MCP/report.txt', '.claude/auth.json', '.claude/settings.local.json', '.claude/.LOCAL/cache', '.claude/nested/CREDENTIALS.JSON']) assert.equal(git('check-ignore', '--no-index', path).status, 1, path);
  for (const path of ['.claude/skills/my-skill/SKILL.md', '.claude/settings.json', '.agents/agents/my-agent.md', '.claude/.env.example']) assert.equal(git('check-ignore', '--no-index', path).status, 1, path);
  assert.equal(git('check-ignore', '--no-index', 'src/auth.json').status, 1);
  put('.gitignore', '!/.claude/\n!/.agents/\n');
  applyLocalIgnore(planLocalIgnore(root, { outputs }));
  for (const path of ['.claude/skills/my-skill/SKILL.md', '.claude/settings.json', '.agents/agents/my-agent.md', '.claude/.env.example']) assert.equal(git('check-ignore', '--no-index', path).status, 1, path);
  for (const path of ['.claude/auth.json', '.claude/settings.local.json', '.claude/.LOCAL/cache']) assert.equal(git('check-ignore', '--no-index', path).status, 1, path);
  put('.claude/auth.json', '{"fixture":true}\n');
  assert.ok(checkLocalIgnore(planLocalIgnore(root)).pending.some(item => item.code === 'private-file-visible' && item.path === '.claude/auth.json'));
  assert.equal(git('ls-files', '--stage', '-z').stdout, index);
});

test("migration keeps human rules and allows opting in a whole folder", t => {
  const { root, put, git } = fixture(t);
  assert.equal(git('init', '--quiet').status, 0);
  const original = '# Human rule\nmy-folder/\n# BEGIN AGENTDEVKIT LOCAL 0123456789abcdef\n/.claude/\n# END AGENTDEVKIT LOCAL 0123456789abcdef\n';
  writeFileSync(join(root, '.git/info/exclude'), original);
  applyLocalIgnore(planLocalIgnore(root, { outputs: ['.claude/skills/kit/SKILL.md'] }));
  assert.equal(git('check-ignore', '.claude/settings.json').status, 0);
  assert.equal(git('check-ignore', '.claude/skills/kit/SKILL.md').status, 0);
  assert.ok(readFileSync(join(root, '.git/info/exclude'), 'utf8').startsWith('# Human rule\nmy-folder/\n'));
  assert.deepEqual(readFileSync(join(root, '.git/info/exclude'), 'utf8'), original);
  assert.ok(checkLocalIgnore(planLocalIgnore(root)).pending.some(item => item.code === 'shared-ignore-legacy'));
  put('.gitignore', '!/.claude/\n');
  applyLocalIgnore(planLocalIgnore(root, { outputs: ['.claude/skills/kit/SKILL.md'] }));
  assert.equal(git('check-ignore', '.claude/settings.json').status, 1);
  assert.equal(git('check-ignore', '.claude/skills/kit/SKILL.md').status, 1);
  assert.ok(readFileSync(join(root, '.git/info/exclude'), 'utf8').startsWith('# Human rule\nmy-folder/\n'));
});

test("a human .gitignore is kept and visible credentials are reported", t => {
  const { root, put, git } = fixture(t);
  assert.equal(git('init', '--quiet').status, 0);
  put('.claude/.gitignore', '# Human rules\nmy-folder/\n');
  for (const path of ['.claude/auth.json', '.claude/private.local.json', '.claude/.LOCAL/cache/data']) put(path, 'private fixture\n');
  applyLocalIgnore(planLocalIgnore(root, { outputs: [] }));
  for (const path of ['.claude/auth.json', '.claude/private.local.json', '.claude/.LOCAL/cache/data']) {
    assert.equal(git('check-ignore', '--no-index', path).status, 1, path);
    assert.ok(checkLocalIgnore(planLocalIgnore(root)).pending.some(item => item.code === 'private-file-visible' && item.path === path));
  }
  assert.equal(readFileSync(join(root, '.claude/.gitignore'), 'utf8'), '# Human rules\nmy-folder/\n');
});

test("a nested project keeps public examples and isolates private rules", t => {
  const { root, put, git } = fixture(t);
  assert.equal(git('init', '--quiet').status, 0);
  const nested = join(root, 'packages/example');
  put('packages/example/.gitignore', '!/.claude/\n');
  put('packages/example/.claude/.env.example', 'TOKEN=\n');
  put('packages/example/.claude/.env', 'private fixture\n');
  applyLocalIgnore(planLocalIgnore(nested, { outputs: ['.claude/skills/kit/SKILL.md'] }));
  assert.equal(git('check-ignore', '--no-index', 'packages/example/.claude/.env.example').status, 1);
  assert.equal(git('check-ignore', '--no-index', 'packages/example/.claude/.env').status, 1);
  assert.ok(checkLocalIgnore(planLocalIgnore(nested)).pending.some(item => item.code === 'private-file-visible' && item.path === '.claude/.env'));
  assert.equal(git('check-ignore', '--no-index', 'packages/other/.claude/.env').status, 1);
});

test('privacy probes do not follow symlinked native roots', t => {
  const { root, git } = fixture(t);
  assert.equal(git('init', '--quiet').status, 0);
  const external = mkdtempSync(join(tmpdir(), 'agentdevkit-external-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  writeFileSync(join(external, 'auth.json'), 'preserve outside\n');
  writeFileSync(join(external, '.gitignore'), '!.playwright-*/\n');
  writeFileSync(join(root, '.gitignore'), '!/.claude/.playwright-mcp/\n');
  try { symlinkSync(external, join(root, '.claude'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Links are not available.'); return; } throw error; }
  const plan = planLocalIgnore(root, { outputs: [] });
  assert.equal(checkLocalIgnore(plan).pending.some(item => item.path.startsWith('.claude/')), false);
  assert.doesNotThrow(() => applyLocalIgnore(plan));
  const unsafe = planLocalIgnore(root, { outputs: ['.claude/skills/kit.md'] });
  assert.ok(checkLocalIgnore(unsafe).pending.some(item => item.code === 'output-unavailable' && item.path === '.claude/skills/kit.md'));
  assert.doesNotThrow(() => applyLocalIgnore(unsafe));
  assert.equal(readFileSync(join(external, 'auth.json'), 'utf8'), 'preserve outside\n');
  assert.equal(readFileSync(join(external, '.gitignore'), 'utf8'), '!.playwright-*/\n');
});

test('a planned probe is checked again if a folder becomes a link', t => {
  const { root, git } = fixture(t); assert.equal(git('init', '--quiet').status, 0);
  const external = mkdtempSync(join(tmpdir(), 'agentdevkit-race-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  mkdirSync(join(root, '.claude/logs'), { recursive: true });
  const plan = planLocalIgnore(root);
  renameSync(join(root, '.claude/logs'), join(root, '.claude/logs-original'));
  try { symlinkSync(external, join(root, '.claude/logs'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Links are not available.'); return; } throw error; }
  assert.doesNotThrow(() => checkLocalIgnore(plan));
  assert.doesNotThrow(() => applyLocalIgnore(plan));
});

test("a directory exception does not cross a junction inside the client", t => {
  const { root, git } = fixture(t);
  assert.equal(git('init', '--quiet').status, 0);
  const external = mkdtempSync(join(tmpdir(), 'agentdevkit-child-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  writeFileSync(join(external, 'auth.json'), 'external\n');
  mkdirSync(join(root, '.claude'));
  writeFileSync(join(root, '.gitignore'), '!/.claude/logs/\n');
  try { symlinkSync(external, join(root, '.claude/logs'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Links are not available.'); return; } throw error; }
  const plan = planLocalIgnore(root);
  assert.equal(checkLocalIgnore(plan).pending.some(item => item.path.startsWith('.claude/logs/')), false);
  assert.doesNotThrow(() => applyLocalIgnore(plan));
  assert.equal(readFileSync(join(external, 'auth.json'), 'utf8'), 'external\n');
});

test("the checker verifies only our block and requires no metadata in human Markdown", t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/skills/demo/SKILL.md', '# Source\n');
  const mixed = mergeManagedContent('Human text without H1 or YAML.\n[Private link](missing.md)\n', 'Read [source](../../../.pbai4devs/skills/demo/SKILL.md).');
  put('.claude/skills/demo/SKILL.md', mixed.text);
  assert.doesNotThrow(() => checkManagedBlocks(root, { '.claude/skills/demo/SKILL.md': mixed.sha256 }));
  put('.claude/skills/demo/SKILL.md', mixed.text.replace('Read [source]', 'Other [source]'));
  assert.throws(() => checkManagedBlocks(root, { '.claude/skills/demo/SKILL.md': mixed.sha256 }));
});

test("the checker resolves Gemini includes from the project root", t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/commands/demo/COMMAND.md', '# Source\n');
  const mixed = mergeTomlContent('description = "My command"\nprompt = "My instruction"\n', '@{.pbai4devs/commands/demo/COMMAND.md}');
  put('.gemini/commands/demo.toml', mixed.text);
  assert.doesNotThrow(() => checkManagedBlocks(root, { '.gemini/commands/demo.toml': mixed.sha256 }));
});

test('the checker treats the Antigravity Markdown include as a link', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/rules/demo/RULE.md', '# Rule\n');
  const mixed = mergeManagedContent('# Human rule\n', '@[source](../../.pbai4devs/rules/demo/RULE.md)');
  put('.agent/rules/demo.md', mixed.text);
  assert.doesNotThrow(() => checkManagedBlocks(root, { '.agent/rules/demo.md': mixed.sha256 }));
});
