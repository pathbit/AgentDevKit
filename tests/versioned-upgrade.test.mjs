// A versioned project (project.json) keeps its mirrors in Git. The update to the English names retires
// the earlier ones the kit can prove it wrote, keeps and reports the others, and breaks no link.
import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import { migrationProtection } from './fixtures/migration-provenance.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sameGeneratedBytes } from '../src/installation/earlier-mirrors.mjs';
import { keptMirrorsWarning, keptScriptsWarning, renamedNamesWarning } from '../src/cli/warnings.mjs';
import { packageInfo, packageRoot } from '../src/config.mjs';

const bin = fileURLToPath(new URL('../bin/agentdevkit.mjs', import.meta.url));
const put = (root, path, content) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), content); };
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const sha = content => createHash('sha256').update(content).digest('hex');
const statePath = '.pbai4devs/state/agentdevkit.json';
const upgradeLinks = {
  en: 'CHANGELOG.md#old-and-new-names',
  pt: 'docs/pt-BR/CHANGELOG.md#nomes-antigos-e-novos',
  es: 'docs/es/CHANGELOG.md#nombres-antiguos-y-nuevos',
};

test('upgrade warnings link to the matching release and translated heading', () => {
  for (const [language, link] of Object.entries(upgradeLinks)) {
    const warning = renamedNamesWarning(language);
    assert.ok(warning.endsWith(`https://github.com/pathbit/AgentDevKit/blob/v${packageInfo.version}/${link}`), warning);
    const [file, anchor] = link.split('#');
    const headings = read(packageRoot, file).split(/\r?\n/).filter(line => line.startsWith('### '));
    assert.ok(headings.some(line => line.slice(4).toLowerCase().replaceAll(' ', '-') === anchor), link);
  }
});

test('only unchanged bytes, also with CRLF endings, count as written by the kit', () => {
  const generated = Buffer.from('a\nb\n');
  assert.equal(sameGeneratedBytes(Buffer.from('a\nb\n'), generated), true);
  assert.equal(sameGeneratedBytes(Buffer.from('a\r\nb\r\n'), generated), true);
  for (const changed of ['a\r\nb\n', 'a\nb\nc\n', 'a\nb', '']) assert.equal(sameGeneratedBytes(Buffer.from(changed), generated), false, changed);
  assert.equal(sameGeneratedBytes(Buffer.from('a\nb\n'), undefined), false);
});

test('the kept mirrors warning names them in the project language and stays short', () => {
  const paths = Array.from({ length: 12 }, (_, index) => `.claude/commands/item-${index}.md`);
  for (const [language, start] of [['pt', /nomes anteriores/], ['en', /earlier names/], ['es', /nombres anteriores/]]) {
    const message = keptMirrorsWarning(language, paths);
    assert.match(message, start);
    assert.ok(message.includes(paths[0]) && message.includes(paths[9]) && !message.includes(paths[10]), message);
    assert.match(message, /\+2/);
    assert.ok(keptScriptsWarning(language, ['.pbai4devs/scripts/inspect-project/SCRIPT.mjs']).includes('inspect-project/SCRIPT.mjs'));
  }
});

const pointer = source => `---\ndescription: "Kit."\n---\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](${source}).\n`;

// A versioned project whose hub looks installed before the English names: the earlier synchronization
// script in place of the current one. `record` adds a file the state says the kit wrote.
function earlierHub(t) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'adk-versioned-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const cli = (...args) => {
    const result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], { encoding: 'utf8', timeout: 480000, maxBuffer: 32 * 1024 * 1024 });
    return { status: result.status, body: JSON.parse(result.stdout) };
  };
  git('init', '--quiet');
  git('config', 'core.autocrlf', 'false');
  assert.equal(cli('init', '--agents', 'claude', '--lang', 'pt', '--yes').status, 0);
  put(root, '.pbai4devs/project.json', `${JSON.stringify({ schemaVersion: 1, language: 'pt', clients: ['claude'] })}\n`);
  const state = JSON.parse(read(root, statePath));
  for (const path of Object.keys(state.files)) if (path.startsWith('.pbai4devs/scripts/sync-agents/')) delete state.files[path];
  rmSync(join(root, '.pbai4devs/scripts/sync-agents'), { recursive: true });
  const record = (path, content, recorded = content) => { put(root, path, content); state.files[path] = sha(recorded); };
  record('.pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs', '// earlier synchronization script\n');
  record('.pbai4devs/espelhos.conf', '# earlier manifest\n');
  const commit = (...paths) => {
    put(root, statePath, `${JSON.stringify(state, null, 2)}\n`);
    git('add', '-f', '--', '.claude', '.pbai4devs/espelhos.conf', '.pbai4devs/project.json', ...paths);
    git('commit', '--quiet', '-m', 'Team commits the mirrors');
  };
  return { root, cli, record, commit };
}

function checkUpgrade(t, root, cli, retired = []) {
  const removals = [...retired, '.pbai4devs/espelhos.conf', '.pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs'];
  const protectedFiles = migrationProtection(root, removals);
  const update = cli('update', '--yes');
  if (protectedFiles) {
    protectedFiles(t, update.status, update.body);
    assert.equal(update.body.error.metadataReason, 'xattr-present');
    assert.deepEqual(update.body.conflicts, []);
    assert.deepEqual(update.body.plan.filter(item => item.action === 'remove').map(item => item.path), removals);
  } else {
    assert.equal(update.status, 0, JSON.stringify(update.body));
    assert.equal(update.body.ok, true);
  }
  return update.body;
}

// apply refuses to remove this tracked file, so the retirement of earlier mirrors must not plan it.
test('the update excludes the tracked Git rule pointer from its planned removals', { timeout: 900000 }, t => {
  const { root, cli, record, commit } = earlierHub(t);
  const gitRule = '.claude/rules/git/RULE.md';
  record(gitRule, pointer('../../../.pbai4devs/rules/git/RULE.md'));
  commit();
  const update = checkUpgrade(t, root, cli);
  assert.equal(read(root, gitRule), pointer('../../../.pbai4devs/rules/git/RULE.md'));
  if (update.ok) assert.equal(existsSync(join(root, '.pbai4devs/espelhos.conf')), false);
});

test('update of a versioned earlier hub retires only unprotected generated mirrors and keeps the edited ones', { timeout: 900000 }, t => {
  const { root, cli, record, commit } = earlierHub(t);
  const script = '.pbai4devs/scripts/inspect-project/SCRIPT.mjs';
  put(root, script, `${read(root, script)}// team change\n`);
  const retired = ['.claude/agents/revisor.md', '.claude/skills/revisar-codigo/SKILL.md'];
  for (const path of retired) record(path, pointer('../../.pbai4devs/agents/revisor/AGENT.md'));
  const edited = '.claude/commands/revisar-entrega.md';
  const original = pointer('../../.pbai4devs/commands/revisar-entrega/COMMAND.md');
  record(edited, `${original}\nTeam note.\n`, original);
  const rule = '.pbai4devs/rules/team-rule/RULE.md';
  put(root, rule, '---\ntrigger: always_on\ndescription: Team rule.\n---\n\n# Team rule\n\nFollow [quality](../qualidade/RULE.md).\n');
  commit(rule);

  const update = checkUpgrade(t, root, cli, retired);
  assert.equal(existsSync(join(root, '.claude/agents/reviewer.md')), true);
  assert.equal(read(root, edited), `${original}\nTeam note.\n`);
  assert.deepEqual(update.keptMirrors, [edited]);
  assert.deepEqual(update.keptScripts, [script]);
  assert.match(read(root, script), /\/\/ team change\n$/);
  assert.ok(update.warnings.some(warning => warning.includes(edited)), JSON.stringify(update.warnings));
  assert.ok(update.warnings.some(warning => warning.includes(upgradeLinks.pt)), JSON.stringify(update.warnings));
  if (!update.ok) return;
  for (const path of [...retired, '.pbai4devs/espelhos.conf']) assert.equal(existsSync(join(root, path)), false, path);
  // The rule of the team follows the renamed rule, also with Claude selected.
  assert.match(read(root, rule), /\(\.\.\/quality\/RULE\.md\)/);
  assert.equal(cli('sync', '--check').status, 0);
  assert.equal(cli('doctor').status, 0);
  const repeat = cli('update', '--dry-run');
  assert.equal(repeat.status, 0, JSON.stringify(repeat.body));
  assert.deepEqual(repeat.body.plan, []);
  // Once the earlier hub is gone, the pointer to the renamed names goes too.
  assert.doesNotMatch(JSON.stringify(repeat.body.warnings ?? []), /CHANGELOG\.md#/);
});
