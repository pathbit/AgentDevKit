import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs, { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { main } from '../src/cli.mjs';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { resemblesClaudeReference } from '../.pbai4devs/scripts/lib/claude-retained.mjs';
import { inspectProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';

const bin = resolve('bin/agentdevkit.mjs');
const cliTimeout = process.platform === 'win32' ? 240000 : 120000;
const legacy = '.claude/rules/git/RULE.md';
// The pointer in the words that earlier versions wrote.
const pointer = '---\ntrigger: model_decision\ndescription: Git.\n---\n\n# Git\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/git/RULE.md).\n';
const sha = data => createHash('sha256').update(data).digest('hex');
const put = (root, file, data) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), data); };
const read = (root, file) => readFileSync(join(root, file));
function linkDirectory(target, path) {
  if (process.platform === 'win32') symlinkSync(resolve(dirname(path), target), path, 'junction');
  else symlinkSync(target, path, 'dir');
}
function linkFile(t, target, path) {
  try {
    symlinkSync(target, path, 'file');
    return true;
  } catch (error) {
    if (process.platform !== 'win32' || !['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.skip('Windows did not allow creating the fixture file symlink.');
    return false;
  }
}
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout;
}
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'adk-claude-cli-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '--quiet');
  put(root, '.gitignore', '# Human\nprivate/\n');
  put(root, 'human.txt', 'staged\n'); git(root, 'add', '--', '.gitignore', 'human.txt');
  put(root, 'human.txt', 'staged\nunstaged\n');
  put(root, '.git/info/exclude', '# Human\nprivate-local/\n');
  return root;
}
function cli(root, ...args) {
  const result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], { encoding: 'utf8', timeout: cliTimeout, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.error, undefined, `${args.join(' ')}: ${result.error?.message || ''}\n${result.stderr}\n${result.stdout}`);
  let body;
  try { body = JSON.parse(result.stdout); } catch { assert.fail(result.stdout + result.stderr); }
  return { status: result.status, body };
}
const protectedGit = root => Object.fromEntries(['.git/index', '.git/info/exclude', '.git/config', '.git/HEAD', '.gitignore', 'human.txt'].map(p => [p, read(root, p)]));
function init(root) { const r = cli(root, 'init', '--agents', 'claude'); assert.equal(r.status, 0, JSON.stringify(r.body)); return r.body; }
function addOwnedLegacy(root, { tracked = false, edited = false } = {}) {
  const statePath = '.pbai4devs/state/agentdevkit.json', state = JSON.parse(read(root, statePath));
  put(root, legacy, pointer); state.files[legacy] = sha(Buffer.from(pointer)); put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  if (tracked) git(root, 'add', '-f', '--', legacy);
  if (edited) put(root, legacy, pointer + '\nHuman change.\n');
}

// The exact pointer bytes that earlier versions published.
const publishedReference = (name, trigger, description, title) => Buffer.from(
  `---\ntrigger: ${trigger}\ndescription: ${description}\n---\n\n# ${title}\n\n<!-- gerado: sincronizar-agentes -->\n`
  + `Leia e siga [origem](../../../.pbai4devs/rules/${name}/RULE.md).\n`);

for (const route of ['CLI', 'direct']) test(`sync ${route} migrates proven Claude pointers and preserves the index`, {
  timeout: process.platform === 'win32' ? 480000 : 120000,
}, t => {
  const root = realpathSync.native(fixture(t)); init(root);
  const statePath = '.pbai4devs/state/agentdevkit.json';
  const oldGlobal = '.claude/rules/ambiente-local/RULE.md';
  const renamed = '.claude/rules/local-environment/RULE.md';
  const modern = '.claude/rules/quality/RULE.md';
  const gitSource = '.pbai4devs/rules/git/RULE.md';
  const human = '.claude/rules/human.md';
  const previous = new Map([
    [oldGlobal, publishedReference('ambiente-local', 'always_on', 'Estrutura mínima e ambiente local dos projetos com Docker Compose.', 'Ambiente local')],
    [legacy, publishedReference('git', 'model_decision', 'Aplique ao preparar, integrar ou publicar alterações Git.', 'Regras Git')],
    [modern, Buffer.from(read(root, modern).toString().replace(/^description: .+$/m, 'description: "Description from the earlier version."'))],
  ]);
  // The pointer of the renamed rule leaves; the one with the current name stays as installed.
  const rendered = new Map([renamed, modern].map(path => [path, read(root, path)]));
  for (const [path, bytes] of rendered) assert.notDeepEqual(bytes, previous.get(path));
  const state = JSON.parse(read(root, statePath));
  for (const [path, bytes] of previous) { put(root, path, bytes); state.files[path] = sha(bytes); }
  put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  put(root, human, '# Human rule\n\nPointer kept in the project.\n');
  const originalHuman = read(root, human), originalSource = read(root, gitSource);
  const beforeRecovery = inspectProjectRecovery(root);
  assert.equal(beforeRecovery.status, 'ready');
  const direct = options => synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {}, ...options });

  // The two forms of index protection need to prevent effects on the
  // project: different staged content and still indexed input removal.
  put(root, modern, Buffer.concat([previous.get(modern), Buffer.from('\nStaged edit.\n')]));
  git(root, 'add', '-f', '--', modern, legacy);
  put(root, modern, previous.get(modern));
  const indexed = protectedGit(root);
  if (route === 'CLI') {
    const refused = cli(root, 'sync', '--force');
    assert.equal(refused.status, 1, JSON.stringify(refused.body));
    assert.ok(refused.body.error?.code === 'E_STAGED' || refused.body.conflicts?.includes(legacy), JSON.stringify(refused.body));
  } else {
    assert.throws(() => direct({ force: true }), /Git index|tracked/i);
  }
  assert.deepEqual(protectedGit(root), indexed);
  assert.deepEqual(inspectProjectRecovery(root), beforeRecovery);
  for (const [path, bytes] of previous) assert.deepEqual(read(root, path), bytes);

  git(root, 'rm', '--cached', '-f', '--', modern, legacy);
  const before = protectedGit(root);
  if (route === 'CLI') {
    const result = cli(root, 'update');
    assert.equal(result.status, 0, JSON.stringify(result.body));
    assert.ok(result.body.plan.some(item => item.path === modern && item.action === 'update'));
    assert.ok(!result.body.plan.some(item => item.path === renamed));
    for (const path of [oldGlobal, legacy]) assert.ok(result.body.plan.some(item => item.path === path && item.action === 'remove'));
    assert.equal(cli(root, 'sync', '--check').status, 0);
  } else {
    const preflight = direct({ check: true });
    assert.deepEqual(preflight.conflictPaths, []);
    assert.equal(preflight.stale, 2);
    assert.equal(direct({}).exitCode, 0);
    assert.equal(direct({ check: true }).exitCode, 0);
  }
  assert.deepEqual(protectedGit(root), before);
  assert.deepEqual(read(root, human), originalHuman);
  assert.deepEqual(read(root, gitSource), originalSource);
  assert.equal(existsSync(join(root, legacy)), false);
  assert.equal(existsSync(join(root, oldGlobal)), false);
  for (const [path, bytes] of rendered) assert.deepEqual(read(root, path), bytes);

  const recovery = inspectProjectRecovery(root);
  assert.equal(recovery.status, 'ready');
  assert.equal(recovery.terminal, 'done');
  assert.equal(recovery.generation, beforeRecovery.generation + 1);
  const generation = String(recovery.generation).padStart(12, '0');
  const begin = JSON.parse(readFileSync(join(recovery.store, 'journal', 'records', `${generation}.begin.json`)));
  const operation = join(recovery.store, 'backups', begin.id);
  const originalRoot = JSON.parse(readFileSync(join(operation, 'root.json')));
  const backup = join(operation, 'snapshot');
  const manifest = readFileSync(join(backup, 'manifest.json'));
  const backupManifest = sha(manifest);
  assert.equal(begin.manifest, sha(JSON.stringify({ version: 1, originalRoot, backupManifest }) + '\n'));
  verifyRecoveryBackup(backup, backupManifest);
  const { entries } = JSON.parse(manifest);
  for (const [path, bytes] of previous) {
    const item = entries.find(entry => entry.path === path);
    assert.equal(item?.action, path === modern ? 'update' : 'remove');
    assert.equal(item?.sha256, sha(bytes));
  }
});

test("init reports the Claude omission without global activation and preserves human Git", t => {
  const root = fixture(t), before = protectedGit(root), result = init(root);
  assert.deepEqual(protectedGit(root), before);
  assert.ok(result.scopeOmissions.some(item => item.source === '.pbai4devs/rules/git/RULE.md' && item.status === 'explicit-reference-planned'));
  assert.ok(result.warnings.some(warning => warning.includes('no verified equivalent scope')));
  assert.ok(result.warnings.every(warning => !warning.includes('preserved rules may still load globally')));
  assert.equal(existsSync(join(root, legacy)), false);
  assert.equal(cli(root, 'sync', '--check').status, 0);
  assert.equal(cli(root, 'doctor').status, 0);
  for (const [language, fragment] of [['pt', 'escopo equivalente comprovado'], ['en', 'no verified equivalent scope'], ['es', 'alcance equivalente comprobado']]) {
    const check = cli(root, 'doctor', '--lang', language);
    assert.ok([0, 1].includes(check.status), JSON.stringify(check.body));
    assert.equal(check.body.error, undefined);
    assert.equal(check.body.ok, check.status === 0);
    // The consultation in another language can plan the blocks and the state in that language.
    if (check.status === 1) {
      assert.ok(check.body.issues.length > 0);
      assert.ok(check.body.issues.every(issue => issue.code === 'outdated' && ['AGENTS.md', '.pbai4devs/state/agentdevkit.json'].includes(issue.path)), JSON.stringify(check.body.issues));
    }
    assert.ok(check.body.warnings.some(warning => warning.includes(fragment)));
    assert.ok(check.body.scopeOmissions.some(item => item.source === '.pbai4devs/rules/git/RULE.md'));
  }
  assert.deepEqual(protectedGit(root), before);
});

test("a nested Claude rule migration rejects a source or sidecar changed after planning", {
  timeout: process.platform === 'win32' ? 480000 : 120000,
}, t => {
  const root = realpathSync.native(fixture(t));
  init(root);
  const source = '.pbai4devs/rules/team/review/RULE.md';
  const sidecar = '.pbai4devs/rules/team/review/claude.yaml';
  const target = '.claude/rules/team/review/RULE.md';
  const stateFile = '.pbai4devs/state/agentdevkit.json';
  const sourceText = '---\ntrigger: glob\nglobs: "src/**/*.mjs"\ndescription: Review rule.\n---\n\n# Previous review\n';
  const sidecarText = '---\npaths: ["src/**/*.mjs"]\n---\n';
  put(root, source, sourceText); put(root, sidecar, sidecarText);
  assert.equal(cli(root, 'sync').status, 0);
  // The title updates the pointer and the description changes the catalog, so
  // sync --force also prepares the compatibility backup.
  put(root, source, sourceText.replace('Previous', 'Updated').replace('Review rule.', 'Updated review rule.'));
  const originalTarget = read(root, target), originalState = read(root, stateFile), before = protectedGit(root);
  const changes = [[source, sourceText.replace('Previous', 'Human edit of the')], [sidecar, sidecarText.replace('src/', 'test/')]];
  for (const [path, changed] of changes) {
    const plan = planInstallation({ target: root, mode: 'sync' });
    assert.ok(plan.changes.some(change => change.path === target && change.action === 'update'));
    assert.ok(plan.stageDependencies.some(input => input.path === path && input.expectedHash === sha(read(root, path))));
    const original = read(root, path);
    put(root, path, changed);
    assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED' && error.message.includes(path));
    assert.equal(read(root, path).toString(), changed);
    assert.deepEqual(read(root, target), originalTarget);
    assert.deepEqual(read(root, stateFile), originalState);
    assert.deepEqual(protectedGit(root), before);
    put(root, path, original);
  }

  let injected = false;
  assert.throws(() => synchronize({
    root, force: true, generateEntrypoints: false, localIgnores: false,
    output(line) {
      if (!line.startsWith('Local backup (integrity')) return;
      injected = true;
      put(root, sidecar, changes[1][1]);
    },
  }), /File changed after planning: .*claude\.yaml/);
  assert.equal(injected, true);
  assert.equal(read(root, sidecar).toString(), changes[1][1]);
  assert.deepEqual(read(root, target), originalTarget);
  assert.deepEqual(read(root, stateFile), originalState);
  assert.deepEqual(protectedGit(root), before);
});

test("sync blocks untraceable legacy when there is only content hash", t => {
  const root = fixture(t); init(root); addOwnedLegacy(root);
  const before = protectedGit(root), prior = read(root, legacy), state = read(root, '.pbai4devs/state/agentdevkit.json');
  for (const args of [['sync', '--check'], ['sync', '--force'], ['doctor']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.ok, false); assert.ok(result.body.scopeOmissions.some(item => item.source === '.pbai4devs/rules/git/RULE.md' && item.status === 'activation-unverified')); assert.deepEqual(read(root, legacy), prior);
    assert.ok(result.body.warnings.some(warning => warning.includes('may still load globally')));
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("preview keeps the specific Claude reason and the staged Git, with and without force", { timeout: 180000 }, t => {
  const root = fixture(t); init(root); addOwnedLegacy(root, { tracked: true });
  put(root, legacy, pointer + '\nLater human edit.\n');
  const before = protectedGit(root), prior = read(root, legacy), previews = [];
  const diagnosis = cli(root, 'doctor');
  assert.equal(diagnosis.status, 1, JSON.stringify(diagnosis.body));
  assert.ok(diagnosis.body.issues.some(item => item.code === 'conflict' && item.path === legacy && item.preservationReason === 'claude-metadata-unverified'));
  const humanDoctor = spawnSync(process.execPath, [bin, 'doctor', '--target', root], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(humanDoctor.status, 1, humanDoctor.stderr);
  assert.match(humanDoctor.stdout, /file preserved; metadata not verified/);
  for (const args of [['update', '--dry-run'], ['update', '--dry-run', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.ok, false);
    assert.ok(result.body.conflicts.includes(legacy));
    assert.equal(result.body.preserved.find(item => item.path === legacy)?.reason, 'claude-metadata-unverified');
    assert.deepEqual(protectedGit(root), before);
    assert.deepEqual(read(root, legacy), prior);
    previews.push({ plan: result.body.plan, conflicts: result.body.conflicts });
  }
  assert.deepEqual(previews[1], previews[0]);
  const human = spawnSync(process.execPath, [bin, 'update', '--dry-run', '--target', root], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(human.status, 1, human.stderr);
  assert.ok(human.stdout.includes(JSON.stringify(legacy)), human.stdout);
  assert.deepEqual(protectedGit(root), before);
  assert.deepEqual(read(root, legacy), prior);
});

for (const condition of ['unowned', 'tracked', 'edited']) test(`sync blocks ${condition} legacy without changing Git or the file`, t => {
  const root = fixture(t); init(root);
  if (condition === 'unowned') put(root, legacy, pointer);
  else addOwnedLegacy(root, { tracked: condition === 'tracked', edited: condition === 'edited' });
  const before = protectedGit(root), prior = read(root, legacy), state = read(root, '.pbai4devs/state/agentdevkit.json');
  for (const args of [['sync', '--check'], ['sync', '--force'], ['doctor']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.ok, false); assert.deepEqual(read(root, legacy), prior);
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("sync creates paths from an explicit claude.yaml without treating another client's glob as equivalent", t => {
  const root = fixture(t); init(root);
  const source = '.pbai4devs/rules/custom/RULE.md';
  put(root, source, '---\ntrigger: glob\nglobs: "source/**/*.ts"\ndescription: Own rule.\n---\n\n# Own rule\n');
  put(root, '.pbai4devs/rules/custom/claude.yaml', '---\npaths: ["target/**/*.ts"]\n---\n');
  const before = protectedGit(root), result = cli(root, 'sync');
  assert.equal(result.status, 0, JSON.stringify(result.body));
  assert.match(read(root, '.claude/rules/custom/RULE.md').toString(), /^paths: \["target\/\*\*\/\*\.ts"\]$/m);
  assert.deepEqual(protectedGit(root), before);
  const update = cli(root, 'update');
  assert.equal(update.status, 0, JSON.stringify(update.body));
  assert.match(read(root, '.claude/rules/custom/RULE.md').toString(), /^paths: \[\"target\/\*\*\/\*\.ts\"\]$/m);
  assert.deepEqual(protectedGit(root), before);
});

test("sync refuses a human Claude scope collision in force mode", t => {
  const root = fixture(t); init(root);
  put(root, '.pbai4devs/rules/custom/RULE.md', '---\ntrigger: glob\nglobs: "src/**/*.ts"\ndescription: Rule.\n---\n\n# Rule\n');
  put(root, '.pbai4devs/rules/custom/claude.yaml', '---\npaths: ["src/**/*.ts"]\n---\n');
  const target = '.claude/rules/custom/RULE.md', human = '---\npaths: ["docs/**/*.md"]\n---\n\n# Human\n';
  put(root, target, human);
  const before = protectedGit(root), result = cli(root, 'sync', '--force');
  assert.equal(result.status, 1, JSON.stringify(result.body));
  assert.equal(read(root, target).toString(), human); assert.deepEqual(protectedGit(root), before);
});

test("historical alternative target with hash blocks sync and is preserved when Claude is unselected", t => {
  const root = fixture(t); init(root);
  const alt = '.claude/rules/custom.md', statePath = '.pbai4devs/state/agentdevkit.json';
  const state = JSON.parse(read(root, statePath));
  put(root, alt, pointer); state.files[alt] = sha(Buffer.from(pointer)); put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  const before = protectedGit(root), prior = read(root, alt), priorState = read(root, statePath);
  for (const args of [['sync', '--check'], ['sync', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.ok, false); assert.deepEqual(read(root, alt), prior);
    assert.deepEqual(read(root, statePath), priorState); assert.deepEqual(protectedGit(root), before);
  }
  const selection = cli(root, 'update', '--agents', 'codex', '--force');
  assert.equal(selection.status, 0, JSON.stringify(selection.body));
  assert.ok(selection.body.retainedClaudeRules.includes(alt));
  assert.deepEqual(read(root, alt), prior); assert.deepEqual(protectedGit(root), before);
  for (const args of [['sync', '--check'], ['doctor']]) {
    const diagnostic = cli(root, ...args);
    assert.equal(diagnostic.status, 1, JSON.stringify(diagnostic.body));
    assert.ok(diagnostic.body.retainedClaudeRules.includes(alt));
    assert.match(diagnostic.body.warnings.join(' '), /may still load globally/);
    assert.deepEqual(read(root, alt), prior); assert.deepEqual(protectedGit(root), before);
  }
});

test("warns about the risk of global activation in Portuguese, English, and Spanish", t => {
  const root = fixture(t); init(root); addOwnedLegacy(root);
  const before = protectedGit(root);
  for (const [language, expression] of [['pt', /regras preservadas podem continuar ativas globalmente/], ['en', /preserved rules may still load globally/], ['es', /las reglas conservadas pueden seguir activas globalmente/]]) {
    const result = cli(root, 'doctor', '--lang', language);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.warnings.some(message => expression.test(message)), JSON.stringify(result.body.warnings));
    assert.ok(result.body.scopeOmissions.length > 0);
    assert.ok(result.body.scopeOmissions.every(item => item.status === 'activation-unverified'));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("selection preserves replaced old rule, mode and index and keeps diagnosis pending", t => {
  const root = fixture(t); init(root);
  const alt = '.claude/rules/custom.md', statePath = '.pbai4devs/state/agentdevkit.json';
  const state = JSON.parse(read(root, statePath)); put(root, alt, pointer);
  state.files[alt] = sha(Buffer.from(pointer)); put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  git(root, 'add', '-f', '--', alt);
  const replacement = alt + '.replacement'; put(root, replacement, pointer);
  if (process.platform !== 'win32') chmodSync(join(root, replacement), 0o700);
  renameSync(join(root, replacement), join(root, alt));
  const before = protectedGit(root), identity = lstatSync(join(root, alt), { bigint: true });
  const preview = cli(root, 'agents', 'codex', '--dry-run');
  assert.equal(preview.status, 0, JSON.stringify(preview.body));
  assert.ok(preview.body.retainedClaudeRules.includes(alt));
  assert.deepEqual(protectedGit(root), before);
  const selection = cli(root, 'agents', 'codex');
  assert.equal(selection.status, 0, JSON.stringify(selection.body));
  assert.ok(selection.body.retainedClaudeRules.includes(alt));
  assert.equal(read(root, alt).toString(), pointer); assert.deepEqual(protectedGit(root), before);
  const after = lstatSync(join(root, alt), { bigint: true });
  if (identity.ino) { assert.equal(after.ino, identity.ino); assert.equal(after.dev, identity.dev); }
  if (process.platform !== 'win32') assert.equal(after.mode & 0o777n, 0o700n);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const diagnostic = cli(root, ...args); assert.equal(diagnostic.status, 1, JSON.stringify(diagnostic.body));
    assert.ok(diagnostic.body.retainedClaudeRules.includes(alt)); assert.deepEqual(protectedGit(root), before);
  }
  const reopen = cli(root, 'agents', 'claude');
  assert.equal(reopen.status, 1, JSON.stringify(reopen.body));
  assert.equal(read(root, alt).toString(), pointer); assert.deepEqual(protectedGit(root), before);
});

test("selecting Claude again recognises the rules kept while it was unselected", { timeout: 300000 }, t => {
  const root = fixture(t); init(root);
  const statePath = '.pbai4devs/state/agentdevkit.json';
  const installed = () => JSON.parse(read(root, statePath));
  const rules = Object.keys(installed().files).filter(path => path.startsWith('.claude/rules/'));
  assert.ok(rules.length > 1);
  const bytes = rules.map(path => read(root, path)), before = protectedGit(root);
  for (const args of [['agents', 'none'], ['update']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 0, JSON.stringify(result.body));
    assert.ok(rules.every(path => !installed().files[path] && installed().retained?.[path]), args.join(' '));
  }
  const edited = rules[0], human = Buffer.concat([bytes[0], Buffer.from('\nHuman change.\n')]);
  put(root, edited, human);
  const refused = cli(root, 'agents', 'claude');
  assert.equal(refused.status, 1, JSON.stringify(refused.body));
  assert.deepEqual(refused.body.conflicts, [edited]);
  assert.deepEqual(read(root, edited), human);
  put(root, edited, bytes[0]);
  const again = cli(root, 'agents', 'claude');
  assert.equal(again.status, 0, JSON.stringify(again.body));
  assert.ok(rules.every(path => installed().files[path]));
  assert.equal(installed().retained, undefined);
  assert.deepEqual(rules.map(path => read(root, path)), bytes);
  assert.equal(cli(root, 'doctor').status, 0);
  assert.deepEqual(protectedGit(root), before);
  const state = installed();
  put(root, statePath, `${JSON.stringify({ ...state, retained: { 'human.txt': sha(read(root, 'human.txt')) } })}\n`);
  assert.equal(cli(root, 'doctor').body.error?.code, 'E_STATE');
});

// A retained record owns nothing, so what the project puts there later is left alone.
test("a link, file or folder over a retained rule does not stop the commands", { timeout: 600000 }, t => {
  const external = mkdtempSync(join(tmpdir(), 'adk-claude-external-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  const rule = '.claude/rules/security/RULE.md';
  const replaced = {
    'linked rules folder': root => {
      renameSync(join(root, '.claude/rules'), join(external, 'rules'));
      linkDirectory(join(external, 'rules'), join(root, '.claude/rules'));
    },
    'file in place of .claude': root => {
      renameSync(join(root, '.claude'), join(external, 'claude'));
      put(root, '.claude', 'project file\n');
    },
    'folder in place of a rule': root => {
      renameSync(join(root, rule), join(external, 'RULE.md'));
      mkdirSync(join(root, rule));
    },
  };
  for (const [name, replace] of Object.entries(replaced)) {
    const root = fixture(t); init(root);
    assert.equal(cli(root, 'agents', 'none').status, 0, name);
    replace(root);
    const before = protectedGit(root);
    assert.equal(cli(root, 'doctor').body.error, undefined, name);
    const again = cli(root, 'agents', 'claude');
    assert.equal(again.status, 0, `${name}: ${JSON.stringify(again.body)}`);
    assert.deepEqual(protectedGit(root), before, name);
  }
  assert.equal(read(external, 'rules/security/RULE.md').toString(), read(external, 'RULE.md').toString());
});

test("selection reports a preserved rule symlink and keeps its target", t => {
  const root = fixture(t); init(root);
  const external = mkdtempSync(join(tmpdir(), 'adk-claude-external-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  const sentinel = join(external, 'sentinel.md'); writeFileSync(sentinel, '# External human content\n');
  const alt = '.claude/rules/human-link.md';
  if (!linkFile(t, sentinel, join(root, alt))) return;
  const before = protectedGit(root), identity = lstatSync(join(root, alt), { bigint: true });
  const selection = cli(root, 'agents', 'codex');
  assert.equal(selection.status, 0, JSON.stringify(selection.body));
  assert.ok(selection.body.retainedClaudeRules.includes(alt));
  assert.equal(readFileSync(sentinel, 'utf8'), '# External human content\n');
  assert.equal(lstatSync(join(root, alt), { bigint: true }).ino, identity.ino);
  assert.deepEqual(protectedGit(root), before);
  const diagnostic = cli(root, 'sync', '--check'); assert.equal(diagnostic.status, 1, JSON.stringify(diagnostic.body));
  assert.ok(diagnostic.body.retainedClaudeRules.includes(alt));
});

test("an unselected client with a symbolic link ancestor is reported as not verified", t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-external-root-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  assert.equal(cli(root, 'init', '--agents', 'codex').status, 0);
  writeFileSync(join(external, 'sentinel.md'), '# External\n');
  linkDirectory(external, join(root, '.claude'));
  const before = protectedGit(root), link = lstatSync(join(root, '.claude'), { bigint: true });
  const result = cli(root, 'sync', '--check');
  assert.equal(result.status, 1, JSON.stringify(result.body));
  assert.ok(result.body.retainedClaudeRules.includes('.claude'));
  const script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const direct = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.equal(readFileSync(join(external, 'sentinel.md'), 'utf8'), '# External\n');
  assert.equal(lstatSync(join(root, '.claude'), { bigint: true }).ino, link.ino);
  assert.deepEqual(protectedGit(root), before);
});

test("doctor keeps the legacy warning next to another issue and does not assume invalid state", t => {
  const root = fixture(t); init(root);
  const selected = cli(root, 'agents', 'codex');
  assert.equal(selected.status, 0, JSON.stringify(selected.body));
  assert.ok(selected.body.retainedClaudeRules.length > 0);
  const human = protectedGit(root);
  put(root, '.pbai4devs/INSTRUCTIONS.md', '# Synthetic human edit\n');
  const doctor = cli(root, 'doctor');
  assert.equal(doctor.status, 1, JSON.stringify(doctor.body));
  assert.ok(doctor.body.issues.some(issue => issue.path === '.pbai4devs/INSTRUCTIONS.md'));
  assert.ok(doctor.body.retainedClaudeRules.length > 0);
  assert.match(doctor.body.warnings.join(' '), /may still load globally/);
  assert.deepEqual(protectedGit(root), human);
  put(root, '.pbai4devs/state/agentdevkit.json', '{ invalid\n');
  const invalid = cli(root, 'doctor');
  assert.equal(invalid.status, 1, JSON.stringify(invalid.body));
  // An unreadable state records no language; the kit's AGENTS.md still names it.
  assert.equal(invalid.body.language, 'en');
  assert.match(invalid.body.warnings.join(' '), /Could not inspect Claude rules/);
  assert.deepEqual(protectedGit(root), human);
});

test("rules in ignored folders stay unverified after Claude is unselected", t => {
  const root = fixture(t); init(root);
  const selection = cli(root, 'agents', 'codex'); assert.equal(selection.status, 0, JSON.stringify(selection.body));
  for (const folder of ['node_modules', '.local', '.cache', 'opencode-loop']) put(root, `.claude/rules/${folder}/human.md`, '# Human rule\n');
  const before = protectedGit(root);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    for (const folder of ['node_modules', '.local', '.cache', 'opencode-loop']) assert.ok(result.body.retainedClaudeRules.includes(`.claude/rules/${folder}/human.md`));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("depth limit keeps the Claude scope unverified", t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  let folder = join(root, '.claude/rules');
  for (let i = 0; i < 66; i++) { folder = join(folder, 'd'); mkdirSync(folder, { recursive: true }); }
  const before = protectedGit(root);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.includes('.claude/rules'));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("an unreadable folder keeps the Claude scope unverified", t => {
  if (process.platform === 'win32' || process.getuid?.() === 0) return t.skip('Unix permissions do not apply');
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const blocked = join(root, '.claude/rules/unreadable'); mkdirSync(blocked, { recursive: true }); chmodSync(blocked, 0);
  try {
    const before = protectedGit(root);
    for (const args of [['doctor'], ['sync', '--check']]) {
      const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
      assert.ok(result.body.retainedClaudeRules?.includes('.claude/rules') || /Could not inspect Claude rules/.test((result.body.warnings || []).join(' ')), JSON.stringify(result.body));
      assert.deepEqual(protectedGit(root), before);
    }
  } finally { chmodSync(blocked, 0o700); }
});

test("entry limit keeps the Claude scope unverified", t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const directory = join(root, '.claude/rules/many'); mkdirSync(directory, { recursive: true });
  for (let i = 0; i < 10001; i++) writeFileSync(join(directory, `${i}.txt`), '');
  const before = protectedGit(root), result = cli(root, 'sync', '--check');
  assert.equal(result.status, 1, JSON.stringify(result.body));
  assert.ok(result.body.retainedClaudeRules.includes('.claude/rules'));
  assert.deepEqual(protectedGit(root), before);
});

test("direct sync --check detects Claude legacy after Claude is unselected and preserves Git", t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const before = protectedGit(root), script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const result = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /Claude scope not verified/); assert.deepEqual(protectedGit(root), before);
});

test("direct sync --check passes with no Claude legacy after installing only Codex", t => {
  const root = fixture(t); assert.equal(cli(root, 'init', '--agents', 'codex').status, 0);
  const before = protectedGit(root), script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const result = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.doesNotMatch(result.stdout, /Claude scope not verified/); assert.deepEqual(protectedGit(root), before);
});

test("init preserves a linked rules folder; checks report unknown scope and keep the target", t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-rule-boundary-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  const sentinel = join(external, 'sentinel.md'); writeFileSync(sentinel, '# External\n');
  mkdirSync(join(root, '.claude'), { recursive: true }); linkDirectory(external, join(root, '.claude/rules'));
  const before = protectedGit(root), link = lstatSync(join(root, '.claude/rules'), { bigint: true });
  const initial = cli(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
  assert.ok(initial.body.retainedClaudeRules.length); assert.ok(initial.body.scopeOmissions.every(x => x.status === 'activation-unverified'));
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.length); assert.match(result.body.warnings.join(' '), /globally/);
  }
  const script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const direct = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.equal(readFileSync(sentinel, 'utf8'), '# External\n'); assert.equal(lstatSync(join(root, '.claude/rules'), { bigint: true }).ino, link.ino);
  assert.deepEqual(protectedGit(root), before);
});

test("doctor and preview report a symbolic link as preserved without reading its destination", t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-symlink-reason-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  init(root);
  const sentinel = join(external, 'sentinel.md');
  writeFileSync(sentinel, 'external content\n');
  mkdirSync(dirname(join(root, legacy)), { recursive: true });
  if (!linkFile(t, sentinel, join(root, legacy))) return;
  const before = protectedGit(root), state = read(root, '.pbai4devs/state/agentdevkit.json');
  const link = lstatSync(join(root, legacy), { bigint: true });
  for (const args of [['doctor'], ['update', '--dry-run'], ['update', '--dry-run', '--force'], ['update'], ['update', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.preserved.some(item => item.path === legacy && item.reason === 'symbolic-link'), JSON.stringify(result.body.preserved));
    if (args[0] === 'doctor') assert.ok(result.body.issues.some(item => item.code === 'conflict' && item.path === legacy && item.preservationReason === 'symbolic-link'));
    if (args[0] === 'update') assert.ok(result.body.conflicts.includes(legacy), JSON.stringify(result.body.conflicts));
    assert.equal(readFileSync(sentinel, 'utf8'), 'external content\n');
    assert.equal(lstatSync(join(root, legacy), { bigint: true }).ino, link.ino);
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("update preserves a human file that blocks the Claude rule folder", t => {
  const root = fixture(t); init(root);
  const boundary = '.claude/rules/git', content = 'a human file, not a folder\n';
  put(root, boundary, content);
  const before = protectedGit(root), state = read(root, '.pbai4devs/state/agentdevkit.json');
  for (const args of [['doctor'], ['update', '--dry-run'], ['update', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.preserved.some(item => item.path === boundary && item.reason === 'non-directory'), JSON.stringify(result.body.preserved));
    if (args[0] === 'update') assert.ok(result.body.conflicts.includes(boundary), JSON.stringify(result.body.conflicts));
    assert.equal(read(root, boundary).toString(), content);
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("update reports a human folder with a Claude rule name and preserves its content", t => {
  const root = fixture(t); init(root);
  const directory = join(root, legacy), sentinel = join(directory, 'note.txt');
  mkdirSync(directory, { recursive: true }); writeFileSync(sentinel, 'human content\n');
  const before = protectedGit(root), state = read(root, '.pbai4devs/state/agentdevkit.json');
  for (const args of [['doctor'], ['update', '--dry-run'], ['update', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.preserved?.some(item => item.path === legacy && item.reason === 'existing-directory'), JSON.stringify(result.body));
    if (args[0] === 'update') assert.ok(result.body.conflicts.includes(legacy));
    assert.equal(readFileSync(sentinel, 'utf8'), 'human content\n');
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("init preserves a human folder with a Claude rule name", t => {
  const root = fixture(t), directory = join(root, legacy), sentinel = join(directory, 'note.txt');
  mkdirSync(directory, { recursive: true }); writeFileSync(sentinel, 'human content\n');
  const before = protectedGit(root), result = cli(root, 'init', '--agents', 'claude');
  assert.equal(result.status, 0, JSON.stringify(result.body));
  assert.ok(result.body.preserved.some(item => item.path === legacy && item.reason === 'existing-directory'), JSON.stringify(result.body.preserved));
  assert.ok(result.body.scopeOmissions.every(item => item.status === 'activation-unverified'));
  assert.equal(readFileSync(sentinel, 'utf8'), 'human content\n');
  assert.deepEqual(protectedGit(root), before);
});

for (const record of ['files', 'blocks']) test(`a Claude rule with a ${record} record refuses a symbolic link without changing the destination`, { timeout: 180000 }, t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-claimed-link-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  init(root); addOwnedLegacy(root);
  const statePath = '.pbai4devs/state/agentdevkit.json', state = JSON.parse(read(root, statePath));
  if (record === 'blocks') { state.blocks[legacy] = state.files[legacy]; delete state.files[legacy]; }
  put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  const sentinel = join(external, 'sentinel.md'), target = join(root, legacy);
  writeFileSync(sentinel, 'external content\n'); rmSync(target);
  if (!linkFile(t, sentinel, target)) return;
  const before = protectedGit(root), stateBefore = read(root, statePath), link = lstatSync(target, { bigint: true });
  for (const args of [['doctor'], ['update', '--dry-run']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.error?.code, 'E_SYMLINK', JSON.stringify(result.body));
    assert.equal(readFileSync(sentinel, 'utf8'), 'external content\n');
    assert.equal(lstatSync(target, { bigint: true }).ino, link.ino);
    assert.deepEqual(read(root, statePath), stateBefore);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("doctor keeps both error categories without exposing the fault content", async t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const before = protectedGit(root); put(root, '.pbai4devs/INSTRUCTIONS.md', '# Human change\n');
  const stagePrefix = join(fs.realpathSync(tmpdir()), 'agentdevkit-');
  const original = fs.writeFileSync; let output = '', code, injected = false;
  fs.writeFileSync = (file, ...args) => {
    if (typeof file === 'string' && file.startsWith(stagePrefix) && file.includes(`${sep}.pbai4devs${sep}`)) {
      injected = true;
      throw Object.assign(new Error('synthetic-secret-do-not-expose'), { code: 'EIO' });
    }
    return original(file, ...args);
  };
  syncBuiltinESMExports();
  try { code = await main(['doctor', '--target', root, '--json'], { stdout: { write: value => { output += value; } } }); }
  finally { fs.writeFileSync = original; syncBuiltinESMExports(); }
  assert.ok(injected, 'the copy to the private stage must fail in the fixture');
  const result = JSON.parse(output); assert.equal(code, 1, output);
  assert.ok(result.issues.some(issue => issue.path === '.pbai4devs/INSTRUCTIONS.md'));
  const issue = result.issues.find(issue => issue.code === 'claude-inspection-unverified');
  assert.equal(issue?.causeCode, 'EIO', output);
  assert.match(result.warnings.join(' '), /Could not inspect Claude rules/);
  assert.doesNotMatch(output, /synthetic-secret-do-not-expose/);
  assert.deepEqual(protectedGit(root), before);
});

test("direct sync with only a global rule reports cyclic, external, or dangling rule links", t => {
  for (const kind of ['cycle', 'external', 'dangling']) {
    const root = fixture(t), outside = mkdtempSync(join(tmpdir(), 'adk-claude-only-global-'));
    t.after(() => rmSync(outside, { recursive: true, force: true }));
    writeFileSync(join(outside, 'sentinel.md'), '# Outside\n');
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
    put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, '.pbai4devs/rules/demo/RULE.md', '---\ntrigger: always_on\ndescription: Rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    mkdirSync(join(root, '.claude'), { recursive: true });
    linkDirectory(kind === 'cycle' ? 'rules' : kind === 'external' ? outside : 'missing', join(root, '.claude/rules'));
    const before = protectedGit(root), link = lstatSync(join(root, '.claude/rules'), { bigint: true });
    let output = [];
    const applied = synchronize({ root, localIgnores: false, generateEntrypoints: false, output: line => output.push(line) });
    assert.equal(applied.exitCode, 0); assert.match(output.join('\n'), /Claude scope not verified/);
    output = [];
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => output.push(line) });
    assert.equal(check.exitCode, 1); assert.match(output.join('\n'), /Claude scope not verified/);
    assert.deepEqual(check.scopeOmissions, []);
    assert.equal(lstatSync(join(root, '.claude/rules'), { bigint: true }).ino, link.ino);
    assert.equal(readFileSync(join(outside, 'sentinel.md'), 'utf8'), '# Outside\n'); assert.deepEqual(protectedGit(root), before);
  }
});

test("only always_on or an explicit glob: init and checks detect an internal or root link", { timeout: 120000 }, t => {
  const bundle = mkdtempSync(join(tmpdir(), 'adk-claude-only-always-package-'));
  t.after(() => rmSync(bundle, { recursive: true, force: true }));
  for (const folder of ['.pbai4devs', 'src', 'bin']) fs.cpSync(resolve(folder), join(bundle, folder), {
    recursive: true, filter: source => !source.split(sep).some(part => ['.agent-tests', '.local', 'state', 'estado'].includes(part)),
  });
  fs.copyFileSync(resolve('package.json'), join(bundle, 'package.json'));
  fs.copyFileSync(resolve('LICENSE'), join(bundle, 'LICENSE'));

  const gitRule = join(bundle, '.pbai4devs/rules/git/RULE.md');
  const original = readFileSync(gitRule, 'utf8'); assert.match(original, /^trigger: model_decision$/m);
  writeFileSync(gitRule, original.replace(/^trigger: model_decision$/m, 'trigger: always_on'));
  const invoke = (root, ...args) => {
    const result = spawnSync(process.execPath, [join(bundle, 'bin/agentdevkit.mjs'), ...args, '--target', root, '--json'], { cwd: root, encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    assert.ok(!result.error, result.error?.message); return { status: result.status, body: JSON.parse(result.stdout) };
  };
  for (const kind of ['root-cycle', 'root-external', 'root-dangling', 'nested-global', 'nested-glob', 'root-file', 'nested-file']) {
    const root = fixture(t), outside = mkdtempSync(join(tmpdir(), 'adk-claude-always-external-'));
    t.after(() => rmSync(outside, { recursive: true, force: true })); writeFileSync(join(outside, 'sentinel.md'), '# External\n');
    mkdirSync(join(root, '.claude'), { recursive: true });
    const nested = kind.startsWith('nested-');
    if (nested) mkdirSync(join(root, '.claude/rules'), { recursive: true });
    if (kind === 'nested-glob') {
      const source = join(bundle, '.pbai4devs/rules/security/RULE.md'), content = readFileSync(source, 'utf8');
      writeFileSync(source, content.replace(/^trigger: always_on$/m, 'trigger: glob\nglobs: "src/**/*.js"'));
      writeFileSync(join(bundle, '.pbai4devs/rules/security/claude.yaml'), '---\npaths: ["src/**/*.js"]\n---\n');
    }
    const linkPath = nested ? '.claude/rules/security' : '.claude/rules';
    const target = kind === 'root-cycle' ? 'rules' : kind === 'root-dangling' ? 'missing' : outside;
    const fileBoundary = kind.endsWith('-file');
    if (fileBoundary) put(root, linkPath, '# Human file\n');
    else linkDirectory(target, join(root, linkPath));
    if (kind === 'root-file') git(root, 'add', '-f', '--', linkPath);
    const identity = lstatSync(join(root, linkPath), { bigint: true }), before = protectedGit(root);
    const initial = invoke(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
    assert.ok(initial.body.retainedClaudeRules.length, JSON.stringify(initial.body));
    assert.equal(initial.body.scopeOmissions?.length || 0, 0);
    for (const args of [['doctor'], ['sync', '--check']]) {
      const result = invoke(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
      assert.ok(result.body.retainedClaudeRules.length); assert.match(result.body.warnings.join(' '), /global/i);
    }
    const direct = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
    assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
    assert.equal(lstatSync(join(root, linkPath), { bigint: true }).ino, identity.ino);
    if (fileBoundary) assert.equal(read(root, linkPath).toString(), '# Human file\n');
    assert.equal(readFileSync(join(outside, 'sentinel.md'), 'utf8'), '# External\n'); assert.deepEqual(protectedGit(root), before);
  }
});

test('the full package detects an internal link of a global Claude rule in init and checks', t => {
  const root = fixture(t), outside = mkdtempSync(join(tmpdir(), 'adk-claude-stock-external-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const sentinel = join(outside, 'sentinel.md'); writeFileSync(sentinel, '# Outside\n');
  mkdirSync(join(root, '.claude/rules'), { recursive: true });
  const link = '.claude/rules/security'; linkDirectory(outside, join(root, link));
  const before = protectedGit(root), identity = lstatSync(join(root, link), { bigint: true });
  const initial = cli(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
  assert.ok(initial.body.retainedClaudeRules.includes(link));
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.includes(link)); assert.match(result.body.warnings.join(' '), /global/i);
  }
  const direct = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.equal(lstatSync(join(root, link), { bigint: true }).ino, identity.ino);
  assert.equal(readFileSync(sentinel, 'utf8'), '# Outside\n'); assert.deepEqual(protectedGit(root), before);
});

test("direct sync distinguishes irrelevant directory from obstructions in Claude destination", t => {
  for (const kind of ['empty-unrelated', 'empty-target', 'root-file', 'ancestor-file', 'staged-root-file']) {
    const root = fixture(t);
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
    put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, '.pbai4devs/rules/demo/RULE.md', '---\ntrigger: always_on\ndescription: Rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    if (kind === 'empty-unrelated') mkdirSync(join(root, '.claude/rules/empty'), { recursive: true });
    if (kind === 'empty-target') mkdirSync(join(root, '.claude/rules/demo/RULE.md'), { recursive: true });
    if (kind === 'root-file' || kind === 'staged-root-file') put(root, '.claude/rules', '# Human content\n');
    if (kind === 'ancestor-file') put(root, '.claude/rules/demo', '# Human content\n');
    if (kind === 'staged-root-file') git(root, 'add', '-f', '--', '.claude/rules');
    const before = protectedGit(root), human = kind.includes('root-file') ? read(root, '.claude/rules') : kind === 'ancestor-file' ? read(root, '.claude/rules/demo') : null;
    const applied = synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); assert.equal(applied.exitCode, 0);
    let lines = [];
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => lines.push(line) });
    assert.equal(check.exitCode, kind === 'empty-unrelated' ? 0 : 1, `${kind}: ${lines.join('\n')}`);
    if (kind === 'empty-unrelated') assert.doesNotMatch(lines.join('\n'), /Claude scope not verified/);
    else assert.match(lines.join('\n'), /Claude scope not verified/);
    if (human) assert.deepEqual(read(root, kind.includes('root-file') ? '.claude/rules' : '.claude/rules/demo'), human);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("the full package preserves a staged human file at the Claude rules root and warns", t => {
  const root = fixture(t), path = '.claude/rules'; put(root, path, '# Human\n'); git(root, 'add', '-f', '--', path);
  const before = protectedGit(root), bytes = read(root, path);
  const initial = cli(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
  assert.ok(initial.body.retainedClaudeRules.length); assert.match(initial.body.warnings.join(' '), /global/i);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.length); assert.match(result.body.warnings.join(' '), /global/i);
  }
  assert.deepEqual(read(root, path), bytes); assert.deepEqual(protectedGit(root), before);
});

test("legacy Claude files in ignored folders block sync without losing the record, even with force", t => {
  for (const folder of ['.local', '.cache', 'node_modules', 'opencode-loop']) {
    const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md';
    const custom = `.claude/rules/${folder}/legacy.md`, normal = '.claude/rules/demo/RULE.md';
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
    put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    const rule = trigger => `---\nname: Demo\ndescription: Synthetic\ntrigger: ${trigger}\n---\n\n# Demo\n`;
    put(root, source, rule('always_on'));
    put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${custom}|${source}\n`);
    assert.equal(synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }).exitCode, 0);
    const prior = read(root, custom), identity = lstatSync(join(root, custom), { bigint: true });
    const statePath = '.pbai4devs/state/derived.json';
    assert.ok(Object.hasOwn(JSON.parse(read(root, statePath)).files, custom));
    rmSync(join(root, normal)); put(root, source, rule('manual')); put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    const derived = read(root, statePath), before = protectedGit(root);
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output() {} });
    assert.equal(check.exitCode, 1); assert.ok(check.scopeOmissions.some(item => item.status === 'activation-unverified'));
    for (const force of [false, true]) {
      assert.throws(() => synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} }), /preserved|conflict/i);
      assert.deepEqual(read(root, statePath), derived); assert.deepEqual(read(root, custom), prior);
      assert.equal(lstatSync(join(root, custom), { bigint: true }).ino, identity.ino); assert.deepEqual(protectedGit(root), before);
    }
  }
});

test('CLI and direct sync detect hidden legacy even when a human exclude ignores it', t => {
  const root = fixture(t); init(root);
  const source = '.pbai4devs/rules/demo/RULE.md', custom = '.claude/rules/.local/legacy.md', normal = '.claude/rules/demo/RULE.md';
  const rule = trigger => `---\nname: Demo\ndescription: Synthetic\ntrigger: ${trigger}\n---\n\n# Demo\n`;
  put(root, source, rule('always_on'));
  const configPath = '.pbai4devs/mirrors.conf', original = read(root, configPath).toString();
  put(root, configPath, `${original}native|${custom}|${source}\n`);
  assert.equal(synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }).exitCode, 0);
  const prior = read(root, custom), identity = lstatSync(join(root, custom), { bigint: true });
  const statePath = '.pbai4devs/state/derived.json'; assert.ok(Object.hasOwn(JSON.parse(read(root, statePath)).files, custom));
  put(root, '.git/info/exclude', `${read(root, '.git/info/exclude').toString()}\n/.claude/rules/.local/\n`);
  rmSync(join(root, normal)); put(root, source, rule('manual')); put(root, configPath, original);
  const derived = read(root, statePath), before = protectedGit(root);
  for (const force of [false, true]) {
    assert.throws(() => synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} }), /preserved|conflict/i);
    assert.deepEqual(read(root, statePath), derived); assert.deepEqual(protectedGit(root), before);
  }
  const script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const direct = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    if (args[0] === 'doctor') { assert.ok(Array.isArray(result.body.issues), JSON.stringify(result.body)); assert.ok(result.body.issues.some(issue => issue.code === 'conflict' && issue.path === custom), JSON.stringify(result.body)); }
    else assert.ok(result.body.conflicts.includes(custom));
    assert.ok(result.body.scopeOmissions.some(item => item.source === source && item.status === 'activation-unverified'));
    assert.deepEqual(read(root, statePath), derived); assert.deepEqual(protectedGit(root), before);
  }
  assert.deepEqual(read(root, custom), prior); assert.equal(lstatSync(join(root, custom), { bigint: true }).ino, identity.ino);
});

test("legacy Claude state refuses invalid paths and ignored artifacts of other clients", t => {
  const root = fixture(t); init(root);
  const statePath = '.pbai4devs/state/derived.json', original = { schemaVersion: 1, entries: {} };
  const paths = ['.CLAUDE/rules/.local/legacy.md', '.claude/rules/.git/config.md', '.claude/rules/.local/../escape.md', '.codex/rules/.local/legacy.md', '.claude/rules/.local/README.md', '.claude/rules/.local/INSTRUCTIONS.md', '.claude/rules/README.md', '.claude/rules/INSTRUCTIONS.md'];
  for (const path of paths) {
    const forged = structuredClone(original); forged.files = { ...(forged.files || {}), [path]: 'a'.repeat(64) };
    put(root, statePath, JSON.stringify(forged, null, 2) + '\n');
    const before = protectedGit(root), result = cli(root, 'doctor');
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.error?.code, 'E_STATE', JSON.stringify(result.body));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("a marker inside a fenced example neither adopts nor blocks a human document", t => {
  for (const folder of ['.local', '.cache', 'node_modules', 'opencode-loop']) {
    const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md', custom = `.claude/rules/${folder}/human.md`;
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n'); put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, source, '---\ntrigger: manual\ndescription: Human rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    const content = '# Human manual\n\n```md\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).\n```\n\n- ```md\n  <!-- gerado: sincronizar-agentes -->\n  Leia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).\n  ```\n';
    put(root, custom, content); const before = protectedGit(root);
    for (const force of [false, true]) {
      const result = synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} });
      assert.equal(result.exitCode, 0); assert.equal(read(root, custom).toString(), content); assert.deepEqual(protectedGit(root), before);
    }
    const lines = [];
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => lines.push(line) });
    assert.equal(check.exitCode, 1); assert.match(lines.join('\n'), /Claude scope not verified/);
    const derived = JSON.parse(read(root, '.pbai4devs/state/derived.json'));
    assert.equal(Object.hasOwn(derived.files || {}, custom), false); assert.equal(Object.hasOwn(derived.blocks || {}, custom), false);
  }
});

test("real marker and pointer outside fence remain conflict without adoption", t => {
  const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md', custom = '.claude/rules/.local/legacy.md';
  put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
  put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n'); put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
  put(root, source, '---\ntrigger: manual\ndescription: Human rule.\n---\n\n# Rule\n');
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
  const content = '# Human note\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md). Manual use.\n\nAdditional text.\n';
  put(root, custom, content); const before = protectedGit(root);
  for (const force of [false, true]) assert.throws(() => synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} }), /preserved|conflict/i);
  assert.equal(synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output() {} }).exitCode, 1);
  assert.equal(read(root, custom).toString(), content); assert.deepEqual(protectedGit(root), before);
  assert.equal(existsSync(join(root, '.pbai4devs/state/derived.json')), false);
});

test("pointer detection distinguishes common fences, lists, and an edited reference", () => {
  const target = '.claude/rules/.local/x.md', marker = '<!-- gerado: sincronizar-agentes -->';
  const pointer = 'Leia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).', body = marker + '\n' + pointer;
  const cases = [
    ['real', body, true], ['crlf', body.replaceAll('\n', '\r\n'), true],
    ['backticks', '```md\n' + body + '\n```', false], ['tildes', '~~~md\n' + body + '\n~~~', false],
    ['long opening', '````\n' + body + '\n```\n' + body, false], ['closed fence', '````\n' + body + '\n````\n' + body, true],
    ['unclosed tilde', '~~~~\n' + body + '\n~~~\n' + body, false], ['open', '~~~\n' + body, false],
    ['indented three', '   ```\n' + body + '\n   ```', false], ['indented four', '    ```\n    ' + marker + '\n    ' + pointer + '\n    ```', false],
    ['crlf fenced', ('```\n' + body + '\n```').replaceAll('\n', '\r\n'), false],
    ['list', '- ```md\n  ' + marker + '\n  ' + pointer + '\n  ```', false],
    ['ordered list', '1. ```md\n   ' + marker + '\n   ' + pointer + '\n   ```', false],
    ['tilde list', '- ~~~md\n  ' + marker + '\n  ' + pointer + '\n  ~~~', false],
    ['edited', marker + '\n' + pointer + ' Manual use.', true],
    ['nested list before the rule', '- List\n  - ```md\n    example\n    ```\n\n' + body, true],
    ['nested list with a fenced rule', '- List\n  - ```md\n    ' + marker + '\n    ' + pointer + '\n    ```', false],
    ['open fence', '```\nexample\n' + body, false],
    ['fenced marker', '```\n' + marker + '\n```\n' + pointer, false],
    ['fenced pointer', marker + '\n```\n' + pointer + '\n```', false],
  ];
  for (const [name, text, expected] of cases) assert.equal(resemblesClaudeReference(target, text), expected, name);
});

test("a YAML example and other Markdown forms are uncertain: no adoption and no sync block", t => {
  for (const kind of ['yaml', 'label', 'angle', 'reference']) {
    const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md', custom = '.claude/rules/.local/human.md';
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n'); put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, source, '---\ntrigger: manual\ndescription: Human rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    const marker = '<!-- gerado: sincronizar-agentes -->', target = '../../../.pbai4devs/rules/demo/RULE.md';
    const body = kind === 'yaml' ? `---\ndescription: |\n  ${marker}\n  Leia e siga [origem](${target}).\n---\n\n# Human\n`
      : kind === 'label' ? `# Human\n${marker}\nLeia e siga [Origem](${target}).\n`
      : kind === 'angle' ? `# Human\n${marker}\nLeia e siga [origem](<${target}>).\n`
      : `# Human\n${marker}\nLeia e siga [origem][demo].\n\n[demo]: ${target}\n`;
    put(root, custom, body); const before = protectedGit(root);
    for (const force of [false, true]) {
      const result = synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} });
      assert.equal(result.exitCode, 0); assert.equal(read(root, custom).toString(), body); assert.deepEqual(protectedGit(root), before);
    }
    const lines = [], check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => lines.push(line) });
    assert.equal(check.exitCode, 1); assert.equal(check.conflicts, 0);
    const warning = lines.find(line => line.startsWith('Claude scope not verified'));
    assert.ok(warning); assert.doesNotMatch(warning, /conflicts/i);
    const derived = JSON.parse(read(root, '.pbai4devs/state/derived.json'));
    assert.equal(Object.hasOwn(derived.files || {}, custom), false); assert.equal(Object.hasOwn(derived.blocks || {}, custom), false);
  }
});
