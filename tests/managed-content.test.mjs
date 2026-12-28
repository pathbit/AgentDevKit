import { fixture, cli } from './managed-content-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { applyPlan, inspect, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { extractManagedBlock, managedBlockDigest } from '../.pbai4devs/scripts/lib/managed-content.mjs';

test('new and generated entry points import the real name of agents.md', async t => {
  const { root, put, read } = fixture(t);
  put('agents.md', '# Human instructions\n');
  await cli(root, ['init', '--agents', 'claude,antigravity']);
  assert.match(read('CLAUDE.md'), /^@agents\.md$/m);
  assert.match(read('GEMINI.md'), /^@\.\/agents\.md$/m);
  fs.renameSync(join(root, 'agents.md'), join(root, 'Agents.md'));
  synchronize({ root, output() {} });
  assert.match(read('CLAUDE.md'), /^@Agents\.md$/m);
  assert.match(read('GEMINI.md'), /^@\.\/Agents\.md$/m);
  assert.deepEqual(inspect(root).issues, []);
  await cli(root, ['sync']);
  await cli(root, ['doctor']);
});

test("the managed block keeps staged text and a further edit in the same file", t => {
  const { root, git, put, read } = fixture(t);
  put('AGENTS.md', '# Human instructions\n');
  put('.gitignore', '# Human ignore\n');
  git('add', '--', 'AGENTS.md', '.gitignore');
  const index = readFileSync(join(root, '.git/index'));
  const exclude = readFileSync(join(root, '.git/info/exclude'));
  const human = '# Human instructions\n\nHuman edit not staged yet.\n';
  put('AGENTS.md', human);
  const plan = planInstallation({ target: root, mode: 'init', clients: ['claude'] });
  const change = plan.changes.find(item => item.path === 'AGENTS.md');
  assert.equal(change?.stagedBlockAllowed, true);
  const expected = Buffer.from(change.content);
  applyPlan(plan);
  assert.deepEqual(readFileSync(join(root, 'AGENTS.md')), expected);
  assert.ok(read('AGENTS.md').startsWith(human));
  assert.match(extractManagedBlock(read('AGENTS.md')), /\.pbai4devs/);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.git/info/exclude')), exclude);
  assert.equal(read('.gitignore'), '# Human ignore\n');
});

test("CLI sync picks up agent sidecars created after installation", { timeout: 120000 }, async t => {
  const { root, git, put, read } = fixture(t);
  put('AGENTS.md', '# Human instructions\n');
  put('.gitignore', '# Human ignore\n');
  git('add', '--', 'AGENTS.md', '.gitignore');
  const index = readFileSync(join(root, '.git/index'));
  const exclude = readFileSync(join(root, '.git/info/exclude'));
  await cli(root, ['init', '--agents', 'claude,copilot', '--yes']);
  const source = '.pbai4devs/agents/notes-curator/AGENT.md';
  const claude = '.claude/agents/notes-curator.md';
  const copilot = '.github/agents/notes-curator.agent.md';
  put(source, '---\nname: notes-curator\ndescription: Reviews notes in read-only mode.\n---\n\n# Notes curator\n\nAnalyze only the requested file.\n');
  put('.pbai4devs/agents/notes-curator/claude.yaml', '---\nname: notes-curator\ndescription: Reviews notes in read-only mode.\ntools: Read, Grep\n---\n');
  put('.pbai4devs/agents/notes-curator/github.yaml', '---\nname: notes-curator\ndescription: Reviews notes in read-only mode.\ntools: [read, search]\n---\n');
  assert.equal(synchronize({ root, output() {} }).exitCode, 0);
  assert.equal(synchronize({ root, check: true, output() {} }).exitCode, 0);
  assert.doesNotMatch(read(claude), /^tools:/m);
  assert.doesNotMatch(read(copilot), /^tools:/m);
  const preview = await cli(root, ['sync', '--dry-run']);
  assert.ok(preview.plan.some(item => item.path === '.pbai4devs/mirrors.conf'));
  await cli(root, ['sync']);
  assert.match(read(claude), /^tools: Read, Grep$/m);
  assert.match(read(copilot), /^tools: \[read, search\]$/m);
  assert.match(read('.pbai4devs/mirrors.conf'), /native\|\.claude\/agents\/notes-curator\.md\|/);
  assert.match(read('.pbai4devs/mirrors.conf'), /native\|\.github\/agents\/notes-curator\.agent\.md\|/);
  await cli(root, ['sync', '--check']);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.git/info/exclude')), exclude);
  assert.equal(read('.gitignore'), '# Human ignore\n');
  assert.match(read('AGENTS.md'), /# Human instructions/);
});

test('diagnostics stop requiring a human file after its block is removed', async t => {
  const { root, put } = fixture(t);
  const path = '.claude/skills/local-retire/SKILL.md';
  const source = '.pbai4devs/skills/project/local-retire/SKILL.md';
  await cli(root, ['init', '--agents', 'claude']);
  put(source, '---\nname: local-retire\ndescription: Local resource to retire.\n---\n\n# Local resource\n');
  put(path, '# My review\n');
  await cli(root, ['sync']);
  fs.rmSync(join(root, source));
  synchronize({ root, output() {} });
  const derived = JSON.parse(readFileSync(join(root, '.pbai4devs/state/derived.json'), 'utf8'));
  assert.ok(derived.removedBlocks.includes(path));
  fs.rmSync(join(root, path));
  assert.equal(inspect(root).issues.some(issue => issue.path === path), false);
});

test("human entry files with their own letter case receive only the block and keep the index, CRLF and later changes", async t => {
  const { root, git, put, read } = fixture(t);
  const entries = {
    'agents.md': '\ufeff---\r\ncustom: project\r\n---\r\n\r\n# Human rules\r\n\r\nDo not change my workflow.',
    'claude.md': '# My Claude\r\n\r\nUse my tools.\r\n',
    'Gemini.md': '# My Gemini\r\n\r\nKeep my configuration.\r\n',
  };
  for (const [path, content] of Object.entries(entries)) put(path, content);
  git('add', '--all'); const index = git('ls-files', '--stage', '-z');
  const args = ['init', '--agents', 'claude,antigravity,codex', '--yes'];
  const preview = await cli(root, [...args, '--dry-run']);
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
  assert.ok(preview.plan.some(item => item.path === 'agents.md'));
  await cli(root, args);
  const state = JSON.parse(read('.pbai4devs/state/agentdevkit.json'));
  for (const [path, content] of Object.entries(entries)) {
    assert.ok(read(path).startsWith(content), path);
    assert.equal(state.files[path], undefined);
    assert.equal(state.blocks[path], managedBlockDigest(read(path)));
    assert.equal((read(path).match(/<!-- BEGIN AGENTDEVKIT -->/g) || []).length, 1);
  }
  assert.match(extractManagedBlock(read('claude.md')), /@agents\.md/);
  assert.match(extractManagedBlock(read('Gemini.md')), /@\.\/agents\.md/);
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) assert.ok(!readdirSync(root).includes(name));
  assert.equal(git('ls-files', '--stage', '-z'), index);
  const stable = Object.fromEntries(Object.keys(entries).map(path => [path, read(path)]));
  assert.equal((await cli(root, ['update', '--force'])).changed, false);
  put('agents.md', `${stable['agents.md']}\r\nMy later rule.\r\n`);
  const edited = read('agents.md');
  await cli(root, ['update']); await cli(root, ['doctor']); await cli(root, ['sync', '--check']);
  assert.equal(read('agents.md'), edited);
  assert.equal(git('ls-files', '--stage', '-z'), index);
});

test("skills, agents, commands and rules with the same name keep their metadata and only receive the reference", async t => {
  const { root, git, put, read } = fixture(t);
  const paths = {
    '.claude/skills/create-skill/SKILL.md': '---\nname: create-skill\ndescription: My definition\ncustom: true\n---\n\n# My skill\n\nRun the human routine.\n',
    '.claude/agents/reviewer.md': '---\nname: reviewer\ntools: Read\n---\n\n# My reviewer\n\nDo not change files.\n',
    '.claude/commands/prepare-dev.md': '# My preparation\n\nRead my README first.\n',
    '.claude/commands/diagnose.md': '',
    '.cursor/rules/security.mdc': '---\ndescription: My control\nalwaysApply: false\n---\n\n# My security\n',
  };
  for (const [path, content] of Object.entries(paths)) put(path, content);
  git('add', '--all'); const index = git('ls-files', '--stage', '-z');
  await cli(root, ['init', '--agents', 'claude,cursor', '--yes']);
  const plan = planInstallation({ target: root, mode: 'update' });
  const state = JSON.parse(read('.pbai4devs/state/agentdevkit.json'));
  for (const [path, content] of Object.entries(paths)) {
    assert.ok(read(path).startsWith(content), path);
    assert.match(extractManagedBlock(read(path)), /\.pbai4devs\//);
    assert.equal(state.files[path], undefined, path);
    assert.equal(state.blocks[path], managedBlockDigest(read(path)), path);
    assert.ok(!plan.ownedOutputs.includes(path), path);
  }
  await cli(root, ['doctor']); await cli(root, ['sync', '--check']);
  await cli(root, ['agents', 'codex']);
  for (const [path, content] of Object.entries(paths)) {
    assert.ok(read(path).startsWith(content), path);
    assert.equal(extractManagedBlock(read(path)), null, path);
  }
  assert.equal(git('ls-files', '--stage', '-z'), index);
});
