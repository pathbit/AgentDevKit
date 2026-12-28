import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from '../src/cli.mjs';
import { applyPlan, inspect, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { gitPathsOverlap } from '../.pbai4devs/scripts/lib/git-environment.mjs';
import { extractManagedBlock, managedBlockDigest, mergeManagedContent } from '../.pbai4devs/scripts/lib/managed-content.mjs';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = content => createHash('sha256').update(content).digest('hex');
const put = (root, path, content) => { const file = join(root, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); };

function fixture(t) {
  mkdirSync(join(repository, '.agent-tests'), { recursive: true });
  const directory = mkdtempSync(join(repository, '.agent-tests/coexistence-'));
  const root = join(directory, 'project'); mkdirSync(root);
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const git = (...args) => {
    const value = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    assert.equal(value.status, 0, value.stderr); return value.stdout;
  };
  git('init', '--quiet');
  return { root, directory, git };
}

function link(t, target, path, type = 'file') {
  mkdirSync(dirname(path), { recursive: true });
  try { symlinkSync(target, path, type); return true; }
  catch (error) {
    if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Symbolic links are unavailable.'); return false; }
    throw error;
  }
}

function snapshot(root, paths) {
  return Object.fromEntries(paths.map(path => {
    const file = join(root, path), info = lstatSync(file);
    return [path, { mode: info.mode & 0o777, ...(info.isSymbolicLink()
      ? { kind: 'symlink', target: readlinkSync(file) }
      : { kind: 'file', hash: hash(readFileSync(file)) }) }];
  }));
}

async function cli(root, args, expected = 0) {
  let stdout = '';
  const code = await main([...args, '--target', root, '--json'], { stdout: { write: value => { stdout += value; } } });
  const value = JSON.parse(stdout);
  assert.equal(code, expected, stdout);
  assert.equal(value.ok, expected === 0, stdout);
  return value;
}

test("the Windows overlay rule allows a destination different from a staged link", { timeout: 120000 }, t => {
  const { root, git } = fixture(t);
  put(root, 'AGENTS.md', '# human rules\n');
  if (!link(t, 'AGENTS.md', join(root, 'CLAUDE.md'))) return;
  git('add', '--all');
  const index = readFileSync(join(root, '.git/index'));
  assert.equal(gitPathsOverlap('CLAUDE.md', '.agents/agents/reviewer.md', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap('CLAUDE.md', 'AGENTS.md', { root, platform: 'win32' }), true);
  assert.equal(gitPathsOverlap('CLAUDE.md', 'AGENTS.md', { root, platform: 'win32', allowMissingTarget: true }), false);
  assert.equal(gitPathsOverlap('CLAUDE.md/nested', '.agents/agents/reviewer.md', { root, platform: 'win32', allowMissingTarget: true }), true);
  const plan = planInstallation({ target: root, mode: 'init', clients: ['antigravity', 'codex', 'claude', 'copilot'] });
  assert.ok(plan.changes.some(change => change.path === '.agents/agents/reviewer.md' && change.action === 'create'));
  assert.ok(plan.preserved.some(item => item.path === 'CLAUDE.md' && item.reason === 'symbolic-link'));
  applyPlan(plan);
  assert.equal(readlinkSync(join(root, 'CLAUDE.md')), 'AGENTS.md');
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("keeps stable links with several clients side by side and checks the Windows overlay", { timeout: 120000 }, t => {
  const { root, directory, git } = fixture(t);
  for (const [path, content] of Object.entries({ 'AGENTS.md': '# rules\n', 'packages/core/README.md': '# package\n', '.claude/skills/triage/SKILL.md': '# triage\n', '.claude/skills/triage/REFERENCE.md': '# reference\n', '.claude/agents/reviewer.md': '# reviewer\n', '.claude/.gitignore': 'private.json\n', '.github/agents/reviewer.agent.md': '# reviewer\n' })) put(root, path, content);
  put(directory, 'outside/config.json', '{"human":true}\n');
  if (!link(t, 'AGENTS.md', join(root, 'CLAUDE.md')) || !link(t, 'packages/core/README.md', join(root, 'README.md'))
    || !link(t, '../.claude/skills', join(root, '.codex/skills'), 'dir') || !link(t, '../../outside/config.json', join(root, '.claude/settings.local.json'))) return;
  git('add', '--all');
  const index = readFileSync(join(root, '.git/index')), config = readFileSync(join(root, '.git/config'));
  const linkPaths = ['CLAUDE.md', 'README.md', '.codex/skills', '.claude/settings.local.json'];
  const before = snapshot(root, linkPaths), outside = readFileSync(join(directory, 'outside/config.json'));
  const output = '.claude/agents/performance-analyst.md';
  const identities = Object.fromEntries(['.', '.claude', '.claude/agents', ...linkPaths].map(path => {
    const info = lstatSync(join(root, path), { bigint: true });
    return [path, { dev: String(info.dev), ino: String(info.ino), link: info.isSymbolicLink() }];
  }));
  for (const path of ['CLAUDE.md', 'README.md', '.claude/settings.local.json'])
    assert.equal(gitPathsOverlap(path, output, { root, platform: 'win32', allowMissingTarget: true }), false, `${path}: ${JSON.stringify(identities)}`);
  let plan;
  try { plan = planInstallation({ target: root, mode: 'init', clients: ['codex', 'claude', 'copilot'] }); }
  catch (error) { error.message += `; lstat: ${JSON.stringify(identities)}`; throw error; }
  assert.ok(plan.changes.some(change => change.path === output && change.action === 'create'));
  applyPlan(plan);
  assert.doesNotThrow(() => planInstallation({ target: root, mode: 'update' }));
  assert.deepEqual(snapshot(root, linkPaths), before);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.git/config')), config);
  assert.deepEqual(readFileSync(join(directory, 'outside/config.json')), outside);
});

test("install and update over configured agents keep files, links and the index", async t => {
  const { root, directory, git } = fixture(t);
  const files = {
    'AGENTS.md': '# Project rules\n\nKeep the existing workflow.\n',
    'packages/core/README.md': '# Existing package\n',
    '.claude/skills/triage/SKILL.md': '# Existing triage\n',
    '.claude/skills/triage/REFERENCE.md': '# Existing reference\n\nRead [manual](https://example.com/manual).\n',
    '.claude/agents/reviewer.md': '# Existing reviewer\n\nUse the project conventions.\n',
    '.claude/.gitignore': 'private-settings.json\n',
    '.github/agents/reviewer.agent.md': '# Existing Copilot reviewer\n',
  };
  for (const [path, content] of Object.entries(files)) put(root, path, content);
  put(directory, 'outside/config.json', '{"existing":true}\n');
  if (!link(t, 'AGENTS.md', join(root, 'CLAUDE.md'))
    || !link(t, 'packages/core/README.md', join(root, 'README.md'))
    || !link(t, '../.claude/skills', join(root, '.codex/skills'), 'dir')
    || !link(t, '../../outside/config.json', join(root, '.claude/settings.local.json'))) return;
  const paths = [...Object.keys(files), 'CLAUDE.md', 'README.md', '.codex/skills', '.claude/settings.local.json'];
  git('add', '--all');
  const before = snapshot(root, paths), index = git('ls-files', '--stage', '-z'), staged = git('diff', '--cached', '--binary');
  const outside = readFileSync(join(directory, 'outside/config.json'));
  const args = ['init', '--yes', '--agents', 'codex,claude,copilot'];
  const preview = await cli(root, [...args, '--dry-run']);
  assert.ok(preview.preserved.some(item => item.path === 'CLAUDE.md' && item.reason === 'symbolic-link'));
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
  assert.deepEqual(snapshot(root, paths), before);
  const installed = await cli(root, args);
  for (const path of ['CLAUDE.md', 'README.md', '.claude/agents/reviewer.md', '.github/agents/reviewer.agent.md', '.claude/.gitignore']) {
    assert.ok(installed.preserved.some(item => item.path === path), path);
  }
  // Codex no longer writes this unused route when its shared route is available.
  assert.deepEqual(snapshot(root, ['.codex/skills'])['.codex/skills'], before['.codex/skills']);
  for (const path of ['.claude/skills/triage/SKILL.md', '.claude/skills/triage/REFERENCE.md']) {
    assert.deepEqual(snapshot(root, [path])[path], before[path], path);
  }
  assert.ok(existsSync(join(root, '.agents/skills/project/create-skill/SKILL.md')), 'Codex retains its native skill path.');
  const state = JSON.parse(readFileSync(join(root, '.pbai4devs/state/agentdevkit.json')));
  const complemented = ['AGENTS.md', '.claude/agents/reviewer.md', '.github/agents/reviewer.agent.md'];
  for (const path of [...Object.keys(state.files), ...Object.keys(state.blocks)]) {
    assert.ok(!paths.includes(path) || complemented.includes(path) && state.blocks[path], `Human file claimed: ${path}`);
    assert.ok(!path.startsWith('.codex/skills/'), `Human link subtree claimed: ${path}`);
  }
  for (const path of complemented) {
    assert.ok(readFileSync(join(root, path), 'utf8').startsWith(files[path]), path);
    assert.equal(state.files[path], undefined);
    assert.equal(state.blocks[path], managedBlockDigest(readFileSync(join(root, path))));
  }
  const extended = snapshot(root, paths);
  const diagnostic = await cli(root, ['doctor'], 1);
  assert.ok(diagnostic.preserved.some(item => item.path === 'CLAUDE.md'));
  assert.ok(diagnostic.issues.some(item => item.code === 'tracked-local-output' && item.path === '.claude/settings.local.json'));
  await cli(root, ['sync', '--check'], 1);
  const stable = readFileSync(join(root, '.pbai4devs/state/agentdevkit.json'));
  assert.equal((await cli(root, ['update', '--force', '--yes'])).changed, false);
  assert.equal((await cli(root, args)).changed, false);
  await cli(root, ['doctor'], 1); await cli(root, ['sync', '--check'], 1);
  assert.deepEqual(readFileSync(join(root, '.pbai4devs/state/agentdevkit.json')), stable);
  assert.deepEqual(snapshot(root, paths), extended);
  assert.equal(git('ls-files', '--stage', '-z'), index);
  assert.equal(git('diff', '--cached', '--binary'), staged);
  assert.deepEqual(readFileSync(join(directory, 'outside/config.json')), outside);
});

test('the installer and the synchronizer keep a human ZCode prompt and update the managed profile', async t => {
  const { root, git } = fixture(t);
  const human = '.zcode/agents/reviewer.md';
  const managed = '.zcode/agents/documenter.md';
  const source = '.pbai4devs/agents/documenter/AGENT.md';
  const state = '.pbai4devs/state/agentdevkit.json';
  const installedBody = '---\r\nname: reviewer\r\ndescription: Team reviewer.\r\ntools: [Read]\r\n---\r\n\r\n# Team review\r\n';
  put(root, human, installedBody);
  git('add', '--', human);
  const userBytes = Buffer.from(installedBody + '\r\nUse the team criteria.\r\n');
  put(root, human, userBytes);
  const index = readFileSync(join(root, '.git/index'));
  const assertPreserved = result => {
    assert.ok(result.preserved.some(item => item.path === human && item.reason === 'zcode-agent-preserved'));
    assert.deepEqual(readFileSync(join(root, human)), userBytes);
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  };
  const install = ['init', '--yes', '--agents', 'zcode'];
  assertPreserved(await cli(root, [...install, '--dry-run']));
  assert.equal(existsSync(join(root, managed)), false);
  assertPreserved(await cli(root, install));
  await cli(root, ['doctor']);

  const original = readFileSync(join(root, source), 'utf8');
  put(root, source, original.replace(/^# .+$/m, '# Documenter updated by the CLI'));
  assertPreserved(await cli(root, ['update', '--yes']));
  assert.match(readFileSync(join(root, managed), 'utf8'), /^# Documenter updated by the CLI$/m);

  put(root, source, original.replace(/^# .+$/m, '# Documenter updated by the synchronizer'));
  const messages = [];
  const sync = { root, force: true, output: message => messages.push(message) };
  const synchronized = synchronize(sync);
  assert.equal(synchronized.exitCode, 0);
  assertPreserved(synchronized);
  assert.ok(messages.some(message => message.includes(human)));
  assert.match(readFileSync(join(root, managed), 'utf8'), /^# Documenter updated by the synchronizer$/m);
  assertPreserved(synchronize({ ...sync, check: true }));
  assertPreserved(await cli(root, ['sync', '--check']));
  const saved = JSON.parse(readFileSync(join(root, state)));
  assert.equal(saved.files[human], undefined);
  assert.equal(saved.blocks[human], undefined);
});

test("keeps a registered mixed ZCode block without regenerating or consuming its history", async t => {
  const { root } = fixture(t);
  const path = '.zcode/agents/reviewer.md';
  const installedPath = '.zcode/agents/documenter.md';
  const state = '.pbai4devs/state/agentdevkit.json';
  const overlay = '.pbai4devs/state/derived.json';
  await cli(root, ['init', '--yes', '--agents', 'zcode']);
  const { text, sha256 } = mergeManagedContent('# Team agent\n', 'Earlier reference to review.');
  const prior = JSON.parse(readFileSync(join(root, state)));
  delete prior.files[path];
  delete prior.files[installedPath];
  prior.blocks[installedPath] = sha256;
  put(root, state, JSON.stringify(prior));
  put(root, path, text);
  put(root, installedPath, text);
  put(root, overlay, JSON.stringify({ schemaVersion: 1, entries: {}, blocks: { [path]: sha256 } }));
  assert.equal(synchronize({ root, force: true, output() {} }).exitCode, 0);
  await cli(root, ['update', '--yes']);
  assert.equal(readFileSync(join(root, path), 'utf8'), text);
  assert.equal(readFileSync(join(root, installedPath), 'utf8'), text);
  assert.equal(JSON.parse(readFileSync(join(root, overlay))).blocks[path], sha256);
  const saved = JSON.parse(readFileSync(join(root, state)));
  assert.equal(saved.files[path], undefined);
  assert.equal(saved.files[installedPath], undefined);
  assert.equal(saved.blocks[installedPath], sha256);
  await cli(root, ['doctor']);
});

test('keeps an external root, a dangling link and a cycle without touching their destinations', async t => {
  const { root, directory } = fixture(t);
  put(directory, 'outside/secret.txt', 'outside remains unchanged\n');
  put(root, 'CLAUDE.md/notes.txt', 'Existing entrypoint directory\n');
  if (!link(t, '../outside', join(root, '.cursor'), 'dir')
    || !link(t, 'does-not-exist', join(root, '.claude/commands'), 'dir')
    || !link(t, 'rules', join(root, '.claude/rules'), 'dir')) return;
  const links = ['.cursor', '.claude/commands', '.claude/rules'];
  const before = snapshot(root, links);
  const installed = await cli(root, ['init', '--yes', '--agents', 'cursor,claude']);
  for (const path of links) assert.ok(installed.preserved.some(item => item.path === path), path);
  assert.ok(installed.preserved.some(item => item.path === 'CLAUDE.md' && item.reason === 'existing-directory'));
  assert.ok(installed.retainedClaudeRules.length); assert.match(installed.warnings.join(' '), /global/i);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = await cli(root, args, 1);
    assert.ok(result.retainedClaudeRules.length); assert.match(result.warnings.join(' '), /global/i);
  }
  await cli(root, ['agents', 'codex,claude']); await cli(root, ['agents', 'cursor,claude']);
  await cli(root, ['update', '--force']);
  assert.deepEqual(snapshot(root, links), before);
  assert.equal(readFileSync(join(directory, 'outside/secret.txt'), 'utf8'), 'outside remains unchanged\n');
  assert.equal(readFileSync(join(root, 'CLAUDE.md/notes.txt'), 'utf8'), 'Existing entrypoint directory\n');
  assert.equal(existsSync(join(directory, 'outside/skills')), false);
});

test("a link on an already managed path is still an error and causes no writes", async t => {
  const { root, directory } = fixture(t);
  await cli(root, ['init', '--yes', '--agents', 'claude']);
  const path = '.claude/agents/reviewer.md', file = join(root, path);
  put(directory, 'outside.txt', 'external content\n');
  const state = readFileSync(join(root, '.pbai4devs/state/agentdevkit.json'));
  rmSync(file);
  if (!link(t, '../../../outside.txt', file)) return;
  const originalLink = readlinkSync(file);
  const denied = await cli(root, ['update', '--force'], 1);
  assert.equal(denied.error.code, 'E_SYMLINK');
  assert.equal(readlinkSync(file), originalLink);
  assert.deepEqual(readFileSync(join(root, '.pbai4devs/state/agentdevkit.json')), state);
  assert.equal(readFileSync(join(directory, 'outside.txt'), 'utf8'), 'external content\n');
});

test("a link created after the plan stops the apply before any change", t => {
  const { root, directory } = fixture(t);
  put(directory, 'outside.txt', 'external content\n');
  const plan = planInstallation({ target: root, clients: ['claude'] });
  const path = join(root, '.claude/agents/reviewer.md');
  if (!link(t, '../../../outside.txt', path)) return;
  assert.throws(() => applyPlan(plan), { code: 'E_SYMLINK' });
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
  assert.equal(readFileSync(join(directory, 'outside.txt'), 'utf8'), 'external content\n');
});

test("keeps a native JSON configuration even when it has the shape of a generated index", async t => {
  const { root } = fixture(t);
  const path = '.agents/skills.json', content = '{"entries":[{"path":"my-skills/private"}]}\n';
  put(root, path, content);
  const installed = await cli(root, ['init', '--yes', '--agents', 'antigravity']);
  assert.ok(installed.preserved.some(item => item.path === path));
  const state = JSON.parse(readFileSync(join(root, '.pbai4devs/state/agentdevkit.json')));
  assert.equal(state.files[path], undefined);
  await cli(root, ['doctor']); await cli(root, ['update', '--force']);
  assert.equal(readFileSync(join(root, path), 'utf8'), content);
});

test("migrates indexes proven to be generated by the standalone synchronization", async t => {
  const { root } = fixture(t);
  const path = '.agents/skills.json';
  const preparation = planInstallation({ target: root, clients: ['antigravity', 'claude'] });
  const installedPath = '.pbai4devs/state/agentdevkit.json';
  const generated = new Set(['.pbai4devs/.gitignore', '.pbai4devs/mirrors.conf', '.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/agents.json', '.pbai4devs/rules.json']);
  // The standalone sync must create these outputs itself to prove ownership.
  for (const change of preparation.changes) if (change.path.startsWith('.pbai4devs/') && change.path !== installedPath && !generated.has(change.path)) put(root, change.path, change.content);
  // Supply the standalone client's selection without precreating its outputs.
  const { schemaVersion, version, language, clients } = preparation.manifest;
  put(root, installedPath, JSON.stringify({ schemaVersion, version, language, clients, files: {}, blocks: {} }));
  const standalone = synchronize({ root, output() {} });
  assert.equal(standalone.exitCode, 0);
  rmSync(join(root, installedPath));
  const derived = JSON.parse(readFileSync(join(root, '.pbai4devs/state/derived.json')));
  assert.equal(derived.outputs[path], hash(readFileSync(join(root, path))));
  const installed = await cli(root, ['init', '--yes', '--agents', 'antigravity,codex']);
  assert.ok(!installed.preserved.some(item => item.path === path));
  const state = JSON.parse(readFileSync(join(root, '.pbai4devs/state/agentdevkit.json')));
  assert.equal(state.files[path], hash(readFileSync(join(root, path))));
  assert.ok(JSON.parse(readFileSync(join(root, path))).entries.length);
  const legacy = '.claude/rules/security/RULE.md', legacyBytes = readFileSync(join(root, legacy));
  assert.ok(installed.retainedClaudeRules.includes(legacy)); assert.match(installed.warnings.join(' '), /global/i);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const diagnostic = await cli(root, args, 1);
    assert.ok(diagnostic.retainedClaudeRules.includes(legacy)); assert.match(diagnostic.warnings.join(' '), /global/i);
    assert.deepEqual(readFileSync(join(root, legacy)), legacyBytes);
    assert.equal(hash(readFileSync(join(root, path))), state.files[path]);
  }
});

test("recognizes an index regenerated by the standalone script and updates the state through the CLI", async t => {
  const { root } = fixture(t);
  await cli(root, ['init', '--yes', '--agents', 'antigravity']);
  put(root, '.pbai4devs/skills/project/local-extra/SKILL.md', '---\nname: local-extra\ndescription: Native coexistence fixture.\n---\n\n# Local extra\n\nUse this local skill.\n');
  const changed = synchronize({ root, output() {} });
  assert.equal(changed.exitCode, 0);
  assert.ok(!inspect(root).issues.some(issue => issue.path === '.agents/skills.json'), 'The index has a regeneration provenance.');
  await cli(root, ['sync']);
  await cli(root, ['doctor']);
  await cli(root, ['sync', '--check']);
});

test("keeps a human file that sits where a skill folder goes and leaves out unavailable entries", async t => {
  const { root } = fixture(t);
  const path = '.agents/skills', content = 'Existing native configuration\n';
  put(root, path, content);
  const installed = await cli(root, ['init', '--yes', '--agents', 'antigravity,codex']);
  assert.ok(installed.preserved.some(item => item.path === path && item.reason === 'non-directory'));
  assert.deepEqual(JSON.parse(readFileSync(join(root, '.agents/skills.json'))).entries, []);
  await cli(root, ['doctor']); await cli(root, ['sync', '--check']);
  assert.equal((await cli(root, ['update', '--force'])).changed, false);
  assert.equal(readFileSync(join(root, path), 'utf8'), content);
});

test("keeps Readme.md and human entry files with different letter case without creating duplicates", async t => {
  const { root, git } = fixture(t);
  const files = {
    'Readme.md': '# Existing Express-style readme\n',
    'agents.md': '# Existing project agents\n',
    'claude.md': '# Existing Claude instructions\n',
    'Gemini.md': '# Existing Gemini instructions\n',
  };
  for (const [path, content] of Object.entries(files)) put(root, path, content);
  git('add', '--all');
  const before = snapshot(root, Object.keys(files)), index = git('ls-files', '--stage', '-z');
  const args = ['init', '--yes', '--agents', 'codex,claude,antigravity'];
  const preview = await cli(root, [...args, '--dry-run']);
  for (const path of Object.keys(files)) assert.ok(preview.preserved.some(item => item.path === path), path);
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
  await cli(root, args);
  await cli(root, ['doctor']); await cli(root, ['sync', '--check']);
  assert.equal(synchronize({ root, check: true, output() {} }).exitCode, 0);
  assert.equal(synchronize({ root, force: true, output() {} }).exitCode, 0);
  assert.equal((await cli(root, ['update', '--force'])).changed, false);
  for (const [path, source] of Object.entries(files)) {
    assert.ok(readFileSync(join(root, path), 'utf8').startsWith(source));
    if (path === 'Readme.md') assert.equal(readFileSync(join(root, path), 'utf8'), source);
    else assert.ok(extractManagedBlock(readFileSync(join(root, path))));
  }
  assert.equal(git('ls-files', '--stage', '-z'), index);
  const names = readdirSync(root);
  for (const name of ['README.md', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) assert.ok(!names.includes(name), name);
  const state = JSON.parse(readFileSync(join(root, '.pbai4devs/state/agentdevkit.json')));
  for (const path of [...Object.keys(files), 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) assert.equal(state.files[path], undefined, path);
  for (const path of ['agents.md', 'claude.md', 'Gemini.md']) assert.equal(state.blocks[path], managedBlockDigest(readFileSync(join(root, path))), path);
});

test("a root entry renamed to a single alias keeps its name; an ambiguous adapter directory is still refused", async t => {
  const { root } = fixture(t);
  await cli(root, ['init', '--yes', '--agents', 'codex']);
  renameSync(join(root, 'AGENTS.md'), join(root, 'agents.md'));
  const human = readFileSync(join(root, 'agents.md'), 'utf8');
  await cli(root, ['update']);
  assert.ok(readdirSync(root).includes('agents.md'));
  assert.ok(!readdirSync(root).includes('AGENTS.md'));
  assert.ok(readFileSync(join(root, 'agents.md'), 'utf8').startsWith(human));
  await cli(root, ['doctor']); await cli(root, ['sync', '--check']);
  const other = fixture(t).root;
  put(other, '.CLAUDE/settings.json', '{}\n');
  const alias = await cli(other, ['init', '--yes', '--agents', 'claude'], 1);
  assert.equal(alias.error.code, 'E_PATH');
  assert.equal(existsSync(join(other, '.pbai4devs')), false);
});
