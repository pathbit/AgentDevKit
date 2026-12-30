import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync } from 'node:fs';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { inspectProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { protectedRemoval } from './fixtures/migration-provenance.mjs';
import { bin, legacy, pointer, sha, put, read, linkDirectory, git, fixture, selectionFixture, setAside, cli, protectedGit, init, addOwnedLegacy } from './fixtures/claude-rule-cli.mjs';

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
  const removals = [oldGlobal, legacy];
  const verify = protectedRemoval(root, removals);
  let saved;
  if (route === 'CLI') {
    const result = cli(root, 'update');
    assert.ok(result.body.plan.some(item => item.path === modern && item.action === 'update'));
    assert.ok(!result.body.plan.some(item => item.path === renamed));
    assert.deepEqual(result.body.plan.filter(item => item.action === 'remove').map(item => item.path), removals);
    if (verify) {
      assert.equal(result.status, 1);
      assert.equal(result.body.ok, false);
      assert.equal(result.body.error.metadataReason, 'xattr-present');
      verify(t, result.body.error);
    } else assert.equal(result.status, 0, JSON.stringify(result.body));
  } else {
    const preflight = direct({ check: true });
    assert.deepEqual(preflight.conflictPaths, []);
    assert.equal(preflight.stale, 2);
    if (verify) {
      assert.throws(() => direct({}), error => { verify(t, error); return true; });
    } else assert.equal(direct({}).exitCode, 0);
  }
  if (verify) {
    assert.deepEqual(inspectProjectRecovery(root), beforeRecovery);
    // A user can move the obsolete files aside. Keep their metadata intact
    // and exercise the remaining update, including its recovery manifest.
    saved = setAside(t, root, removals);
    if (route === 'CLI') {
      const retry = cli(root, 'update');
      assert.equal(retry.status, 0, JSON.stringify(retry.body));
      assert.ok(!retry.body.plan.some(item => item.action === 'remove'));
      assert.ok(retry.body.plan.some(item => item.path === modern && item.action === 'update'));
    } else assert.equal(direct({}).exitCode, 0);
  }
  if (route === 'CLI') assert.equal(cli(root, 'sync', '--check').status, 0);
  else assert.equal(direct({ check: true }).exitCode, 0);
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
    if (saved && removals.includes(path)) {
      assert.equal(item, undefined);
      assert.deepEqual(read(saved, path), bytes);
      continue;
    }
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
  const root = selectionFixture(t);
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
  const root = selectionFixture(t);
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
  const root = selectionFixture(t);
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
    const root = selectionFixture(t);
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
