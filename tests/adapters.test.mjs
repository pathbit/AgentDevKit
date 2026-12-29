import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adapters, adapterRoots, availableClients, normalizeClients, resolveAdapters, adapterManifest, writeAdapterManifest } from '../src/adapters/index.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { protectedRemoval } from './fixtures/migration-provenance.mjs';

const project = fileURLToPath(new URL('..', import.meta.url));
const write = (root, file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
const read = (root, file) => readFileSync(join(root, file), 'utf8');
function fixture(t, { gitRepository = true } = {}) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'adapters-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  if (gitRepository) {
    const git = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' });
    assert.equal(git.error, undefined);
    assert.equal(git.signal, null);
    assert.equal(git.status, 0, git.stderr);
  }
  write(root, '.pbai4devs/skills/project/example/SKILL.md', '---\nname: example\ndescription: Example.\n---\n\n# Example\n');
  write(root, '.pbai4devs/commands/project/check/COMMAND.md', '---\ndescription: Checkup.\n---\n\n# Checkup\n');
  write(root, '.pbai4devs/rules/project/style/RULE.md', '---\ntrigger: always_on\ndescription: Style.\n---\n\n# Style\n');
  write(root, '.pbai4devs/agents/reviewer/AGENT.md', '---\nname: reviewer\ndescription: Reviewer.\n---\n\n# Reviewer\n');
  write(root, '.pbai4devs/agents/reviewer/claude.yaml', '---\nname: reviewer\ndescription: Reviewer.\ntools: Read, Grep\n---\n');
  for (const client of ['antigravity', 'github']) write(root, `.pbai4devs/agents/reviewer/${client}.yaml`, '---\nname: reviewer\ndescription: Reviewer.\n---\n');
  write(root, '.pbai4devs/templates/gitignore/agents.ignore', '/*\n!/.gitignore\n{{ALLOWLIST}}\n');
  write(root, '.pbai4devs/templates/gitignore/shared.ignore', '/tools/.cache/\n');
  write(root, '.pbai4devs/templates/gitignore/clients.json', '{".agents":{"allow":["skills.json","rules.json","agents.json"]}}\n');
  return root;
}

test("synchronises representative selection in project without ancestral Git repository", t => {
  const root = fixture(t, { gitRepository: false });
  for (let folder = root; ; folder = dirname(folder)) {
    if (existsSync(join(folder, '.git'))) return t.skip('temporary directory inside a repository');
    if (dirname(folder) === folder) break;
  }
  writeAdapterManifest(root, { clients: 'claude' });
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  assert.ok(existsSync(join(root, '.claude/skills/example/SKILL.md')));
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, check: true, output() {} }).exitCode, 0);
});

test('writer is deterministic and does not run the synchronization', t => {
  const root = fixture(t);
  const result = writeAdapterManifest(root);
  assert.deepEqual(result.changed, ['.pbai4devs/mirrors.conf']);
  assert.deepEqual(result.roots, resolveAdapters().roots);
  assert.equal(existsSync(join(root, '.agents')), false);
  const first = read(root, '.pbai4devs/mirrors.conf');
  assert.deepEqual(writeAdapterManifest(root).changed, []);
  assert.equal(read(root, '.pbai4devs/mirrors.conf'), first);
  assert.ok(first.includes('native|.claude/agents/reviewer.md|'));
  assert.ok(!first.includes('native|.zcode/agents/'));
  assert.doesNotMatch(first, /\|\.(?:agent|kimi)(?:[|/]|$)/m);
});

test('clients receive the researched native groups and exceptions', t => {
  const root = fixture(t);
  writeAdapterManifest(root);
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  for (const client of ['.agents', '.cursor', '.opencode', '.kimi-code', '.mimocode']) {
    assert.ok(existsSync(join(root, client, 'skills/project/example/SKILL.md')), client);
    assert.equal(existsSync(join(root, client, 'skills/example/SKILL.md')), false, client);
  }
  assert.equal(existsSync(join(root, '.codex/skills/project/example/SKILL.md')), false);
  assert.ok(existsSync(join(root, '.codex/agents/reviewer/AGENT.md')));
  for (const client of ['.claude', '.github', '.zcode', '.minimax', '.dsh']) {
    assert.ok(existsSync(join(root, client, 'skills/example/SKILL.md')), client);
    assert.equal(existsSync(join(root, client, 'skills/project/example/SKILL.md')), false, client);
  }
  assert.ok(existsSync(join(root, '.opencode/commands/project/check.md')));
  assert.ok(existsSync(join(root, '.claude/commands/project/check.md')));
  assert.equal(existsSync(join(root, '.gemini')), false);
  assert.ok(existsSync(join(root, '.cursor/rules/project/style.mdc')));
  assert.ok(existsSync(join(root, '.github/instructions/project/style.instructions.md')));
  assert.match(read(root, '.claude/agents/reviewer.md'), /tools: Read, Grep/);
  assert.deepEqual(JSON.parse(read(root, '.agents/skills.json')).entries, [{ path: '.agents/skills/project/example' }]);
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, check: true, output() {} }).exitCode, 0);
});

function verifyProtectedRemoval(t, options, path) {
  const verify = protectedRemoval(options.root, [path]);
  if (!verify) return false;
  assert.throws(() => synchronize(options), error => {
    verify(t, error);
    return true;
  });
  return true;
}

test("migrate ZCode agents to native files without changing index or edited references", t => {
  const root = fixture(t);
  const config = '.pbai4devs/espelhos.conf';
  const old = '.zcode/agents/reviewer/AGENT.md';
  const edited = '.zcode/agents/team/AGENT.md';
  const native = '.zcode/agents/reviewer.md';
  const sidecar = '.pbai4devs/agents/reviewer/zcode.yaml';
  write(root, '.pbai4devs/agents/team/AGENT.md', '---\nname: team\ndescription: Team profile.\n---\n\n# Team\n');
  write(root, sidecar, read(project, sidecar));
  write(root, config, 'agente|.zcode|agrupado\nformato|.zcode|skills|plano\nformato|.zcode|commands|plano\n');
  const options = { localIgnores: false, generateEntrypoints: false, root, output() {} };
  assert.equal(synchronize(options).exitCode, 0);
  assert.ok(existsSync(join(root, old)));
  assert.ok(!existsSync(join(root, native)));
  const human = read(root, edited) + '\nTeam note.\n';
  write(root, edited, human);
  const staged = spawnSync('git', ['-C', root, 'add', '--', edited], { encoding: 'utf8' });
  assert.equal(staged.status, 0, staged.stderr);
  const index = readFileSync(join(root, '.git/index'));

  assert.throws(() => normalizeClients('.zcode'), /Unknown client/);
  assert.deepEqual(writeAdapterManifest(root, { clients: 'ZCODE' }).clients, ['zcode']);
  assert.ok(read(root, '.pbai4devs/mirrors.conf').includes(`native|${native}|.pbai4devs/agents/reviewer/AGENT.md|${sidecar}`));
  if (verifyProtectedRemoval(t, options, old)) return;
  assert.equal(synchronize(options).exitCode, 0);
  assert.ok(!existsSync(join(root, old)));
  assert.equal(read(root, edited), human);
  const generated = read(root, native);
  assert.match(generated, /^tools: \[Read, Grep, Glob\]$/m);
  assert.match(generated, /\[source\]\(\.\.\/\.\.\/\.pbai4devs\/agents\/reviewer\/AGENT\.md\)/);
  assert.equal(synchronize({ ...options, check: true }).exitCode, 0);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("kit profiles in ZCode receive the tools provided for each function", t => {
  const root = fixture(t);
  const agents = '.pbai4devs/agents';
  const profiles = readdirSync(join(project, agents), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(join(project, agents, entry.name, 'AGENT.md')))
    .map(entry => entry.name);
  assert.ok(profiles.length > 0);
  for (const name of profiles) {
    for (const file of ['AGENT.md', 'zcode.yaml']) {
      const path = `${agents}/${name}/${file}`;
      write(root, path, read(project, path));
    }
  }
  writeAdapterManifest(root, { clients: 'zcode' });
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  for (const name of profiles) {
    const scope = read(project, `${agents}/${name}/AGENT.md`).match(/^tools: (.+)$/m)?.[1];
    assert.ok(scope, name);
    const native = read(root, `.zcode/agents/${name}.md`);
    assert.equal(native.match(/^tools: (.+)$/m)?.[1], `[${scope}]`, name);
  }
});

test("Git rule on Cursor uses relevance and keeps bytes of fixture index", t => {
  const root = fixture(t);
  const rule = '.pbai4devs/rules/git/RULE.md', metadata = '.pbai4devs/rules/git/cursor.yaml';
  write(root, rule, read(project, rule));
  write(root, metadata, read(project, metadata));
  write(root, 'human.txt', 'staged content\n');
  const git = spawnSync('git', ['-C', root, 'add', 'human.txt'], { encoding: 'utf8' });
  assert.equal(git.status, 0, git.stderr);
  const index = readFileSync(join(root, '.git/index'));
  writeAdapterManifest(root, { clients: 'cursor' });
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  const source = read(root, rule), generated = read(root, '.cursor/rules/git.mdc');
  assert.match(source, /^trigger: model_decision$/m);
  assert.match(generated, /^description: Rules for inspecting, preparing, integrating, or publishing Git changes, including the index and authorship\.$/m);
  assert.match(generated, /^alwaysApply: false$/m);
  assert.doesNotMatch(generated, /^globs:/m);
  const link = generated.match(/Read and follow \[source\]\(([^)]+)\)\./);
  assert.ok(link);
  assert.equal(resolve(dirname(join(root, '.cursor/rules/git.mdc')), link[1]), join(root, rule));
  assert.match(source, /Author and committer must be the user, never an agent/);
  assert.match(source, /do not add co-authorship/);
  assert.match(source, /do not\s+run the query and report the limitation/);
  assert.match(source, /If the user's identity is unclear, ask/);
  assert.match(source, /Do not change the\s+Git configuration or rewrite existing human authors/);
  assert.match(source, /Coding agents\s+never sign commits with GPG, SSH, or a trailer/);
  assert.match(source, /cryptographic signature\s+is required, the responsible human must sign/);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test("OpenCode editor generated blocks editing, shell and delegation with V2 permissions", t => {
  const root = fixture(t);
  const sidecar = '.pbai4devs/agents/reviewer/opencode.yaml';
  write(root, sidecar, read(project, sidecar));
  writeAdapterManifest(root, { clients: 'opencode' });
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  const generated = read(root, '.opencode/agents/reviewer.md');
  const frontmatter = generated.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(frontmatter, 'the generated agent needs frontmatter');
  assert.match(frontmatter[1], /^mode: subagent$/m);
  assert.match(frontmatter[1], /^permissions:$/m);
  assert.doesNotMatch(frontmatter[1], /^permission:|^\s*bash:/m);
  // Everything is denied first, and no later rule may name one of these again.
  assert.match(frontmatter[1], /^permissions:\r?\n  - action: ["']\*["']\r?\n    resource: ["']\*["']\r?\n    effect: deny$/m);
  for (const action of ['edit', 'shell', 'subagent', 'execute']) {
    assert.doesNotMatch(frontmatter[1], new RegExp(`action: ${action}\\r?$`, 'm'));
  }
  assert.ok(generated.includes('.pbai4devs/agents/reviewer/AGENT.md'));
});

test("implementer Claude declares skill preload and keeps notes to the sources", t => {
  const root = fixture(t);
  const agent = '.pbai4devs/agents/implementer/AGENT.md';
  const skill = '.pbai4devs/skills/specs/implement-spec/SKILL.md';
  for (const file of [agent, skill]) write(root, file, read(project, file));
  writeAdapterManifest(root, { clients: 'claude' });
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  const generated = read(root, '.claude/agents/implementer.md');
  assert.match(generated, /^skills: \[implement-spec\]$/m);
  assert.ok(generated.includes(agent));
  const generatedSkill = read(root, '.claude/skills/implement-spec/SKILL.md');
  assert.ok(generatedSkill.includes(skill));
  for (const wrapper of [generated, generatedSkill]) {
    const lines = wrapper.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim().split(/\r?\n/).filter(Boolean);
    if (wrapper === generated) {
      assert.match(lines[1], /^You are the implementation engineer\. .*independent reviewer\.$/);
      lines.splice(1, 1);
    }
    assert.equal(lines.length, 3);
    assert.match(lines[0], /^# .+$/);
    assert.equal(lines[1], '<!-- generated: sync-agents -->');
    assert.match(lines[2], /^Read and follow \[source\]\([^\n]+\)\.$/);
  }
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, check: true, output() {} }).exitCode, 0);
});

test('each layout exception has a reason and official sources', () => {
  assert.equal(new Set(adapterRoots).size, adapterRoots.length);
  assert.equal(adapters.length, 11);
  for (const adapter of adapters) {
    assert.ok(adapter.name.length > 0);
    assert.ok(adapter.reason.length > 20);
    assert.ok(adapter.sources.length > 0);
    for (const source of adapter.sources) assert.equal(new URL(source).protocol, 'https:');
  }
});

test('available clients and aliases come from the same policy', () => {
  assert.deepEqual(availableClients.map(client => client.id), ['all', 'none', ...adapters.map(adapter => adapter.id)]);
  assert.equal(new Set(availableClients.map(client => client.id)).size, availableClients.length);
  for (const client of availableClients) assert.ok(client.name);
  assert.deepEqual(normalizeClients(), ['all']);
  assert.deepEqual(normalizeClients(' ALL '), ['all']);
  assert.deepEqual(normalizeClients(['all', 'ALL']), ['all']);
  assert.deepEqual(normalizeClients('vscode, claude-code, kimi-code, xiaomi'), ['claude', 'copilot', 'kimi', 'mimo']);
  assert.deepEqual(normalizeClients(['CODEX', 'codex, vscode', 'copilot']), ['codex', 'copilot']);
  assert.deepEqual(normalizeClients('ANTIGRAVITY-LEGACY, antigravity, kimi-legacy, kimi-code'), ['antigravity', 'kimi']);
  assert.deepEqual(availableClients.find(client => client.id === 'copilot').aliases, ['vscode']);
});

const selections = [
  ['antigravity', ['.agents'], ['AGENTS.md', 'GEMINI.md']],
  ['antigravity-legacy', ['.agents'], ['AGENTS.md', 'GEMINI.md'], 'antigravity'],
  ['claude', ['.claude'], ['AGENTS.md', 'CLAUDE.md']],
  ['codex', ['.agents', '.codex'], ['AGENTS.md']],
  ['cursor', ['.cursor'], ['AGENTS.md']],
  ['copilot', ['.github', '.vscode'], ['AGENTS.md']],
  ['opencode', ['.opencode'], ['AGENTS.md']],
  ['zcode', ['.zcode'], ['AGENTS.md']],
  ['kimi', ['.kimi-code'], ['AGENTS.md']],
  ['kimi-legacy', ['.kimi-code'], ['AGENTS.md'], 'kimi'],
  ['minimax', ['.minimax'], ['AGENTS.md']],
  ['mimo', ['.mimocode'], ['AGENTS.md']],
  ['deepseek', ['.dsh'], ['AGENTS.md']],
];

test('selection resolves dependencies, entry points and the all fallback', () => {
  for (const [client, roots, entrypoints, id = client] of selections) {
    const selection = resolveAdapters(client);
    assert.deepEqual(selection.clients, [id]);
    assert.deepEqual(selection.roots, roots, client);
    assert.deepEqual(selection.entrypoints, entrypoints, client);
    const supporting = id === 'codex' ? ['.agents'] : [];
    assert.deepEqual(selection.skillRoots, supporting, client);
    assert.deepEqual(selection.adapters.map(adapter => adapter.root), roots.filter(root => root !== '.vscode' && !supporting.includes(root)));
  }
  assert.deepEqual(adapterRoots.filter(root => !resolveAdapters().roots.includes(root)), ['.agent', '.gemini', '.kimi']);
  assert.deepEqual(resolveAdapters('all').entrypoints, ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']);
  assert.deepEqual(resolveAdapters('none'), { clients: ['none'], adapters: [], roots: [], skillRoots: [], entrypoints: ['AGENTS.md'] });
  assert.deepEqual(resolveAdapters(['codex', 'antigravity', 'vscode']).roots, ['.agents', '.codex', '.github', '.vscode']);
  assert.deepEqual(resolveAdapters(['antigravity', 'claude']).entrypoints, ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']);
});

test('each selection filters every row type and syncs only its roots', async t => {
  for (const [client, roots, , id = client] of selections) await t.test(client, t => {
    const root = fixture(t);
    const result = writeAdapterManifest(root, { clients: client });
    assert.deepEqual(result.clients, [id]);
    assert.deepEqual(result.roots, roots);
    const manifest = read(root, '.pbai4devs/mirrors.conf');
    assert.equal(manifest, adapterManifest(root, { clients: client }));
    for (const row of manifest.split('\n').filter(row => row && !row.startsWith('#'))) {
      const [kind, target] = row.split('|');
      assert.ok(['agent', 'format', 'fallback', 'discovery', 'native', 'gitignore'].includes(kind));
      assert.ok(roots.includes(target.split('/')[0]), `${client}: ${row}`);
    }
    assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
    // The auxiliary root .vscode had only one ignored generated; there is no recourse to
    // install it in this fixture, so we do not create the empty folder.
    const generatedRoots = roots.filter(name => name !== '.vscode');
    assert.deepEqual(readdirSync(root).filter(name => adapterRoots.includes(name)).sort(), [...generatedRoots].sort());
    assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, check: true, output() {} }).exitCode, 0);
    assert.deepEqual(writeAdapterManifest(root, { clients: client }).changed, []);
    assert.equal(manifest.includes('gitignore|.vscode'), client === 'copilot');
  });
});

test('combined selection deduplicates dependencies and keeps native metadata', t => {
  const root = fixture(t);
  const result = writeAdapterManifest(root, { clients: ['vscode', 'codex', 'antigravity', 'claude-code'] });
  assert.deepEqual(result.clients, ['antigravity', 'claude', 'codex', 'copilot']);
  assert.deepEqual(result.roots, ['.agents', '.claude', '.codex', '.github', '.vscode']);
  const manifest = read(root, '.pbai4devs/mirrors.conf');
  assert.equal(manifest.split('\n').filter(row => row === 'agent|.agents|grouped').length, 1);
  assert.match(manifest, /native\|\.claude\/agents\/reviewer\.md\|/);
  assert.match(manifest, /native\|\.github\/agents\/reviewer\.agent\.md\|/);
  assert.match(manifest, /discovery\|\.agents\|antigravity/);
  assert.doesNotMatch(manifest, /\.gemini/);
  assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} }).exitCode, 0);
  assert.match(read(root, '.claude/agents/reviewer.md'), /tools: Read, Grep/);
  assert.equal(existsSync(join(root, '.vscode/skills')), false);
});

test("change selection preserves previous files and does not recreate deleted root", t => {
  const root = fixture(t);
  writeAdapterManifest(root);
  synchronize({ localIgnores: false, generateEntrypoints: false, root, output() {} });
  const oldReference = read(root, '.claude/skills/example/SKILL.md');
  write(root, '.claude/skills/personal/SKILL.md', 'My file.\n');
  write(root, '.claude/settings.json', '{"custom":true}\n');
  write(root, '.vscode/settings.json', '{"custom":true}\n');
  writeAdapterManifest(root, { clients: ['codex'] });
  const options = { localIgnores: false, generateEntrypoints: false, root, force: true, output() {} };
  const protectedIndex = verifyProtectedRemoval(t, options, '.agents/agents.json');
  if (!protectedIndex) assert.equal(synchronize(options).exitCode, 0);
  assert.equal(read(root, '.claude/skills/example/SKILL.md'), oldReference);
  assert.equal(read(root, '.claude/skills/personal/SKILL.md'), 'My file.\n');
  assert.equal(read(root, '.claude/settings.json'), '{"custom":true}\n');
  assert.equal(read(root, '.vscode/settings.json'), '{"custom":true}\n');
  for (const client of ['.claude', '.vscode']) rmSync(join(root, client), { recursive: true });
  if (protectedIndex) assert.ok(verifyProtectedRemoval(t, options, '.agents/agents.json'));
  else assert.equal(synchronize(options).exitCode, 0);
  assert.equal(existsSync(join(root, '.claude')), false);
  assert.equal(existsSync(join(root, '.vscode')), false);
  if (!protectedIndex) assert.equal(synchronize({ localIgnores: false, generateEntrypoints: false, root, check: true, output() {} }).exitCode, 0);
});

test("selection invalidates failure before changing manifest or creating folders", t => {
  const root = fixture(t);
  writeAdapterManifest(root, { clients: 'claude' });
  const original = read(root, '.pbai4devs/mirrors.conf');
  const entries = readdirSync(root);
  for (const clients of [null, {}, [], '', ' ', ',', 'missing', ['all', 'codex'], ['vscode', 'all'], ['claude', 1]]) {
    assert.throws(() => normalizeClients(clients));
    assert.throws(() => writeAdapterManifest(root, { clients }));
    assert.equal(read(root, '.pbai4devs/mirrors.conf'), original);
    assert.deepEqual(readdirSync(root), entries);
  }
});

test('writer refuses a symlink and does not touch the external target', t => {
  const root = fixture(t);
  const outside = join(root, 'outside.conf');
  writeFileSync(outside, 'preserve\n');
  symlinkSync(outside, join(root, '.pbai4devs/mirrors.conf'));
  assert.throws(() => writeAdapterManifest(root), /Symbolic link/);
  assert.equal(readFileSync(outside, 'utf8'), 'preserve\n');
});

test('all shipped agents deliver a role and scoped Claude tools without changing other clients', t => {
  const root = fixture(t);
  const folder = '.pbai4devs/agents';
  const names = readdirSync(join(project, folder), { withFileTypes: true }).filter(item => item.isDirectory()).map(item => item.name);
  assert.equal(names.length, 11);
  rmSync(join(root, folder, 'reviewer/claude.yaml'));
  for (const name of names) {
    for (const file of ['AGENT.md', 'github.yaml']) {
      const path = `${folder}/${name}/${file}`;
      write(root, path, read(project, path));
    }
    assert.equal(existsSync(join(project, folder, name, 'claude.yaml')), false);
  }
  const settings = '{"hooks":{"SubagentStart":[]}}\n';
  write(root, '.claude/settings.local.json', settings);
  writeAdapterManifest(root, { clients: 'claude,copilot,codex' });
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  assert.equal(synchronize(options).exitCode, 0);
  for (const name of names) {
    const path = `${folder}/${name}/AGENT.md`;
    const [front, title, paragraph] = read(root, path).replaceAll('\r\n', '\n').split('\n\n');
    const role = paragraph.replaceAll('\n', ' ');
    assert.match(role, /^You are /);
    const lines = front.split('\n');
    const keys = lines.slice(1, -1).map(field => field.split(':')[0]);
    assert.deepEqual(keys, ['name', 'description', 'tools', 'disallowedTools', 'model', 'color', ...(name === 'implementer' ? ['skills'] : [])]);
    assert.equal(lines[1], 'name: ' + name);
    assert.match(lines[2], /^description: Use /);
    const shell = !['architect', 'planner', 'reviewer'].includes(name);
    const edit = ['implementer', 'documenter', 'backend-specialist', 'frontend-specialist'].includes(name);
    assert.equal(lines[3], 'tools: Read, Grep, Glob' + (shell ? ', Bash' : '') + (edit ? ', Edit, Write' : ''));
    assert.equal(lines[4], 'disallowedTools: ' + (shell ? '' : 'Bash, ') + (edit ? '' : 'Edit, Write, ') + 'NotebookEdit');
    assert.equal(lines[5], 'model: ' + (name === 'reviewer' ? 'sonnet' : 'inherit'));
    assert.match(lines[6], /^color: (blue|green|purple|red|cyan|orange|yellow|pink)$/);
    const native = read(root, `.claude/agents/${name}.md`);
    assert.equal(native, `${front}\n\n${title}\n\n${role}\n\n<!-- generated: sync-agents -->\nRead and follow [source](../../${path}).\n`);
    const copilot = read(root, `.github/agents/${name}.agent.md`);
    assert.ok(copilot.startsWith(read(root, `${folder}/${name}/github.yaml`).replaceAll('\r\n', '\n')));
    assert.doesNotMatch(read(root, `.codex/agents/${name}/AGENT.md`), /^(?:tools|disallowedTools|model|color|hooks|skills):/m);
  }
  assert.equal(synchronize({ ...options, check: true }).exitCode, 0);
  assert.equal(read(root, '.claude/settings.local.json'), settings);
  assert.equal(existsSync(join(root, '.claude/settings.json')), false);
});

test('project overrides replace Claude metadata and keep scoped hooks isolated', t => {
  const root = fixture(t);
  const source = '.pbai4devs/agents/reviewer/AGENT.md';
  const profile = read(project, source).replaceAll('\r\n', '\n');
  const override = '---\nname: reviewer\ndescription: Local review.\ntools: Read\nhooks:\n  Stop:\n    - hooks:\n        - type: command\n          command: "exit 9"\n---\n';
  write(root, source, profile);
  write(root, '.pbai4devs/agents/reviewer/claude.yaml', override);
  writeAdapterManifest(root, { clients: 'claude,codex' });
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  assert.equal(synchronize(options).exitCode, 0);
  const path = '.claude/agents/reviewer.md';
  assert.ok(read(root, path).startsWith(override));
  assert.doesNotMatch(read(root, '.codex/agents/reviewer/AGENT.md'), /hooks:|exit 9|sonnet/);
  write(root, source, profile.replace('a senior code reviewer', 'a reviewer of local code'));
  assert.equal(synchronize(options).exitCode, 0);
  assert.match(read(root, path), /You are a reviewer of local code/);
  assert.equal(synchronize({ ...options, check: true }).exitCode, 0);
  assert.equal(read(root, '.pbai4devs/agents/reviewer/claude.yaml'), override);
});
