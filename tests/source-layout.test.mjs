import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
import { stripManagedContent } from '../.pbai4devs/scripts/lib/managed-content.mjs';
import { legacyFiles, legacyNames } from '../.pbai4devs/scripts/lib/legacy-names.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bin = join(project, 'bin/agentdevkit.mjs');
const statePath = '.pbai4devs/state/agentdevkit.json';
const hash = value => createHash('sha256').update(value).digest('hex');
const read = (root, path) => readFileSync(join(root, path), 'utf8');
function write(root, path, content) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), content); }
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout;
}
function fixture(t) {
  mkdirSync(join(project, '.agent-tests'), { recursive: true });
  const root = mkdtempSync(join(project, '.agent-tests/source-layout-'));
  git(root, 'init', '--quiet'); t.after(() => rmSync(root, { recursive: true, force: true })); return root;
}
function cli(root, args, status = 0) {
  const result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], { encoding: 'utf8', timeout: 180000 });
  assert.equal(result.status, status, `agentdevkit ${args.join(' ')}: ${result.error?.stack || ''}\nsignal: ${result.signal || 'none'}\n${result.stdout || ''}${result.stderr || ''}`); return JSON.parse(result.stdout);
}

test("update validates project command links outside the private stage", t => {
  const root = fixture(t);
  cli(root, ['init', '--agents', 'claude']);
  const command = '.pbai4devs/commands/custom/inspect/COMMAND.md';
  const document = 'docs/project-overview.md';
  const content = '# Project overview\n';
  write(root, document, content);
  write(root, 'scripts/README.md', '# Project scripts\n');
  write(root, command, [
    '---', 'description: Inspect the project.', '---', '# Inspect',
    '[Overview](../../../../docs/project-overview.md)',
    '[Scripts](../../../../scripts/)',
  ].join('\n') + '\n');
  git(root, 'add', '--', command, document, 'scripts/README.md');
  const index = git(root, 'ls-files', '--stage', '-z');

  assert.equal(cli(root, ['update', '--dry-run']).ok, true);
  assert.equal(cli(root, ['update']).ok, true);
  const catalog = JSON.parse(read(root, '.pbai4devs/catalog.json'));
  assert.deepEqual(catalog.commands.find(item => item.path === command).references, [document, 'scripts']);
  assert.equal(read(root, document), content);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);

  const plan = planInstallation({ target: root, mode: 'update' });
  const catalogBefore = read(root, '.pbai4devs/catalog.json');
  rmSync(join(root, document));
  assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED');
  assert.throws(() => planInstallation({ target: root, mode: 'update' }), /Missing reference in the catalog: docs\/project-overview\.md/);
  assert.equal(read(root, '.pbai4devs/catalog.json'), catalogBefore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);
});

test("update avoids invalidating project links when retiring generated client files", t => {
  const root = fixture(t);
  cli(root, ['init', '--agents', 'claude']);
  const command = '.pbai4devs/commands/custom/inspect/COMMAND.md';
  const target = '.claude/commands/diagnose.md';
  const installed = read(root, target);
  const config = read(root, statePath);
  const commandWithLink = path => [
    '---', 'description: Inspect the project.', '---', '# Inspect',
    `[Client help](../../../../${path})`,
  ].join('\n') + '\n';
  write(root, command, commandWithLink(target));
  const assertRetirementBlocked = () => {
    const preview = cli(root, ['update', '--agents', 'codex', '--dry-run'], 1);
    assert.equal(preview.error.code, 'E_CONFLICT');
    assert.match(preview.error.detail, /\bdiagnose\.md\b/i);
    assert.equal(read(root, target), installed);
    assert.equal(read(root, statePath), config);
  };
  assertRetirementBlocked();

  const renamed = target.replace('diagnose', 'Diagnose');
  const renameCommand = (from, to) => {
    const intermediate = join(root, target + '.rename');
    fs.renameSync(join(root, from), intermediate);
    fs.renameSync(intermediate, join(root, to));
  };
  renameCommand(target, renamed);
  if (existsSync(join(root, target))) {
    write(root, command, commandWithLink(renamed));
    assertRetirementBlocked();
  }
  renameCommand(renamed, target);

  write(root, command, commandWithLink('.claude/commands/'));
  assert.equal(cli(root, ['update', '--agents', 'codex']).ok, true);
  assert.equal(existsSync(join(root, target)), false);
  assert.equal(fs.statSync(join(root, '.claude/commands')).isDirectory(), true);
  const catalog = JSON.parse(read(root, '.pbai4devs/catalog.json'));
  assert.deepEqual(catalog.commands.find(item => item.path === command).references, ['.claude/commands']);
});

test("doctor and sync check report artifacts tracked without changing the index", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  write(root, '.playwright-mcp/trace.zip', 'trace');
  git(root, 'add', '-f', '.playwright-mcp/trace.zip');
  const before = git(root, 'ls-files', '--stage', '-z');
  const doctor = cli(root, ['doctor'], 1);
  assert.ok(doctor.issues.some(item => item.code === 'tracked-local-output' && item.path === '.playwright-mcp/trace.zip'));
  const sync = cli(root, ['sync', '--check'], 1);
  assert.deepEqual(sync.localIgnore.trackedOutputs, ['.playwright-mcp/trace.zip']);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), before);
});

test("a consumer receives the resources without generator code and keeps its own entry file", t => {
  const root = fixture(t), human = '# My project\n\nMy own instructions.\n';
  write(root, 'AGENTS.md', human); cli(root, ['init', '--agents', 'claude']);
  assert.ok(read(root, 'AGENTS.md').startsWith(human));
  assert.match(read(root, 'AGENTS.md'), /<!-- BEGIN AGENTDEVKIT -->/);
  for (const folder of ['src', 'bin', 'tests', 'release', 'docs']) assert.equal(existsSync(join(root, '.pbai4devs', folder)), false, folder);
  assert.ok(existsSync(join(root, '.pbai4devs/skills/project/configure-project/SKILL.md')));
  assert.equal(Object.hasOwn(JSON.parse(read(root, statePath)).files, 'AGENTS.md'), false);
  assert.equal(spawnSync('git', ['-C', root, 'check-ignore', '-q', 'AGENTS.md']).status, 1);
  assert.equal(spawnSync('git', ['-C', root, 'check-ignore', '-q', 'CLAUDE.md']).status, 1);
});

test("init ships the canonical license without touching the project license, and sync keeps it", t => {
  const root = fixture(t), canonical = readFileSync(join(project, 'LICENSE'));
  const human = Buffer.from('License of this project only ©.\r\n');
  write(root, 'LICENSE', human);
  const preview = cli(root, ['init', '--agents', 'claude', '--dry-run']);
  assert.ok(preview.plan.some(change => change.path === '.pbai4devs/LICENSE' && change.action === 'create'));
  assert.equal(existsSync(join(root, '.pbai4devs/LICENSE')), false);
  cli(root, ['init', '--agents', 'claude']);
  assert.deepEqual(readFileSync(join(root, '.pbai4devs/LICENSE')), canonical);
  assert.deepEqual(readFileSync(join(root, 'LICENSE')), human);
  assert.equal(JSON.parse(read(root, statePath)).files['.pbai4devs/LICENSE'], hash(canonical));
  for (const args of [['sync'], ['update'], ['doctor']]) assert.equal(cli(root, args).ok, true);
  const synced = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs')], { cwd: root, encoding: 'utf8' });
  assert.equal(synced.status, 0, synced.stdout + synced.stderr);
  assert.deepEqual(readFileSync(join(root, '.pbai4devs/LICENSE')), canonical);
  assert.deepEqual(readFileSync(join(root, 'LICENSE')), human);
  assert.equal(spawnSync('git', ['-C', root, 'check-ignore', '--no-index', '-q', '.pbai4devs/LICENSE']).status, 1);
});

test("a versioned project passes both checks after update and keeps its own hub ignore", { timeout: 600000 }, t => {
  const root = fixture(t), ignore = '.pbai4devs/.gitignore';
  write(root, '.pbai4devs/project.json', '{"schemaVersion":1,"language":"pt","clients":["codex"]}\n');
  const script = () => {
    const result = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check'], { cwd: root, encoding: 'utf8', timeout: 180000 });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  };
  cli(root, ['update']); cli(root, ['sync', '--check']); script();
  assert.match(read(root, ignore), /^\/state\/agentdevkit\.json$/m);
  assert.equal(JSON.parse(read(root, statePath)).blocks[ignore], undefined);
  write(root, ignore, '# Project rules\n');
  cli(root, ['sync']); cli(root, ['update']); script();
  assert.equal(read(root, ignore), '# Project rules\n');
  rmSync(join(root, ignore));
  cli(root, ['sync', '--check'], 1); cli(root, ['sync']); cli(root, ['sync', '--check']); script();
  assert.match(read(root, ignore), /^\/state\/agentdevkit\.json$/m);
});

for (const client of ['codex', 'claude']) test(`init installs the hub in a folder that only has a ${client} project.json`, { timeout: 600000 }, t => {
  const root = fixture(t);
  write(root, '.pbai4devs/project.json', `{"schemaVersion":1,"language":"en","clients":["${client}"]}\n`);
  cli(root, ['init', '--yes']);
  assert.ok(existsSync(join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs')));
  assert.ok(existsSync(join(root, '.pbai4devs/source-lock.json')));
  assert.deepEqual(JSON.parse(read(root, statePath)).clients, [client]);
  cli(root, ['sync', '--check']);
  assert.equal(cli(root, ['init', '--yes']).changed, false);
});

test("the kit's test suites are not installed, and update removes the ones an earlier version installed", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const scripts = join(root, '.pbai4devs/scripts');
  assert.deepEqual(fs.readdirSync(scripts).filter(name => existsSync(join(scripts, name, 'tests'))), []);
  // An earlier version installed and recorded the suites; the team edited one of them and wrote its own.
  const unchanged = '.pbai4devs/scripts/check-resources/tests/TEST.mjs';
  const edited = '.pbai4devs/scripts/test-maturity/tests/TEST.mjs';
  const own = '.pbai4devs/scripts/my-automation/tests/TEST.mjs';
  write(root, unchanged, read(project, unchanged)); write(root, edited, '// edited by the team\n'); write(root, own, '// the suite of the project\n');
  const state = JSON.parse(read(root, statePath));
  for (const path of [unchanged, edited]) state.files[path] = hash(read(project, path));
  write(root, statePath, JSON.stringify(state, null, 2) + '\n');
  cli(root, ['update']);
  assert.equal(existsSync(join(root, '.pbai4devs/scripts/check-resources/tests')), false);
  assert.equal(read(root, edited), '// edited by the team\n');
  assert.equal(read(root, own), '// the suite of the project\n');
  assert.equal(cli(root, ['doctor']).ok, true);
  // Suite files import each other: while the team keeps an edited one, the others stay.
  const suite = ['TEST.mjs', 'LOCAL_IGNORE.mjs'].map(name => `.pbai4devs/scripts/sync-agents/tests/${name}`);
  const recorded = JSON.parse(read(root, statePath));
  for (const path of suite) { write(root, path, read(project, path)); recorded.files[path] = hash(read(project, path)); }
  write(root, suite[0], '// edited by the team\n');
  write(root, statePath, JSON.stringify(recorded, null, 2) + '\n');
  for (let round = 0; round < 2; round++) {
    cli(root, ['update']);
    assert.equal(read(root, suite[1]), read(project, suite[1]), `round ${round}`);
  }
  rmSync(join(root, suite[0]));
  cli(root, ['update']);
  assert.equal(existsSync(join(root, suite[1])), false);
});

test("the managed block line follows the project language and still recognizes the Portuguese one", t => {
  const root = fixture(t);
  const block = line => `<!-- BEGIN AGENTDEVKIT -->\n${line}\n<!-- END AGENTDEVKIT -->`;
  const entry = block('Read and follow [.pbai4devs/INSTRUCTIONS.md](.pbai4devs/INSTRUCTIONS.md).');
  const earlier = block('Leia e siga [.pbai4devs/INSTRUCTIONS.md](.pbai4devs/INSTRUCTIONS.md).');
  const command = '.claude/commands/check-agents.md';
  write(root, 'AGENTS.md', '# Team rules\n'); write(root, command, '# Our command\n');
  cli(root, ['init', '--agents', 'claude', '--lang', 'en']);
  assert.ok(read(root, 'AGENTS.md').includes(entry), read(root, 'AGENTS.md'));
  assert.ok(read(root, command).includes(block('Read and follow [source](../../.pbai4devs/commands/check-agents/COMMAND.md).')), read(root, command));
  // The installed script writes the same lines.
  const script = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check', '--root', root], { encoding: 'utf8', timeout: 180000 });
  assert.equal(script.status, 0, script.stdout + script.stderr);
  // An installation by an earlier version wrote the Portuguese line: the update translates its own block...
  const state = JSON.parse(read(root, statePath)); state.blocks['AGENTS.md'] = hash(earlier);
  write(root, statePath, JSON.stringify(state, null, 2) + '\n'); write(root, 'AGENTS.md', `# Team rules\n\n${earlier}\n`);
  cli(root, ['update']);
  assert.ok(read(root, 'AGENTS.md').includes(entry));
  // ...and the installed script keeps, without refusing it, a kit line that is not in the saved state.
  const unrecorded = JSON.parse(read(root, statePath)); delete unrecorded.blocks['AGENTS.md'];
  write(root, statePath, JSON.stringify(unrecorded, null, 2) + '\n'); write(root, 'AGENTS.md', `# Team rules\n\n${earlier}\n`);
  const kept = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check', '--root', root], { encoding: 'utf8', timeout: 180000 });
  assert.equal(kept.status, 0, kept.stdout + kept.stderr);
});

test("doctor --lang changes the language of the answer, not what is compared", t => {
  const root = fixture(t); write(root, 'AGENTS.md', '# Team rules\n');
  cli(root, ['init', '--agents', 'claude,codex', '--lang', 'pt']);
  const doctor = cli(root, ['doctor', '--lang', 'en']);
  assert.equal(doctor.language, 'en'); assert.deepEqual(doctor.issues, []);
  // sync saves --lang, so what doctor and mcp suggest keeps the language of the project.
  const keeps = (result, action) => assert.match(result.next[0].command, new RegExp(` ${action} .*--lang 'pt'$`));
  keeps(doctor, 'sync --check');
  keeps(cli(root, ['mcp', 'add', 'docs', '--url', 'https://example.test/mcp', '--lang', 'en']), 'sync --dry-run');
  rmSync(join(root, '.claude/commands/check-agents.md'));
  keeps(cli(root, ['doctor', '--lang', 'es'], 1), 'sync --dry-run --json');
  // update saves --lang too: a document without its skill and an outdated synchronization script suggest it.
  rmSync(join(root, '.pbai4devs/skills/project/document-legacy/SKILL.md'));
  keeps(cli(root, ['document', '--lang', 'en']), 'update');
  const script = '.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
  write(root, script, read(root, script).replace('// agentdevkit-manifest: selective-clients-v1\n', ''));
  const outdated = cli(root, ['sync', '--check', '--lang', 'en'], 1);
  assert.equal(outdated.error.code, 'E_UPGRADE');
  keeps(outdated, 'update --dry-run');
});

test("installing in an empty Git repository keeps README, license, index and visibility evidence", t => {
  const root = fixture(t), readme = '# Existing product\n', license = 'Product license\r\n';
  write(root, 'README.md', readme); write(root, 'LICENSE', license);
  write(root, '.agent-tests/human.txt', 'own evidence\n');
  git(root, 'add', '-f', '.agent-tests/human.txt');
  const preview = cli(root, ['init', '--agents', 'claude', '--dry-run']);
  assert.equal(preview.untrackedPaths, undefined);
  cli(root, ['init', '--agents', 'claude']);
  const exclude = read(root, '.git/info/exclude');
  for (const path of ['.agent-tests/x', 'tmp/x', 'deep/TEMP/x', '.PlAyWrIgHt-McP/x', 'nested/Playwright-report/x', 'test-results/x', 'sub/TESTRESULTS/x']) {
    assert.equal(spawnSync('git', ['-C', root, 'check-ignore', '--no-index', path]).status, 1, path);
  }
  assert.equal(read(root, 'README.md'), readme); assert.equal(read(root, 'LICENSE'), license);
  assert.equal(git(root, 'ls-files', '.agent-tests/human.txt').trim(), '.agent-tests/human.txt');
  assert.equal(read(root, '.agent-tests/human.txt'), 'own evidence\n');
  assert.deepEqual(cli(root, ['sync', '--check'], 1).localIgnore.trackedOutputs, ['.agent-tests/human.txt']);
  assert.equal(cli(root, ['init', '--agents', 'claude']).changed, false);
  assert.equal(read(root, '.git/info/exclude'), exclude);
  assert.ok(cli(root, ['doctor'], 1).issues.some(issue => issue.code === 'tracked-local-output'));
  assert.equal(cli(root, ['sync', '--check'], 1).ok, false);
  cli(root, ['sync']);
  assert.equal(read(root, '.git/info/exclude'), exclude);
});

test("a human negation of the artifact ignore is kept even with --force", t => {
  const root = fixture(t), human = '!/.agent-tests/**\n'; write(root, '.gitignore', human);
  const exclude = read(root, '.git/info/exclude');
  for (const option of ['--dry-run', '--force']) {
    const result = cli(root, ['init', '--agents', 'claude', option]);
    assert.equal(result.ok, true);
    assert.ok(result.localIgnore.pending.some(item => item.code === 'artifact-unprotected'));
    assert.equal(existsSync(join(root, '.pbai4devs')), option !== '--dry-run');
    assert.equal(read(root, '.gitignore'), human); assert.equal(read(root, '.git/info/exclude'), exclude);
  }
});

test("without Git the root ignore is kept, pending items are reported and protection starts after sync", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-no-git-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const human = '# Product rule\ndist/\n'; write(root, '.gitignore', human);
  write(root, 'README.md', '# My product\n'); write(root, 'LICENSE', 'My license\n');
  const installed = cli(root, ['init', '--agents', 'claude']);
  assert.equal(installed.localIgnore.status, 'no-git');
  assert.ok(installed.warnings.some(warning => /initializing Git/.test(warning)));
  assert.equal(read(root, '.gitignore'), human);
  // The absence of Git alone is a warning, not a failed check.
  const doctor = cli(root, ['doctor']);
  assert.equal(doctor.ok, true); assert.deepEqual(doctor.issues, []);
  assert.equal(doctor.localIgnore.status, 'no-git');
  assert.ok(doctor.warnings.some(warning => /initializing Git/.test(warning)));
  assert.match(doctor.next[0].command, / next /);
  const check = cli(root, ['sync', '--check']);
  assert.equal(check.ok, true); assert.deepEqual(check.plan, []);
  assert.ok(check.warnings.some(warning => /initializing Git/.test(warning)));
  // The installed script agrees with the CLI: the absence of Git is a warning, not a failed check.
  const script = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check', '--root', root], { encoding: 'utf8', timeout: 180000 });
  assert.equal(script.status, 0, script.stdout + script.stderr);
  assert.match(script.stdout, /Git is unavailable or not initialized/);
  git(root, 'init', '--quiet'); cli(root, ['sync']);
  assert.equal(read(root, '.gitignore'), human);
  for (const path of ['.agent-tests/x', 'nested/TmP/x', '.PLAYWRIGHT-MCP/x', 'sub/playwright-report/x', 'test-results/x']) {
    assert.equal(spawnSync('git', ['-C', root, 'check-ignore', '--no-index', path]).status, 1, path);
  }
  assert.equal(read(root, 'README.md'), '# My product\n'); assert.equal(read(root, 'LICENSE'), 'My license\n');
});

test("without Git a missing root ignore is not created", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-no-ignore-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const result = cli(root, ['init', '--agents', 'claude']);
  assert.equal(result.localIgnore.status, 'no-git');
  assert.equal(existsSync(join(root, '.gitignore')), false);
});

test("a root ignore recorded by an earlier version is never removed or unstaged", t => {
  const root = fixture(t), human = '# Project rules\n.env.*\n!.env.example\n';
  write(root, '.gitignore', human); git(root, 'add', '.gitignore');
  cli(root, ['init', '--agents', 'claude']);
  const state = JSON.parse(read(root, statePath));
  state.files['.gitignore'] = hash(human); write(root, statePath, JSON.stringify(state));
  const index = git(root, 'ls-files', '--stage', '-z');
  cli(root, ['update', '--yes']);
  assert.equal(read(root, '.gitignore'), human);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);
});

test("update adds the license to an earlier installation and detects a later edit", t => {
  const root = fixture(t), licensePath = '.pbai4devs/LICENSE', canonical = readFileSync(join(project, 'LICENSE'));
  cli(root, ['init', '--agents', 'claude']);
  const old = JSON.parse(read(root, statePath)); delete old.files[licensePath];
  write(root, statePath, JSON.stringify(old)); rmSync(join(root, licensePath));
  cli(root, ['update']);
  assert.deepEqual(readFileSync(join(root, licensePath)), canonical);
  assert.equal(JSON.parse(read(root, statePath)).files[licensePath], hash(canonical));
  const edited = Buffer.concat([canonical, Buffer.from('\nHuman edit.\n')]);
  write(root, licensePath, edited);
  const doctor = cli(root, ['doctor'], 1);
  assert.ok(doctor.issues.some(issue => issue.code === 'modified' && issue.path === licensePath));
  const preserved = cli(root, ['update']);
  assert.ok(preserved.preserved.some(item => item.path === licensePath));
  assert.deepEqual(readFileSync(join(root, licensePath)), edited);
  assert.equal(Object.hasOwn(JSON.parse(read(root, statePath)).files, licensePath), false);
});

test("an own license inside the hub is kept, also with --force", t => {
  const root = fixture(t), licensePath = '.pbai4devs/LICENSE';
  const rootLicense = 'Product license.\n', hubLicense = 'Existing human license.\r\n';
  write(root, 'LICENSE', rootLicense); write(root, licensePath, hubLicense);
  const initialized = cli(root, ['init', '--agents', 'claude']);
  assert.ok(initialized.preserved.some(item => item.path === licensePath));
  assert.equal(read(root, licensePath), hubLicense); assert.equal(read(root, 'LICENSE'), rootLicense);
  assert.equal(Object.hasOwn(JSON.parse(read(root, statePath)).files, licensePath), false);
  cli(root, ['init', '--agents', 'claude', '--force']);
  assert.equal(read(root, 'LICENSE'), rootLicense);
  assert.equal(read(root, licensePath), hubLicense);
});

test("update keeps derived files, sources and the human stage in the index", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const derived = '.claude/skills/configure-project/SKILL.md';
  const source = '.pbai4devs/skills/project/configure-project/SKILL.md';
  write(root, 'human.txt', 'staged human');
  git(root, 'add', '-f', derived, source, statePath, 'CLAUDE.md', 'human.txt');
  const stagedHuman = git(root, 'show', ':human.txt'), index = git(root, 'ls-files', '--stage', '-z');
  assert.equal(cli(root, ['update']).untrackedPaths, undefined);
  const tracked = git(root, 'ls-files', '-z').split('\0');
  assert.ok(tracked.includes(source)); assert.ok(tracked.includes('human.txt'));
  for (const path of [derived, statePath, 'CLAUDE.md']) { assert.equal(tracked.includes(path), true); assert.ok(existsSync(join(root, path))); }
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);
  assert.equal(git(root, 'show', ':human.txt'), stagedHuman);
});

test("different human content in the index stays intact even with --force", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const derived = '.claude/skills/configure-project/SKILL.md', original = read(root, derived);
  write(root, derived, 'human staged version'); git(root, 'add', '-f', derived); write(root, derived, original);
  const index = git(root, 'ls-files', '--stage', '-z');
  assert.equal(cli(root, ['update', '--force']).untrackedPaths, undefined);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);
  assert.equal(git(root, 'show', `:${derived}`), 'human staged version');
  assert.equal(read(root, derived), original);
});

test("migration updates only the legacy block of a tracked human entry file", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const block = '<!-- BEGIN AGENTDEVKIT -->\nOld generated instruction.\n<!-- END AGENTDEVKIT -->';
  const mixed = `# Human instructions\n\n${block}\n\nKeep this text.\n`;
  write(root, 'AGENTS.md', mixed);
  const state = JSON.parse(read(root, statePath)); delete state.files['AGENTS.md']; state.blocks['AGENTS.md'] = hash(block);
  write(root, statePath, JSON.stringify(state, null, 2) + '\n'); git(root, 'add', '-f', 'AGENTS.md');
  cli(root, ['update']);
  const updated = JSON.parse(read(root, statePath));
  assert.equal(stripManagedContent(read(root, 'AGENTS.md'), updated.blocks['AGENTS.md']), mixed.replace(`${block}\n`, ''));
  assert.ok(git(root, 'ls-files', 'AGENTS.md').includes('AGENTS.md'));
  assert.equal(spawnSync('git', ['-C', root, 'check-ignore', '--no-index', '-q', 'AGENTS.md']).status, 1);
});

test("a concurrent change in Git exclusions is kept without changing files or the index", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const derived = '.claude/skills/configure-project/SKILL.md';
  git(root, 'add', '-f', derived);
  const exclude = resolve(root, git(root, 'rev-parse', '--git-path', 'info/exclude').trim());
  writeFileSync(exclude, '# exclusion before planning\n');
  const preview = cli(root, ['update', '--dry-run']);
  assert.equal(preview.localIgnore.status, 'git');
  // The kit does not edit Git exclusions: the fields that were always empty are gone from the JSON.
  assert.deepEqual([preview.untrackedPaths, preview.localIgnore.edits, preview.localIgnore.missing], [undefined, undefined, undefined]);
  const plan = planInstallation({ target: root, mode: 'update' });
  assert.equal(plan.changes.length, 0);
  const index = git(root, 'ls-files', '--stage', '-z');
  const state = read(root, statePath), content = read(root, derived);
  writeFileSync(exclude, '# concurrent human exclusion\n');
  assert.doesNotThrow(() => applyPlan(plan));
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);
  assert.equal(read(root, statePath), state);
  assert.equal(read(root, derived), content);
  assert.equal(readFileSync(exclude, 'utf8'), '# concurrent human exclusion\n');
});

test("write failure preserves previously published files, backup and concurrent staged entries", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const derived = '.claude/skills/configure-project/SKILL.md';
  write(root, 'human.txt', 'human staged before operation\n');
  git(root, 'add', '-f', derived, 'human.txt');
  const record = git(root, 'ls-files', '--stage', derived);
  // A new installation is in English, so switching to Portuguese changes files.
  const plan = planInstallation({ target: root, mode: 'lang', language: 'pt' });
  const snapshots = new Map(plan.changes.map(change => [change.path, existsSync(join(root, change.path)) ? read(root, change.path) : null]));
  assert.ok(plan.changes.length > 0);
  const published = new Map();
  plan.changes.push({ path: 'fault.txt', action: 'create', beforeHash: null,
    get content() {
      assert.equal(git(root, 'ls-files', derived), `${derived}\n`);
      write(root, 'concurrent.txt', 'concurrent staged content\n');
      git(root, 'add', '-f', 'concurrent.txt');
      for (const path of snapshots.keys()) {
        const file = join(root, path);
        published.set(path, existsSync(file) ? { bytes: readFileSync(file), identity: fs.lstatSync(file, { bigint: true }) } : null);
      }
      throw new Error('injected write failure');
    },
  });
  let failure;
  assert.throws(() => applyPlan(plan), error => { failure = error; return /injected write failure/.test(error.message); });
  assert.equal(failure.operationMayBePartial, true);
  verifyRecoveryBackup(failure.recovery.backup, failure.recovery.backupManifest);
  const { entries } = JSON.parse(readFileSync(join(failure.recovery.backup, 'manifest.json')));
  const originals = new Map(entries.map(entry => [entry.path, entry]));
  assert.equal(cli(root, ['recovery']).recovery.id, failure.recovery.id);
  assert.equal(cli(root, ['update'], 1).error.code, 'E_RECOVERY_PENDING');
  for (const [path, content] of snapshots) {
    const entry = originals.get(path), observed = published.get(path), file = join(root, path);
    if (content === null) assert.equal(entry.type, 'absent', path);
    else assert.equal(readFileSync(join(failure.recovery.backup, 'blobs', entry.blob), 'utf8'), content, path);
    if (observed === null) assert.equal(existsSync(file), false, path);
    else {
      const current = fs.lstatSync(file, { bigint: true });
      assert.deepEqual(readFileSync(file), observed.bytes, path);
      assert.equal(current.ino, observed.identity.ino, path); assert.equal(current.mode, observed.identity.mode, path);
    }
  }
  assert.equal(git(root, 'ls-files', '--stage', derived), record);
  assert.equal(git(root, 'show', ':human.txt'), 'human staged before operation\n');
  assert.equal(git(root, 'show', ':concurrent.txt'), 'concurrent staged content\n');
});

test("an old plan that writes exclusions is refused and keeps the index", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const derived = '.claude/skills/configure-project/SKILL.md';
  git(root, 'add', '-f', derived);
  const exclude = resolve(root, git(root, 'rev-parse', '--git-path', 'info/exclude').trim());
  writeFileSync(exclude, '# initial exclusion\n');
  const plan = planInstallation({ target: root, mode: 'update' });
  assert.equal(plan.changes.length, 0);
  const index = git(root, 'ls-files', '--stage', '-z');
  plan.localIgnore.edits.push({ path: exclude, before: '# initial exclusion\n', after: 'unwanted\n' });
  assert.throws(() => applyPlan(plan), /Changing Git excludes is disabled/);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), index);
  assert.equal(readFileSync(exclude, 'utf8'), '# initial exclusion\n');
});

test("a human rule that includes a generated entry is kept during init", t => {
  const root = fixture(t), human = '!/AGENTS.md\n';
  write(root, '.gitignore', human);
  const exclude = resolve(root, git(root, 'rev-parse', '--git-path', 'info/exclude').trim());
  const original = readFileSync(exclude, 'utf8');
  for (const args of [['--dry-run'], ['--force']]) {
    const result = cli(root, ['init', '--agents', 'claude', ...args]);
    assert.ok(result.localIgnore.pending.some(item => item.code === 'output-visible' && item.path === 'AGENTS.md'));
    assert.equal(existsSync(join(root, '.pbai4devs')), !args.includes('--dry-run'));
    assert.equal(read(root, '.gitignore'), human);
    assert.equal(readFileSync(exclude, 'utf8'), original);
  }
});

test("doctor and sync warn about a visible entry without overwriting the human rule", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const human = '!/AGENTS.md\n', original = read(root, 'AGENTS.md');
  write(root, '.gitignore', human);
  const doctor = cli(root, ['doctor']);
  assert.ok(doctor.localIgnore.pending.some(item => item.code === 'output-visible' && item.path === 'AGENTS.md'));
  for (const args of [['sync', '--check'], ['update', '--force']]) {
    const result = cli(root, args);
    assert.ok(result.localIgnore.pending.some(item => item.code === 'output-visible' && item.path === 'AGENTS.md'));
  }
  assert.equal(read(root, '.gitignore'), human);
  assert.equal(read(root, 'AGENTS.md'), original);
});

test("upgrade keeps legacy ignore blocks with proven ownership", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const state = JSON.parse(read(root, statePath));
  const ignores = {
    '.claude/.gitignore': '# BEGIN AGENT IGNORE\n/*\n!/.gitignore\n!/skills/\n# END AGENT IGNORE',
    '.pbai4devs/.gitignore': '# BEGIN AGENT IGNORE\n!/catalog.json\n!/skills.json\n!/agents.json\n!/rules.json\n!/espelhos.conf\n# END AGENT IGNORE',
  };
  for (const [path, block] of Object.entries(ignores)) {
    write(root, path, `${block}\n`); delete state.files[path]; state.blocks[path] = hash(block);
  }
  write(root, statePath, JSON.stringify(state, null, 2) + '\n');
  const result = cli(root, ['update']);
  assert.equal(result.localIgnore.missing, undefined);
  assert.equal(cli(root, ['doctor']).ok, true);
  for (const [path, block] of Object.entries(ignores)) assert.equal(read(root, path), `${block}\n`);
});

test("legacy ownership keeps human negations outside the block and changed blocks", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude']);
  const path = '.pbai4devs/.gitignore';
  const block = '# BEGIN AGENT IGNORE\n!/catalog.json\n# END AGENT IGNORE';
  const state = JSON.parse(read(root, statePath)); delete state.files[path]; state.blocks[path] = hash(block);
  write(root, statePath, JSON.stringify(state, null, 2) + '\n');
  const human = `${block}\n!/catalog.json\n`;
  write(root, path, human);
  cli(root, ['update', '--force']);
  assert.equal(read(root, path), human);
  write(root, path, block.replace('!/catalog.json', '!/skills.json') + '\n');
  const modified = read(root, path), result = cli(root, ['update', '--force'], 1);
  assert.ok(result.conflicts.includes(path));
  assert.equal(read(root, path), modified);
});

test("every earlier name maps to a resource of this kit and none of them remains", () => {
  const hub = join(project, '.pbai4devs');
  const categories = fs.readdirSync(join(hub, 'skills'), { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
  const entries = { agents: 'AGENT.md', commands: 'COMMAND.md', rules: 'RULE.md', scripts: '', templates: '' };
  for (const [kind, entry] of Object.entries(entries)) for (const [earlier, current] of Object.entries(legacyNames[kind])) {
    assert.ok(existsSync(join(hub, kind, current, entry)), `${kind}/${current}`);
    assert.equal(existsSync(join(hub, kind, earlier)), false, `${kind}/${earlier}`);
  }
  for (const [earlier, current] of Object.entries(legacyNames.skillCategories)) {
    assert.ok(categories.includes(current), current);
    assert.equal(categories.includes(earlier), false, earlier);
  }
  for (const [earlier, current] of Object.entries(legacyNames.skills)) {
    assert.ok(categories.some(category => existsSync(join(hub, 'skills', category, current, 'SKILL.md'))), current);
    assert.equal(categories.some(category => existsSync(join(hub, 'skills', category, earlier))), false, earlier);
  }
  for (const [earlier, current] of Object.entries(legacyFiles)) {
    assert.ok(existsSync(join(hub, current)), current);
    assert.equal(existsSync(join(hub, earlier)), false, earlier);
  }
});
