import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { collectErrorDiagnostics } from '../.pbai4devs/scripts/lib/error-reporting.mjs';
import { inspectProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bin = join(repository, 'bin/agentdevkit.mjs');
const oldRoot = '.pbai4devs/estado';
const newRoot = '.pbai4devs/state';
const read = (root, path) => readFileSync(join(root, path));
function put(root, path, value) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), value);
}
function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  return result.stdout;
}
function cli(root, args, expected = 0) {
  const result = spawnSync(process.execPath, [bin, ...args, '--target', root, '--json'], {
    encoding: 'utf8', timeout: 180000,
  });
  assert.equal(result.status, expected, `${args.join(' ')}: ${result.error?.stack || ''}\n${result.stdout || ''}\n${result.stderr || ''}`);
  return JSON.parse(result.stdout);
}
function fixture(t) {
  const base = join(repository, '.agent-tests');
  mkdirSync(base, { recursive: true });
  const root = mkdtempSync(join(base, 'state-migration-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '--quiet');
  const ignore = Buffer.from('# Human rules\r\nnode_modules/\r\n.env\r\n!.env.example\r\n');
  put(root, '.gitignore', ignore);
  put(root, 'AGENTS.md', '# Human instructions\n\nDo not replace.\n');
  put(root, 'README.md', '# Human project\n');
  cli(root, ['init', '--agents', 'antigravity,codex,claude', '--lang', 'es']);
  const manifestPath = `${newRoot}/agentdevkit.json`;
  const manifest = JSON.parse(read(root, manifestPath));
  manifest.version = '0.0.16';
  for (const key of Object.keys(manifest.files || {})) {
    if (key.startsWith(`${newRoot}/`)) {
      manifest.files[key.replace(`${newRoot}/`, `${oldRoot}/`)] = manifest.files[key];
      delete manifest.files[key];
    }
  }
  put(root, manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const config = Buffer.from('---\npreparacao: concluido\nconfiguracao_tecnica: pendente\n---\n\n# Team decisions\n\nDo not rewrite.\n');
  const custom = Buffer.from('A file of the team\r\nwith preserved content.\r\n');
  const catalog = '.agents/skills.json';
  const digest = createHash('sha256').update(read(root, catalog)).digest('hex');
  const derived = Buffer.from(`${JSON.stringify({ schemaVersion: 1, entries: {}, files: {}, blocks: {}, outputs: { [catalog]: digest } })}\n`);
  put(root, `${newRoot}/configuracao/ESTADO.md`, config);
  put(root, `${newRoot}/other/my-notes.txt`, custom);
  put(root, `${newRoot}/derived.json`, derived);
  renameSync(join(root, newRoot), join(root, oldRoot));
  git(root, 'add', '--', '.gitignore', 'AGENTS.md', 'README.md', `${oldRoot}/configuracao/ESTADO.md`, `${oldRoot}/other/my-notes.txt`);
  put(root, `${oldRoot}/configuracao/ESTADO.md`, Buffer.concat([config, Buffer.from('\nUnstaged change.\n')]));
  return { root, ignore, config: read(root, `${oldRoot}/configuracao/ESTADO.md`), custom, derived,
    index: git(root, 'ls-files', '--stage', '-z'), agents: read(root, 'AGENTS.md'), readme: read(root, 'README.md') };
}

test("migrating the legacy state preserves human data, selection, index and ignore; update is idempotent", t => {
  const f = fixture(t), { root } = f;
  const oldManifest = read(root, `${oldRoot}/agentdevkit.json`);
  const preview = cli(root, ['update', '--dry-run']);
  assert.equal(preview.ok, true);
  assert.ok(preview.plan.some(change => change.path.startsWith(`${newRoot}/`)), 'the plan shows the migration');
  assert.equal(existsSync(join(root, newRoot)), false);
  assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), oldManifest);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);

  const result = cli(root, ['update']);
  assert.equal(result.ok, true);
  assert.equal(existsSync(join(root, oldRoot)), false);
  assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), f.config);
  assert.deepEqual(read(root, `${newRoot}/other/my-notes.txt`), f.custom);
  assert.deepEqual(read(root, `${newRoot}/derived.json`), f.derived);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.deepEqual(read(root, 'AGENTS.md'), f.agents);
  assert.deepEqual(read(root, 'README.md'), f.readme);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
  const manifest = JSON.parse(read(root, `${newRoot}/agentdevkit.json`));
  assert.equal(manifest.language, 'es');
  assert.deepEqual([...manifest.clients].sort(), ['antigravity', 'claude', 'codex']);
  assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
  assert.equal(cli(root, ['update']).changed, false);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
});

test("a native update after migration accepts a staged legacy state that is now absent, without changing the index", { timeout: 120000 }, t => {
  const f = fixture(t), { root } = f;
  const index = readFileSync(join(root, '.git/index'));
  const config = readFileSync(join(root, '.git/config'));
  const migration = planInstallation({ target: root, mode: 'update' });
  assert.equal(applyPlan(migration).changed, true);
  assert.equal(existsSync(join(root, oldRoot)), false);
  assert.match(git(root, 'ls-files', '--stage', '-z'), /\.pbai4devs\/estado\/configuracao\/ESTADO\.md\0/);
  const next = planInstallation({ target: root, mode: 'update' });
  assert.equal(next.canApply, true);
  assert.deepEqual(next.changes, []);
  assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), f.config);
  assert.deepEqual(read(root, `${newRoot}/other/my-notes.txt`), f.custom);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.git/config')), config);
});

test("conflict between legacy and current folders does not replace data or change the index, even with force", t => {
  const f = fixture(t), { root } = f;
  const existing = Buffer.from('State content of the project.\n');
  put(root, `${newRoot}/other/my-notes.txt`, existing);
  const oldManifest = read(root, `${oldRoot}/agentdevkit.json`);
  for (const args of [['update', '--dry-run'], ['update', '--force']]) {
    const result = cli(root, args, 1);
    assert.equal(result.ok, false);
    assert.deepEqual(read(root, `${newRoot}/other/my-notes.txt`), existing);
    assert.deepEqual(read(root, `${oldRoot}/other/my-notes.txt`), f.custom);
    assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), oldManifest);
    assert.deepEqual(read(root, '.gitignore'), f.ignore);
    assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
  }
});

test("query commands on a legacy installation do not migrate or change it", t => {
  const f = fixture(t), { root } = f;
  const previous = read(root, `${oldRoot}/README.md`);
  const state = read(root, `${oldRoot}/agentdevkit.json`);
  const syncScript = read(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const excludes = read(root, '.git/info/exclude');
  const status = git(root, 'status', '--porcelain=v1', '-z');
  for (const args of [['agents'], ['lang']]) assert.equal(cli(root, args).ok, true);
  for (const command of [['sync'], ['agents', 'claude'], ['lang', 'pt']]) {
    for (const options of [[], ['--dry-run'], ['--force']]) {
      const result = cli(root, [...command, ...options], 1);
      assert.equal(result.ok, false);
      assert.equal(result.error?.code, 'E_UPGRADE');
      assert.match(JSON.stringify(result), /update/i);
      assert.equal(existsSync(join(root, newRoot)), false);
      assert.deepEqual(read(root, `${oldRoot}/README.md`), previous);
      assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), state);
      assert.deepEqual(read(root, `${oldRoot}/configuracao/ESTADO.md`), f.config);
      assert.deepEqual(read(root, `${oldRoot}/other/my-notes.txt`), f.custom);
      assert.deepEqual(read(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), syncScript);
      assert.deepEqual(read(root, '.git/info/exclude'), excludes);
      assert.deepEqual(read(root, '.gitignore'), f.ignore);
      assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
      assert.equal(git(root, 'status', '--porcelain=v1', '-z'), status);
    }
  }
  const doctor = cli(root, ['doctor'], 1);
  assert.equal(doctor.ok, false);
  assert.match(JSON.stringify(doctor), /update/i);
  assert.equal(existsSync(join(root, newRoot)), false);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
  assert.equal(cli(root, ['update']).ok, true);
  assert.deepEqual(read(root, `${newRoot}/README.md`), previous);
  const current = JSON.parse(read(root, `${newRoot}/agentdevkit.json`));
  assert.equal(current.files[`${newRoot}/README.md`], createHash('sha256').update(previous).digest('hex'));
  assert.equal(existsSync(join(root, oldRoot)), false);
  assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), f.config);
  assert.deepEqual(read(root, `${newRoot}/other/my-notes.txt`), f.custom);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("an edited legacy README stays human and causes no divergence in doctor, sync or update", t => {
  const f = fixture(t), { root } = f;
  const human = Buffer.from('---\r\ndescription: Team guidance.\r\n---\r\n\r\n# My state\r\n\r\nOwn content.\r\n');
  put(root, `${oldRoot}/README.md`, human);
  assert.equal(cli(root, ['update']).ok, true);
  assert.deepEqual(read(root, `${newRoot}/README.md`), human);
  const current = JSON.parse(read(root, `${newRoot}/agentdevkit.json`));
  assert.equal(Object.hasOwn(current.files, `${newRoot}/README.md`), false);
  assert.equal(cli(root, ['doctor']).ok, true);
  assert.equal(cli(root, ['sync', '--check']).ok, true);
  assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
  assert.deepEqual(read(root, `${newRoot}/README.md`), human);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("a legacy README that differs from the template is kept as a human file with no further divergence", t => {
  const f = fixture(t), { root } = f;
  const readme = Buffer.from('---\ndescription: Content of an earlier version.\n---\n\n# Earlier state\n\nText of the old version.\n');
  const digest = createHash('sha256').update(readme).digest('hex');
  put(root, `${oldRoot}/README.md`, readme);
  const manifest = JSON.parse(read(root, `${oldRoot}/agentdevkit.json`));
  manifest.files[`${oldRoot}/README.md`] = digest;
  put(root, `${oldRoot}/agentdevkit.json`, `${JSON.stringify(manifest, null, 2)}\n`);
  assert.equal(cli(root, ['update']).ok, true);
  assert.deepEqual(read(root, `${newRoot}/README.md`), readme);
  const current = JSON.parse(read(root, `${newRoot}/agentdevkit.json`));
  assert.equal(Object.hasOwn(current.files, `${newRoot}/README.md`), false);
  assert.equal(cli(root, ['doctor']).ok, true);
  assert.equal(cli(root, ['sync', '--check']).ok, true);
  assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
  assert.equal(cli(root, ['update']).changed, false);
  assert.deepEqual(read(root, `${newRoot}/README.md`), readme);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("a managed README on the current path follows template updates", t => {
  const base = join(repository, '.agent-tests');
  mkdirSync(base, { recursive: true });
  const root = mkdtempSync(join(base, 'state-readme-current-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '--quiet');
  put(root, '.gitignore', '# Human\nnode_modules/\n');
  cli(root, ['init', '--agents', 'claude']);
  const readmePath = `${newRoot}/README.md`;
  const previous = Buffer.from('---\ndescription: Template of an earlier version.\n---\n\n# Earlier state\n');
  const manifestPath = `${newRoot}/agentdevkit.json`;
  const manifest = JSON.parse(read(root, manifestPath));
  put(root, readmePath, previous);
  manifest.files[readmePath] = createHash('sha256').update(previous).digest('hex');
  put(root, manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  assert.equal(cli(root, ['update']).ok, true);
  const expected = read(repository, '.pbai4devs/state/README.md');
  assert.notDeepEqual(expected, previous);
  assert.deepEqual(read(root, readmePath), expected);
  const current = JSON.parse(read(root, manifestPath));
  assert.equal(current.files[readmePath], createHash('sha256').update(expected).digest('hex'));
  assert.equal(cli(root, ['doctor']).ok, true);
  assert.equal(cli(root, ['sync', '--check']).ok, true);
  assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
});

test("a legacy reference in the configuration blocks migration until it is adjusted, with no loss", t => {
  const f = fixture(t), { root } = f;
  const oldPrd = `${oldRoot}/documents/PRD.md`, newPrd = `${newRoot}/documents/PRD.md`;
  const config = Buffer.from(`---\npreparacao: concluido\nconfiguracao_tecnica: pendente\ndocumentos:\n  prd: ${oldPrd}\n---\n\n# Decisions\n\nOwn content.\n`);
  const document = Buffer.from('---\nstatus: aprovado\n---\n\n# Team PRD\n');
  put(root, `${oldRoot}/configuracao/ESTADO.md`, config);
  put(root, oldPrd, document);
  const manifest = read(root, `${oldRoot}/agentdevkit.json`);
  const readme = read(root, `${oldRoot}/README.md`);
  const excludes = read(root, '.git/info/exclude');
  const status = git(root, 'status', '--porcelain=v1', '-z');
  for (const options of [[], ['--dry-run'], ['--force']]) {
    const result = cli(root, ['update', ...options], 1);
    assert.equal(result.ok, false);
    assert.equal(result.error?.code, 'E_LEGACY_PATH');
    assert.match(JSON.stringify(result), /estado/);
    assert.match(JSON.stringify(result), /state/);
    assert.equal(existsSync(join(root, newRoot)), false);
    assert.deepEqual(read(root, `${oldRoot}/configuracao/ESTADO.md`), config);
    assert.deepEqual(read(root, oldPrd), document);
    assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), manifest);
    assert.deepEqual(read(root, `${oldRoot}/README.md`), readme);
    assert.deepEqual(read(root, '.git/info/exclude'), excludes);
    assert.deepEqual(read(root, '.gitignore'), f.ignore);
    assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
    assert.equal(git(root, 'status', '--porcelain=v1', '-z'), status);
  }
  const adjusted = Buffer.from(config.toString().replace(oldPrd, newPrd));
  put(root, `${oldRoot}/configuracao/ESTADO.md`, adjusted);
  assert.equal(cli(root, ['update']).ok, true);
  assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), adjusted);
  assert.deepEqual(read(root, newPrd), document);
  assert.equal(existsSync(join(root, oldRoot)), false);
  const inspection = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/inspect-project/SCRIPT.mjs')], {
    cwd: root, encoding: 'utf8', timeout: 180000,
  });
  assert.equal(inspection.status, 0, `${inspection.error?.stack || ''}\n${inspection.stderr || ''}`);
  const prd = JSON.parse(inspection.stdout).maturity.planning.prd;
  assert.equal(prd.path, newPrd);
  assert.equal(prd.present, true);
  assert.equal(prd.status, 'approved');
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("a legacy root reference without a trailing slash blocks migration without changing the project", t => {
  const f = fixture(t), { root } = f;
  const config = Buffer.from(`---\ndocumentos:\n  releases: ${oldRoot}\n---\n\n# State\n`);
  put(root, `${oldRoot}/configuracao/ESTADO.md`, config);
  const manifest = read(root, `${oldRoot}/agentdevkit.json`);
  const status = git(root, 'status', '--porcelain=v1', '-z');
  const result = cli(root, ['update', '--force'], 1);
  assert.equal(result.ok, false);
  assert.equal(result.error?.code, 'E_LEGACY_PATH');
  assert.equal(existsSync(join(root, newRoot)), false);
  assert.deepEqual(read(root, `${oldRoot}/configuracao/ESTADO.md`), config);
  assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), manifest);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
  assert.equal(git(root, 'status', '--porcelain=v1', '-z'), status);
});

test("a longer name that starts with the legacy folder name does not block migration", t => {
  const f = fixture(t), { root } = f;
  const config = Buffer.from('---\ndocumentos:\n  releases: .PBAI4DEVS/ESTADO-extra\n---\n\n# State\n');
  put(root, `${oldRoot}/configuracao/ESTADO.md`, config);
  assert.equal(cli(root, ['update']).ok, true);
  assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), config);
  assert.equal(existsSync(join(root, oldRoot)), false);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("a legacy reference in upper or mixed case blocks migration without changes", t => {
  const f = fixture(t), { root } = f;
  const manifest = read(root, `${oldRoot}/agentdevkit.json`);
  for (const reference of ['.PBAI4DEVS/ESTADO/documents/PRD.md', '.PbAi4DeVs/EsTaDo']) {
    const config = Buffer.from(`---\ndocumentos:\n  prd: ${reference}\n---\n\n# State\n`);
    put(root, `${oldRoot}/configuracao/ESTADO.md`, config);
    const status = git(root, 'status', '--porcelain=v1', '-z');
    const result = cli(root, ['update', '--force'], 1);
    assert.equal(result.ok, false);
    assert.equal(result.error?.code, 'E_LEGACY_PATH');
    assert.equal(existsSync(join(root, newRoot)), false);
    assert.deepEqual(read(root, `${oldRoot}/configuracao/ESTADO.md`), config);
    assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), manifest);
    assert.deepEqual(read(root, '.gitignore'), f.ignore);
    assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
    assert.equal(git(root, 'status', '--porcelain=v1', '-z'), status);
  }
});

test("a legacy reference written with JSON escapes blocks update, dry-run and force", t => {
  const f = fixture(t), { root } = f;
  const manifest = read(root, `${oldRoot}/agentdevkit.json`);
  const references = [String.raw`.pbai4devs/\u0065stado/documents/PRD.md`, String.raw`.pbai4devs\/estado/documents/PRD.md`];
  for (const reference of references) {
    const config = Buffer.from(`---\ndocumentos:\n  prd: "${reference}"\n---\n\n# State\n`);
    put(root, `${oldRoot}/configuracao/ESTADO.md`, config);
    const status = git(root, 'status', '--porcelain=v1', '-z');
    const excludes = read(root, '.git/info/exclude');
    for (const options of [[], ['--dry-run'], ['--force']]) {
      const result = cli(root, ['update', ...options], 1);
      assert.equal(result.ok, false);
      assert.equal(result.error?.code, 'E_LEGACY_PATH');
      assert.equal(existsSync(join(root, newRoot)), false);
      assert.deepEqual(read(root, `${oldRoot}/configuracao/ESTADO.md`), config);
      assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), manifest);
      assert.deepEqual(read(root, '.git/info/exclude'), excludes);
      assert.deepEqual(read(root, '.gitignore'), f.ignore);
      assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
      assert.equal(git(root, 'status', '--porcelain=v1', '-z'), status);
    }
  }
});

test("a longer folder name written with JSON escapes does not block migration", t => {
  const f = fixture(t), { root } = f;
  const reference = String.raw`.pbai4devs\/\u0065stado-extra`;
  const config = Buffer.from(`---\ndocumentos:\n  releases: "${reference}"\n---\n\n# State\n`);
  put(root, `${oldRoot}/configuracao/ESTADO.md`, config);
  assert.equal(cli(root, ['update']).ok, true);
  assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), config);
  assert.equal(existsSync(join(root, oldRoot)), false);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("does not follow a legacy state symlink or change the external destination", t => {
  const f = fixture(t), { root } = f;
  const actual = join(root, 'human-backup');
  renameSync(join(root, oldRoot), actual);
  symlinkSync(actual, join(root, oldRoot), process.platform === 'win32' ? 'junction' : 'dir');
  const before = readFileSync(join(actual, 'agentdevkit.json'));
  const result = cli(root, ['update'], 1);
  assert.equal(result.ok, false);
  assert.deepEqual(readFileSync(join(actual, 'agentdevkit.json')), before);
  assert.equal(existsSync(join(root, newRoot)), false);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("does not follow a symlink inside the legacy state", { skip: process.platform === 'win32' && 'The fixture requires a file symlink; NTFS junctions only represent directories.' }, t => {
  const f = fixture(t), { root } = f;
  const external = join(root, 'external-data.txt');
  const original = Buffer.from('Protected external content.\n');
  writeFileSync(external, original);
  symlinkSync(external, join(root, oldRoot, 'other/link.txt'));
  const before = read(root, `${oldRoot}/agentdevkit.json`);
  assert.equal(cli(root, ['update'], 1).ok, false);
  assert.deepEqual(readFileSync(external), original);
  assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), before);
  assert.equal(existsSync(join(root, newRoot)), false);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

test("a concurrent change to a legacy file invalidates the plan and the file is not replaced", t => {
  const f = fixture(t), { root } = f;
  const before = read(root, `${oldRoot}/agentdevkit.json`);
  const plan = planInstallation({ target: root, mode: 'update' });
  assert.equal(plan.canApply, true, JSON.stringify(plan.conflicts));
  const concurrent = Buffer.from('Preserved concurrent edit.\n');
  put(root, `${oldRoot}/other/my-notes.txt`, concurrent);
  assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED');
  assert.deepEqual(read(root, `${oldRoot}/other/my-notes.txt`), concurrent);
  assert.deepEqual(read(root, `${oldRoot}/agentdevkit.json`), before);
  assert.equal(existsSync(join(root, `${newRoot}/agentdevkit.json`)), false);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
});

function migrationState(root) {
  const snapshot = {};
  function visit(path) {
    const location = join(root, path);
    const entry = fs.lstatSync(location, { bigint: true });
    const { dev, ino, mode, mtimeNs, ctimeNs } = entry;
    snapshot[path] = { dev, ino, mode, mtimeNs, ctimeNs };
    if (entry.isDirectory()) {
      for (const name of fs.readdirSync(location).sort()) visit(`${path}/${name}`);
    } else {
      assert.equal(entry.isFile(), true, path);
      snapshot[path].bytes = readFileSync(location);
    }
  }
  for (const path of [oldRoot, newRoot]) if (existsSync(join(root, path))) visit(path);
  return snapshot;
}

for (const [moment, removeFirst, concurrent] of [
  ['before the first removal', false, false],
  ['after the legacy state is removed', true, false],
  ['after the removal with a human re-creation', true, true],
]) {
  test(`a failure ${moment} keeps the partial migration and the recovery copy`, { timeout: 120000 }, t => {
    const f = fixture(t), { root } = f, oldManifest = `${oldRoot}/agentdevkit.json`;
    const original = migrationState(root);
    const preserved = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'AGENTS.md', 'README.md'];
    const preservedBytes = preserved.map(path => read(root, path));
    // As the CLI does, plan with the language of the project: the managed line follows it.
    const plan = planInstallation({ target: root, mode: 'update', language: 'es' });
    assert.equal(plan.canApply, true, JSON.stringify(plan.conflicts));
    const legacy = plan.changes.find(change => change.action === 'remove'
      && (removeFirst ? change.path === oldManifest : change.path.startsWith(oldRoot + '/')));
    assert.ok(legacy);
    const location = join(root, legacy.path);
    const remove = fs.rmSync, human = Buffer.from('Concurrent human state.\n');
    const failure = Object.assign(new Error('synthetic removal failure'), { code: 'EIO' });
    let atFailure;
    t.mock.method(fs, 'rmSync', (path, ...args) => {
      if (!atFailure && path === location) {
        if (removeFirst) remove(path, ...args);
        if (concurrent) writeFileSync(path, human, { flag: 'wx' });
        atFailure = migrationState(root);
        throw failure;
      }
      return remove(path, ...args);
    });
    syncBuiltinESMExports();
    try { assert.throws(() => applyPlan(plan), error => error === failure && error.code === 'EIO'); }
    finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
    assert.ok(atFailure, 'the error must be injected in the legacy removal');

    assert.deepEqual(migrationState(root), atFailure);
    assert.deepEqual(read(root, `${newRoot}/configuracao/ESTADO.md`), f.config);
    assert.deepEqual(read(root, `${newRoot}/other/my-notes.txt`), f.custom);
    assert.deepEqual(read(root, `${newRoot}/derived.json`), f.derived);
    if (concurrent) assert.deepEqual(readFileSync(location), human);
    else if (removeFirst) assert.equal(existsSync(location), false);
    else {
      for (const path of Object.keys(original)) assert.deepEqual(atFailure[path], original[path], path);
    }
    const pending = inspectProjectRecovery(root);
    assert.equal(pending.status, 'pending');
    assert.equal(failure.recovery.id, pending.id);
    const diagnostics = collectErrorDiagnostics(failure);
    assert.equal(diagnostics.possiblePartial, true);
    assert.ok(diagnostics.preservedPaths.includes(legacy.path));
    assert.ok(diagnostics.preservedPaths.includes(pending.backup));
    verifyRecoveryBackup(pending.backup, pending.backupManifest);
    const backup = JSON.parse(read(pending.backup, 'manifest.json'));
    for (const [path, { bytes, mode }] of Object.entries(original)) {
      if (bytes === undefined) continue;
      const entry = backup.entries.find(candidate => candidate.path === path);
      assert.equal(entry?.action, 'remove', path);
      assert.equal(entry.mode, Number(mode & 0o777n), path);
      assert.deepEqual(read(pending.backup, `blobs/${entry.blob}`), bytes, path);
    }

    assert.throws(() => applyPlan(plan), { code: 'E_RECOVERY_PENDING' });
    assert.deepEqual(migrationState(root), atFailure);
    const resolved = cli(root, ['recovery', 'resolve', String(pending.generation), pending.id]);
    assert.equal(resolved.recovery.terminal, 'resolved');
    assert.deepEqual(migrationState(root), atFailure);
    assert.deepEqual(preserved.map(path => read(root, path)), preservedBytes);
    assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
    verifyRecoveryBackup(pending.backup, pending.backupManifest);
  });
}


test("a concurrent change in the migrated copy prevents removal of the source", t => {
  const f = fixture(t), { root } = f;
  const oldPath = `${oldRoot}/configuracao/ESTADO.md`;
  const newPath = join(root, `${newRoot}/configuracao/ESTADO.md`);
  const plan = planInstallation({ target: root, mode: 'update' });
  assert.ok(plan.changes.some(change => change.path === oldPath && change.stagedMigrationTarget));
  const originalRead = fs.readFileSync;
  const concurrent = Buffer.from('Concurrent edit at the destination.\n');
  let injected = false;
  fs.readFileSync = function(path, ...args) {
    if (!injected && String(path) === newPath && existsSync(newPath)) {
      injected = true;
      writeFileSync(newPath, concurrent);
    }
    return originalRead.call(this, path, ...args);
  };
  syncBuiltinESMExports();
  try {
    assert.throws(() => applyPlan(plan), error => error.code === 'E_CHANGED');
  } finally {
    fs.readFileSync = originalRead;
    syncBuiltinESMExports();
  }
  assert.equal(injected, true);
  assert.deepEqual(read(root, oldPath), f.config);
  assert.deepEqual(readFileSync(newPath), concurrent);
  assert.equal(git(root, 'ls-files', '--stage', '-z'), f.index);
  assert.deepEqual(read(root, '.gitignore'), f.ignore);
});
