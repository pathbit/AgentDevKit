import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createPrivateSyncStage, header, isReference, resourcePath, synchronize, synchronizePrivateStage } from '../SCRIPT.mjs';
import * as syncEngine from '../synchronize.mjs';
import { applySynchronization } from '../apply.mjs';
import { buildCatalog } from '../../lib/catalog.mjs';
import { resourceTargets } from '../../test-maturity/SCRIPT.mjs';
import { toolWrapper } from '../../prepare-tools/SCRIPT.mjs';
import { mergeGitignore, ignoreBegin, ignoreEnd, validateIgnoreClients } from '../../lib/gitignore.mjs';
import { validateCatalog as validateExternalCatalog } from '../../manage-external-skills/SCRIPT.mjs';
import { stateDirectory } from '../../lib/state-path.mjs';
import { project, cli, legacyMarker, skill, source, read, write, legacyPointer, legacyManifestText, recordOwned, toolConfig, externalConfig, run, snapshot, fixture, rejected, assertCheckReadonly } from './fixtures.mjs';

test('only an authenticated private stage can skip the recovery journal', t => {
  const root = fixture(t, true);
  const handle = createPrivateSyncStage();
  t.after(() => rmSync(handle.path, { recursive: true, force: true }));
  const before = snapshot(root);
  assert.equal(Object.hasOwn(syncEngine, 'runSynchronization'), false);
  for (const invalid of [true, { path: root }, handle]) {
    assert.throws(() => synchronizePrivateStage({ root }, invalid), /Invalid private stage/);
    assert.throws(() => applySynchronization({ root, stageHandle: invalid }), /Invalid private stage/);
  }
  assert.deepEqual(snapshot(root), before);
});

test('direct sync keeps the earlier state folder and refuses two state folders', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  write(root, '.pbai4devs/estado/agentdevkit.json', JSON.stringify({
    schemaVersion: 1, clients: ['codex'], files: {}, blocks: {},
  }));
  assert.equal(run(root).exitCode, 0);
  assert.equal(existsSync(join(root, '.pbai4devs/estado/derived.json')), true);
  assert.equal(existsSync(join(root, '.pbai4devs/state')), false);
  write(root, '.pbai4devs/state/configuration/STATE.md', '# Own decisions\n');
  const before = snapshot(root);
  assert.throws(() => run(root), /Both \.pbai4devs\/state and \.pbai4devs\/estado exist/);
  assert.deepEqual(snapshot(root), before);
});

test('state detection refuses a symbolic link without opening its target', t => {
  const root = fixture(t, true);
  const external = join(root, 'external');
  mkdirSync(external);
  symlinkSync(external, join(root, '.pbai4devs/estado'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => stateDirectory(root), /Symbolic link/);
  assert.equal(existsSync(join(root, '.pbai4devs/state')), false);
});
test('syncs only main files, preserves metadata and writes relative UTF-8 references', t => {
  const root = fixture(t);
  assertCheckReadonly(root);
  assert.equal(run(root).exitCode, 0);
  assertCheckReadonly(root, {}, 0);
  assert.match(read(root, '.codex/skills/demo/SKILL.md'), /name: demo/);
  assert.doesNotMatch(read(root, '.codex/skills/demo/SKILL.md'), /DO_NOT_DUPLICATE_INSTRUCTIONS/);
  assert.match(read(root, '.codex/skills/other/SKILL.md'), /group%20with%20caf%C3%A9/);
  assert.match(read(root, '.opencode/agents/reviewer/AGENT.md'), /edit: deny/);
  assert.match(read(root, '.kimi-code/agents/reviewer.md'), /tools: \[Read, Grep, Glob\]/);
  assert.ok(existsSync(join(root, '.claude/skills/project/demo/SKILL.md')));
  for (const client of ['.claude', '.opencode', '.github', '.codex', '.cursor', '.kimi-code', '.vscode', '.agents', '.agent']) {
    for (const kind of ['templates', 'scripts', 'tools', 'external-skills', 'state', 'estado', 'tests', 'docs', 'adapters', 'extra', 'README.md', 'INSTRUCTIONS.md']) {
      if (client === '.claude' && ['templates', 'scripts', 'tools', 'external-skills', 'state', 'tests', 'docs', 'adapters'].includes(kind)) {
        assert.equal(existsSync(join(root, client, kind, 'demo/REFERENCE.md')), false);
        assert.ok(existsSync(join(root, client, kind)), 'a folder without proof of ownership remains');
      } else assert.equal(existsSync(join(root, client, kind)), false, `${client}/${kind}`);
    }
  }
  assert.deepEqual(JSON.parse(read(root, '.pbai4devs/agents.json')).entries, [{ path: '.pbai4devs/agents/reviewer/AGENT.md' }]);
  assert.ok(JSON.parse(read(root, '.pbai4devs/skills.json')).entries.some(entry => entry.path === '.pbai4devs/skills/group with café/other'));
  assert.deepEqual(JSON.parse(read(root, '.pbai4devs/rules.json')).entries, [{ path: '.pbai4devs/rules/example/RULE.md' }]);
  assert.match(read(root, '.github/workflows/ci.yml'), /preserved-workflow/);
  assert.match(read(root, '.vscode/settings.json'), /preserved-config/);
  assert.ok(existsSync(join(root, '.vscode/extensions.json')));
  assert.match(read(root, '.codex/config.toml'), /preserved-native-config/);
  assert.ok(existsSync(join(root, '.github/prompts/custom.prompt.md')));
  assert.ok(existsSync(join(root, '.claude/notes.md')));
  const before = snapshot(root);
  run(root);
  assert.deepEqual(snapshot(root), before, 'The second sync must be idempotent.');
});

test('a single hub derives included rules and native Antigravity metadata', t => {
  const root = fixture(t);
  write(root, '.pbai4devs/agents/reviewer/antigravity.yaml', '---\nname: reviewer\nmainAgent: false\nsubagent: true\n---\n');
  write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + [
    'native|.agents/agents/reviewer.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/antigravity.yaml',
    'native|.agent/agents/reviewer.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/antigravity.yaml',
  ].join('\n') + '\n');
  run(root);
  for (const client of ['.agents', '.agent']) {
    assert.ok(existsSync(join(root, client, 'skills/demo/SKILL.md')));
    assert.equal(existsSync(join(root, client, '.gitignore')), false);
    for (const extra of ['tools', 'scripts', 'templates', 'docs', 'external-skills']) assert.equal(existsSync(join(root, client, extra)), false);
  }
  for (const client of ['.agents', '.agent']) {
    assert.match(read(root, `${client}/agents/reviewer.md`), /mainAgent: false/);
    assert.match(read(root, `${client}/rules/example.md`), /@\[source\]\(\.\.\/\.\.\/\.pbai4devs\/rules\/example\/RULE\.md\)/);
    assert.ok(isReference(read(root, `${client}/rules/example.md`)));
    const target = read(root, `${client}/rules/example.md`).match(/@\[source\]\(([^)]+)\)/)[1];
    assert.ok(existsSync(resolve(root, client, 'rules', decodeURIComponent(target))));
  }
  const catalog = JSON.parse(read(root, '.pbai4devs/catalog.json'));
  assert.equal(catalog.agents.length, 1);
  assert.deepEqual(JSON.parse(read(root, '.pbai4devs/agents.json')), { entries: [{ path: '.pbai4devs/agents/reviewer/AGENT.md' }] });
  assert.ok(catalog.skills.every(entry => entry.path.startsWith('.pbai4devs/')));
  assertCheckReadonly(root, {}, 0);
  assert.doesNotThrow(() => validateIgnoreClients({ '.agents': {}, '.agent': {}, '.gemini': {} }));
  assert.throws(() => validateIgnoreClients({ '.pbai4devs': {} }));
});

test('a manifest without state refuses the retired root in any letter case', t => {
  const config = '.pbai4devs/mirrors.conf';
  for (const row of [
    'agent|.gemini|flat', 'agent|.Gemini|flat', 'gitignore|.GEMINI',
    'format|.gemini|commands|file', 'fallback|.codex|.Gemini|skills',
    'native|.Gemini/commands/check.toml|.pbai4devs/commands/check/COMMAND.md',
    'native|.codex/commands/check.md|.gemini/commands/check/COMMAND.md',
    // The same rows in the words of an earlier version.
    'agente|.gemini|plano', 'formato|.gemini|commands|arquivo',
  ]) {
    const root = fixture(t, true);
    write(root, config, read(root, config) + row + '\n');
    write(root, '.gemini/commands/human.toml', 'description = "Human"\nprompt = "My command"\n');
    for (const options of [{ check: true }, { force: true }]) rejected(root, options, /agentdevkit update --dry-run/);
    assert.equal(existsSync(join(root, '.pbai4devs/state/agentdevkit.json')), false);
  }
});

test('a new TOML file is not a native target and false old references are not recognized', t => {
  const root = fixture(t);
  const row = 'native|.claude/commands/check.toml|.pbai4devs/commands/check/COMMAND.md';
  write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + row + '\n');
  rejected(root, { force: true }, /Native target is not allowed/);
  // The TOML marker of this version and the one of an earlier version.
  for (const tomlMarker of ['# generated: sync-agents', '# gerado: sincronizar-agentes']) {
    assert.equal(isReference(`${tomlMarker}\ndescription = "test"\nprompt = "!{local-command}"\n`), false);
    assert.equal(isReference(`${tomlMarker}\ndescription = "test"\nprompt = "@{.pbai4devs/commands/../private/COMMAND.md}\\n\\n{{args}}"\n`), false);
  }
  assert.equal(isReference('---\ndescription: rule\n---\n\n# Rule\n\n@[../../.pbai4devs/rules/demo/RULE.md]\nOwn text\n'), false);
});

test('generates the kit ignore file without creating client ignore files or hiding resources', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  write(root, '.pbai4devs/mirrors.conf', 'agent|.codex|flat\ngitignore|.vscode\n');
  write(root, '.pbai4devs/templates/gitignore/clients.json', JSON.stringify({ '.vscode': { resources: false, allow: ['settings.json'] } }));
  write(root, '.vscode/settings.json', '{"preserved":true}\n');
  write(root, '.gitignore', '# General rules only\n*.tmp\n');
  const result = run(root);
  assert.equal(result.gitignores, 1);
  assert.equal(read(root, '.pbai4devs/.gitignore'), `${ignoreBegin}\n${read(root, '.pbai4devs/templates/gitignore/shared.ignore')}${ignoreEnd}\n`);
  for (const target of ['.codex', '.vscode']) assert.equal(existsSync(join(root, target, '.gitignore')), false);
  assert.equal(existsSync(join(root, '.vscode/skills')), false);
  assert.equal(read(root, '.vscode/settings.json'), '{"preserved":true}\n');
  assert.equal(read(root, '.gitignore'), '# General rules only\n*.tmp\n');
  assertCheckReadonly(root, {}, 0);
});

test('preserves a client gitignore block even when the template changes', t => {
  const root = fixture(t, true); run(root);
  const prefix = '# User rules\r\n/private-cache/\r\n';
  const suffix = '# Local exception\r\n!keep.log\r\n';
  const old = `${prefix}${ignoreBegin}\r\n/custom-inside/\r\n${ignoreEnd}\r\n${suffix}`;
  write(root, '.codex/.gitignore', old);
  run(root, { force: true });
  assert.equal(read(root, '.codex/.gitignore'), old);
  write(root, '.pbai4devs/templates/gitignore/agents.ignore', '# New default\n{{ALLOWLIST}}\n/cache/\n/session/\n');
  run(root, { force: true });
  assert.equal(read(root, '.codex/.gitignore'), old);
  assertCheckReadonly(root, {}, 0);
});

test('preserves a custom gitignore, detects a removed shared ignore file and stays idempotent', t => {
  const root = fixture(t, true);
  const custom = '# Local\n/custom/\n!custom/keep'; write(root, '.codex/.gitignore', custom);
  run(root); assert.equal(read(root, '.codex/.gitignore'), custom);
  const before = snapshot(root); run(root); assert.deepEqual(snapshot(root), before);
  rmSync(join(root, '.pbai4devs/.gitignore')); assertCheckReadonly(root);
  assert.equal(run(root).gitignores, 1); assertCheckReadonly(root, {}, 0);
});

test('existing ignore files and the staged index survive a changed shared template', t => {
  const root = fixture(t, true);
  assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
  write(root, '.gitignore', '# human rule\n'); write(root, 'human.txt', 'staged content\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '--', '.gitignore', 'human.txt']).status, 0);
  for (const name of ['local.ignore', 'agents.ignore']) {
    write(root, `.pbai4devs/templates/gitignore/${name}`, readFileSync(join(project, '.pbai4devs/templates/gitignore', name), 'utf8'));
  }
  const index = readFileSync(join(root, '.git/index'));
  const exclude = readFileSync(join(root, '.git/info/exclude'));
  const projectIgnore = readFileSync(join(root, '.gitignore'));
  const assertGitPreserved = () => {
    assert.deepEqual(readFileSync(join(root, '.git/index')), index);
    assert.deepEqual(readFileSync(join(root, '.git/info/exclude')), exclude);
    assert.deepEqual(readFileSync(join(root, '.gitignore')), projectIgnore);
  };
  run(root, { localIgnores: true }); assertGitPreserved();
  const shared = readFileSync(join(root, '.pbai4devs/.gitignore'));
  write(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Changed template\n/new-cache/\n');
  const check = run(root, { check: true, localIgnores: true });
  assert.equal(check.gitignores, 0, 'check does not compare an existing ignore file with the new template');
  assertGitPreserved(); assert.deepEqual(readFileSync(join(root, '.pbai4devs/.gitignore')), shared);
  run(root, { force: true, localIgnores: true });
  assert.deepEqual(readFileSync(join(root, '.pbai4devs/.gitignore')), shared);
  assert.equal(existsSync(join(root, '.codex/.gitignore')), false);
  assertGitPreserved();
});

test('gitignore refuses invalid markers and missing sources before any change', t => {
  for (const text of [ignoreBegin, ignoreEnd, `${ignoreEnd}\n${ignoreBegin}\n`, `${ignoreBegin}\na\n${ignoreEnd}\n${ignoreBegin}\nb\n${ignoreEnd}\n`]) {
    const root = fixture(t, true); write(root, '.codex/.gitignore', text);
    run(root, { force: true }); assert.equal(read(root, '.codex/.gitignore'), text);
  }
  for (const text of ['', `${ignoreBegin}\n/cache/\n${ignoreEnd}\n`]) {
    const root = fixture(t, true); write(root, '.pbai4devs/templates/gitignore/shared.ignore', text);
    rejected(root, { force: true }, /\.gitignore template/);
  }
  const missing = fixture(t, true); rmSync(join(missing, '.pbai4devs/templates/gitignore/agents.ignore'));
  assert.doesNotThrow(() => run(missing, { force: true }));
  for (const row of ['gitignore|.vscode|extra', 'gitignore|.pbai4devs', 'gitignore|../outside', 'gitignore|.git', 'gitignore|.CODEX']) {
    const root = fixture(t, true); write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + row + '\n');
    rejected(root, { force: true });
  }
});

test('the generated gitignore works in Git without hiding versioned definitions', t => {
  const root = fixture(t);
  const git = spawnSync('git', ['init', '-q', root], { encoding: 'utf8' });
  if (git.error?.code === 'ENOENT') { t.skip('Git is missing; the integration tests cover these rules.'); return; }
  assert.equal(git.status, 0, git.stderr); run(root);
  write(root, '.pbai4devs/tools/demo/.local/state.json', '{}\n');
  assert.equal(spawnSync('git', ['check-ignore', '--no-index', '.pbai4devs/tools/demo/.local/state.json'], { cwd: root }).status, 0);
  for (const file of ['.codex/cache/session.json', '.claude/debug.log']) {
    write(root, file, '{}\n');
    assert.equal(spawnSync('git', ['check-ignore', '--no-index', file], { cwd: root }).status, 1, file);
  }
  for (const file of ['.pbai4devs/tools/demo/TOOL.json', '.pbai4devs/tools/demo/SCRIPT.mjs', '.codex/skills/demo/SKILL.md', '.codex/.gitignore', '.pbai4devs/.gitignore']) {
    assert.equal(spawnSync('git', ['check-ignore', '--no-index', file], { cwd: root }).status, 1, file);
  }
});

test("mergeGitignore preserves external bytes and does not interpret the file as Markdown", () => {
  const current = `---\r\ncustom: true\r\n---\r\n${ignoreBegin}\r\nold\r\n${ignoreEnd}\r\n**/other\r\n`;
  const merged = mergeGitignore(current, '*.log\n');
  assert.equal(merged.hasBlock, true);
  assert.equal(merged.text, `---\r\ncustom: true\r\n---\r\n${ignoreBegin}\n*.log\n${ignoreEnd}\n**/other\r\n`);
});

test('the allowlist opens in Git only the settings and folders it declares', t => {
  const root = fixture(t, true);
  write(root, '.pbai4devs/mirrors.conf', 'agent|.codex|flat\ngitignore|.vscode\n');
  write(root, '.pbai4devs/templates/gitignore/clients.json', JSON.stringify({ '.codex': { allow: ['config.toml', 'native/file.json'] }, '.vscode': { resources: false, allow: ['settings.json', 'snippets/'] } }));
  write(root, '.gitignore', '.DS_Store\n*.swp\nThumbs.db\n');
  const git = spawnSync('git', ['init', '-q', root], { encoding: 'utf8' });
  if (git.error?.code === 'ENOENT') { t.skip('Git is missing; the integration tests cover the allowlist.'); return; }
  assert.equal(git.status, 0, git.stderr); run(root);
  for (const file of ['.codex/config.toml', '.codex/native/file.json', '.codex/skills/demo/SKILL.md', '.vscode/settings.json', '.vscode/snippets/example.code-snippets']) {
    write(root, file, 'fixture\n'); assert.equal(spawnSync('git', ['check-ignore', '--no-index', file], { cwd: root }).status, 1, file);
  }
  for (const file of ['.codex/native/extra.json', '.codex/auth.json', '.vscode/skills/demo/SKILL.md', '.vscode/tasks.json', '.codex/skills/demo/.DS_Store', '.codex/skills/demo/file.swp', '.vscode/snippets/Thumbs.db']) {
    write(root, file, 'fixture\n'); assert.equal(spawnSync('git', ['check-ignore', '--no-index', file], { cwd: root }).status, /(?:\.DS_Store|\.swp|Thumbs\.db)$/.test(file) ? 0 : 1, file);
  }
  assert.equal(existsSync(join(root, '.codex/clients.json')), false);
});

test('an invalid allowlist or a missing token fails before any change', t => {
  for (const config of [[], null, { '.pbai4devs': {} }, { '../outside': {} }, { '.codex': [], '.vscode': {} }, { '.codex': { resources: 'false' } }, { '.codex': { allow: null } }, { '.codex': { extra: true } }, { '.codex': {}, '.CODEX': {} }]) assert.throws(() => validateIgnoreClients(config));
  for (const path of ['/absolute', '../outside', 'nested/../outside', './file', 'C:/file', 'back\\slash', 'double//slash', '*', '*.json', '!file', '#file', 'ends ', '']) assert.throws(() => validateIgnoreClients({ '.codex': { allow: [path] } }), /relative and literal/);
  for (const body of ['{{ALLOWLIST}}\n{{ALLOWLIST}}\n']) {
    const root = fixture(t, true); write(root, '.pbai4devs/templates/gitignore/agents.ignore', body); run(root, { force: true });
    assert.equal(existsSync(join(root, '.codex/.gitignore')), false);
  }
  const root = fixture(t, true); write(root, '.pbai4devs/templates/gitignore/clients.json', '{broken'); rejected(root, { force: true });
});

test('indexes are derived and deterministic, and --check never fixes them', t => {
  const root = fixture(t);
  run(root);
  write(root, '.pbai4devs/skills.json', '{"wrong":true}\n');
  assertCheckReadonly(root);
  assert.throws(() => run(root, { force: true }), /User content preserved/);
  assert.equal(read(root, '.pbai4devs/skills.json'), '{"wrong":true}\n');
  rmSync(join(root, '.pbai4devs/skills.json'));
  run(root);
  assert.ok(Array.isArray(JSON.parse(read(root, '.pbai4devs/skills.json')).entries));
  rmSync(join(root, '.pbai4devs/adapters/antigravity/agents/reviewer.md'));
  run(root);
  assert.deepEqual(JSON.parse(read(root, '.pbai4devs/agents.json')).entries, [{ path: '.pbai4devs/agents/reviewer/AGENT.md' }]);
  const empty = fixture(t, true);
  run(empty);
  assert.deepEqual(JSON.parse(read(empty, '.pbai4devs/skills.json')), { entries: [] });
  assertCheckReadonly(empty, {}, 0);
});

test('downloaded external skills stay out of the indexes and human copies stay intact', t => {
  const root = fixture(t);
  write(root, '.pbai4devs/external-skills/README.md', '# External catalog\n');
  write(root, '.pbai4devs/external-skills/CATALOG.json', JSON.stringify(externalConfig()));
  for (let index = 0; index < 80; index++) write(root, `.pbai4devs/external-skills/.local/upstream-${index}/SKILL.md`, '# Upstream skill without front matter\n');
  run(root);
  const index = JSON.parse(read(root, '.pbai4devs/skills.json')).entries;
  assert.equal(index.length, 2);
  assert.ok(index.every(entry => entry.path.startsWith('.pbai4devs/skills/')));
  assert.equal(existsSync(join(root, '.codex/skills/upstream-0')), false);
  const sourceBefore = read(root, '.pbai4devs/external-skills/.local/upstream-0/SKILL.md');
  write(root, '.codex/external-skills/.local/upstream-0/SKILL.md', '# Unwanted copy\n');
  write(root, '.claude/external-skills/README.md', legacyPointer('../../.pbai4devs/external-skills/README.md'));
  assertCheckReadonly(root, {}, 0);
  const result = run(root, { force: true });
  assert.equal(read(root, '.claude/external-skills/README.md'), legacyPointer('../../.pbai4devs/external-skills/README.md'));
  assert.ok(result.preserved.some(item => item.path === '.codex/external-skills'));
  assert.equal(read(root, '.pbai4devs/external-skills/.local/upstream-0/SKILL.md'), sourceBefore);
  assert.equal(read(root, '.codex/external-skills/.local/upstream-0/SKILL.md'), '# Unwanted copy\n');
  assertCheckReadonly(root, {}, 0);
});

test('sync and --force refuse edited references and preserve human resources', t => {
  const root = fixture(t);
  run(root);
  const paths = ['.claude/skills/project/demo/SKILL.md', '.kimi-code/agents/reviewer.md'];
  recordOwned(root, paths);
  write(root, '.claude/scripts/local.sh', 'human script\n');
  write(root, '.claude/tools/program.exe', Buffer.from([1, 2, 3]));
  write(root, '.claude/docs/plain.md', '# Supporting document\n');
  write(root, '.claude/skills/local.bin', 'custom\n');
  for (const path of paths) write(root, path, 'corrupted\n');
  write(root, '.github/prompts/edited.prompt.md', legacyPointer() + '\nReview [manual](bar).\n');
  for (const force of [false, true]) {
    const before = snapshot(root), check = run(root, { check: true, force });
    assert.notEqual(check.exitCode, 0);
    for (const path of paths) assert.ok(check.conflictPaths.includes(path));
    assert.deepEqual(snapshot(root), before);
    rejected(root, { force }, /User content preserved/);
    for (const path of paths) assert.equal(read(root, path), 'corrupted\n');
  }
  assert.deepEqual(readFileSync(join(root, '.claude/tools/program.exe')), Buffer.from([1, 2, 3]));
  assert.equal(read(root, '.claude/scripts/local.sh'), 'human script\n');
  assert.equal(read(root, '.claude/skills/local.bin'), 'custom\n');
  assert.match(read(root, '.github/prompts/edited.prompt.md'), /Review \[manual\]/);
  assert.ok(existsSync(join(root, '.codex/skills/other/SKILL.md')));
  assert.match(read(root, '.codex/skills/other/SKILL.md'), /name: other/);
  assert.match(read(root, '.github/workflows/ci.yml'), /preserved-workflow/);
  assert.match(read(root, '.codex/config.toml'), /preserved-native-config/);
});

test('preserves old human manifest rows without proof of ownership', t => {
  const root = fixture(t);
  run(root);
  write(root, 'docs/product/prd/demo/PRD.md', '# Real product\n');
  write(root, 'manual/guide with café/DOC.md', '# Real document\n');
  write(root, '.claude/manual/DOC.md', legacyPointer('../../manual/guide%20with%20caf%C3%A9/DOC.md'));
  write(root, '.claude/commands/missing.md', legacyPointer());
  write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + 'document|manual\n' + 'native|.claude/commands/missing.md|.pbai4devs/commands/missing/COMMAND.md\n');
  const config = read(root, '.pbai4devs/mirrors.conf');
  assertCheckReadonly(root);
  assert.throws(() => run(root, { force: true }), /User content preserved/);
  assert.equal(read(root, '.pbai4devs/mirrors.conf'), config);
  assert.equal(existsSync(join(root, '.claude/manual/DOC.md')), true);
  assert.equal(existsSync(join(root, '.claude/commands/missing.md')), true);
  assert.ok(existsSync(join(root, 'docs/product/prd/demo/PRD.md')));
  assert.ok(existsSync(join(root, 'manual/guide with café/DOC.md')));
  assertCheckReadonly(root);
});

test('explicit legacy Copilot prompt mappings require review without modifying the project', t => {
  const root = fixture(t, true);
  write(root, '.pbai4devs/commands/check/COMMAND.md', '---\ndescription: Check the project.\n---\n\n# Check\n');
  write(root, '.github/prompts/check.prompt.md', '# Project prompt\n');
  write(root, '.pbai4devs/mirrors.conf', [
    'agent|.github|grouped',
    'native|.github/prompts/check.prompt.md|.pbai4devs/commands/check/COMMAND.md',
  ].join('\n') + '\n');
  const diagnostic = /Copilot legacy prompt mappings require review.*format\|\.github\|commands\|command-skill/;
  rejected(root, { check: true }, diagnostic);
  rejected(root, {}, diagnostic);
  rejected(root, { force: true }, diagnostic);
});

test('migrates a proven earlier manifest, drops document rows and records the new hash', t => {
  const root = fixture(t);
  const earlier = '.pbai4devs/espelhos.conf', path = '.pbai4devs/mirrors.conf';
  rmSync(join(root, path));
  write(root, earlier, legacyManifestText + 'documento|manual\n');
  recordOwned(root, [earlier]);
  run(root);
  assert.equal(existsSync(join(root, earlier)), false);
  assert.match(read(root, path), /^agent\|\.claude$/m);
  assert.match(read(root, path), /^agent\|\.codex\|flat$/m);
  assert.match(read(root, path), /^native\|/m);
  assert.doesNotMatch(read(root, path), /documento\||document\||agente\||nativo\|/);
  const derived = JSON.parse(read(root, '.pbai4devs/state/derived.json'));
  assert.equal(derived.config, createHash('sha256').update(readFileSync(join(root, path))).digest('hex'));
  assertCheckReadonly(root, {}, 0);
});

test('an unrecorded manifest from an earlier version stays in use under its name and words', t => {
  const root = fixture(t);
  const earlier = '.pbai4devs/espelhos.conf';
  rmSync(join(root, '.pbai4devs/mirrors.conf'));
  write(root, earlier, legacyManifestText);
  assert.equal(run(root).exitCode, 0);
  assert.equal(read(root, earlier), legacyManifestText);
  assert.equal(existsSync(join(root, '.pbai4devs/mirrors.conf')), false);
  assert.ok(existsSync(join(root, '.claude/skills/project/demo/SKILL.md')));
  assert.ok(existsSync(join(root, '.codex/skills/demo/SKILL.md')));
  assertCheckReadonly(root, {}, 0);
});

test('rejects manifest rows outside the scope, extra fields and conflicting or letter-case paths without changes', t => {
  const rows = [
    'agent|.git', 'agent|.AGENTS|flat', 'agent|.GIT|flat', 'agent|.AgEnT-TeStS|flat', 'agent|.CLAUDE|flat', 'agent|.claude|flat', 'agent|.other|invalid', 'agent|.other|flat|extra',
    'agent|../outside|flat', 'agent|C:/outside|flat', 'agent|.test//dir|flat', 'agent|.test\\dir|flat', 'agent|.test|flat|extra|another',
    `native|.github/workflows/unsafe.md|${source}`, `native|.github/WorkFlows/unsafe.md|${source}`, `native|.claude/templates/unsafe.md|${source}`, `native|.claude/external-skills/unsafe.md|${source}`, `native|.claude/README.md|${source}`, `native|.outside/prompts/unsafe.md|${source}`,
    'native|.claude/prompts/aux.md|.pbai4devs/templates/demo/REFERENCE.md', 'native|.github/prompts/aux.md|.pbai4devs/skills/project/demo/REFERENCE.md', 'native|.claude/prompts/wrong.md|.pbai4devs/commands/check/COMMAND.md|.pbai4devs/agents/reviewer/kimi-code.yaml',
    // Rows in the words of an earlier version are refused in the same way.
    'agente|.git', 'agente|.other|plano|extra',
  ];
  for (const row of rows) {
    const root = fixture(t);
    write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + row + '\n');
    rejected(root, { force: true });
  }
});

test('--force does not resolve target, ancestor, metadata or slug collisions', t => {
  for (const variant of ['slug', 'source', 'ancestor', 'metadata', 'target-case']) {
    const root = fixture(t);
    let extra;
    if (variant === 'slug') write(root, '.pbai4devs/skills/duplicate/demo/SKILL.md', skill);
    if (variant === 'source') extra = 'native|.codex/skills/demo/SKILL.md|.pbai4devs/commands/check/COMMAND.md';
    if (variant === 'ancestor') extra = [`native|.github/prompts/custom.md|${source}`, `native|.github/prompts/custom.md/child.md|${source}`].join('\n');
    if (variant === 'target-case') extra = [`native|.github/prompts/custom.md|${source}`, `native|.github/prompts/CUSTOM.md|${source}`].join('\n');
    if (variant === 'metadata') {
      write(root, '.pbai4devs/agents/reviewer/other.yaml', '---\nname: other\n---\n');
      extra = 'native|.kimi-code/agents/reviewer.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/other.yaml';
    }
    if (extra) write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + extra + '\n');
    rejected(root, { force: true }, /conflict|ancestor|letter case/i);
  }
});

test('incomplete or missing metadata and metadata with a body are rejected before changes', t => {
  for (const text of ['name: reviewer\n', '---\nname: reviewer\n', '---\nname: reviewer\n---\nunexpected text\n', null]) {
    const root = fixture(t);
    const metadata = '.pbai4devs/agents/reviewer/kimi-code.yaml';
    if (text === null) rmSync(join(root, metadata)); else write(root, metadata, text);
    rejected(root, { force: true }, /YAML|metadata|front matter/i);
  }
  const root = fixture(t);
  write(root, source, '---\nname: demo\n---\nNo heading\n');
  rejected(root, { force: true }, /Missing title/);
});

test('canonical symlinks are rejected without changes when the system can create them', t => {
  for (const location of ['.pbai4devs/skills/project/demo/external.md', '.pbai4devs/skills.json', '.pbai4devs/mirrors.conf', '.pbai4devs/espelhos.conf']) {
    const root = fixture(t);
    rmSync(join(root, location), { recursive: true, force: true });
    try { symlinkSync(join(root, 'missing-target'), join(root, location)); }
    catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) { t.skip('This system cannot create test symlinks.'); return; } throw error; }
    rejected(root, { force: true }, /Symbolic link/);
  }
});

test('names with control characters are rejected without changes on all systems', t => {
  const root = fixture(t);
  const manifest = read(root, '.pbai4devs/mirrors.conf');
  write(root, '.pbai4devs/mirrors.conf', manifest + `native|.claude/skills/invalid\u0001.md|${source}\n`);
  rejected(root, { force: true }, /Invalid path/);
  assert.match(read(root, 'README.md'), /preserved root README/);

  if (process.platform !== 'win32') {
    const filesystem = fixture(t);
    write(filesystem, '.claude/skills/invalid\nREADME.md', 'must never split a path\n');
    rejected(filesystem, { force: true }, /Invalid path/);
    assert.match(read(filesystem, 'README.md'), /preserved root README/);
  }
});

test('a registry that is not a regular file is rejected without changes', t => {
  const other = fixture(t);
  mkdirSync(join(other, '.pbai4devs/skills.json'));
  rejected(other, { force: true }, /Registry is not a file/);
});

test('a symbolic recovery folder is refused and project files stay intact', t => {
  const root = fixture(t);
  run(root);
  write(root, source, skill.replace('Example.', 'Changed example.'));
  write(root, '.claude/scripts/own.sh', 'preserve\n');
  const outside = join(root, 'outside');
  mkdirSync(outside);
  const recoveryRoot = join(root, '.pbai4devs/.local');
  renameSync(recoveryRoot, join(root, 'original-fixture-journal'));
  try { symlinkSync(outside, recoveryRoot, 'dir'); }
  catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) { t.skip('This system cannot create test symlinks.'); return; } throw error; }
  rejected(root, { force: true }, { code: 'E_RECOVERY_STORE', recovery: { status: 'invalid', reason: 'invalid-store' } });
  assert.match(read(root, '.claude/scripts/own.sh'), /preserve/);
  assert.deepEqual(readdirSync(outside), []);
});

test('front matter and reference detection do not mistake human instructions for references', () => {
  assert.equal(header('---\r\nname: test\r\n---\r\nbody\r\n'), '---\nname: test\n---\n');
  const currentPointer = '---\ndescription: Reference.\n---\n\n# Reference\n\n<!-- generated: sync-agents -->\nRead and follow [source](source.md).\n';
  for (const pointer of [currentPointer, legacyPointer()]) {
    assert.ok(isReference(pointer));
    assert.equal(isReference(pointer + '\nOwn instruction.\n'), false);
    assert.equal(isReference(pointer + '\nRead [other](x).\n'), false);
  }
  assert.ok(isReference('# Git\n\nRead [source](x) when performing Git operations.\n'));
  assert.ok(isReference('# Git\n\nLeia [origem](x) ao realizar operações Git.\n'));
  assert.equal(isReference('---\nunclosed\n# Title\nRead [source](x).\n'), false);
  assert.throws(() => header('no YAML'), /YAML/);
});

test('the Node CLI returns check exit codes and rejects options without a shell', t => {
  const root = fixture(t);
  write(root, '.pbai4devs/templates/gitignore/local.ignore', readFileSync(join(project, '.pbai4devs/templates/gitignore/local.ignore'), 'utf8'));
  write(root, '.pbai4devs/templates/gitignore/agents.ignore', readFileSync(join(project, '.pbai4devs/templates/gitignore/agents.ignore'), 'utf8'));
  assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
  run(root, { localIgnores: true });
  const before = snapshot(root);
  const good = spawnSync(process.execPath, [cli, '--root', root, '--check'], { encoding: 'utf8' });
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /0 outdated/);
  for (const option of ['--documento', '--invalid', '--root']) {
    const result = spawnSync(process.execPath, [cli, '--root', root, option], { encoding: 'utf8' });
    assert.equal(result.status, 2, result.stderr);
  }
  assert.deepEqual(snapshot(root), before);
  write(root, source, skill.replace('Example.', 'New.'));
  const changed = spawnSync(process.execPath, [cli, '--root', root, '--force', '--check'], { encoding: 'utf8' });
  assert.equal(changed.status, 1, changed.stderr);
});

test('CLI entry points keep full ownership and resources get derived provenance', t => {
  const root = fixture(t, true);
  const template = '---\ndescription: Entry point.\n---\n\n# Agents\n';
  const entry = template + '\nRespond in English.\n';
  write(root, source, skill);
  write(root, '.pbai4devs/templates/entrypoints/AGENTS.md', template);
  write(root, 'AGENTS.md', entry);
  write(root, '.pbai4devs/state/agentdevkit.json', JSON.stringify({ clients: ['codex'], files: { 'AGENTS.md': createHash('sha256').update(entry).digest('hex') } }));
  const result = run(root, { generateEntrypoints: true });
  assert.ok(result.ownedOutputs.includes('AGENTS.md'));
  assert.equal(read(root, 'AGENTS.md'), entry);
  assert.equal(JSON.parse(read(root, '.pbai4devs/state/derived.json')).entries['AGENTS.md'], undefined);
  assert.ok(JSON.parse(read(root, '.pbai4devs/state/derived.json')).files['.codex/skills/demo/SKILL.md']);
  assertCheckReadonly(root, { generateEntrypoints: true }, 0);
});

function completeCatalogFixture(t) {
  const root = fixture(t, true);
  for (const [kind, file] of Object.entries({ skills: 'SKILL.md', agents: 'AGENT.md', commands: 'COMMAND.md', rules: 'RULE.md', templates: 'TEMPLATE.md' })) {
    write(root, `.pbai4devs/${kind}/demo/${file}`, `---\nname: demo\n${kind === 'rules' ? 'trigger: always_on\n' : ''}description: ${kind} original.\n---\n\n# Demo ${kind}\n`);
  }
  write(root, '.pbai4devs/templates/demo/config.yaml.template', 'example: true\n');
  write(root, '.pbai4devs/tools/demo/TOOL.json', JSON.stringify(toolConfig()));
  write(root, '.pbai4devs/tools/demo/SCRIPT.mjs', toolWrapper('demo'));
  write(root, '.pbai4devs/scripts/demo/SCRIPT.mjs', '#!/usr/bin/env node\nconsole.log("fixture");\n');
  write(root, '.pbai4devs/scripts/demo/README.md', '---\ndescription: scripts original.\n---\n\n# Demo\n');
  write(root, '.pbai4devs/scripts/demo/tests/TEST.mjs', '// Versioned test.\n');
  write(root, '.pbai4devs/scripts/demo/tests/SMOKE_DEMO.mjs', '// Versioned smoke.\n');
  write(root, '.pbai4devs/scripts/lib/shared.mjs', 'export const shared = true;\n');
  write(root, '.pbai4devs/external-skills/CATALOG.json', JSON.stringify(externalConfig()));
  return root;
}

test('native rows refuse main files in ignored folders, outside the catalog', t => {
  for (const directory of ['.local', '.cache', 'tmp', 'test-results', 'playwright-report']) {
    const root = fixture(t, true);
    const hidden = `.pbai4devs/skills/${directory}/hidden/SKILL.md`;
    write(root, hidden, skill);
    write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + `native|.codex/skills/hidden/SKILL.md|${hidden}\n`);
    rejected(root, { force: true }, /not in the canonical catalog/);
  }
});

test('rules validate their trigger and context before indexes or mirrors are generated', t => {
  const root = fixture(t, true); const path = '.pbai4devs/rules/demo/RULE.md';
  const rule = fields => `---\ndescription: Test rule.\n${fields}---\n\n# Rule\n`;
  for (const [fields, expected] of [
    ['trigger: always_on\n', { trigger: 'always_on' }],
    ['trigger: model_decision\n', { trigger: 'model_decision' }],
    ['trigger: manual\n', { trigger: 'manual' }],
    ['trigger: glob\nglobs: "**/*.ts"\n', { trigger: 'glob', globs: '**/*.ts' }],
    ['trigger: glob\nglob: "src/**"\n', { trigger: 'glob', globs: 'src/**' }],
  ]) {
    write(root, path, rule(fields));
    const entry = buildCatalog(root).catalog.rules[0];
    assert.equal(entry.trigger, expected.trigger); assert.equal(entry.globs, expected.globs);
  }
  for (const fields of ['', 'trigger: invalid\n', 'trigger: glob\n', 'trigger: glob\nglobs: []\n', 'trigger: glob\nglob: "a/**"\nglobs: "b/**"\n']) {
    write(root, path, rule(fields)); rejected(root, { force: true }, /trigger|globs|metadata|Conflicting/i);
  }
  write(root, path, rule('trigger: model_decision\n').replace('description: Test rule.\n', ''));
  rejected(root, { force: true }, /Missing description/);
});

test('ignored outputs stay out of the assets and versioned fixtures stay in', t => {
  const root = completeCatalogFixture(t);
  const hidden = ['scripts/demo/playwright-report/index.html', 'scripts/demo/.Playwright-MCP/session.json', 'scripts/demo/TEST-RESULTS/report.json', 'scripts/demo/TmP/README.md', 'scripts/demo/run.log', 'scripts/demo/Sessions/state.json', 'scripts/demo/auth.json', 'scripts/demo/CREDENTIALS.JSON', 'scripts/demo/history.jsonl', 'scripts/demo/settings.LOCAL.yaml', 'scripts/demo/.env', 'skills/demo/.agent-tests/trace.json', 'templates/demo/temp/data.json'];
  for (const path of hidden) write(root, `.pbai4devs/${path}`, 'temporary output\n');
  const kept = ['scripts/demo/tests/fixtures/cache/input.json', 'scripts/demo/tests/fixtures/playwright-response.json', 'scripts/demo/tests/fixtures/auth.sample.json', 'scripts/demo/.env.example', 'templates/demo/compose.local.yml.template'];
  for (const path of kept) write(root, `.pbai4devs/${path}`, 'versioned fixture\n');
  const catalog = buildCatalog(root).catalog;
  const assets = new Set(Object.values(catalog).flatMap(entries => Array.isArray(entries) ? entries.flatMap(entry => entry.assets) : []));
  for (const path of hidden) assert.ok(!assets.has(`.pbai4devs/${path}`), path);
  for (const path of kept) assert.ok(assets.has(`.pbai4devs/${path}`), path);
});

test('a complete catalog derives eight types, real actions and assets without local state', t => {
  const root = completeCatalogFixture(t);
  write(root, '.pbai4devs/scripts/browser/SCRIPT.conf', 'executor=playwright-mcp\n');
  write(root, '.pbai4devs/scripts/browser/SCRIPT.js', '(page) => page.title();\n');
  write(root, '.pbai4devs/commands/demo/COMMAND.md', '---\ndescription: Command with references.\n---\n\n# Demo\n\nRead [tool](../../tools/demo/TOOL.json), [script][script], [folder](../../scripts/demo/) and [template](../../templates/demo/TEMPLATE.md).\n\n[script]: ../../scripts/demo/SCRIPT.mjs\n');
  for (const path of ['.pbai4devs/tools/demo/.local/node_modules/payload/SKILL.md', '.pbai4devs/tools/demo/versions/1.0.0/package.json', '.pbai4devs/external-skills/.local/upstream/SKILL.md', '.pbai4devs/scripts/demo/.cache/large.json']) write(root, path, 'deliberately invalid local content');
  const before = snapshot(root);
  const first = buildCatalog(root);
  assert.deepEqual(snapshot(root), before, 'Building the catalog must not write files.');
  assert.deepEqual(buildCatalog(root), first);
  for (const type of ['skills', 'agents', 'commands', 'rules', 'templates', 'tools', 'scripts', 'externalSkills']) assert.ok(first.catalog[type].length, type);
  assert.deepEqual([...first.outputs.keys()].sort(), ['.pbai4devs/agents.json', '.pbai4devs/catalog.json', '.pbai4devs/rules.json', '.pbai4devs/skills.json']);
  assert.ok(first.catalog.templates[0].assets.includes('.pbai4devs/templates/demo/config.yaml.template'));
  assert.deepEqual(first.catalog.commands[0].references, ['.pbai4devs/scripts/demo', '.pbai4devs/scripts/demo/SCRIPT.mjs', '.pbai4devs/templates/demo/TEMPLATE.md', '.pbai4devs/tools/demo/TOOL.json']);
  const tool = first.catalog.tools[0];
  for (const action of ['install', 'update', 'check', 'info', 'run']) assert.deepEqual(tool.actions[action].argv, ['node', '.pbai4devs/tools/demo/SCRIPT.mjs', action]);
  assert.equal(tool.actions.run.requiresArguments, true);
  const script = first.catalog.scripts.find(entry => entry.id === 'demo');
  assert.deepEqual(script.argv, ['node', '.pbai4devs/scripts/demo/SCRIPT.mjs']);
  assert.deepEqual(script.support.modules, ['.pbai4devs/scripts/lib/shared.mjs']);
  assert.deepEqual(script.support.tests, ['.pbai4devs/scripts/demo/tests/TEST.mjs']);
  assert.deepEqual(script.support.smokes, ['.pbai4devs/scripts/demo/tests/SMOKE_DEMO.mjs']);
  const browser = first.catalog.scripts.find(entry => entry.id === 'browser');
  assert.equal(browser.executor, 'playwright-mcp');
  assert.equal(browser.path, '.pbai4devs/scripts/browser/SCRIPT.js');
  assert.deepEqual(browser.argv, []);
  assert.equal(first.catalog.externalSkills[0].path, '.pbai4devs/external-skills/CATALOG.json');
  assert.equal(first.catalog.externalSkills[0].upstreamPath, 'skills/demo/SKILL.md');
  // "installed" counts only as a whole JSON string, a key or a value: action descriptions use the word.
  assert.doesNotMatch(first.outputs.get('.pbai4devs/catalog.json'), /node_modules|\.local|versions|\.cache|"installed\w*"|invalid local content|updatedAt/);
  run(root);
  for (const [path, text] of first.outputs) assert.equal(read(root, path), text);
  assertCheckReadonly(root, {}, 0);
});

test('creating, editing and removing resources updates all types and native indexes', t => {
  const root = completeCatalogFixture(t);
  run(root);
  for (const [kind, file] of Object.entries({ skills: 'SKILL.md', agents: 'AGENT.md', commands: 'COMMAND.md', rules: 'RULE.md', templates: 'TEMPLATE.md' })) write(root, `.pbai4devs/${kind}/demo/${file}`, `---\nname: demo\n${kind === 'rules' ? 'trigger: always_on\n' : ''}description: ${kind} updated.\n---\n\n# Demo\n`);
  write(root, '.pbai4devs/tools/demo/TOOL.json', JSON.stringify({ ...toolConfig(), description: 'tools updated.' }));
  write(root, '.pbai4devs/scripts/demo/README.md', '---\ndescription: scripts updated.\n---\n\n# Demo\n');
  const external = externalConfig(); external.skills[0].use = 'externalSkills updated.';
  write(root, '.pbai4devs/external-skills/CATALOG.json', JSON.stringify(external));
  assertCheckReadonly(root);
  run(root);
  const updated = JSON.parse(read(root, '.pbai4devs/catalog.json'));
  for (const kind of ['skills', 'agents', 'commands', 'rules', 'templates', 'tools', 'scripts', 'externalSkills']) assert.match(updated[kind][0].description, /updated/);
  for (const kind of ['skills', 'agents', 'commands', 'rules', 'templates/demo', 'tools', 'scripts', 'external-skills']) rmSync(join(root, '.pbai4devs', kind), { recursive: true });
  assertCheckReadonly(root);
  run(root);
  const removed = JSON.parse(read(root, '.pbai4devs/catalog.json'));
  for (const value of Object.values(removed)) if (Array.isArray(value)) assert.deepEqual(value, []);
  for (const kind of ['skills', 'agents', 'rules']) assert.deepEqual(JSON.parse(read(root, `.pbai4devs/${kind}.json`)), { entries: [] });
  assertCheckReadonly(root, {}, 0);
});

test('a modified derived JSON file is preserved until the user deletes it', t => {
  const root = completeCatalogFixture(t);
  run(root);
  for (const path of ['.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/agents.json', '.pbai4devs/rules.json']) write(root, path, '{corrupted');
  assertCheckReadonly(root, { force: true });
  assert.throws(() => run(root, { force: true }), /User content preserved/);
  for (const path of ['.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/agents.json', '.pbai4devs/rules.json']) assert.equal(read(root, path), '{corrupted');
  for (const path of ['.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/agents.json', '.pbai4devs/rules.json']) rmSync(join(root, path));
  run(root);
  assert.equal(JSON.parse(read(root, '.pbai4devs/catalog.json')).schemaVersion, 1);
  assertCheckReadonly(root, {}, 0);
});

test('the catalog accepts the same SCRIPT.conf as the selector and the three Node formats', t => {
  const root = completeCatalogFixture(t);
  write(root, '.pbai4devs/scripts/demo/SCRIPT.conf', '# Explicit Node\n executor = node \n');
  write(root, '.pbai4devs/scripts/browser/SCRIPT.conf', '# Connector\n executor = playwright-mcp \n');
  write(root, '.pbai4devs/scripts/browser/SCRIPT.js', '(page) => page.title();\n');
  write(root, '.pbai4devs/scripts/common/SCRIPT.cjs', 'module.exports = {};\n');
  write(root, '.pbai4devs/scripts/plain/SCRIPT.js', 'console.log("Node");\n');
  const scripts = buildCatalog(root).catalog.scripts;
  assert.equal(scripts.find(entry => entry.id === 'demo').executor, 'node');
  assert.equal(scripts.find(entry => entry.id === 'demo').configuration, '.pbai4devs/scripts/demo/SCRIPT.conf');
  assert.equal(scripts.find(entry => entry.id === 'browser').executor, 'playwright-mcp');
  assert.equal(scripts.find(entry => entry.id === 'common').path, '.pbai4devs/scripts/common/SCRIPT.cjs');
  assert.equal(scripts.find(entry => entry.id === 'plain').path, '.pbai4devs/scripts/plain/SCRIPT.js');
  for (const invalid of ['', '# empty\n', 'executor=bash\n', 'executor=node\nexecutor=playwright-mcp\n']) {
    write(root, '.pbai4devs/scripts/demo/SCRIPT.conf', invalid);
    rejected(root, { force: true }, /SCRIPT\.conf needs/);
  }
  rmSync(join(root, '.pbai4devs/scripts/demo/SCRIPT.conf'));
  mkdirSync(join(root, '.pbai4devs/scripts/demo/SCRIPT.conf'));
  rejected(root, { force: true }, /SCRIPT\.conf must be a file/);
});

test('invalid JSON sources, references and script entry points fail before any change', t => {
  const cases = [
    ['.pbai4devs/tools/demo/TOOL.json', '{invalid', /TOOL|JSON/],
    ['.pbai4devs/external-skills/CATALOG.json', '{invalid', /JSON/],
    ['.pbai4devs/external-skills/CATALOG.json', '{"schemaVersion":1,"skills":[]}', /external|externo/i],
    ['.pbai4devs/commands/demo/COMMAND.md', '---\ndescription: Missing link.\n---\n\n# Demo\n\nRead [missing](../../scripts/missing/SCRIPT.mjs).\n', /Missing reference/],
    ['.pbai4devs/scripts/browser/SCRIPT.conf', 'executor=python\n', /SCRIPT\.conf needs/],
    ['.pbai4devs/scripts/browser/SCRIPT.conf', 'executor=playwright-mcp\n', /Missing reference|not a file/],
    ['.pbai4devs/templates/demo/TEMPLATE.md', '# No metadata\n', /front matter/i],
  ];
  for (const [path, body, pattern] of cases) {
    const root = completeCatalogFixture(t);
    write(root, path, body);
    rejected(root, { force: true }, pattern);
  }
  const root = completeCatalogFixture(t);
  rmSync(join(root, '.pbai4devs/tools/demo/SCRIPT.mjs'));
  rejected(root, { force: true }, /SCRIPT|script|Missing/);
});

test('an external catalog JSON error does not reveal content or change the fixture', t => {
  const root = completeCatalogFixture(t);
  const sentinel = 'SYNTHETIC_SECRET_ALPHA';
  const path = '.pbai4devs/external-skills/CATALOG.json';
  write(root, path, sentinel);
  const before = snapshot(root);
  for (const operation of [() => buildCatalog(root), () => run(root, { force: true })]) {
    assert.throws(operation, error => {
      assert.equal(error.message, `Invalid JSON: ${path}`);
      assert.ok(!error.message.includes('SYNTHETIC'));
      assert.ok(!String(error.stack).includes('SYNTHETIC'));
      return true;
    });
    assert.deepEqual(snapshot(root), before);
  }
  const child = spawnSync(process.execPath, [cli, '--check', '--root', root], { encoding: 'utf8', timeout: 30000 });
  assert.equal(child.status, 2);
  assert.equal(child.stderr.trim(), `Invalid JSON: ${path}`);
  assert.ok(!`${child.stdout}${child.stderr}`.includes('SYNTHETIC'));
  assert.deepEqual(snapshot(root), before);
});

for (const [path, label] of [
  ['.pbai4devs/state/agentdevkit.json', 'installed state'],
  ['.pbai4devs/state/derived.json', 'derived state'],
  ['.pbai4devs/templates/gitignore/clients.json', 'client configuration'],
]) test(`invalid ${label} JSON does not reveal content`, t => {
  const root = fixture(t);
  write(root, path, 'SYNTHETIC_SECRET_ALPHA');
  const before = snapshot(root);
  assert.throws(() => run(root, { force: true }), error => {
    assert.ok(error instanceof SyntaxError);
    assert.equal(error.message, `Invalid JSON: ${label}`);
    assert.ok(!String(error.stack).includes('SYNTHETIC'));
    return true;
  });
  assert.deepEqual(snapshot(root), before);
  const child = spawnSync(process.execPath, [cli, '--check', '--root', root], { encoding: 'utf8', timeout: 30000 });
  assert.equal(child.status, 2);
  assert.equal(child.stderr.trim(), `Invalid JSON: ${label}`);
  assert.ok(!`${child.stdout}${child.stderr}`.includes('SYNTHETIC'));
  assert.deepEqual(snapshot(root), before);
});

test('discovers nested main files without turning supporting files into resources', t => {
  const root = completeCatalogFixture(t);
  write(root, '.pbai4devs/skills/demo/nested/SKILL.md', '---\nname: nested\ndescription: Nested skill.\n---\n\n# Nested\n');
  write(root, '.pbai4devs/skills/demo/REFERENCE.md', '# Supporting guide\n');
  write(root, '.pbai4devs/scripts/demo/tests/fixtures/SKILL.md', '# A fixture, not a shared skill\n');
  const { catalog } = buildCatalog(root);
  assert.deepEqual(catalog.skills.map(entry => entry.id), ['demo', 'demo/nested']);
  assert.ok(catalog.skills[0].assets.includes('.pbai4devs/skills/demo/REFERENCE.md'));
  assert.ok(catalog.scripts[0].assets.includes('.pbai4devs/scripts/demo/tests/fixtures/SKILL.md'));
  run(root);
  assert.ok(existsSync(join(root, '.codex/skills/nested/SKILL.md')));
  assert.equal(existsSync(join(root, '.codex/skills/fixtures/SKILL.md')), false);
  assertCheckReadonly(root, {}, 0);
});

test('the catalog builder and the external skill manager share one validation contract', t => {
  const cases = [
    [true, value => value],
    [true, value => ({ ...value, allowlist: ['Fixture/Skills'] })],
    [false, value => ({ ...value, allowlist: ['fixture/skills', 'Fixture/Skills'] })],
    [false, value => ({ ...value, skills: [{ ...value.skills[0], name: 'Invalid Name' }] })],
    [false, value => ({ ...value, allowlist: ['-fixture/skills'], skills: [{ ...value.skills[0], repository: '-fixture/skills' }] })],
    [false, value => ({ ...value, skills: [{ ...value.skills[0], path: 'skills/demo:other/SKILL.md' }] })],
    [false, value => ({ ...value, skills: [{ ...value.skills[0], licenseSource: 'https://example.com/LICENSE' }] })],
    [false, value => ({ ...value, skills: [{ ...value.skills[0], licenseSource: 'https://github.com/fixture/skills/blob/main/LICENSE' }] })],
    [true, value => ({ ...value, skills: [{ ...value.skills[0], licenseSource: `https://github.com/fixture/skills/blob/${'a'.repeat(40)}/LICENSE` }] })],
  ];
  for (const [valid, update] of cases) {
    const value = update(externalConfig());
    const root = fixture(t, true);
    write(root, '.pbai4devs/external-skills/CATALOG.json', JSON.stringify(value));
    const before = snapshot(root);
    if (valid) {
      assert.doesNotThrow(() => validateExternalCatalog(value));
      const built = buildCatalog(root);
      assert.equal(built.catalog.externalSkills[0].name, value.skills[0].name);
      assert.equal(built.catalog.externalSkills[0].repository, value.skills[0].repository);
    } else {
      assert.throws(() => validateExternalCatalog(value));
      assert.throws(() => buildCatalog(root));
      rejected(root, { force: true });
    }
    assert.deepEqual(snapshot(root), before);
  }
});

test('formats by type keep groups and generate only the chosen native format', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  write(root, '.pbai4devs/commands/project/check/COMMAND.md', '---\ndescription: Check.\n---\n\n# Check\n');
  write(root, '.pbai4devs/rules/project/style/RULE.md', '---\ntrigger: glob\nglobs: "**/*.js"\ndescription: Style.\n---\n\n# Style\n');
  write(root, '.pbai4devs/agents/review/security/AGENT.md', '---\nname: security\ndescription: Profile.\n---\n\n# Profile\n');
  write(root, '.pbai4devs/mirrors.conf', [
    'agent|.codex|grouped', 'agent|.claude|grouped', 'agent|.cursor|grouped', 'agent|.github|grouped',
    'format|.claude|skills|flat', 'format|.claude|commands|file',
    'format|.cursor|rules|mdc', 'format|.github|rules|instructions', 'format|.github|commands|prompt', 'format|.github|agents|agent-file',
  ].join('\n') + '\n');
  run(root);
  assert.ok(existsSync(join(root, '.codex/skills/project/demo/SKILL.md')));
  assert.ok(existsSync(join(root, '.claude/skills/demo/SKILL.md')));
  assert.ok(existsSync(join(root, '.claude/commands/project/check.md')));
  assert.ok(existsSync(join(root, '.github/agents/review/security.agent.md')));
  const commandSkill = read(root, '.github/skills/check/SKILL.md');
  assert.match(commandSkill, /^name: (?:"check"|check)$/m);
  assert.match(commandSkill, /^disable-model-invocation: true$/m);
  assert.match(commandSkill, /\.pbai4devs\/commands\/project\/check\/COMMAND\.md/);
  assert.equal(existsSync(join(root, '.github/prompts/project/check.prompt.md')), false);
  assert.ok(existsSync(join(root, '.github/instructions/project/style.instructions.md')));
  assert.match(read(root, '.cursor/rules/project/style.mdc'), /globs: "\*\*\/\*\.js"/);
  assert.equal(existsSync(join(root, '.github/commands/project/check/COMMAND.md')), false);
  assert.equal(existsSync(join(root, '.cursor/rules/project/style/RULE.md')), false);
  assertCheckReadonly(root, {}, 0);
});

test('Copilot keeps the scope glob and leaves manual and model_decision rules as explicit references', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  for (const [name, fields] of [
    ['always', 'trigger: always_on\ndescription: Always.\n'],
    ['scope', 'trigger: glob\nglobs: "src/**/*.ts"\ndescription: Types.\n'],
    ['manual', 'trigger: manual\ndescription: Manual.\n'],
    ['decision', 'trigger: model_decision\ndescription: Decision.\n'],
  ]) write(root, `.pbai4devs/rules/${name}/RULE.md`, `---\n${fields}---\n\n# ${name}\n`);
  write(root, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\nagent|.cursor|grouped\nformat|.cursor|rules|mdc\nagent|.agents|grouped\n');
  run(root);
  assert.match(read(root, '.github/instructions/always.instructions.md'), /applyTo: "\*\*"/);
  assert.match(read(root, '.github/instructions/scope.instructions.md'), /applyTo: "src\/\*\*\/\*\.ts"/);
  for (const name of ['manual', 'decision']) {
    assert.equal(existsSync(join(root, `.github/instructions/${name}.instructions.md`)), false);
    assert.match(read(root, `.github/rules/${name}/RULE.md`), /Read and follow \[source\]/);
    assert.ok(existsSync(join(root, `.agents/rules/${name}/RULE.md`)));
    assert.ok(existsSync(join(root, `.cursor/rules/${name}.mdc`)));
    assert.ok(resourceTargets(root, `.pbai4devs/rules/${name}/RULE.md`, 'rules').includes(`.github/rules/${name}/RULE.md`));
  }
  assertCheckReadonly(root, {}, 0);
});

test('Copilot refuses a native manual instruction without metadata when creating a file', t => {
  const root = fixture(t, true);
  const rule = '.pbai4devs/rules/manual/RULE.md';
  write(root, rule, '---\ntrigger: manual\ndescription: Manual.\n---\n\n# Manual\n');
  write(root, '.pbai4devs/mirrors.conf', `agent|.github|grouped\nformat|.github|rules|instructions\nnative|.github/instructions/manual.instructions.md|${rule}\n`);
  const before = snapshot(root);
  assert.throws(() => run(root), /explicit native YAML/);
  assert.deepEqual(snapshot(root), before);
});

test('Copilot respects explicit native YAML and human front matter', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  const glob = '.pbai4devs/rules/scope/RULE.md', manual = '.pbai4devs/rules/manual/RULE.md';
  write(root, glob, '---\ntrigger: glob\nglobs: "src/**/*.ts"\ndescription: Scope.\n---\n\n# Scope\n');
  write(root, manual, '---\ntrigger: manual\ndescription: Manual.\n---\n\n# Manual\n');
  write(root, '.pbai4devs/rules/scope/copilot.yaml', '---\napplyTo: "custom/**/*.js"\n---\n');
  write(root, '.pbai4devs/rules/manual/copilot.yaml', '---\napplyTo: "explicit/**/*.md"\n---\n');
  const human = '---\napplyTo: "custom/**/*.js"\n---\n\n# Human instruction\n\nKeep the text.\n';
  write(root, '.github/instructions/scope.instructions.md', human);
  write(root, '.pbai4devs/mirrors.conf', [
    'agent|.github|grouped', 'format|.github|rules|instructions',
    `native|.github/instructions/scope.instructions.md|${glob}|.pbai4devs/rules/scope/copilot.yaml`,
    `native|.github/instructions/manual.instructions.md|${manual}|.pbai4devs/rules/manual/copilot.yaml`,
  ].join('\n') + '\n');
  run(root);
  const result = read(root, '.github/instructions/scope.instructions.md');
  assert.ok(result.startsWith(human)); assert.match(result, /BEGIN AGENTDEVKIT/);
  assert.match(read(root, '.github/instructions/manual.instructions.md'), /applyTo: "explicit\/\*\*\/\*\.md"/);
  assert.equal(existsSync(join(root, '.github/rules/manual/RULE.md')), false);
  assertCheckReadonly(root, {}, 0);
});

test('Copilot preserves ambiguous human collisions and only extends a proven equal scope', t => {
  const root = fixture(t, true);
  const items = [
    ['global', 'always_on', '', '---\napplyTo: "**"\n---\n\n# Human global\n', true],
    ['glob', 'glob', 'globs: "src/**/*.ts"\n', "---\napplyTo: 'src/**/*.ts'\n---\n\n# Human glob\n", true],
    ['diverged', 'glob', 'globs: "src/**/*.ts"\n', '---\napplyTo: "**"\n---\n\n# Diverged\n', false],
    ['no-yaml', 'glob', 'globs: "src/**/*.ts"\n', '# No YAML\n', false],
    ['duplicate', 'glob', 'globs: "src/**/*.ts"\n', '---\napplyTo: "src/**/*.ts"\napplyTo: "**"\n---\n\n# Duplicate\n', false],
    ['extra', 'glob', 'globs: "src/**/*.ts"\n', '---\napplyTo: "src/**/*.ts"\nexcludeAgent: "code-review"\n---\n\n# Extra\n', false],
    ['manual', 'manual', '', '# Manual without YAML\n', false],
    ['decision', 'model_decision', '', '---\napplyTo: "**"\n---\n\n# Human decision\n', false],
  ];
  const rows = ['agent|.github|grouped', 'format|.github|rules|instructions'];
  for (const [name, trigger, fields, content] of items) {
    const rule = `.pbai4devs/rules/${name}/RULE.md`;
    write(root, rule, `---\ntrigger: ${trigger}\n${fields}description: Example.\n---\n\n# ${name}\n`);
    write(root, `.github/instructions/${name}.instructions.md`, content);
    if (['manual', 'decision'].includes(name)) rows.push(`native|.github/instructions/${name}.instructions.md|${rule}`);
  }
  write(root, '.pbai4devs/mirrors.conf', rows.join('\n') + '\n');
  const messages = [];
  const result = run(root, { check: true, output: line => messages.push(line) });
  assert.equal(result.exitCode, 1);
  for (const [name, , , original, compatible] of items) {
    const target = `.github/instructions/${name}.instructions.md`;
    assert.equal(read(root, target), original);
    if (!compatible) {
      assert.ok(result.preserved.some(item => item.path === target && item.reason === 'copilot-scope-preserved'));
    }
  }
  assert.ok(messages.some(line => line.includes('Human Copilot scope differs or is ambiguous')));
  assert.throws(() => run(root, { force: true }), /User content preserved/);
  for (const [name, , , original] of items) assert.equal(read(root, `.github/instructions/${name}.instructions.md`), original);
  for (const [name, trigger, fields, original, compatible] of items.filter(item => item[4])) {
    const separate = fixture(t, true), target = `.github/instructions/${name}.instructions.md`;
    write(separate, `.pbai4devs/rules/${name}/RULE.md`, `---\ntrigger: ${trigger}\n${fields}description: Example.\n---\n\n# ${name}\n`);
    write(separate, target, original);
    write(separate, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\n');
    run(separate);
    assert.match(read(separate, target), /BEGIN AGENTDEVKIT/);
    assertCheckReadonly(separate, {}, 0);
  }
});

test('Copilot applies native YAML only when the human front matter is identical', t => {
  const root = fixture(t, true);
  const native = '---\napplyTo: "docs/**/*.md"\ndescription: "Project rule"\n---\n';
  for (const name of ['equal', 'different', 'ambiguous', 'no-scope']) {
    write(root, `.pbai4devs/rules/${name}/RULE.md`, `---\ntrigger: manual\ndescription: Example.\n---\n\n# ${name}\n`);
    write(root, `.pbai4devs/rules/${name}/copilot.yaml`, name === 'ambiguous' ? '---\napplyTo: "docs/**/*.md"\napplyTo: "**"\n---\n' : name === 'no-scope' ? '---\ndescription: Manual\n---\n' : native);
  }
  const equal = `${native}\n# Equal human text\n`, different = '---\napplyTo: "**"\n---\n\n# Different human text\n';
  write(root, '.github/instructions/equal.instructions.md', equal);
  write(root, '.github/instructions/different.instructions.md', different);
  const ambiguous = `${read(root, '.pbai4devs/rules/ambiguous/copilot.yaml')}\n# Ambiguous\n`;
  const noScope = `${read(root, '.pbai4devs/rules/no-scope/copilot.yaml')}\n# No scope\n`;
  write(root, '.github/instructions/ambiguous.instructions.md', ambiguous);
  write(root, '.github/instructions/no-scope.instructions.md', noScope);
  write(root, '.pbai4devs/mirrors.conf', [
    'agent|.github|grouped', 'format|.github|rules|instructions',
    ...['equal', 'different', 'ambiguous', 'no-scope'].map(name => `native|.github/instructions/${name}.instructions.md|.pbai4devs/rules/${name}/RULE.md|.pbai4devs/rules/${name}/copilot.yaml`),
  ].join('\n') + '\n');
  assert.equal(run(root, { check: true }).exitCode, 1);
  assert.throws(() => run(root, { force: true }), /User content preserved/);
  assert.equal(read(root, '.github/instructions/equal.instructions.md'), equal);
  assert.equal(read(root, '.github/instructions/different.instructions.md'), different);
  assert.equal(read(root, '.github/instructions/ambiguous.instructions.md'), ambiguous);
  assert.equal(read(root, '.github/instructions/no-scope.instructions.md'), noScope);
  const separate = fixture(t, true);
  write(separate, '.pbai4devs/rules/equal/RULE.md', '---\ntrigger: manual\ndescription: Example.\n---\n\n# equal\n');
  write(separate, '.pbai4devs/rules/equal/copilot.yaml', native);
  write(separate, '.github/instructions/equal.instructions.md', equal);
  write(separate, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\nnative|.github/instructions/equal.instructions.md|.pbai4devs/rules/equal/RULE.md|.pbai4devs/rules/equal/copilot.yaml\n');
  run(separate);
  assert.ok(read(separate, '.github/instructions/equal.instructions.md').startsWith(equal));
  assert.match(read(separate, '.github/instructions/equal.instructions.md'), /BEGIN AGENTDEVKIT/);
  assertCheckReadonly(separate, {}, 0);
});

test('Copilot preserves a managed block when the human scope changes', t => {
  const root = fixture(t, true);
  const target = '.github/instructions/scope.instructions.md';
  write(root, '.pbai4devs/rules/scope/RULE.md', '---\ntrigger: glob\nglobs: "src/**/*.ts"\ndescription: Scope.\n---\n\n# Scope\n');
  write(root, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\n');
  write(root, target, '---\napplyTo: "src/**/*.ts"\n---\n\n# Human\n');
  run(root);
  const changed = read(root, target).replace('src/**/*.ts', '**');
  write(root, target, changed);
  const result = run(root, { check: true });
  assert.equal(result.exitCode, 1);
  assert.throws(() => run(root, { force: true }), /User content preserved/);
  assert.equal(read(root, target), changed);
  assert.ok(result.preserved.some(item => item.path === target && item.reason === 'copilot-scope-preserved'));
  assertCheckReadonly(root, {}, 1);
});

test('migrating a tracked instruction blocks the transaction and preserves the index and file', t => {
  const root = fixture(t, true);
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr); return result.stdout;
  };
  git('init', '-q');
  const rule = '.pbai4devs/rules/demo/RULE.md', old = '.github/instructions/demo.instructions.md';
  write(root, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\n');
  write(root, rule, '---\ntrigger: glob\nglobs: "src/**/*.ts"\ndescription: Demo.\n---\n\n# Demo\n');
  run(root);
  git('add', '-f', old);
  write(root, rule, '---\ntrigger: manual\ndescription: Demo.\n---\n\n# Demo\n');
  const index = readFileSync(join(root, '.git/index'));
  const contents = read(root, old);
  const planned = run(root, { check: true });
  assert.equal(planned.exitCode, 1);
  assert.ok(planned.preserved.some(item => item.path === old && item.reason === 'tracked-stale-file-preserved'));
  assert.throws(() => run(root, { force: true }), /stale file is tracked in the Git index/);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, old), contents);
  assert.equal(existsSync(join(root, '.github/rules/demo/RULE.md')), false);
  assert.match(git('status', '--short', '--', old), /^A /);
});

test('Copilot migration removes only a proven managed global reference', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  const rule = '.pbai4devs/rules/manual/RULE.md';
  write(root, rule, '---\ntrigger: manual\ndescription: Manual.\n---\n\n# Manual\n');
  write(root, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\n');
  const old = '.github/instructions/manual.instructions.md';
  // The file as an earlier version wrote it.
  write(root, old, `---\napplyTo: '**'\n---\n\n# Manual\n\n${legacyMarker}\nLeia e siga [origem](../../.pbai4devs/rules/manual/RULE.md).\n`);
  recordOwned(root, [old]);
  assert.equal(run(root, { check: true }).exitCode, 1);
  run(root);
  assert.equal(existsSync(join(root, old)), false);
  assert.ok(existsSync(join(root, '.github/rules/manual/RULE.md')));
  assertCheckReadonly(root, {}, 0);

  const other = '.github/instructions/extra.instructions.md';
  const human = `---\napplyTo: '**'\n---\n\n# Human manual\n\n${legacyMarker}\nLeia e siga [origem](../../.pbai4devs/rules/manual/RULE.md).\n`;
  write(root, other, human);
  run(root, { force: true });
  assert.equal(read(root, other), human, 'a reference without ownership must remain');
  const second = fixture(t, true);
  write(second, rule, '---\ntrigger: manual\ndescription: Manual.\n---\n\n# Manual\n');
  write(second, '.pbai4devs/mirrors.conf', 'agent|.github|grouped\nformat|.github|rules|instructions\n');
  write(second, old, human);
  recordOwned(second, [old]);
  write(second, old, human + '\nContent edited by a person.\n');
  const edited = read(second, old);
  run(second, { force: true });
  assert.equal(read(second, old), edited, 'an edited managed reference must remain');
});

test('a human discovery manifest stays intact even with force', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  write(root, '.pbai4devs/mirrors.conf', 'agent|.agents|grouped\ndiscovery|.agents|antigravity\n');
  const custom = '{"entries":[{"path":".agents/skills/custom"}]}\n';
  write(root, '.agents/skills.json', custom);
  const result = run(root, { force: true, generateEntrypoints: true });
  assert.equal(read(root, '.agents/skills.json'), custom);
  assert.ok(result.preserved.some(item => item.path === '.agents/skills.json'));
  assert.ok(!result.ownedOutputs.includes('.agents/skills.json'));
  assertCheckReadonly(root, { generateEntrypoints: true }, 0);
});

test('unknown formats or clients outside the manifest fail before any change', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  for (const row of [
    'format|.missing|skills|grouped', 'format|.codex|unknown|grouped',
    'format|.codex|skills|mdc', 'format|.codex|rules|prompt',
    'fallback|.codex|.missing|skills', 'fallback|.codex|.codex|skills',
    'fallback|.codex|.agents|rules',
    'format|.codex|skills|flat\nformat|.codex|skills|grouped',
    'discovery|.codex|antigravity', 'discovery|.agents|antigravity',
  ]) {
    write(root, '.pbai4devs/mirrors.conf', 'agent|.codex|grouped\n' + row + '\n');
    rejected(root);
  }
  // 'arquivo' is the name an earlier version used for the 'file' layout.
  for (const layout of ['file', 'arquivo']) {
    assert.equal(resourcePath('.pbai4devs/commands/team/check/COMMAND.md', 'commands', layout), 'commands/team/check.md');
    assert.throws(() => resourcePath(source, 'skills', layout), /Skills/);
  }
});

test('direct sync refuses a concurrent change to a fallback obstruction', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  write(root, '.pbai4devs/mirrors.conf', [
    'agent|.agents|grouped', 'agent|.codex|grouped',
    'format|.codex|skills|none', 'fallback|.codex|.agents|skills',
  ].join('\n') + '\n');
  write(root, '.agents/skills/project', 'Human obstruction.');
  let called = false;
  assert.throws(() => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {
    if (called) return;
    called = true;
    rmSync(join(root, '.agents/skills/project')); // Simulates a human change after planning.
  } }), /changed after planning/);
  assert.equal(called, true);
  assert.equal(existsSync(join(root, '.codex')), false);
  assert.equal(existsSync(join(root, '.agents/skills/project/demo/SKILL.md')), false);
});
