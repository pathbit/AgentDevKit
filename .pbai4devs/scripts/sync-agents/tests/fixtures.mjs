import '../../lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { synchronize } from '../SCRIPT.mjs';
import { toolWrapper } from '../../prepare-tools/SCRIPT.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const cli = resolve(dirname(fileURLToPath(import.meta.url)), '../SCRIPT.mjs');
const skill = '---\nname: demo\ndescription: Example.\n---\n\n# Demo\n\nDO_NOT_DUPLICATE_INSTRUCTIONS\n';
const source = '.pbai4devs/skills/project/demo/SKILL.md';
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const write = (root, path, content) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), content); };
// A pointer as an earlier version wrote it. Its Portuguese words are the format that must still be read.
const legacyMarker = '<!-- gerado: sincronizar-agentes -->';
const legacyPointer = (origin = 'origem.md', title = 'Reference') => `---\ndescription: Reference.\n---\n\n# ${title}\n\n${legacyMarker}\nLeia e siga [origem](${origin}).\n`;
// The fixture manifest as an earlier version saved it, in that version's words.
const legacyManifestText = [
  '# Fixture clients', 'agente|.claude', 'agente|.opencode', 'agente|.github|plano', 'agente|.codex|plano', 'agente|.cursor|plano', 'agente|.kimi-code|plano', 'agente|.vscode|plano', 'agente|.agents|plano', 'agente|.agent|plano',
  `nativo|.github/instructions/demo.instructions.md|${source}`,
  'nativo|.kimi-code/agents/reviewer.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/kimi-code.yaml',
  'nativo|.opencode/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/opencode.yaml',
].join('\n') + '\n';
const recordOwned = (root, paths) => {
  const statePath = '.pbai4devs/state/agentdevkit.json';
  const previous = existsSync(join(root, statePath)) ? JSON.parse(read(root, statePath)) : {};
  write(root, statePath, JSON.stringify({ schemaVersion: 1, files: { ...previous.files, ...Object.fromEntries(paths.map(path => [path, createHash('sha256').update(readFileSync(join(root, path))).digest('hex')])) }, blocks: previous.blocks ?? {} }));
};
const toolConfig = (name = 'demo') => ({ name, description: `Tool ${name}.`, group: 'base', source: `https://github.com/fixture/${name}`, download: { provider: 'npm', package: name, registry: 'https://registry.npmjs.org/', repository: `fixture/${name}`, channel: 'latest' }, platforms: [`${process.platform}-${process.arch}`], scripts: { entry: 'SCRIPT.mjs' }, probe: ['--version'] });
const externalConfig = () => ({ schemaVersion: 1, allowlist: ['fixture/skills'], skills: [{ id: 'external-demo', repository: 'fixture/skills', commit: 'a'.repeat(40), path: 'skills/demo/SKILL.md', name: 'external-demo', license: 'MIT', use: 'Review an external example.', status: 'reviewed', notes: 'No automatic execution.' }] });
const run = (root, options = {}) => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {}, ...options });
function snapshot(root) {
  const result = [];
  function visit(folder, parent = '') {
    for (const name of readdirSync(folder).sort()) {
      const file = join(folder, name), path = parent ? `${parent}/${name}` : name, item = lstatSync(file);
      if (item.isSymbolicLink()) result.push([path, 'link', readlinkSync(file)]);
      else if (item.isDirectory()) { result.push([path, 'directory']); visit(file, path); }
      else result.push([path, 'file', createHash('sha256').update(readFileSync(file)).digest('hex')]);
    }
  }
  visit(root);
  return result;
}
function fixture(t, minimal = false) {
  mkdirSync(join(project, '.agent-tests'), { recursive: true });
  const root = mkdtempSync(join(project, '.agent-tests/sync-node with café-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  write(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Client caches\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
  write(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
  write(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared state\n/tools/*/.local/\n/tools/.cache/\n');
  write(root, '.pbai4devs/mirrors.conf', minimal ? 'agent|.codex|flat\n' : [
    '# Fixture clients', 'agent|.claude', 'agent|.opencode', 'agent|.github|flat', 'agent|.codex|flat', 'agent|.cursor|flat', 'agent|.kimi-code|flat', 'agent|.vscode|flat', 'agent|.agents|flat', 'agent|.agent|flat',
    `native|.github/instructions/demo.instructions.md|${source}`,
    'native|.kimi-code/agents/reviewer.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/kimi-code.yaml',
    'native|.opencode/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/AGENT.md|.pbai4devs/agents/reviewer/opencode.yaml',
  ].join('\n') + '\n');
  if (minimal) return root;
  const ownedLegacy = ['.opencode/agents/reviewer/AGENT.md'];
  write(root, source, skill);
  write(root, '.pbai4devs/skills/group with café/other/SKILL.md', '---\nname: other\ndescription: Other.\n---\n\n# Other\n');
  write(root, '.pbai4devs/agents/reviewer/AGENT.md', '---\nname: reviewer\ndescription: Profile.\n---\n\n# Reviewer\n');
  write(root, '.pbai4devs/rules/example/RULE.md', '---\ntrigger: always_on\ndescription: Rule.\n---\n\n# Rule\n');
  write(root, '.pbai4devs/commands/check/COMMAND.md', '---\ndescription: Command.\n---\n\n# Command\n');
  write(root, '.pbai4devs/agents/reviewer/kimi-code.yaml', '---\nname: reviewer\ntools: [Read, Grep, Glob]\n---\n');
  write(root, '.pbai4devs/agents/reviewer/opencode.yaml', '---\nmode: subagent\npermission:\n  edit: deny\n---\n');
  write(root, '.pbai4devs/adapters/antigravity/agents/reviewer.md', legacyPointer('../../../agents/reviewer/AGENT.md', 'Reviewer'));
  write(root, '.opencode/agents/reviewer/AGENT.md', `---\nmode: subagent\npermission:\n  edit: deny\n---\n\n# Reviewer\n\n${legacyMarker}\nLeia e siga [origem](../../../.pbai4devs/agents/reviewer/AGENT.md).\n`);
  write(root, '.github/workflows/ci.yml', 'preserved-workflow\n');
  write(root, '.vscode/settings.json', '{"fixture":"preserved-config"}\n');
  write(root, '.vscode/extensions.json', '{"recommendations":[]}\n');
  write(root, '.codex/config.toml', 'preserved-native-config\n');
  write(root, '.github/prompts/custom.prompt.md', '# Own prompt\n');
  write(root, '.claude/notes.md', '# Own note\n');
  write(root, 'README.md', 'preserved root README\n');
  for (const kind of ['templates', 'scripts', 'tools', 'external-skills', 'state', 'tests', 'docs', 'adapters', 'extra']) {
    write(root, `.pbai4devs/${kind}/demo/REFERENCE.md`, '---\ndescription: Hub only.\n---\n\n# Hub only\n');
    if (kind !== 'extra') {
      const target = `.claude/${kind}/demo/REFERENCE.md`;
      write(root, target, legacyPointer(`../../../.pbai4devs/${kind}/demo/REFERENCE.md`)); ownedLegacy.push(target);
    }
  }
  write(root, '.pbai4devs/tools/demo/TOOL.json', JSON.stringify(toolConfig()));
  write(root, '.pbai4devs/tools/demo/SCRIPT.mjs', toolWrapper('demo'));
  for (const file of ['README.md', 'INSTRUCTIONS.md']) {
    write(root, `.pbai4devs/${file}`, '---\ndescription: Guide.\n---\n\n# Guide\n');
    write(root, `.claude/${file}`, legacyPointer(`../.pbai4devs/${file}`, 'Guide'));
    ownedLegacy.push(`.claude/${file}`);
  }
  recordOwned(root, ownedLegacy);
  return root;
}

function rejected(root, options = {}, pattern) {
  const before = snapshot(root);
  assert.throws(() => run(root, options), pattern);
  assert.deepEqual(snapshot(root), before, 'A rejected operation changed the fixture.');
}
function assertCheckReadonly(root, options = {}, exitCode = 1) {
  const before = snapshot(root);
  assert.equal(run(root, { check: true, ...options }).exitCode, exitCode);
  assert.deepEqual(snapshot(root), before, '--check changed the fixture.');
}

export { project, cli, skill, source, read, write, legacyMarker, legacyPointer, legacyManifestText, recordOwned, toolConfig, externalConfig, run, snapshot, fixture, rejected, assertCheckReadonly };
