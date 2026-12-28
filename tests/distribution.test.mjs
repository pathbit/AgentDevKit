import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { findNpmCli, npmPackEntries } from '../.pbai4devs/scripts/lib/npm.mjs';
import { localLinkTargets } from '../.pbai4devs/scripts/check-resources/SCRIPT.mjs';
import { renderNpmReadme, renderPackageDocs } from '../scripts/release/assets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const write = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const npm = findNpmCli();

function snapshot(folder) {
  const entries = {};
  function visit(path, relative = '') {
    for (const name of readdirSync(path).sort()) {
      if (['.git', '.agent-tests'].includes(name)) continue;
      const file = join(path, name); const label = relative ? `${relative}/${name}` : name;
      const info = lstatSync(file);
      if (info.isDirectory()) visit(file, label);
      else if (info.isSymbolicLink()) entries[label] = 'symlink';
      else entries[label] = digest(file);
    }
  }
  if (existsSync(folder)) visit(folder);
  return entries;
}

test("real package installs, preserves projects and offers next steps", { timeout: 600000 }, async t => {
  assert.ok(npm, 'Node 24+ with npm is required to test the distribution.');
  const artifacts = join(root, '.agent-tests'); mkdirSync(artifacts, { recursive: true });
  const work = mkdtempSync(join(artifacts, 'distribution with spaces é-'));
  assert.equal(spawnSync('git', ['init', '--quiet', work]).status, 0);
  let verifyArtifact;
  t.after(() => { try { verifyArtifact?.(); } finally { rmSync(work, { recursive: true, force: true }); } });
  const stage = join(work, 'package'); mkdirSync(stage);
  const packageJson = json(join(root, 'package.json'));
  const sourceFiles = [...packageJson.files, 'package.json', 'LICENSE'];
  for (const relative of sourceFiles) {
    const source = join(root, relative);
    if (!existsSync(source)) continue;
    cpSync(source, join(stage, relative), { recursive: true, filter(file) {
      const parts = file.slice(root.length + 1).split(sep);
      if (parts.some(part => ['.git', '.agent-tests', '.local', '.cache', 'node_modules', 'tmp', 'temp'].includes(part))) return false;
      assert.equal(lstatSync(file).isSymbolicLink(), false, `Symbolic source: ${file}`);
      return true;
    } });
  }
  const localOnly = ['.pbai4devs/tools/agent-browser/.local/secret.json', '.pbai4devs/tools/.cache/download.bin', '.pbai4devs/external-skills/.local/private/SKILL.md', '.pbai4devs/scripts/example/.playwright-mcp/log.json', '.pbai4devs/scripts/example/sessions/state.json', '.pbai4devs/scripts/example/auth.json', '.agent-tests/output.json', 'tmp/output.txt', 'tests/private.test.mjs', 'scripts/release/private.mjs', 'examples/.claude/skills/private/SKILL.md'];
  for (const relative of localOnly) write(join(stage, relative), 'LOCAL_ONLY_DO_NOT_DISTRIBUTE');
  // As the release build does: the package has no docs/, so its root documents point at GitHub.
  const published = 'https://github.com/pathbit/AgentDevKit/blob/main/';
  write(join(stage, 'README.md'), renderNpmReadme(readFileSync(join(stage, 'README.md'), 'utf8'), published));
  renderPackageDocs(stage, published);
  const environment = { ...process.env, PATH: `${dirname(process.execPath)}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH || ''}`, npm_config_cache: join(work, 'npm-cache'), npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false', npm_config_ignore_scripts: 'true' };
  const runNpm = (args, cwd = stage) => {
    const result = spawnSync(process.execPath, [npm, ...args], { cwd, env: environment, encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr || result.stdout);
    return result.stdout;
  };
  const packed = npmPackEntries(runNpm(['pack', '--json', '--ignore-scripts', '--pack-destination', work]))[0];
  const selected = process.env.AGENTDEVKIT_TARBALL;
  if (selected) assert.ok(isAbsolute(selected) && selected.endsWith('.tgz'), 'AGENTDEVKIT_TARBALL requires an absolute .tgz path.');
  const tarball = selected || join(work, packed.filename);
  assert.ok(lstatSync(tarball).isFile() && !lstatSync(tarball).isSymbolicLink(), 'The tarball must be a regular file.');
  const artifactHash = digest(tarball);
  const outcomes = [];
  const subtest = (name, action) => t.test(name, async context => {
    try { outcomes.push({ name, status: await action(context) === 'skipped' ? 'skipped' : 'passed' }); }
    catch (error) { outcomes.push({ name, status: 'failed', error: error.message }); throw error; }
  });
  verifyArtifact = () => {
    const afterHash = digest(tarball);
    const unchanged = afterHash === artifactHash;
    if (selected) write(join(root, '.agent-tests/release-artifact-verification.json'), JSON.stringify({
      artifact: tarball, sha256: artifactHash, sha256After: afterHash, unchanged,
      status: unchanged && outcomes.length === 6 && outcomes.every(item => item.status !== 'failed') ? 'passed' : 'failed',
      scenarios: outcomes,
    }, null, 2) + '\n');
    assert.ok(unchanged, 'The selected artifact changed during verification.');
  };
  assert.ok(packed.files.some(file => file.path === 'bin/agentdevkit.mjs'));
  assert.ok(packed.files.some(file => file.path === 'src/cli.mjs'));
  assert.ok(packed.files.some(file => file.path === 'LICENSE'));
  assert.ok(packed.files.some(file => file.path === '.pbai4devs/skills/project/next-steps/SKILL.md'));
  assert.ok(!packed.files.some(file => file.path.endsWith('/recovery-capture.mjs')), 'The experimental capture must not be distributed.');
  for (const file of packed.files) {
    assert.doesNotMatch(file.path, /(?:^|\/)(?:\.local|\.cache|node_modules|\.agent-tests|tmp|temp)(?:\/|$)/, file.path);
    assert.ok(!file.path.startsWith('.pbai4devs/adapters/'), file.path);
    assert.doesNotMatch(file.path, /^(?:tests|examples|scripts\/release)\//, file.path);
    assert.ok(!localOnly.includes(file.path), file.path);
  }
  const installed = join(work, 'installed');
  runNpm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', installed, tarball], work);
  const packageRoot = join(installed, 'node_modules', ...packageJson.name.split('/'));
  const bin = join(packageRoot, 'bin/agentdevkit.mjs');
  assert.ok(existsSync(bin));
  const canonicalLicense = readFileSync(join(packageRoot, 'LICENSE'));
  assert.deepEqual(canonicalLicense, readFileSync(join(root, 'LICENSE')));
  for (const entry of readdirSync(packageRoot, { recursive: true })) {
    const file = entry.split(sep).join('/');
    assert.doesNotMatch(file, /(?:^|\/)(?:\.local|\.cache|node_modules|\.agent-tests|tmp|temp)(?:\/|$)/, file);
    assert.ok(!file.startsWith('.pbai4devs/adapters/'), file);
    assert.ok(!localOnly.includes(file), file);
    if (!file.endsWith('.md')) continue;
    const source = join(packageRoot, entry);
    for (const target of localLinkTargets(readFileSync(source, 'utf8'))) {
      const destination = resolve(dirname(source), target);
      const child = relative(packageRoot, destination);
      assert.ok(!isAbsolute(child) && child !== '..' && !child.startsWith(`..${sep}`), `${file} -> ${target}`);
      assert.ok(existsSync(destination), `Link missing from the package: ${file} -> ${target}`);
    }
  }
  const cli = (args, expected = 0, executable = bin) => {
    const result = spawnSync(process.execPath, [executable, ...args, '--json'], { cwd: work, env: environment, encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
    assert.ifError(result.error); assert.equal(result.status, expected, result.stderr || result.stdout);
    const value = JSON.parse(result.stdout);
    assert.ok(Array.isArray(value.next), 'Every JSON output must list next steps.');
    return value;
  };

  await subtest('offline npx runs the tarball without a global installation', () => {
    const npx = join(dirname(npm), 'npx-cli.js');
    assert.ok(existsSync(npx));
    const result = spawnSync(process.execPath, [npx, '--offline', '--yes', '--ignore-scripts', '--package', tarball, 'agentdevkit', '--version'], { cwd: work, env: environment, encoding: 'utf8', timeout: 120000 });
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
    const output = result.stdout;
    assert.match(output, new RegExp(packageJson.version.replaceAll('.', '\\.')));
  });

  await subtest('empty init, dry run, language, and repetition behave for real', () => {
    const preview = join(work, 'preview only é');
    cli(['init', '--target', preview, '--dry-run', '--yes']);
    assert.equal(existsSync(preview), false);
    const target = join(work, 'empty project');
    const first = cli(['init', '--target', target, '--yes', '--lang', 'en']);
    assert.equal(first.language, 'en'); assert.equal(first.ok, true);
    assert.equal(json(join(target, '.pbai4devs/state/agentdevkit.json')).language, 'en');
    assert.ok(existsSync(join(target, '.pbai4devs/skills/project/next-steps/SKILL.md')));
    assert.equal(existsSync(join(target, '.pbai4devs/scripts/lib/recovery-capture.mjs')), false);
    assert.deepEqual(readFileSync(join(target, '.pbai4devs/LICENSE')), canonicalLicense);
    assert.equal(json(join(target, '.pbai4devs/state/agentdevkit.json')).files['.pbai4devs/LICENSE'], digest(join(target, '.pbai4devs/LICENSE')));
    assert.equal(existsSync(join(target, 'docs')), false);
    for (const folder of ['src', 'bin', 'tests', 'scripts', 'examples']) assert.equal(existsSync(join(target, folder)), false, folder);
    for (const relative of localOnly) assert.equal(existsSync(join(target, relative)), false, relative);
    const before = snapshot(target);
    cli(['init', '--target', target, '--yes']); cli(['update', '--target', target, '--yes']);
    assert.deepEqual(snapshot(target), before);
    assert.equal(cli(['doctor', '--target', target]).language, 'en');
    assert.equal(cli(['next', '--target', target]).language, 'en');
    cli(['lang', 'es', '--target', target]);
    assert.equal(cli(['next', '--target', target]).language, 'es');
  });

  await subtest('installed infrastructure tests work without the CLI in the project', () => {
    const target = join(work, 'project with suites é');
    cpSync(join(work, 'empty project'), target, { recursive: true });
    assert.equal(existsSync(join(target, 'bin/agentdevkit.mjs')), false);
    assert.equal(existsSync(join(target, 'src/next.mjs')), false);
    // The package does not ship the kit's test suites: the checkout's suites run against the installed scripts.
    const scripts = join(target, '.pbai4devs/scripts');
    assert.deepEqual(readdirSync(scripts).filter(name => existsSync(join(scripts, name, 'tests'))), []);
    for (const name of ['prepare-tools', 'sync-agents', 'inspect-project', 'test-maturity']) {
      cpSync(join(root, '.pbai4devs/scripts', name, 'tests'), join(scripts, name, 'tests'), { recursive: true });
    }
    const testEnvironment = { ...environment };
    for (const key of Object.keys(testEnvironment)) {
      if (['NODE_TEST_CONTEXT', 'NODE_OPTIONS'].includes(key.toUpperCase())) delete testEnvironment[key];
    }
    for (const path of [
      '.pbai4devs/scripts/prepare-tools/tests/bootstrap.test.mjs',
      '.pbai4devs/scripts/sync-agents/tests/CATALOG_OWNERSHIP.mjs',
      '.pbai4devs/scripts/inspect-project/tests/TEST.mjs',
      '.pbai4devs/scripts/test-maturity/tests/TEST.mjs',
    ]) {
      assert.ok(existsSync(join(target, path)), `Missing suite: ${path}`);
      const symlinkFixture = 'symbolic entry files are kept and reported without following their targets';
      const fixtureNames = path.includes('/test-maturity/') ? [
        symlinkFixture,
        'the example ignores local artifacts without changing the source .gitignore',
      ] : [];
      const filters = fixtureNames.length ? [`--test-name-pattern=^(?:${fixtureNames.join('|')})$`] : [];
      const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...filters, join(target, path)], {
        cwd: target, env: testEnvironment, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024,
      });
      assert.ifError(result.error);
      assert.equal(result.status, 0, `${path}: ${result.stderr || result.stdout}`);
      assert.match(result.stdout, /^# tests [1-9][0-9]*\s*$/m, `${path}: no test ran`);
      assert.match(result.stdout, /^# pass [1-9][0-9]*\s*$/m, `${path}: no test passed`);
      assert.match(result.stdout, /^# fail 0\s*$/m, `${path}: missing failure summary`);
      const output = result.stdout.split(/\r?\n/);
      for (const [index, name] of fixtureNames.entries()) {
        const passed = `ok ${index + 1} - ${name}`;
        const skipWithoutSymlinks = process.platform === 'win32' && name === symlinkFixture
          && output.includes(`${passed} # SKIP No permission to create links.`);
        assert.ok(output.includes(passed) || skipWithoutSymlinks, `${path}: missing evidence for ${name}\n${result.stdout}`);
      }
    }
  });

  await subtest('an existing project keeps its own code, instructions, and settings', () => {
    const target = join(work, 'existing project');
    const sentinels = ['src/app.mjs', 'tests/app.test.mjs', 'bin/custom.mjs', 'README.md', 'LICENSE', '.vscode/settings.json', '.github/workflows/ci.yml', '.claude/skills/custom/SKILL.md', '.env', '.pbai4devs/tools/agent-browser/.local/state.json', '.pbai4devs/tools/.cache/keep.bin'];
    for (const relative of sentinels) write(join(target, relative), `USER_OWNED:${relative}\n`);
    write(join(target, '.vscode/settings.json'), '{"editor.wordWrap":"on"}\n');
    write(join(target, '.github/workflows/ci.yml'), 'name: My CI\non: push\njobs: {}\n');
    write(join(target, '.claude/skills/custom/SKILL.md'), '---\nname: custom\ndescription: User skill.\n---\n\n# Custom\n\nOWN_INSTRUCTION\n');
    write(join(target, 'AGENTS.md'), '---\ndescription: Existing project.\n---\n\n# Existing project\n\nUSER_INSTRUCTION\n');
    write(join(target, '.gitignore'), '# Own ignore entry\nmy-local-folder/\n');
    // A pointer as earlier releases generated it: its Portuguese names and words stay.
    const legacy = '.codex/skills/configurar-projeto';
    write(join(target, legacy, 'SKILL.md'), '---\nname: configurar-projeto\ndescription: Ponte antiga.\n---\n\n# Configurar projeto\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/skills/projeto/configurar-projeto/SKILL.md).\n');
    const legacyBytes = readFileSync(join(target, legacy, 'SKILL.md'));
    const ownEmpty = join(target, '.codex/skills/user-empty'); mkdirSync(ownEmpty, { recursive: true });
    const before = Object.fromEntries(sentinels.map(relative => [relative, digest(join(target, relative))]));
    const result = cli(['init', '--target', target, '--yes']);
    // Its .pbai4devs folder holds only local tool files, so this is not an installation yet: English.
    assert.equal(result.language, 'en');
    cli(['update', '--target', target, '--yes']);
    assert.deepEqual(readFileSync(join(target, '.pbai4devs/LICENSE')), canonicalLicense);
    assert.deepEqual(readFileSync(join(target, legacy, 'SKILL.md')), legacyBytes, 'A marker without proof of ownership does not allow deleting the file.');
    assert.ok(existsSync(ownEmpty), 'The user-owned empty folder must remain.');
    for (const relative of sentinels) assert.equal(digest(join(target, relative)), before[relative], relative);
    assert.match(readFileSync(join(target, 'AGENTS.md'), 'utf8'), /USER_INSTRUCTION/);
    assert.match(readFileSync(join(target, '.gitignore'), 'utf8'), /my-local-folder\//);

    const managed = '.pbai4devs/rules/quality/RULE.md';
    const tampered = readFileSync(join(target, managed), 'utf8') + '\nUSER_EDIT_MANAGED\n';
    write(join(target, managed), tampered);
    const preserved = cli(['update', '--target', target, '--yes']);
    assert.ok(preserved.preserved.some(item => item.path === managed));
    assert.equal(readFileSync(join(target, managed), 'utf8'), tampered);
    cli(['update', '--target', target, '--yes', '--force']);
    assert.deepEqual(readFileSync(join(target, legacy, 'SKILL.md')), legacyBytes);
    assert.ok(existsSync(ownEmpty), '--force must not remove user-owned empty folders.');
    assert.equal(readFileSync(join(target, managed), 'utf8'), tampered);
    assert.equal(digest(join(target, '.claude/skills/custom/SKILL.md')), before['.claude/skills/custom/SKILL.md']);
    assert.deepEqual(cli(['update', '--target', target, '--dry-run']).plan, []);
  });

  await subtest('a new version updates the source without replacing the user skill', () => {
    const target = join(work, 'project to update');
    cli(['init', '--target', target, '--yes']);
    write(join(target, '.claude/skills/custom/SKILL.md'), '---\nname: custom\ndescription: User skill.\n---\n\n# Custom\n');
    const customHash = digest(join(target, '.claude/skills/custom/SKILL.md'));
    const nextVersion = packageJson.version.split('.').map((part, index) => Number(part) + (index === 2 ? 1 : 0)).join('.');
    const nextPackage = { ...json(join(stage, 'package.json')), version: nextVersion };
    write(join(stage, 'package.json'), JSON.stringify(nextPackage));
    const nextSource = readFileSync(join(stage, '.pbai4devs/README.md'), 'utf8') + '\nNew fixture version.\n';
    write(join(stage, '.pbai4devs/README.md'), nextSource);
    const nextLicense = Buffer.concat([canonicalLicense, Buffer.from('\nAdditional notice in the new release fixture.\n')]);
    write(join(stage, 'LICENSE'), nextLicense);
    const upgrade = npmPackEntries(runNpm(['pack', '--json', '--ignore-scripts', '--pack-destination', work]))[0];
    const upgradeRoot = join(work, 'upgrade-installed');
    runNpm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', upgradeRoot, join(work, upgrade.filename)], work);
    const upgradeBin = join(upgradeRoot, 'node_modules', ...packageJson.name.split('/'), 'bin/agentdevkit.mjs');
    const result = cli(['update', '--target', target, '--yes'], 0, upgradeBin);
    assert.equal(result.version, nextVersion);
    assert.equal(readFileSync(join(target, '.pbai4devs/README.md'), 'utf8'), nextSource);
    assert.equal(digest(join(target, '.claude/skills/custom/SKILL.md')), customHash);
    assert.deepEqual(readFileSync(join(target, '.pbai4devs/LICENSE')), nextLicense);
  });

  await subtest('a symbolic target does not redirect the installation', context => {
    const outside = join(work, 'do not change é'); mkdirSync(outside);
    write(join(outside, 'keep.txt'), 'preserved');
    const link = join(work, 'target-link');
    try { symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir'); }
    catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) { context.skip('No permission to create a symlink.'); return 'skipped'; } throw error; }
    cli(['init', '--target', link, '--yes'], 1);
    assert.deepEqual(readdirSync(outside), ['keep.txt']);
  });
});
