#!/usr/bin/env node
// Opt-in upgrade proof against independently installed AgentDevKit artifacts.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findNpmCli, npmPackEntries } from '../.pbai4devs/scripts/lib/npm.mjs';
import { stripManagedContent } from '../.pbai4devs/scripts/lib/managed-content.mjs';
import { legacyNames } from '../.pbai4devs/scripts/lib/legacy-names.mjs';
import {
  checkSyncIssues, environment, fileSnapshot, gitSnapshot, hash, json, outputDirectory, parseCliResult,
  prepareOutput, put, recorder, registry, repositoryRoot, stateJson, workspace,
} from './oss-compatibility.mjs';

const packageName = '@pathbit/agentdevkit';
// An upgrade from the earlier names replaces hundreds of files, each checked and backed up on macOS.
const limits = { timeout: 900000 };
const cliPath = 'bin/agentdevkit.mjs';
const statePath = '.pbai4devs/state/agentdevkit.json';
const excludePath = '.git/info/exclude';
const stagedCrlfPath = '.agents/skills/git/git-status/SKILL.md';
const published021 = '3fda1ea8dd5361d84f3684b96b31573dd320db1ca87bab267370bba31e51132d';
const published021ExcludeBody = 'a36d313b9e7f65316a5bad6dcf4ef97c98eecced86a377dcb062b0462075ca31';
const published021ClaudeRules = ['ambiente-local', 'documentacao', 'estrutura', 'execucao-local', 'git', 'proximos-passos', 'qualidade', 'seguranca'];
const versionPattern = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const help = [
  'Usage: node tests/upgrade-packages.mjs [--from-version x.y.z] [--from-tarball file.tgz]',
  '                                       [--to-tarball file.tgz] [--output tmp/new-run]',
  'Give the source version on the public npm registry or a local tarball. With both, the local',
  'source must match the npm integrity. Without --to-tarball, the local checkout is packed.',
].join('\n');

function parse(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    assert.ok(['--from-version', '--from-tarball', '--to-tarball', '--output'].includes(arg), 'Unknown option. Use --help.');
    const name = arg.slice(2), value = args[++i];
    assert.ok(value && !value.startsWith('--') && !Object.hasOwn(options, name), 'Repeated option or missing value.');
    options[name] = name.endsWith('-tarball') ? resolve(value) : value;
  }
  assert.ok(options['from-version'] || options['from-tarball'], 'Give --from-version or --from-tarball.');
  if (options['from-version']) assert.match(options['from-version'], versionPattern, 'Give an exact, stable version.');
  return options;
}

const scenarios = [
  { id: 'claude', client: 'claude', humanRule: true, staged: true },
  { id: 'codex-with-claude-rule', client: 'codex', humanRule: true, staged: true },
  { id: 'codex-without-claude-rule', client: 'codex', staged: true },
  { id: 'codex-untracked', client: 'codex', staged: false },
  { id: 'codex-staged-crlf', client: 'codex', staged: true, crlf: true },
  ...['copilot', 'antigravity', 'opencode', 'cursor'].map(client => ({ id: client, client, staged: true })),
];

const entrypoints = {
  'AGENTS.md': '# Team instructions\n\nKeep this guidance — café.\n',
  'CLAUDE.md': '# Claude guidance\n\nTeam rule.\n',
  'GEMINI.md': '# Gemini guidance\n\nTeam rule.\n',
};
const nativeHuman = {
  '.claude/settings.json': '{"project":"team configuration — café"}\n',
  '.claude/skills/team/SKILL.md': '---\nname: team\ndescription: Team skill.\n---\n\n# Team\n',
  '.gemini/commands/team.toml': 'description = "Team command"\nprompt = "Review the team decisions"\n',
  '.github/instructions/team.instructions.md': '---\napplyTo: "**/*.mjs"\n---\n\n# Team rule\n',
  '.opencode/agents/team.md': '---\ndescription: Team agent.\n---\n\n# Team\n',
  '.cursor/rules/team.mdc': '---\ndescription: Team rule.\n---\n\n# Team\n',
};

function artifactDigest(path) {
  const info = lstatSync(path);
  assert.ok(info.isFile() && !info.isSymbolicLink(), 'The tarball must be a regular file.');
  const bytes = readFileSync(path);
  return {
    bytes, size: bytes.length, sha256: hash(bytes),
    integrity: 'sha512-' + createHash('sha512').update(bytes).digest('base64'),
  };
}

function packedFile(stdout, directory) {
  const result = npmPackEntries(stdout);
  assert.ok(result.length === 1, 'npm pack must create a single tarball.');
  const packed = result[0];
  assert.equal(packed.name, packageName, 'Unexpected name from npm pack.');
  assert.match(packed.version, versionPattern);
  assert.equal(packed.filename, basename(packed.filename), 'Invalid name from npm pack.');
  assert.match(packed.filename, /^[a-z0-9][a-z0-9.-]+\.tgz$/i, 'Invalid name from npm pack.');
  const path = join(directory, packed.filename), actual = artifactDigest(path);
  assert.equal(actual.integrity, packed.integrity, 'The tarball differs from the integrity npm pack returned.');
  assert.equal(actual.size, packed.size, 'The tarball differs from the size npm pack returned.');
  return { path, version: packed.version };
}

function installArtifact({ work, run, npm, fromVersion, expectedVersion, input, label }) {
  const directory = join(work, label);
  mkdirSync(directory);
  const metadataCwd = join(work, 'npm-work');
  const npmRun = (step, args, cwd = metadataCwd) => run(step + '-' + label, process.execPath, [npm, ...args], cwd);
  let published, generated, provenance;
  if (fromVersion) {
    const specification = packageName + '@' + fromVersion;
    const metadata = JSON.parse(npmRun('npm-view', ['view', specification, 'name', 'version', 'dist.tarball', 'dist.integrity',
      '--json', '--offline=false', '--prefer-online', '--registry', registry]));
    // npm 12 wraps a single matching version in an array.
    published = Array.isArray(metadata) && metadata.length === 1 ? metadata[0] : metadata;
    assert.equal(published.name, packageName);
    assert.equal(published.version, fromVersion);
    assert.match(published['dist.integrity'], /^sha512-[A-Za-z0-9+/]{86}==$/, 'Missing or invalid public SHA-512 integrity.');
    const publishedUrl = new URL(published['dist.tarball']);
    assert.ok(publishedUrl.origin === registry && !publishedUrl.username && !publishedUrl.password
      && !publishedUrl.search && !publishedUrl.hash, 'The published tarball does not come from the public npm registry.');
    if (!input) {
      // The registry specification, not the tarball URL: npm 12 refuses URLs. The integrity is checked below.
      generated = packedFile(npmRun('npm-pack', ['pack', specification, '--json', '--ignore-scripts',
        '--offline=false', '--prefer-online', '--registry', registry, '--pack-destination', directory]), directory);
      input = generated.path;
    }
    expectedVersion = fromVersion;
    if (generated) assert.equal(generated.version, expectedVersion, 'The npm pack version differs from the published version.');
    provenance = { kind: 'public-npm', registry, tarballUrl: publishedUrl.href, expectedIntegrity: published['dist.integrity'] };
  } else if (input) {
    provenance = { kind: 'local-tarball' };
  } else {
    const revision = run('source-head', 'git', ['rev-parse', 'HEAD'], repositoryRoot).trim();
    const status = run('source-status', 'git', ['status', '--porcelain=v1', '--untracked-files=all'], repositoryRoot);
    generated = packedFile(npmRun('npm-pack', ['pack', '--offline', '--json', '--ignore-scripts', '--pack-destination', directory],
      repositoryRoot), directory);
    input = generated.path;
    assert.equal(generated.version, expectedVersion, 'The npm pack version differs from the local checkout.');
    provenance = { kind: 'packed-checkout', sourceCommit: revision, cleanCheckoutAtPack: status === '' };
  }
  const actual = artifactDigest(input);
  if (published) assert.equal(actual.integrity, published['dist.integrity'], 'The source tarball differs from the published integrity.');
  const staged = join(directory, 'input.tgz');
  writeFileSync(staged, actual.bytes, { flag: 'wx', mode: 0o600 });
  const prefix = join(directory, 'node-install');
  npmRun('npm-install', ['install', '--offline', '--ignore-scripts', '--no-save', '--no-package-lock',
    '--no-audit', '--no-fund', '--prefix', prefix, staged]);
  const installed = realpathSync(join(prefix, 'node_modules', ...packageName.split('/')));
  assert.equal(installed, join(realpathSync(prefix), 'node_modules', ...packageName.split('/')), 'npm must install the package in the proof prefix.');
  const manifest = json(join(installed, 'package.json')), bin = join(installed, cliPath);
  assert.equal(manifest.name, packageName, 'The installed package is not AgentDevKit.');
  assert.match(manifest.version, versionPattern);
  assert.equal(manifest.bin?.agentdevkit, cliPath, 'Unexpected entry point in the package.');
  assert.equal(fileSnapshot(installed, cliPath).kind, 'file', 'The installed CLI must be a regular file.');
  if (expectedVersion) {
    assert.equal(manifest.version, expectedVersion, label === 'to'
      ? 'The destination tarball version differs from the checkout package.json.'
      : 'The installed version differs from the published version.');
  }
  const { bytes, ...digests } = actual;
  const evidence = { ...provenance, source: input, staged, version: manifest.version, ...digests };
  return { bin, evidence };
}

function compareVersions(left, right) {
  const a = left.split('.').map(BigInt), b = right.split('.').map(BigInt);
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}

function snapshotGit(root, git) {
  const raw = Object.fromEntries(['.git/HEAD', '.git/packed-refs', '.git/index', '.git/config', '.git/info/exclude', '.gitignore']
    .map(path => [path, fileSnapshot(root, path)]));
  const trees = {};
  const visit = path => {
    const item = fileSnapshot(root, path);
    trees[path] = item;
    if (item.kind === 'directory') for (const name of readdirSync(join(root, path)).sort()) visit(path + '/' + name);
  };
  visit('.git/refs'); visit('.git/logs');
  const snapshot = gitSnapshot(root, git);
  for (const [path, item] of Object.entries(raw)) assert.deepEqual(fileSnapshot(root, path), item, 'A Git query changed ' + path);
  for (const [path, item] of Object.entries(trees)) assert.deepEqual(fileSnapshot(root, path), item, 'A Git query changed ' + path);
  return { ...snapshot, raw, trees };
}

function assertGitExceptExclude(actual, expected) {
  assert.deepEqual({
    ...actual, exclude: expected.exclude,
    raw: { ...actual.raw, [excludePath]: { ...actual.raw[excludePath], sha256: expected.raw[excludePath].sha256 } },
  }, expected, 'Keep all of Git except the authorized bytes of info/exclude.');
}

function published021Exclude(root, original, installed) {
  assert.deepEqual(installed.subarray(0, original.length), original, 'Version 0.0.21 changed human rules.');
  const tail = installed.subarray(original.length), text = tail.toString('utf8');
  assert.deepEqual(Buffer.from(text), tail, 'The legacy block is not UTF-8.');
  const match = /^# BEGIN AGENTDEVKIT LOCAL ([0-9a-f]{16})\n([\s\S]+)# END AGENTDEVKIT LOCAL \1\n$/.exec(text);
  assert.ok(match && match[0] === text && match[1] === hash(realpathSync.native(root)).slice(0, 16),
    'Version 0.0.21 must add a single authentic block for this root.');
  assert.equal(hash(match[2]), published021ExcludeBody, 'The ignore body differs from the one seen with npm 0.0.21 for these human entry points.');
  const rules = match[2].split('\n').filter(line => line && !line.startsWith('#'));
  const last = rules.filter((rule, index) => rules.lastIndexOf(rule) === index);
  return { expected: Buffer.concat([original, Buffer.from(last.join('\n') + '\n')]), removedDuplicates: rules.length - last.length };
}

function verifyPublished021Claude(root, initialState, updatedState, initial, update) {
  const rules = '.claude/rules/';
  const expected = [];
  for (const name of published021ClaudeRules) {
    const current = legacyNames.rules[name] ?? name;
    const earlier = rules + name + '/RULE.md', path = rules + current + '/RULE.md';
    const sourcePath = '.pbai4devs/rules/' + current + '/RULE.md';
    assert.equal(initial[earlier].kind, 'file');
    assert.equal(initial[earlier].sha256, initialState.files[earlier], 'Source pointer without proven ownership: ' + earlier);
    const source = readFileSync(join(root, sourcePath), 'utf8');
    // A renamed rule leaves its earlier pointer behind; Git also leaves native discovery.
    assert.deepEqual(fileSnapshot(root, earlier), { kind: 'missing' }, 'The earlier Claude pointer is still there: ' + earlier);
    assert.equal(updatedState.files[earlier], undefined);
    expected.push({ path: earlier, action: 'remove', conflict: false });
    if (name === 'git') {
      assert.match(source, /^trigger: model_decision$/m);
      continue;
    }
    assert.match(source, /^trigger: always_on$/m);
    const description = source.match(/^description: (.+)$/m)?.[1], title = source.match(/^# (.+)$/m)?.[1];
    assert.ok(description?.trim() && title?.trim());
    const generated = `---\ndescription: ${JSON.stringify(description)}\n---\n\n# ${title}\n\n<!-- generated: sync-agents -->\n`
      + `Read and follow [source](../../../${sourcePath}).\n`;
    const file = fileSnapshot(root, path);
    assert.deepEqual(file, { kind: 'file', mode: initial[earlier].mode, sha256: hash(generated) },
      'The updated Claude pointer must match its canonical source: ' + path);
    assert.equal(updatedState.files[path], file.sha256);
    expected.push({ path, action: 'create', conflict: false });
  }
  const byPath = (a, b) => a.path.localeCompare(b.path);
  const actions = update.plan.filter(item => item.path.startsWith(rules));
  assert.deepEqual(actions.slice().sort(byPath), expected.sort(byPath),
    'The Claude plan must replace the seven renamed pointers and retire Git.');
  return actions;
}

export function readRegularEntrypoint(root, path, original) {
  const absolute = join(root, path), current = lstatSync(absolute);
  assert.ok(original.kind === 'file' && current.isFile() && !current.isSymbolicLink(),
    'The pointer must remain a regular file at ' + path);
  assert.equal(current.mode & 0o777, original.mode, 'The pointer mode changed at ' + path);
  return readFileSync(absolute);
}

function runScenario(work, env, scenario, from, to) {
  const root = join(work, 'projects', scenario.id), evidence = join(work, 'results', scenario.id);
  mkdirSync(root, { recursive: true }); mkdirSync(evidence, { recursive: true });
  const { run, commands } = recorder(evidence, env, limits);
  const report = { id: scenario.id, client: scenario.client, status: 'failed', checks: [] };
  const legacy021 = from.evidence.version === '0.0.21' && from.evidence.sha256 === published021;
  const book = (name, value) => put(join(evidence, name + '.json'), JSON.stringify(value, null, 2) + '\n');
  const passed = name => { report.checks.push(name); console.log(scenario.id + ': ' + name + '=passed'); };
  const git = (...args) => {
    if (!scenario.staged && args[0] === 'rev-parse') return run('git-unborn-head', 'git', ['-C', root, 'rev-parse', '--verify', '--quiet', 'HEAD'], root, 1);
    return run('git-' + args[0], 'git', ['-C', root, ...args], root);
  };
  const cli = (artifact, name, args, expected = 0) => {
    const stdout = run(name, process.execPath, [artifact.bin, ...args, '--target', root, '--json'], root, null);
    return parseCliResult(stdout, commands.at(-1).status, { name, expected, version: artifact.evidence.version });
  };
  const retained = scenario.humanRule && scenario.client !== 'claude' ? ['.claude/rules/team.md'] : [];
  const verifySync = (artifact, name, historic = false) => {
    const historicCrlf = historic && scenario.crlf;
    const expected = historic ? Number(Boolean(historicCrlf)) : Number(retained.length > 0);
    const sync = cli(artifact, name, ['sync', '--check'], expected);
    if (historic) {
      assert.deepEqual(sync.conflicts, []);
      const plan = historicCrlf ? [stagedCrlfPath, statePath].map(path => ({ path, action: 'update', conflict: false })) : [];
      assert.deepEqual(sync.plan, plan, 'The earlier CRLF diagnostic must name only the reference and the state file.');
      assert.deepEqual(sync.untrackedPaths, []);
      assert.deepEqual(sync.localIgnore, { status: 'git', edits: [], missing: [], trackedOutputs: [] });
      assert.equal(sync.retainedClaudeRules, undefined);
      assert.equal(sync.error, undefined);
      return { status: expected, contract: 'published-0.0.21', plan, retainedClaudeRulesReported: false };
    }
    checkSyncIssues(sync, null, true);
    assert.deepEqual(sync.plan, [], 'Sync --check reported pending changes.');
    assert.deepEqual(sync.issues ?? [], [], 'Sync --check recorded unexpected problems.');
    assert.equal(sync.error, undefined, 'Sync --check returned an unexpected error.');
    assert.notEqual(sync.localIgnore.status, 'no-git', 'Sync --check must recognize the Git fixture.');
    assert.deepEqual(sync.retainedClaudeRules ?? [], retained, 'Retained Claude rules differ from the fixture.');
    return { status: expected, pending: sync.localIgnore.pending, retainedClaudeRules: retained };
  };
  const write = (path, content) => put(join(root, path), content);
  const capture = paths => Object.fromEntries(paths.map(path => [path, fileSnapshot(root, path)]));
  let stage = 'prepare';
  try {
    git('init', '--quiet', '--template=');
    git('config', 'core.autocrlf', 'false');
    git('remote', 'add', 'origin', 'https://example.invalid/agentdevkit-upgrade.git');
    write('.git/info/exclude', '# Team local exclude\n/team-private/\n');
    const human = {
      '.gitignore': '# Project ignore\nmy-folder/\n',
      'README.md': '# Team project\n',
      'src/app.mjs': 'export const humanWork = true;\n',
      ...nativeHuman,
      ...(scenario.humanRule ? { '.claude/rules/team.md': '---\ndescription: Team rule.\n---\n\n# Team rule\n' } : {}),
    };
    for (const [path, content] of Object.entries({ ...human, ...entrypoints })) write(path, content);
    if (scenario.staged) {
      git('add', '--', 'README.md');
      git('-c', 'user.name=Fixture AgentDevKit', '-c', 'user.email=agentdevkit@example.invalid', 'commit', '-qm', 'Team history');
      git('tag', 'baseline');
      git('pack-refs', '--all');
      git('add', '--', ...Object.keys(human), ...Object.keys(entrypoints));
    }
    const humanPaths = Object.keys(human), entryPaths = Object.keys(entrypoints);
    const humanBeforeInit = capture(humanPaths), entryBeforeInit = capture(entryPaths), beforeInit = snapshotGit(root, git);
    const originalExclude = readFileSync(join(root, excludePath));
    book('before-init', { git: beforeInit, human: humanBeforeInit, entrypoints: entryBeforeInit });

    stage = 'init-origin';
    cli(from, 'init-origin', ['init', '--yes', '--agents', scenario.client]);
    const initialState = stateJson(root, statePath);
    assert.equal(initialState.version, from.evidence.version, 'The earlier installation did not record the source version.');
    assert.deepEqual(initialState.clients, [scenario.client], 'The earlier installation recorded another selection.');
    const afterInit = snapshotGit(root, git);
    book('after-init', { git: afterInit, human: capture(humanPaths), state: initialState });
    let legacyIgnore;
    if (legacy021) {
      assertGitExceptExclude(afterInit, beforeInit);
      legacyIgnore = published021Exclude(root, originalExclude, readFileSync(join(root, excludePath)));
    } else {
      assert.deepEqual(afterInit, beforeInit, 'The source installation changed Git or its ignore rules.');
    }
    assert.deepEqual(capture(humanPaths), humanBeforeInit, 'The source installation changed human files.');
    if (!scenario.staged) assert.ok(!afterInit.index && afterInit.indexSha256 === null, 'The installation must not create an index in the untracked scenario.');
    for (const path of entryPaths) {
      const stripped = stripManagedContent(readRegularEntrypoint(root, path, entryBeforeInit[path]), initialState.blocks?.[path]);
      assert.ok(stripped.startsWith(entrypoints[path]) && /^[\r\n]*$/.test(stripped.slice(entrypoints[path].length)),
        'The installation changed the human content of ' + path);
    }
    const legacyClaude = legacy021 && scenario.client === 'claude' ? capture(
      published021ClaudeRules.map(name => '.claude/rules/' + name + '/RULE.md'),
    ) : null;
    passed('source installation and preservation');

    stage = 'prepare-human-edits';
    let crlfPath;
    if (scenario.crlf) {
      crlfPath = stagedCrlfPath;
      const original = readFileSync(join(root, crlfPath), 'utf8');
      assert.ok(original.includes('\n') && !original.includes('\r'), 'The CRLF proof needs an original LF reference.');
      git('config', 'core.autocrlf', 'true');
      write(crlfPath, original.replaceAll('\n', '\r\n'));
      git('add', '-f', '--', crlfPath);
      assert.equal(git('show', ':' + crlfPath), original, 'The index must hold the LF reference of the fixture.');
    }
    write('src/app.mjs', 'export const humanWork = "edited after init";\n');
    appendFileSync(join(root, '.claude/skills/team/SKILL.md'), '\nTeam change to the skill.\n');
    for (const path of entryPaths) appendFileSync(join(root, path), '\nTeam guidance added after the earlier installation.\n');
    const userFiles = capture([...humanPaths, ...(crlfPath ? [crlfPath] : [])]);
    const humanEntries = Object.fromEntries(entryPaths.map(path =>
      [path, stripManagedContent(readRegularEntrypoint(root, path, entryBeforeInit[path]), initialState.blocks?.[path])]));
    const beforeUpdate = snapshotGit(root, git);
    book('before-update', { git: beforeUpdate, human: userFiles, entrypoints: capture(entryPaths) });
    if (legacy021 || retained.length) {
      stage = 'verify-origin';
      const observed = workspace(root);
      report.originSync = verifySync(from, 'sync-origin', legacy021);
      assert.deepEqual(workspace(root), observed, 'The source sync --check changed the installation.');
      assert.deepEqual(snapshotGit(root, git), beforeUpdate, 'The source sync --check changed Git.');
      passed(legacy021 ? 'diagnostic of the published 0.0.21 source' : 'conservative refusal proven on the source');
    }

    stage = 'update';
    const update = cli(to, 'update', ['update', '--yes']);
    const updatedState = stateJson(root, statePath), afterUpdate = snapshotGit(root, git);
    book('after-update', { git: afterUpdate, human: capture(Object.keys(userFiles)), entrypoints: capture(entryPaths), state: updatedState });
    assert.equal(updatedState.version, to.evidence.version, 'The state did not move to the candidate package version.');
    assert.deepEqual(updatedState.clients, initialState.clients, 'The update changed the selected clients.');
    assert.equal(updatedState.language, initialState.language, 'The update changed the stored language.');
    if (legacyIgnore) {
      assertGitExceptExclude(afterUpdate, beforeUpdate);
      assert.deepEqual(readFileSync(join(root, excludePath)), legacyIgnore.expected);
      const migration = update.localIgnore?.legacyMigration;
      assert.equal(migration?.status, 'applied');
      assert.equal(migration.path, excludePath);
      assert.equal(migration.removedMarkers, 2);
      assert.equal(migration.removedDuplicates, legacyIgnore.removedDuplicates);
      assert.match(migration.backup, /^\.agent-tests\/agentdevkit\/ignore-migrations\/[a-f0-9-]{36}$/);
      const backup = migration.backup + '/exclude';
      const original = beforeUpdate.raw[excludePath];
      const file = fileSnapshot(root, backup);
      assert.equal(file.kind, 'file', 'The exclude backup must be a regular file.');
      assert.equal(file.sha256, original.sha256, 'The backup must hold the bytes from before the migration.');
      if (process.platform !== 'win32') assert.equal(file.mode, original.mode, 'The backup must keep the original mode.');
      report.legacyIgnore = { ...migration, beforeSha256: original.sha256, afterSha256: afterUpdate.exclude };
    } else {
      assert.deepEqual(afterUpdate, beforeUpdate, 'The update changed Git or the local excludes.');
    }
    if (legacyClaude) report.legacyClaude = verifyPublished021Claude(root, initialState, updatedState, legacyClaude, update);
    assert.deepEqual(capture(Object.keys(userFiles)), userFiles, 'The update changed human content or the staged CRLF reference.');
    for (const path of entryPaths) {
      assert.equal(stripManagedContent(readRegularEntrypoint(root, path, entryBeforeInit[path]), updatedState.blocks?.[path]), humanEntries[path],
        'The update changed text outside the managed block in ' + path);
    }
    report.update = { changed: update.changed, preserved: update.preserved ?? [] };
    passed('update and preservation');

    stage = 'verify';
    const observed = workspace(root);
    report.syncCheck = verifySync(to, 'sync-check');
    assert.deepEqual(workspace(root), observed, 'Sync --check changed the installation.');
    assert.deepEqual(snapshotGit(root, git), afterUpdate, 'Sync --check changed Git.');
    passed(retained.length ? 'expected conservative refusal without changes' : 'read-only sync --check');

    stage = 'repeat-update';
    const repeat = cli(to, 'update-repeat', ['update', '--yes']);
    assert.equal(repeat.changed, false, 'A repeated update must be idempotent.');
    assert.deepEqual(workspace(root), observed, 'The repeat changed the installation.');
    assert.deepEqual(snapshotGit(root, git), afterUpdate, 'The repeat changed Git.');
    passed('idempotent repeat');
    report.status = 'passed';
  } catch (error) {
    report.failure = { stage, message: error.message, ...(error.code ? { code: error.code } : {}) };
  }
  report.commands = commands.length;
  book('RESULT', report);
  console.log(scenario.id + '=' + report.status + (report.failure ? ' (' + stage + '): ' + report.failure.message : ''));
  return report;
}

// A hub installed before the English names and then changed by its team: the edits move with the new
// names after a backup, and what the team wrote is never replaced. A versioned project (project.json)
// keeps its mirrors in Git: the earlier ones leave too, except one the team edited, which is reported.
const teamHub = {
  skill: ['.pbai4devs/skills/qualidade/revisar-codigo/SKILL.md', '.pbai4devs/skills/quality/review-code/SKILL.md'],
  agent: ['.pbai4devs/agents/revisor/claude.yaml', '.pbai4devs/agents/reviewer/claude.yaml'],
  command: '.pbai4devs/commands/equipe-revisao/COMMAND.md',
  link: ['../../skills/qualidade/revisar-codigo/SKILL.md', '../../skills/quality/review-code/SKILL.md'],
  earlierMirrors: ['.claude/agents/revisor.md', '.claude/skills/revisar-codigo/SKILL.md', '.claude/rules/ambiente-local/RULE.md',
    '.claude/commands/revisar-entrega.md'],
  currentMirrors: ['.claude/agents/reviewer.md', '.claude/skills/review-code/SKILL.md', '.claude/rules/local-environment/RULE.md',
    '.claude/commands/review-delivery.md', '.claude/commands/equipe-revisao.md'],
};

function runTeamHubScenario(work, env, from, to, { versioned = false } = {}) {
  const id = versioned ? 'claude-versioned-team-hub' : 'claude-team-hub';
  const root = join(work, 'projects', id), evidence = join(work, 'results', id);
  mkdirSync(root, { recursive: true }); mkdirSync(evidence, { recursive: true });
  const { run, commands } = recorder(evidence, env, limits);
  const report = { id, client: 'claude', status: 'failed', checks: [] };
  const passed = name => { report.checks.push(name); console.log(id + ': ' + name + '=passed'); };
  const git = (...args) => run('git-' + args[0], 'git', ['-C', root, ...args], root);
  const commit = message => git('-c', 'user.name=Fixture AgentDevKit', '-c', 'user.email=agentdevkit@example.invalid', 'commit', '-qm', message);
  const cli = (artifact, name, args, expected = 0) => {
    const stdout = run(name, process.execPath, [artifact.bin, ...args, '--target', root, '--json'], root, null);
    return parseCliResult(stdout, commands.at(-1).status, { name, expected, version: artifact.evidence.version });
  };
  const write = (path, content) => put(join(root, path), content);
  const read = path => readFileSync(join(root, path), 'utf8');
  const missing = path => assert.deepEqual(fileSnapshot(root, path), { kind: 'missing' }, 'The earlier path is still there: ' + path);
  let stage = 'prepare';
  try {
    git('init', '--quiet', '--template=');
    git('config', 'core.autocrlf', 'false');
    git('remote', 'add', 'origin', 'https://example.invalid/agentdevkit-upgrade.git');
    const human = {
      'README.md': '# Team project\n',
      'src/app.mjs': 'export const teamWork = true;\n',
      'docs/prd.md': '---\nstatus: aprovado\n---\n\n# PRD\n',
      '.claude/skills/team/SKILL.md': nativeHuman['.claude/skills/team/SKILL.md'],
    };
    for (const [path, content] of Object.entries(human)) write(path, content);
    git('add', '--', ...Object.keys(human));
    commit('Team history');

    stage = 'init-origin';
    cli(from, 'init-origin', ['init', '--yes', '--agents', 'claude']);
    if (versioned) {
      write('.pbai4devs/project.json', JSON.stringify({ schemaVersion: 1, language: stateJson(root, statePath).language, clients: ['claude'] }) + '\n');
      cli(from, 'versioned-origin', ['update', '--yes']);
    }

    stage = 'team-changes';
    write(teamHub.skill[0], read(teamHub.skill[0]) + '\nTeam note: keep this step.\n');
    write(teamHub.agent[0], read(teamHub.agent[0]).replace(/^---\r?\n/, '---\nmodel: sonnet\n'));
    write(teamHub.command, `---\ndescription: Team review.\n---\n\n# Team review\n\nFollow the [review skill](${teamHub.link[0]}).\n`);
    const earlierState = existsSync(join(root, '.pbai4devs/estado')) ? '.pbai4devs/estado' : '.pbai4devs/state';
    const configuration = '---\npreparacao: concluido\nconfiguracao_tecnica: concluido\ndocumentos:\n  prd: docs/prd.md\n---\n\n# Estado\n\nTeam note.\n';
    write(earlierState + '/configuracao/ESTADO.md', configuration);
    cli(from, 'sync-origin', ['sync']);
    git('add', '-A');
    git('add', '-f', '--', '.claude', '.pbai4devs/agents', '.pbai4devs/commands', '.pbai4devs/rules', '.pbai4devs/skills');
    commit('Team commits the hub and its mirrors');
    // Only a versioned project keeps an edited earlier mirror beside the current one.
    const editedMirror = '.claude/commands/diagnosticar.md', mirrorNote = '\nTeam note in a committed mirror.\n';
    if (versioned) {
      write(editedMirror, read(editedMirror) + mirrorNote);
      git('add', '-f', '--', editedMirror);
      commit('Team edits a mirror');
    }
    const tracked = git('ls-files', '-z').split('\0');
    for (const path of [...teamHub.earlierMirrors, '.claude/commands/equipe-revisao.md']) assert.ok(tracked.includes(path), 'Mirror was not committed: ' + path);
    const before = Object.fromEntries([teamHub.skill[0], teamHub.agent[0], teamHub.command].map(path => [path, read(path)]));
    const humanBefore = Object.fromEntries(Object.keys(human).map(path => [path, fileSnapshot(root, path)]));
    const beforeUpdate = snapshotGit(root, git);
    passed('earlier installation with team changes and committed mirrors');

    stage = 'update';
    const update = cli(to, 'update', ['update', '--yes']);
    assert.ok(update.backup, 'The update changed edited files without a backup.');
    for (const path of Object.keys(before)) assert.equal(read(update.backup + '/' + path), before[path], 'Backup differs from the edited file: ' + path);
    missing(teamHub.skill[0]); missing(teamHub.agent[0]);
    assert.ok(read(teamHub.skill[1]).includes('Team note: keep this step.'), 'The edited skill lost the team text.');
    assert.match(read(teamHub.skill[1]), /^name: review-code\r?$/m);
    assert.equal(read(teamHub.agent[1]), before[teamHub.agent[0]].replace('name: revisor', 'name: reviewer'),
      'Only the name of the edited client metadata changes.');
    assert.equal(read(teamHub.command), before[teamHub.command].replace(...teamHub.link), 'Only the link of the custom command changes.');
    assert.equal(read('.pbai4devs/state/configuracao/ESTADO.md'), configuration, 'The configuration file must keep its bytes.');
    missing('.pbai4devs/state/configuration/STATE.md');
    for (const path of teamHub.earlierMirrors) missing(path);
    if (versioned) {
      assert.ok(read(editedMirror).endsWith(mirrorNote), 'The edited mirror was changed.');
      assert.deepEqual(update.keptMirrors, [editedMirror]);
    }
    for (const path of teamHub.currentMirrors) assert.equal(fileSnapshot(root, path).kind, 'file', 'Mirror is missing: ' + path);
    assert.match(read('.claude/agents/reviewer.md'), /^model: sonnet$/m);
    assert.match(read('.claude/agents/reviewer.md'), /^name: reviewer$/m);
    assert.match(read('.claude/skills/review-code/SKILL.md'), /^name: review-code\r?$/m);
    assert.deepEqual(Object.fromEntries(Object.keys(human).map(path => [path, fileSnapshot(root, path)])), humanBefore, 'The update changed human files.');
    assert.deepEqual(snapshotGit(root, git), beforeUpdate, 'The update changed the Git index or the local excludes.');
    report.update = { changed: update.changed, preserved: update.preserved ?? [] };
    passed('edits moved after a backup and earlier mirrors retired');

    stage = 'verify';
    const observed = workspace(root);
    const sync = cli(to, 'sync-check', ['sync', '--check']);
    assert.deepEqual(sync.plan, [], 'Sync --check reported pending changes.');
    assert.deepEqual(sync.conflicts, []);
    const configured = JSON.parse(run('check-configuration', process.execPath,
      [join(root, '.pbai4devs/scripts/check-configuration/SCRIPT.mjs')], root));
    assert.deepEqual([configured.status, configured.state], ['check-evidence', { preparation: 'done', technicalSetup: 'done' }]);
    assert.deepEqual(workspace(root), observed, 'A read-only check changed the installation.');
    passed('sync --check and the earlier configuration file');

    stage = 'repeat-update';
    const repeat = cli(to, 'update-repeat', ['update', '--yes']);
    assert.equal(repeat.changed, false, 'A second update must change nothing.');
    assert.deepEqual(workspace(root), observed, 'The second update changed the installation.');
    passed('idempotent repeat');
    report.status = 'passed';
  } catch (error) {
    report.failure = { stage, message: error.message, ...(error.code ? { code: error.code } : {}) };
  }
  report.commands = commands.length;
  put(join(evidence, 'RESULT.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(id + '=' + report.status + (report.failure ? ' (' + stage + '): ' + report.failure.message : ''));
  return report;
}

// A clone of an earlier hub lacks the ignored state file. The update must refuse it, and both ways
// printed to get the file back must work.
function runCloneScenario(work, env, from, to) {
  const id = 'claude-clone-without-state';
  const base = join(work, 'projects', id), evidence = join(work, 'results', id);
  const origin = join(base, 'origin'), fresh = join(base, 'fresh');
  for (const directory of [origin, fresh, evidence]) mkdirSync(directory, { recursive: true });
  const { run, commands } = recorder(evidence, env, limits);
  const report = { id, client: 'claude', status: 'failed', checks: [] };
  const passed = name => { report.checks.push(name); console.log(id + ': ' + name + '=passed'); };
  const git = (root, ...args) => run('git-' + args[0], 'git', ['-C', root, ...args], root);
  const cli = (artifact, root, name, args, expected = 0) => {
    const stdout = run(name, process.execPath, [artifact.bin, ...args, '--target', root, '--json'], root, null);
    return parseCliResult(stdout, commands.at(-1).status, { name, expected, version: artifact.evidence.version });
  };
  const note = 'Team note: keep this step.';
  let stage = 'prepare';
  try {
    git(origin, 'init', '--quiet', '--template=');
    git(origin, 'config', 'core.autocrlf', 'false');
    // Automatic maintenance repacks in the background and can remove objects while the clone copies them.
    git(origin, 'config', 'maintenance.auto', 'false');
    git(origin, 'config', 'gc.auto', '0');
    cli(from, origin, 'init-origin', ['init', '--yes', '--agents', 'claude', '--lang', 'pt']);
    appendFileSync(join(origin, teamHub.skill[0]), '\n' + note + '\n');
    cli(from, origin, 'sync-origin', ['sync']);
    git(origin, 'add', '-A');
    git(origin, 'add', '-f', '--', '.claude', '.pbai4devs/agents', '.pbai4devs/commands', '.pbai4devs/rules', '.pbai4devs/skills');
    git(origin, '-c', 'user.name=Fixture AgentDevKit', '-c', 'user.email=agentdevkit@example.invalid', 'commit', '-qm', 'Team commits the hub');
    const clone = name => {
      const root = join(base, name);
      // The only local transport of the proof: between two folders of this run.
      run('git-clone', 'git', ['-C', origin, 'clone', '--quiet', '--template=', '--config', 'core.autocrlf=false', origin, root],
        origin, 0, { GIT_ALLOW_PROTOCOL: 'file' });
      assert.deepEqual(fileSnapshot(root, statePath), { kind: 'missing' }, 'The fixture clone has a state file.');
      return root;
    };
    const copied = clone('copied');
    passed('clone of an earlier installation without its state file');

    stage = 'refusal';
    const observed = workspace(copied);
    for (const args of [['update'], ['init'], ['sync']]) {
      const refused = cli(to, copied, args[0] + '-refused', [...args, '--yes'], 1);
      assert.equal(refused.error.code, 'E_EARLIER_STATE');
      assert.equal(refused.next.length, 2);
    }
    assert.deepEqual(workspace(copied), observed, 'A refused command changed the clone.');
    passed('init, update and sync refused without changes');

    const upgraded = (root, name) => {
      cli(to, root, name + '-update', ['update', '--yes']);
      assert.ok(readFileSync(join(root, teamHub.skill[1]), 'utf8').includes(note), 'The committed team edit was lost.');
      for (const path of [teamHub.skill[0], teamHub.agent[0], ...teamHub.earlierMirrors]) {
        assert.deepEqual(fileSnapshot(root, path), { kind: 'missing' }, 'The earlier path is still there: ' + path);
      }
      assert.deepEqual(cli(to, root, name + '-sync-check', ['sync', '--check']).plan, []);
    };
    stage = 'state-copy';
    put(join(copied, statePath), readFileSync(join(origin, statePath)));
    upgraded(copied, 'copied');
    passed('state file copied from the installing machine');

    stage = 'state-recreated';
    const recreated = clone('recreated');
    cli(from, fresh, 'init-fresh', ['init', '--yes', '--agents', 'claude', '--lang', 'pt']);
    put(join(recreated, statePath), readFileSync(join(fresh, statePath)));
    upgraded(recreated, 'recreated');
    passed('state file recreated with the earlier release');
    report.status = 'passed';
  } catch (error) {
    report.failure = { stage, message: error.message, ...(error.code ? { code: error.code } : {}) };
  }
  report.commands = commands.length;
  put(join(evidence, 'RESULT.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(id + '=' + report.status + (report.failure ? ' (' + stage + '): ' + report.failure.message : ''));
  return report;
}

export function main(args = process.argv.slice(2)) {
  const options = parse(args);
  if (options.help) { console.log(help); return 0; }
  const npm = findNpmCli();
  assert.ok(npm, 'Node and npm are required.');
  const work = outputDirectory(options.output || 'tmp/upgrade-packages/' + randomUUID());
  const prepared = prepareOutput(work);
  console.log(work);
  const env = { ...environment(work), npm_config_offline: 'true', npm_config_update_notifier: 'false' };
  const { run } = recorder(join(work, 'packages'), env);
  const controller = fileURLToPath(import.meta.url), controllerSha256 = hash(readFileSync(controller));
  const report = { status: 'failed', packageName, node: process.version, platform: process.platform, arch: process.arch, controllerSha256, outcomes: [],
    limits: ['Synthetic fixtures and observed paths. The proof runs no clients and does not measure all metadata or transient changes.',
      'Packages are installed from local tarballs with npm offline and without scripts. The public registry is queried when asked.',
      'The provenance check identifies the registry and the observed integrity, or the chosen local tarball.'] };
  try {
    prepared.verifyOutput();
    const checkout = json(join(repositoryRoot, 'package.json'));
    assert.equal(checkout.name, packageName, 'The checkout must provide the AgentDevKit package.');
    assert.match(checkout.version, versionPattern, 'The checkout must have a stable version.');
    report.expectedDestinationVersion = checkout.version;
    const from = installArtifact({ work, run, npm, label: 'from', fromVersion: options['from-version'], input: options['from-tarball'] });
    report.from = from.evidence;
    const to = installArtifact({ work, run, npm, label: 'to', input: options['to-tarball'], expectedVersion: checkout.version });
    report.to = to.evidence;
    const transition = compareVersions(to.evidence.version, from.evidence.version);
    assert.ok(transition >= 0, 'The candidate package cannot be older than the source.');
    report.transition = transition === 0 ? 'same-version' : 'upgrade';
    for (const scenario of scenarios) {
      prepared.verifyOutput();
      report.outcomes.push(runScenario(work, env, scenario, from, to));
    }
    // Only a source package with the earlier hub layout can exercise the move to the English names.
    const earlierHub = existsSync(join(dirname(dirname(from.bin)), '.pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs'));
    if (earlierHub) {
      prepared.verifyOutput();
      report.outcomes.push(runTeamHubScenario(work, env, from, to));
      prepared.verifyOutput();
      report.outcomes.push(runCloneScenario(work, env, from, to));
      prepared.verifyOutput();
      report.outcomes.push(runTeamHubScenario(work, env, from, to, { versioned: true }));
    }
    report.artifactsUnchanged = [from, to].every(({ evidence }) =>
      [evidence.source, evidence.staged].every(path => artifactDigest(path).sha256 === evidence.sha256));
    report.controllerUnchanged = hash(readFileSync(controller)) === controllerSha256;
    report.status = report.artifactsUnchanged && report.controllerUnchanged
      && report.outcomes.length === scenarios.length + 3 * Number(earlierHub)
      && report.outcomes.every(item => item.status === 'passed') ? 'passed' : 'failed';
  } catch (error) {
    report.failure = { message: error.message, ...(error.code ? { code: error.code } : {}) };
    console.error(error.message);
  }
  prepared.verifyOutput();
  const output = join(work, 'RESULT.json');
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(output);
  return report.status === 'passed' ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
