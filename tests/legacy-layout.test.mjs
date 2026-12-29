// Upgrade of a hub installed with the earlier names: what moves, what stays, and what is rewritten.
import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { earlierToolWrapper, toolWrapper } from '../.pbai4devs/scripts/prepare-tools/SCRIPT.mjs';
import { applyLegacyLayout, currentHubPath, planLegacyMoves } from '../src/installation/legacy-layout.mjs';
import { prepareInstallationStage } from '../src/installation/prepare-stage.mjs';

const bin = fileURLToPath(new URL('../bin/agentdevkit.mjs', import.meta.url));
const put = (root, path, content) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), content); };
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const sha = content => createHash('sha256').update(content).digest('hex');
function folder(t) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'adk-layout-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('each earlier resource name maps to its current one, and the project state file keeps its own', () => {
  for (const [earlier, current] of [
    ['skills/qualidade/revisar-codigo/SKILL.md', 'skills/quality/review-code/SKILL.md'],
    ['agents/revisor/claude.yaml', 'agents/reviewer/claude.yaml'],
    ['rules/ambiente-local/RULE.md', 'rules/local-environment/RULE.md'],
    ['commands/revisar-entrega/COMMAND.md', 'commands/review-delivery/COMMAND.md'],
    ['COMPATIBILIDADE.md', 'COMPATIBILITY.md'],
    ['state/configuracao/ESTADO.md', 'state/configuracao/ESTADO.md'],
    ['commands/team-review/COMMAND.md', 'commands/team-review/COMMAND.md'],
  ]) assert.equal(currentHubPath(earlier), current);
});

test('only edited files of an earlier installation move, and never onto an occupied name', t => {
  const target = folder(t);
  const existing = ['agents/revisor/AGENT.md', 'agents/revisor/claude.yaml', 'agents/validador/AGENT.md', 'agents/planejador/AGENT.md'];
  for (const relative of existing) put(target, `.pbai4devs/${relative}`, relative);
  const supplied = new Set(['agents/reviewer/AGENT.md', 'agents/reviewer/claude.yaml', 'agents/validator/AGENT.md', 'agents/planner/AGENT.md']);
  // The earlier `sync` had dropped the record of the edited `planejador`.
  const recorded = ['.pbai4devs/agents/revisor/AGENT.md', '.pbai4devs/agents/revisor/claude.yaml', '.pbai4devs/agents/validador/AGENT.md'];
  const edited = path => path === '.pbai4devs/agents/revisor/claude.yaml' || path.includes('planejador');
  const options = { target, existing, supplied, recorded, edited };
  const planner = { from: '.pbai4devs/agents/planejador/AGENT.md', to: '.pbai4devs/agents/planner/AGENT.md' };
  assert.deepEqual(planLegacyMoves(options), {
    moves: [{ from: '.pbai4devs/agents/revisor/claude.yaml', to: '.pbai4devs/agents/reviewer/claude.yaml' }, planner], occupied: [],
  });
  put(target, '.pbai4devs/agents/reviewer/claude.yaml', 'taken');
  assert.deepEqual(planLegacyMoves(options), { moves: [planner], occupied: ['.pbai4devs/agents/revisor/claude.yaml'] });
  // Without a record of an earlier name the folder is the project's own, whatever it is called.
  assert.deepEqual(planLegacyMoves({ ...options, recorded: ['.pbai4devs/agents/reviewer/AGENT.md'] }), { moves: [], occupied: [] });
});

test('the stage gets the moved files, new link targets outside code blocks and current tool wrappers', t => {
  const target = folder(t), stage = folder(t);
  const from = '.pbai4devs/skills/qualidade/revisar-codigo/SKILL.md', to = '.pbai4devs/skills/quality/review-code/SKILL.md';
  const fence = '```md\n[kept](../../../rules/qualidade/RULE.md)\n```\n';
  const front = name => `---\r\nname: ${name}\r\ndescription: Team copy.\r\n---\r\n`;
  put(target, from, `${front('revisar-codigo')}# Review\n\nSee the [rule](../../../rules/qualidade/RULE.md#scope).\n\n${fence}`);
  put(stage, from, read(target, from));
  const sidecar = ['.pbai4devs/agents/revisor/claude.yaml', '.pbai4devs/agents/reviewer/claude.yaml'];
  const ownName = ['.pbai4devs/agents/revisor/cursor.yaml', '.pbai4devs/agents/reviewer/cursor.yaml'];
  for (const root of [target, stage]) {
    put(root, sidecar[0], '---\nname: "revisor"\nmodel: sonnet\n---\n');
    put(root, ownName[0], '---\nname: team-reviewer\n---\n');
  }
  put(stage, '.pbai4devs/rules/quality/RULE.md', '# Quality\n');
  const command = '.pbai4devs/commands/team/COMMAND.md';
  // A moved or retired script leaves its empty folder behind; a link to that folder is as broken as any other.
  mkdirSync(join(stage, '.pbai4devs/scripts/diagnosticar-ambiente/tests'), { recursive: true });
  put(stage, '.pbai4devs/scripts/diagnose-environment/SCRIPT.mjs', '// current script\n');
  const folderLink = root => put(root, command, '# Team\n\nUse [the skill][s] and [the check](../../scripts/diagnosticar-ambiente/).\n\n[s]: ../../skills/qualidade/revisar-codigo/SKILL.md\n');
  folderLink(target);
  put(stage, command, read(target, command));
  const configuration = '.pbai4devs/state/configuracao/ESTADO.md';
  put(target, configuration, '---\npreparacao: concluido\n---\n');
  const wrapper = '.pbai4devs/tools/my-tool/SCRIPT.mjs', changed = '.pbai4devs/tools/other-tool/SCRIPT.mjs';
  for (const root of [target, stage]) {
    put(root, wrapper, earlierToolWrapper('my-tool').replaceAll('\n', '\r\n'));
    put(root, changed, `${earlierToolWrapper('other-tool')}// team change\n`);
  }
  const { rewritten, originals } = applyLegacyLayout({
    target, stage, existing: ['tools/my-tool/SCRIPT.mjs', 'tools/other-tool/SCRIPT.mjs'],
    supplied: new Set(['rules/quality/RULE.md', 'skills/quality/review-code/SKILL.md']),
    moves: [{ from, to }, { from: sidecar[0], to: sidecar[1] }, { from: ownName[0], to: ownName[1] }], preservedHub: new Set([command]),
  });
  assert.equal(read(stage, to), `${front('review-code')}# Review\n\nSee the [rule](../../../rules/quality/RULE.md#scope).\n\n${fence}`);
  assert.equal(read(stage, sidecar[1]), '---\nname: "reviewer"\nmodel: sonnet\n---\n');
  // A name the project chose is not the folder's and stays.
  assert.equal(read(stage, ownName[1]), '---\nname: team-reviewer\n---\n');
  assert.throws(() => read(stage, from), { code: 'ENOENT' });
  assert.equal(read(stage, command), '# Team\n\nUse [the skill][s] and [the check](../../scripts/diagnose-environment/).\n\n[s]: ../../skills/quality/review-code/SKILL.md\n');
  assert.equal(read(stage, wrapper), toolWrapper('my-tool').replaceAll('\n', '\r\n'));
  assert.equal(read(stage, changed), read(target, changed));
  assert.deepEqual(rewritten.sort(), [command, wrapper].sort());
  // The bytes the project had, for the checks that still compare against them.
  assert.deepEqual([...originals.keys()].sort(), [command, wrapper].sort());
  assert.equal(originals.get(command).toString('utf8'), read(target, command));
  // Planning only reads the project.
  assert.match(read(target, from), /rules\/qualidade/);
});

test('upgrade retains Claude tool limits through renames, missing policies and local edits', t => {
  const target = folder(t), stage = folder(t), files = {};
  const base = '.pbai4devs/agents/';
  const old = name => `---\nname: ${name}\ndescription: Team profile.\n---\n`;
  const policy = name => old(name).replace('\n---\n', '\ntools: Read, Grep, Glob\n---\n');
  const custom = policy('validator').replace('Read, Grep, Glob', 'Read');
  // legacy-name: exercise the earlier name of the reviewer with a customized source.
  for (const name of ['revisor', 'architect', 'planner', 'validator']) {
    const path = base + name + '/';
    files[path + 'AGENT.md'] = sha(old(name));
    files[path + 'claude.yaml'] = sha(policy(name));
    put(target, path + 'AGENT.md', old(name) + '\n# Team role\n');
    if (name !== 'planner') put(target, path + 'claude.yaml', name === 'validator' ? custom : policy(name));
  }
  const { supplied, preservedHub } = prepareInstallationStage({
    target, stage, mode: 'update', previous: { files }, previousBlocks: {},
    active: { roots: ['.claude'], skillRoots: [] }, selected: ['claude'],
    derived: { entries: {}, outputs: {}, blocks: {}, files: {}, catalogs: {}, removedBlocks: [], removedFiles: {} },
    stagedHuman: new Set(), stageDependencies: new Map(), preserveNative: () => false,
    recordPreserved() {}, synchronizeStage() {},
  });
  for (const name of ['reviewer', 'architect', 'planner']) {
    assert.equal(read(stage, base + name + '/AGENT.md'), old(name) + '\n# Team role\n');
    const path = 'agents/' + name + '/claude.yaml';
    assert.ok(supplied.has(path));
    const header = read(stage, '.pbai4devs/' + path);
    assert.match(header, /^tools: Read, Grep, Glob$/m);
    assert.match(header, /^disallowedTools: Bash, Edit, Write, NotebookEdit$/m);
  }
  assert.ok(preservedHub.has(base + 'validator/claude.yaml'));
  assert.equal(read(stage, base + 'validator/claude.yaml'), custom);
  assert.ok(!supplied.has('agents/implementer/claude.yaml'));
});

test('update reports an occupied current name as a conflict and changes nothing', { timeout: 600000 }, t => {
  const root = folder(t);
  assert.equal(spawnSync('git', ['-C', root, 'init', '--quiet']).status, 0);
  const cli = (...args) => {
    const result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], { encoding: 'utf8', timeout: 480000, maxBuffer: 16 * 1024 * 1024 });
    return { status: result.status, body: JSON.parse(result.stdout) };
  };
  assert.equal(cli('init', '--agents', 'none', '--yes').status, 0);
  const current = '.pbai4devs/agents/reviewer/claude.yaml', earlier = '.pbai4devs/agents/revisor/claude.yaml';
  const statePath = '.pbai4devs/state/agentdevkit.json';
  put(root, current, '---\nname: reviewer\ndescription: A local override.\ntools: Read\n---\n');
  const original = read(root, current), state = JSON.parse(read(root, statePath));
  put(root, earlier, `${original}# team\n`);
  state.files[earlier] = sha(original);
  put(root, statePath, `${JSON.stringify(state, null, 2)}\n`);
  const recorded = read(root, statePath);
  for (const args of [['update', '--yes'], ['update', '--yes', '--force']]) {
    const result = cli(...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.conflicts.includes(earlier), JSON.stringify(result.body));
    assert.equal(read(root, earlier), `${original}# team\n`);
    assert.equal(read(root, current), original);
    assert.equal(read(root, statePath), recorded);
  }
});
