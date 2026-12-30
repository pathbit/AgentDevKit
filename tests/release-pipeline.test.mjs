import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { npmExecutable, sha256 } from '../scripts/release/assets.mjs';
import { checkAnchors, checkDocumentation, checkTranslations, outline } from '../scripts/release/docs.mjs';
import { translationSource } from '../.pbai4devs/scripts/check-resources/SCRIPT.mjs';
import { verifyInfrastructure, verifyNativeInfrastructure } from '../scripts/release/infrastructure.mjs';
import { executeNode, verifyMatrixCases, fullTestGroups, guardSourceOnlyGit, markVerified, nodeProcessTimeoutMs, portableProfiles, portableSyncProfiles, runPipeline, verifyPortableClassification } from '../scripts/release/pipeline.mjs';
import { assertApprovedSource, githubRequest, publishVerifiedPackage, releaseTag, resolveVerifiedPackage, verifyDistribution } from '../scripts/release/publish.mjs';
import { obstructionKinds } from './fixtures/client-selection-obstructions.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repository = 'pathbit/AgentDevKit', commit = 'a'.repeat(40), version = '1.2.3';
const run = { id: 42, run_attempt: 2, head_sha: commit, head_branch: 'master', event: 'push', path: '.github/workflows/ci.yml', status: 'completed', conclusion: 'success', repository: { full_name: repository }, head_repository: { full_name: repository } };
const resolution = { schemaVersion: 1, repository, tag: `v${version}`, version, sourceCommit: commit, runId: 42, runAttempt: 2, branch: 'master', workflowPath: run.path, artifactId: 50, artifactName: `agentdevkit-${commit}-2` };
const manifest = () => ({ version, file: `agentdevkit-${version}.tgz`, sha256: sha256(Buffer.from('exact archive bytes')), sourceCommit: commit, provenance: { repository, runId: '42', runAttempt: '2', event: 'push', ref: 'refs/heads/master' }, verification: { status: 'passed', profile: 'full', sourceCommit: commit } });

function fixture(t) {
  const home = join(root, '.agent-tests'); mkdirSync(home, { recursive: true });
  const directory = mkdtempSync(join(home, 'release-pipeline-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(join(directory, `agentdevkit-${version}.tgz`), 'exact archive bytes');
  writeFileSync(join(directory, 'package-manifest.json'), JSON.stringify(manifest()));
  writeFileSync(join(directory, 'SHA256SUMS'), `${manifest().sha256}  agentdevkit-${version}.tgz\n`);
  writeFileSync(join(directory, 'NOTES.txt'), 'Release notes.');
  return directory;
}

test("full prepares the skills CLI before the gate and the matrix runs the native suites", () => {
  const calls = [];
  const stop = new Error('test gate');
  assert.throws(() => runPipeline('full', { root, run(_root, args) {
    calls.push(args);
    if (args[0] === 'scripts/release/infrastructure.mjs') throw stop;
  } }), error => error === stop);
  assert.deepEqual(calls.at(-2), ['.pbai4devs/scripts/prepare-tools/SCRIPT.mjs', 'install', 'skills']);
  const portable = [];
  runPipeline('portable-resources', { root, run(_root, args) { portable.push(args); } });
  assert.deepEqual(portable[1], ['scripts/release/infrastructure.mjs', '--native']);
  assert.ok(portable.every(args => !args.includes('.pbai4devs/scripts/sync-agents/tests/TEST.mjs')));
});

test("the infrastructure gate requires complete execution of the tests of the current platform", () => {
  const skip = {
    name: 'ACL inherited in log directory interrupts before running suites',
    file: '.pbai4devs/scripts/test-infrastructure/tests/TEST.mjs',
    kind: 'test', event: 'test:pass',
    reason: 'Needs macOS to check native ACLs and attributes.',
    booleanSkip: false, todo: false,
  };
  const counts = { tests: 3, passed: 2, failed: 0, cancelled: 0, skipped: 1, todo: 0 };
  const evidence = { observed: 3, fileSummaries: 1, counts, skipped: [skip], pending: [] };
  const suite = { status: 'partial', name: 'test-infrastructure', log: 'infra.log', evidence };
  const original = structuredClone(suite);
  assert.doesNotThrow(() => verifyInfrastructure({ suites: [suite] }, 'linux'));
  assert.deepEqual(suite, original);
  assert.throws(() => verifyInfrastructure({ suites: [suite] }, 'darwin'), /infra.log/);
  for (const invalid of [
    { ...evidence, skipped: [{ ...skip, file: 'other.mjs' }] },
    { ...evidence, skipped: [{ ...skip, name: 'another test' }] },
    { ...evidence, skipped: [{ ...skip, reason: 'missing tool' }] },
    { ...evidence, skipped: [{ ...skip, reason: null, booleanSkip: true }] },
    { ...evidence, skipped: [skip, skip], counts: { ...counts, passed: 1, skipped: 2 } },
    { ...evidence, observed: 2 },
    { ...evidence, pending: [{ name: 'another test' }] },
    { ...evidence, counts: { ...counts, skipped: 2 } },
    { ...evidence, counts: { ...counts, tests: 1, passed: 0 } },
  ]) {
    assert.throws(() => verifyInfrastructure({ suites: [{ ...suite, evidence: invalid }] }, 'linux'), /infra.log/);
  }
});

test("the gate requires suites and checks the evidence even when the status is passed", () => {
  const counts = { tests: 2, passed: 2, failed: 0, cancelled: 0, skipped: 0, todo: 0 };
  const evidence = { observed: 2, fileSummaries: 1, counts, skipped: [], pending: [] };
  const suite = { status: 'passed', name: 'arbitrary', log: 'infra.log', evidence };
  assert.throws(() => verifyInfrastructure({ suites: [] }), /no suites/);
  assert.doesNotThrow(() => verifyInfrastructure({ suites: [suite] }));
  for (const invalid of [undefined, { ...evidence, skipped: [{ name: 'ignored' }] }, { ...evidence, observed: 1 }]) {
    assert.throws(() => verifyInfrastructure({ suites: [{ ...suite, evidence: invalid }] }), /infra.log/);
  }
});

test('the native matrix refuses a skip of the Windows alias test that the full profile delegates', () => {
  const name = 'Windows normalizes temporary aliases 8.3 before comparing the Git root';
  const run = skipped => (_node, args) => {
    assert.equal(args.at(-1), '.pbai4devs/scripts/sync-agents/tests/LOCAL_IGNORE.mjs');
    return { status: 0, stdout: `ok 1 - ${name}${skipped ? ' # SKIP' : ''}\n# tests 1\n# pass ${1 - skipped}\n# fail 0\n# cancelled 0\n# skipped ${skipped}\n# todo 0\n` };
  };
  assert.deepEqual(verifyNativeInfrastructure({ platform: 'win32', exec: run(0) }), { platform: 'win32', passed: 1 });
  assert.throws(() => verifyNativeInfrastructure({ platform: 'win32', exec: run(1) }), /incomplete native gate/i);
});

const reference = { object: { type: 'commit', sha: commit } };

test("a manual tag allows a backfill without changing how push events are selected", () => {
  const push = { GITHUB_EVENT_NAME: 'push', GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v0.0.3', AGENTDEVKIT_RELEASE_TAG: 'v9.9.9' };
  assert.equal(releaseTag(push), 'v0.0.3');
  assert.equal(releaseTag({ ...push, GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'master', AGENTDEVKIT_RELEASE_TAG: 'v0.0.3' }), 'v0.0.3');
  assert.equal(releaseTag({ ...push, GITHUB_EVENT_NAME: 'workflow_dispatch', AGENTDEVKIT_RELEASE_TAG: '' }), 'v0.0.3');
  for (const tag of ['latest', 'v0.0.3-rc.1', 'v0.0.3\n', '../v0.0.3']) assert.throws(() => releaseTag({ GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF_TYPE: 'branch', AGENTDEVKIT_RELEASE_TAG: tag }), /vX.Y.Z/);
  assert.throws(() => releaseTag({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'master', AGENTDEVKIT_RELEASE_TAG: 'v0.0.3' }), /vX.Y.Z/);
});

test("the workflow keeps the registries separate and can finish a tag without recreating the release", () => {
  const workflow = readFileSync(join(root, '.github/workflows/release.yml'), 'utf8');
  const step = name => workflow.split(`      - name: ${name}\n`)[1]?.split('\n      - name: ')[0];
  const npm = step('Publish the same tarball to public npm');
  const github = step('Publish the same tarball to GitHub Packages');
  assert.ok(npm && github);
  assert.match(workflow, /options: \[both, npm, github\]/);
  assert.match(workflow, /packages: write/);
  assert.match(npm, /inputs\.registry != 'github'/);
  assert.match(npm, /NPM_TOKEN: \$\{\{ vars\.NPMJS_AUTH_MODE != 'oidc' && secrets\.NPMJS_TOKEN \|\| '' \}\}/);
  assert.match(workflow, /group: agentdevkit-release-publication\n  queue: max/);
  assert.doesNotMatch(npm, /GITHUB_PACKAGES_TOKEN/);
  assert.match(github, /inputs\.registry != 'npm'/);
  assert.match(github, /GITHUB_PACKAGES_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(github, /packages\.mjs publish --registry github/);
  assert.doesNotMatch(github, /NPM_TOKEN|NPMJS_TOKEN/);
  assert.match(step('Verify provenance and publish'), /!inputs\.package_only/);
  assert.doesNotMatch(npm + github, /!inputs\.package_only/);
});

test("npm is found through Path when Node does not bundle npm, without calling wrappers", t => {
  const directory = fixture(t), bin = join(directory, 'npm-prefix');
  const executable = join(bin, 'node_modules/npm/bin/npm-cli.js');
  mkdirSync(dirname(executable), { recursive: true }); writeFileSync(executable, '// npm fixture');
  writeFileSync(join(bin, 'npm.cmd'), 'fixture: discovery only, never executed');
  assert.equal(npmExecutable({ Path: bin }, join(directory, 'isolated-node')), executable);
});

test("the Git check tells sources from outputs and creates no files in the checkout", t => {
  const directory = join(fixture(t), 'source-check'); mkdirSync(directory);
  const put = (path, text = 'fixture') => { mkdirSync(dirname(join(directory, path)), { recursive: true }); writeFileSync(join(directory, path), text); };
  const git = (...args) => { const result = spawnSync('git', ['-C', directory, ...args], { encoding: 'utf8', shell: false }); assert.equal(result.status, 0, result.stderr); };
  put('.pbai4devs/templates/clients/ADAPTERS.json', readFileSync(join(root, '.pbai4devs/templates/clients/ADAPTERS.json')));
  for (const file of ['README.md', 'src/cli.mjs', 'bin/agentdevkit.mjs', 'tests/example.test.mjs', 'scripts/release/pipeline.mjs', 'examples/.claude/skills/example/SKILL.md', '.github/workflows/ci.yml', '.github/ISSUE_TEMPLATE/bug.yml', '.github/PULL_REQUEST_TEMPLATE.md', '.github/.gitignore', '.vscode/.gitignore', '.vscode/settings.json', '.pbai4devs/agents/reviewer/claude.yaml', '.pbai4devs/state/README.md', '.pbai4devs/state/configuration/STATE.md', '.pbai4devs/templates/example.sh.template']) put(file);
  git('init', '--quiet'); git('add', '.');
  assert.ok(guardSourceOnlyGit(directory).files > 0);
  const calls = [];
  runPipeline('check', { root: directory, run(_root, args) { calls.push(args); } });
  assert.deepEqual(calls, [['.pbai4devs/scripts/check-resources/SCRIPT.mjs', '--source-only'], ['scripts/release/docs.mjs'], ['scripts/check-language.mjs']]);
  assert.equal(existsSync(join(directory, '.pbai4devs/catalog.json')), false);
  // legacy-name: outputs of earlier versions stay forbidden.
  const forbidden = ['.CoDeX/skills/probe/SKILL.md', 'CLAUDE.md', '.github/agents/probe.agent.md', '.github/prompts/probe.prompt.md', '.github/instructions/probe.md', '.github/skills/probe/SKILL.md', '.github/rules/probe/RULE.md', '.github/RuLeS/probe/RULE.md', '.pbai4devs/catalog.json', '.pbai4devs/mirrors.conf', '.pbai4devs/espelhos.conf', '.pbai4devs/state/agentdevkit.json', '.pbai4devs/state/derived.json', '.pbai4devs/estado/agentdevkit.json', '.pbai4devs/estado/derived.json', 'scripts/legacy.PS1'];
  for (const file of forbidden) {
    put(file); git('add', '--', file);
    assert.throws(() => guardSourceOnlyGit(directory), error => error.message.includes(JSON.stringify(file)), file);
    git('rm', '--cached', '--quiet', '--', file);
  }
  assert.ok(guardSourceOnlyGit(directory).files > 0);
});

test("portable profiles cover each suite once and the local command executes all", () => {
  assert.deepEqual(portableProfiles['portable-selection'], ['client-selection.test.mjs']);
  assert.deepEqual(portableProfiles['portable-selection-preservation'], ['client-selection-preservation.test.mjs']);
  assert.deepEqual(portableProfiles['portable-selection-lifecycle'], [
    'exact-native-cli.test.mjs', 'agent-sidecar-sync.test.mjs', 'stale-agent-reference.test.mjs',
    'overlay-stale-plan.test.mjs', 'codex-derived-reference.test.mjs', 'stage-preview-combined.test.mjs',
    'removed-file-diagnostic.test.mjs', 'removed-file-protection.test.mjs', 'removed-overlay.test.mjs',
    'migration-tombstone.test.mjs',
  ]);
  assert.deepEqual(portableProfiles['portable-selection-codex'], ['client-selection-obstructions-codex.test.mjs']);
  assert.deepEqual(portableProfiles['portable-selection-all-root'], ['client-selection-obstructions-all-root.test.mjs']);
  assert.deepEqual(portableProfiles['portable-selection-all-leaf'], ['client-selection-obstructions-all-leaf.test.mjs']);
  assert.deepEqual(portableProfiles['portable-projects'], ['client-ignore.test.mjs', 'diagnostic-collector-safe.test.mjs', 'cleanup-failure.test.mjs', 'concurrent-recovery.test.mjs', 'git-legacy-exclude.test.mjs', 'git-locale.test.mjs', 'hardlink-unknown.test.mjs', 'hardlink-plan.test.mjs', 'makefile-guards.test.mjs', 'native-macos-metadata-gate.test.mjs', 'native-metadata.test.mjs', 'oss-preservation.test.mjs', 'matrix-audit.test.mjs', 'pre-sync-stage-diagnostics.test.mjs']);
  assert.deepEqual(portableProfiles['portable-projects-git'], ['git-configuration-preservation.test.mjs']);
  assert.deepEqual(portableProfiles['portable-projects-callbacks'], ['callback-boundary-isolated.test.mjs']);
  assert.deepEqual(portableProfiles['portable-projects-matrix'], ['native-coexistence.test.mjs', 'project-matrix.test.mjs']);
  assert.deepEqual(portableProfiles['portable-recovery'], [
    'project-recovery.test.mjs', 'recovery-backup.test.mjs', 'recovery-capture.test.mjs',
    'recovery-diagnostics.test.mjs', 'recovery-effects.test.mjs', 'recovery-exclusive.test.mjs',
    'recovery-plan-coverage.test.mjs', 'recovery-records.test.mjs', 'recovery-store.test.mjs',
    'sync-backup-failure.test.mjs', 'sync-remove-failure.test.mjs', 'sync-logical-order.test.mjs',
  ]);
  assert.deepEqual(portableProfiles['portable-recovery-metadata'], [
    'mac-acl-protection.test.mjs', 'mac-acl-plan.test.mjs', 'mac-backup-acl.test.mjs',
    'mac-xattr-probe.test.mjs', 'mac-xattr-removal.test.mjs', 'xattr-stage-diagnostics.test.mjs',
    'cli-special-mode.test.mjs', 'sync-special-mode.test.mjs', 'sync-temporary-privacy.test.mjs',
    'temporary-preservation.test.mjs',
  ]);
  assert.deepEqual(portableProfiles['portable-migration'], ['linux-inplace-metadata-experiment.test.mjs', 'linux-xattr-probe.test.mjs', 'state-migration.test.mjs', 'state-special-mode.test.mjs', 'state-directory-xattr.test.mjs', 'preservation-lifecycle.test.mjs', 'legacy-layout.test.mjs', 'earlier-hub.test.mjs', 'early-entrypoints.test.mjs', 'versioned-upgrade.test.mjs', 'installed-language.test.mjs']);
  assert.deepEqual(portableProfiles['portable-cli-line-endings'], ['cli-line-endings.test.mjs']);
  const expected = ['adapters.test.mjs', 'claude-agent-evidence.test.mjs', 'claude-evidence.test.mjs', 'claude-legacy-exact.test.mjs', 'claude-legacy-exact-flow.test.mjs', 'claude-rule-cli.test.mjs', 'claude-rule-diagnostics.test.mjs', 'claude-rule-scope.test.mjs', 'claude-rule-scope-integration.test.mjs', 'cli.test.mjs', 'plugins.test.mjs', 'client-selection.test.mjs', 'client-selection-obstructions-codex.test.mjs', 'client-selection-obstructions-all-root.test.mjs', 'client-selection-obstructions-all-leaf.test.mjs', 'client-ignore.test.mjs', 'callback-boundary-isolated.test.mjs', 'diagnostic-collector-safe.test.mjs', 'cleanup-failure.test.mjs', 'concurrent-recovery.test.mjs', 'compose-package-smoke.test.mjs', 'copilot-evidence.test.mjs', 'copilot-fleet-evidence.test.mjs', 'git-configuration-preservation.test.mjs', 'git-legacy-exclude.test.mjs', 'git-locale.test.mjs', 'hardlink-unknown.test.mjs', 'hardlink-plan.test.mjs', 'makefile-guards.test.mjs', 'development-ecosystem.test.mjs', 'documentation-compatibility.test.mjs', 'github-packages.test.mjs', 'native-client-matrix.test.mjs', 'native-macos-metadata-gate.test.mjs', 'native-metadata.test.mjs', 'native-coexistence.test.mjs', 'next.test.mjs', 'managed-content.test.mjs', 'managed-content-helper.test.mjs', 'managed-toml.test.mjs', 'toml-composite.test.mjs', 'toml-human-after.test.mjs', 'toml-marker-context.test.mjs', 'gemini-command-fixture.test.mjs', 'gemini-derived-diagnostic.test.mjs', 'sync-skill-collision.test.mjs', 'scoped-rule-clients.test.mjs', 'gemini-toml-lifecycle-reader.test.mjs', 'retired-client-migration.test.mjs', 'managed-preservation.test.mjs', 'security-ecosystem.test.mjs', 'source-layout.test.mjs', 'source-integration.test.mjs', 'sync-logical-order.test.mjs', 'mac-acl-protection.test.mjs', 'mac-acl-plan.test.mjs', 'mac-backup-acl.test.mjs', 'mac-xattr-probe.test.mjs', 'mac-xattr-removal.test.mjs', 'xattr-stage-diagnostics.test.mjs', 'cli-special-mode.test.mjs', 'sync-special-mode.test.mjs', 'sync-temporary-privacy.test.mjs', 'state-migration.test.mjs', 'preservation-lifecycle.test.mjs', 'file-modes.test.mjs', 'oss-preservation.test.mjs', 'project-matrix.test.mjs', 'matrix-audit.test.mjs', 'pre-sync-stage-diagnostics.test.mjs', 'project-recovery.test.mjs', 'recovery-backup.test.mjs', 'recovery-capture.test.mjs', 'recovery-diagnostics.test.mjs', 'recovery-effects.test.mjs', 'recovery-exclusive.test.mjs', 'recovery-plan-coverage.test.mjs', 'recovery-records.test.mjs', 'recovery-store.test.mjs', 'sync-backup-failure.test.mjs', 'sync-remove-failure.test.mjs', 'temporary-preservation.test.mjs', 'release-pipeline.test.mjs', 'release-resilience.test.mjs', 'resource-coverage.test.mjs'].sort();
  expected.push('cli-line-endings.test.mjs', 'linux-inplace-metadata-experiment.test.mjs', 'linux-xattr-probe.test.mjs', 'json-diagnostics.test.mjs', 'exact-native-cli.test.mjs', 'exact-native-sync.test.mjs', 'agent-sidecar-sync.test.mjs', 'stale-agent-reference.test.mjs', 'overlay-stale-plan.test.mjs', 'codex-derived-reference.test.mjs', 'stage-preview-combined.test.mjs', 'removed-file-diagnostic.test.mjs', 'removed-file-protection.test.mjs', 'removed-overlay.test.mjs', 'migration-tombstone.test.mjs', 'runtime-minimum.test.mjs', 'state-special-mode.test.mjs', 'state-directory-xattr.test.mjs');
  expected.push('managed-content-lifecycle.test.mjs', 'managed-content-protection.test.mjs');
  expected.push('legacy-layout.test.mjs', 'earlier-hub.test.mjs', 'early-entrypoints.test.mjs', 'versioned-upgrade.test.mjs', 'installed-language.test.mjs');
  expected.push('mcp-adapters.test.mjs', 'mcp-config-editor.test.mjs', 'mcp-cli.test.mjs', 'mcp-sync.test.mjs');
  expected.push('check-language.test.mjs', 'client-selection-preservation.test.mjs');
  expected.sort();
  const combined = Object.values(portableProfiles).flat();
  assert.equal(new Set(combined).size, combined.length);
  assert.deepEqual(combined.toSorted(), expected);
  const calls = [];
  const options = { root, env: {}, run(_root, args) { calls.push(args); } };
  for (const [profile, files] of Object.entries(portableProfiles)) {
    const group = [];
    runPipeline(profile, { root, env: {}, run(_root, args) { group.push(args); } });
    assert.deepEqual(group[0], ['--test', '--test-concurrency=2', ...files.map(file => `tests/${file}`)]);
    assert.equal(group.length, profile === 'portable-resources' ? 10 : 1);
    if (profile === 'portable-resources') assert.ok(group.some(args => args.includes('.pbai4devs/scripts/review-delivery/tests/TEST.mjs')));
    if (profile === 'portable-resources') assert.ok(group.some(args => args.includes('.pbai4devs/scripts/gather-spec-context/tests/TEST.mjs')));
    calls.push(...group);
  }
  const syncDir = '.pbai4devs/scripts/sync-agents/tests';
  const syncModules = Object.values(portableSyncProfiles).flat();
  assert.equal(new Set(syncModules).size, syncModules.length);
  const aggregate = readFileSync(join(root, syncDir, 'TEST.mjs'), 'utf8');
  const imported = [...aggregate.matchAll(/^import '\.\/([^']+)';$/gm)].map(match => match[1]);
  assert.deepEqual(syncModules.toSorted(), imported.toSorted());
  assert.deepEqual(syncModules.toSorted(), readdirSync(join(root, syncDir)).filter(file => /^[A-Z_]+\.mjs$/.test(file) && file !== 'TEST.mjs').sort());
  for (const [profile, files] of Object.entries(portableSyncProfiles)) {
    const group = [];
    runPipeline(profile, { root, env: {}, run(_root, args) { group.push(args); } });
    assert.deepEqual(group, [['--test', '--test-concurrency=2', ...files.map(file => `${syncDir}/${file}`)]]);
    calls.push(...group);
  }
  const individual = calls.splice(0);
  runPipeline('portable', options);
  assert.deepEqual(calls, individual);
  calls.length = 0;
  runPipeline('portable-layout', { ...options, env: { GITHUB_ACTIONS: 'true' } });
  assert.deepEqual(calls, [['--test', '--test-concurrency=2', '--test-reporter=tap', 'tests/source-layout.test.mjs']]);
  calls.length = 0;
  runPipeline('smoke', options);
  assert.deepEqual(calls, [
    ['--test', 'tests/adapters.test.mjs', 'tests/next.test.mjs'],
    ['bin/agentdevkit.mjs', '--help'],
    ['bin/agentdevkit.mjs', '--version'],
  ]);
});

test("classification requires a reason for each suite and detects missing and duplicate suites", () => {
  const files = readdirSync(join(root, 'tests'));
  verifyPortableClassification(files);
  assert.throws(() => verifyPortableClassification([...files, 'new.test.mjs']), /unclassified: new\.test\.mjs/);
  assert.throws(() => verifyPortableClassification(files.filter(file => file !== 'cli.test.mjs')), /not found: cli\.test\.mjs/);
  assert.throws(() => verifyPortableClassification(['a.test.mjs'], { profiles: { a: ['a.test.mjs'], b: ['a.test.mjs'] }, fullOnly: {} }), /duplicated/);
  assert.throws(() => verifyPortableClassification(['a.test.mjs'], { profiles: { a: [] }, fullOnly: { 'a.test.mjs': '' } }), /no reason/);
});

test("the full profile isolates recovery and the heavy obstruction suites and runs each suite once", () => {
  const files = readdirSync(join(root, 'tests'));
  const groups = fullTestGroups(files);
  assert.deepEqual(groups[0], ['concurrent-recovery.test.mjs']);
  const selection = ['client-selection.test.mjs', 'client-selection-preservation.test.mjs', 'client-selection-obstructions-codex.test.mjs', 'client-selection-obstructions-all-root.test.mjs', 'client-selection-obstructions-all-leaf.test.mjs'];
  assert.deepEqual(groups.slice(1, 1 + selection.length), selection.map(file => [file]));
  const expected = files.filter(name => name.endsWith('.test.mjs') && name !== 'distribution.test.mjs').sort();
  assert.deepEqual(groups.flat().sort(), expected);
  assert.equal(new Set(groups.flat()).size, expected.length);
  assert.throws(() => fullTestGroups(files.filter(name => name !== 'client-selection.test.mjs')), /selection suite is missing/);
  for (const file of selection) assert.throws(() => fullTestGroups(files.filter(name => name !== file)), /selection suite is missing/);
  assert.throws(() => fullTestGroups(files.filter(name => name !== 'concurrent-recovery.test.mjs')), /recovery suite is missing/);
  const calls = [], environments = [], failure = new Error('second group failure');
  assert.throws(() => runPipeline('full', { root, env: { ADK_STRICT_RECOVERY_TEST: '0', adk_strict_recovery_test: '0', ADK_STRICT_CLAUDE_SCOPE_TEST: '0', adk_strict_claude_scope_test: '0', NODE_OPTIONS: '--test-name-pattern=skip', node_options: 'ignored' }, run(_root, args, env) {
    calls.push(args); environments.push(env);
    if (calls.length === 2) throw failure;
  } }), error => error === failure);
  assert.deepEqual(calls, groups.slice(0, 2).map(group => ['--test', '--test-concurrency=4', ...group.map(file => `tests/${file}`)]));
  assert.ok(environments.every(env => env.ADK_STRICT_RECOVERY_TEST === '1'));
  assert.ok(environments.every(env => env.ADK_STRICT_CLAUDE_SCOPE_TEST === '1'));
  for (const name of ['ADK_STRICT_RECOVERY_TEST', 'ADK_STRICT_CLAUDE_SCOPE_TEST']) {
    assert.ok(environments.every(env => Object.keys(env).filter(key => key.toUpperCase() === name).length === 1));
  }
  assert.ok(environments.every(env => !Object.keys(env).some(key => key.toUpperCase() === 'NODE_OPTIONS')));
  const firstFailure = new Error('recovery failed'); let invoked = 0;
  assert.throws(() => runPipeline('full', { root, run() { invoked++; throw firstFailure; } }), error => error === firstFailure);
  assert.equal(invoked, 1);
  const infrastructureCalls = [];
  const stopAtLint = new Error('end of the infrastructure proof');
  assert.throws(() => runPipeline('full', { root, run(_root, args) {
    if (args[0] === 'scripts/release/infrastructure.mjs') infrastructureCalls.push(args);
    if (args.includes('markdownlint-cli2')) throw stopAtLint;
  } }), error => error === stopAtLint);
  assert.deepEqual(infrastructureCalls, [
    ['scripts/release/infrastructure.mjs'],
    ...(process.platform === 'linux' ? [['scripts/release/infrastructure.mjs', '--native']] : []),
  ]);
});

test("the full profile ignores an inherited filter that would hide tests", t => {
  const directory = fixture(t), file = join(directory, 'gate.test.mjs');
  writeFileSync(file, "import test from 'node:test'; test('required gate', () => { throw Error('gate-executed'); });\n");
  const stop = new Error('proof finished'); let executed = false;
  assert.throws(() => runPipeline('full', {
    root, env: { ...process.env, NODE_OPTIONS: '--test-name-pattern=does-not-exist' },
    run(_root, args, env) {
      if (!args.includes('tests/concurrent-recovery.test.mjs')) return;
      const childEnv = { ...env }; delete childEnv.NODE_TEST_CONTEXT;
      const result = spawnSync(process.execPath, ['--test', file], { cwd: root, env: childEnv, encoding: 'utf8', shell: false });
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stdout + result.stderr, /gate-executed/);
      executed = true; throw stop;
    },
  }), error => error === stop);
  assert.equal(executed, true);
});

test("the runner gate refuses TODO, skips without a reason and runs without evidence, and keeps the justification", t => {
  const directory = fixture(t);
  const runner = join(directory, 'gate.mjs');
  const passed = "test('executed', () => {});";
  const scenarios = [
    [`${passed} test('native', { skip: 'The fixture needs another system.' }, () => {});`],
    [`${passed} test('no reason', { skip: true }, () => {});`, /Skips without a reason.*no reason/],
    [`${passed} test('open', { todo: 'pending work' }, () => {});`, /has a failure, a cancellation or a TODO/],
    ["export {};", /lacks complete coverage evidence/],
    ["test('no evidence', { skip: 'The fixture needs another system.' }, () => {});", /lacks complete coverage evidence/],
  ];
  for (const [cases, expected] of scenarios) {
    writeFileSync(runner, `import test from 'node:test'; ${cases}\n`);
    const run = () => executeNode(directory, ['--test', runner], { ...process.env, NODE_OPTIONS: '--test-name-pattern=absent' });
    if (expected) assert.throws(run, expected);
    else assert.doesNotThrow(run);
  }
  writeFileSync(runner, `import test from 'node:test'; ${passed}\n`);
  const empty = join(directory, 'empty.mjs');
  writeFileSync(empty, 'export {};\n');
  assert.throws(() => executeNode(directory, ['--test', runner, empty]), /lacks complete coverage evidence/);
});

test('CI rejects skips unless a required job runs that exact test', () => {
  const file = 'tests/file-modes.test.mjs';
  const skip = { file, name: 'CLI preserves file from another owner before installing', kind: 'test', event: 'test:pass' };
  const check = (skips, files = [file]) => verifyMatrixCases('full', files, skips, []);
  check([skip]);
  assert.throws(() => check([skip, skip]), /Unexpected skip/);
  assert.throws(() => check([skip], ['tests/other.test.mjs']), /Unexpected skip/);
  for (const change of [{ name: 'other' }, { file: 'tests/other.test.mjs' }, { kind: 'suite' }, { event: 'test:fail' }]) {
    const item = { ...skip, ...change };
    assert.throws(() => check([item], [item.file]), /Unexpected skip/);
  }
  for (const profile of ['native-windows', 'native-macos', 'smoke']) {
    assert.throws(() => verifyMatrixCases(profile, [file], [skip], []), /Unexpected skip/);
  }
  const linux = 'Linux checks the visible attributes of the copy even without getfattr and getfacl';
  const files = ['tests/native-metadata.test.mjs'];
  verifyMatrixCases('full', files, [], [linux]);
  for (const passes of [[], [linux, linux]]) {
    assert.throws(() => verifyMatrixCases('full', files, [], passes), /native pass/);
  }
  assert.throws(() => verifyMatrixCases('native-macos', files, [], []), /native pass/);
});

test("the obstruction suites partition the five cases without doubling coverage", () => {
  assert.deepEqual(obstructionKinds, ['root-link', 'skills-file', 'group-file', 'leaf-link', 'leaf-directory']);
  const codexFile = join(root, 'tests/client-selection-obstructions-codex.test.mjs');
  assert.ok(readFileSync(codexFile, 'utf8').includes("registerObstructionTests('codex')"));
  const partitions = [
    ['client-selection-obstructions-all-root.test.mjs', ['root-link', 'skills-file', 'group-file']],
    ['client-selection-obstructions-all-leaf.test.mjs', ['leaf-link', 'leaf-directory']],
  ];
  const covered = [];
  for (const [file, kinds] of partitions) {
    const argumentsText = kinds.map(kind => `'${kind}'`).join(', ');
    assert.ok(readFileSync(join(root, 'tests', file), 'utf8').includes(`registerObstructionTests('all', [${argumentsText}])`));
    covered.push(...kinds);
  }
  assert.deepEqual(covered, obstructionKinds);
  assert.equal(new Set(covered).size, obstructionKinds.length);
});

test("CI runs native checks on the previous LTS and tests the newest LTS on Linux", () => {
  const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
  assert.match(workflow, /fail-fast:\s*false/);
  assert.doesNotMatch(workflow, /continue-on-error:/);
  const verifyBody = workflow.split(/^  verify:\s*$/m)[1]?.split(/^  [\w-]+:\s*$/m)[0];
  assert.ok(verifyBody, 'verify job missing');
  const jobTimeout = Number(verifyBody.match(/^    timeout-minutes:\s*(\d+)\s*$/m)?.[1]);
  assert.equal(nodeProcessTimeoutMs, (process.platform === 'win32' ? 50 : 40) * 60 * 1000);
  assert.ok(jobTimeout * 60 * 1000 >= nodeProcessTimeoutMs + 5 * 60 * 1000);
  assert.doesNotMatch(workflow, /^  minimum-runtime:/m);
  assert.match(workflow, /test_changes=.*[.]github\/workflows\/ci[.]yml/);
  assert.doesNotMatch(workflow, /node-version:\s*['"]?\d/);
  const rows = [...verifyBody.matchAll(/- \{ os: (\S+), profile: (\S+), node: '(\S+)' \}/g)];
  assert.equal(verifyBody.match(/- \{/g)?.length, 3);
  assert.deepEqual(rows.map(row => row.slice(1)), [
    ['windows-latest', 'native-windows', 'lts/-1'],
    ['macos-15-intel', 'native-macos', 'lts/-1'],
    ['ubuntu-latest', 'smoke', 'lts/*'],
  ]);
  assert.match(verifyBody, /node-version: \$\{\{ matrix\.node \}\}/);
  const profiles = [...Object.keys(portableProfiles), ...Object.keys(portableSyncProfiles)];
  const verifyStep = verifyBody.split(/^      - name: Verify the selected profile\r?$/m)[1]?.split(/^      - /m)[0];
  assert.ok(verifyStep, 'verify step missing');
  assert.match(verifyStep, /^        env:\s*$/m);
  assert.match(verifyStep, /^          NODE_OPTIONS:\s*''\s*$/m);
  assert.match(verifyStep, /^        run:\s*node scripts\/release\/pipeline\.mjs \$\{\{ matrix\.profile \}\}\s*$/m);
  for (const profile of ['portable', ...profiles]) {
    const calls = [];
    const failure = new Error('real suite failure');
    assert.throws(() => runPipeline(profile, { root, run(_root, args) { calls.push(args); throw failure; } }), error => error === failure);
    assert.equal(calls.length, 1);
  }
  let calls = 0;
  assert.throws(() => runPipeline('portable', { root, run() { if (++calls === 2) throw new Error('second group failed'); } }), /second group failed/);
  assert.equal(calls, 2);
});

for (const [profile, platform] of [['native-windows', 'win32'], ['native-macos', 'darwin']]) {
  test(`${profile} requires platform checks and fails closed`, () => {
    const calls = [], required = [];
    const run = (_root, args, env) => {
      assert.equal(env.ADK_STRICT_RECOVERY_TEST, '1');
      calls.push(args);
    };
    const verify = ({ file, names }) => {
      const source = readFileSync(join(root, file), 'utf8');
      for (const name of names) assert.ok(source.includes(name), `missing native case: ${name}`);
      required.push(...names);
      return names.length;
    };
    const options = { root, platform, run, verify, env: { GITHUB_ACTIONS: 'true' } };
    assert.throws(() => runPipeline(profile, { ...options, platform: 'linux' }), /Wrong host/);
    runPipeline(profile, options);
    assert.deepEqual(calls[0], ['scripts/release/infrastructure.mjs', '--native']);
    const suite = calls.at(-1);
    assert.equal(suite[0], '--test');
    assert.ok(suite.includes('tests/runtime-minimum.test.mjs'));
    if (platform === 'win32') {
      assert.equal(required.length, 13);
      assert.ok(required.some(name => name.includes('DACL')));
      assert.ok(required.some(name => name.includes('NTFS')));
      assert.ok(required.includes('failure to create private root prevents changes in planned files'));
      assert.ok(required.includes('sync keeps a backup folder that was created concurrently'));
      assert.ok(required.includes('sync run directly asks for a review after a publication failure'));
      assert.ok(required.some(name => name.includes('case-insensitive')));
      assert.ok(required.some(name => name.includes('hardlinks')));
      assert.ok(suite.includes('tests/cli-line-endings.test.mjs'));
    } else {
      assert.equal(required.length, 6);
      assert.ok(required.some(name => name.includes('physical names')));
      assert.deepEqual(calls[1], ['scripts/release/native-macos-metadata.mjs']);
      for (const file of ['mac-xattr-removal', 'mac-xattr-probe', 'mac-backup-acl', 'claude-rule-cli', 'claude-rule-diagnostics']) {
        assert.ok(suite.includes(`tests/${file}.test.mjs`));
      }
    }
    const fail = () => { throw new Error('native failure'); };
    assert.throws(() => runPipeline(profile, { ...options, verify: fail }), /native failure/);
    assert.throws(() => runPipeline(profile, { ...options, run: fail }), /native failure/);
  });
}

test('the executor reports the status and signal of the failed process', () => {
  assert.throws(() => executeNode(root, ['-e', 'process.exit(7)']), /status=7; signal=none; error=none/);
});

test("selection waits for the right CI run and refuses a PR, fork, other branch or other SHA", async () => {
  let clock = 0, polls = 0;
  const request = async (_method, path) => {
    if (path.includes('/git/ref/')) return reference;
    if (path.includes('/artifacts')) return { artifacts: [{ id: 50, name: resolution.artifactName, expired: false }] };
    polls++;
    return { workflow_runs: [
      { ...run, id: 99, event: 'pull_request' },
      { ...run, id: 98, head_repository: { full_name: 'other/fork' } },
      { ...run, id: 97, head_branch: 'unreviewed' },
      { ...run, id: 96, head_sha: 'b'.repeat(40) },
      { ...run, status: polls === 1 ? 'in_progress' : 'completed' },
    ] };
  };
  const found = await resolveVerifiedPackage({ repository, tag: 'v1.2.3', request, now: () => clock, sleep: async ms => { clock += ms; }, pollMs: 5, timeoutMs: 10 });
  assert.deepEqual(found, resolution); assert.equal(polls, 2);
});

test("an annotated tag is resolved; an expired artifact does not cause a new build", async () => {
  const calls = [];
  const request = async (method, path) => {
    calls.push([method, path]);
    if (path.includes('/git/ref/')) return { object: { type: 'tag', sha: 'b'.repeat(40) } };
    if (path.includes('/git/tags/')) return reference;
    if (path.includes('/artifacts')) return { artifacts: [{ id: 50, name: resolution.artifactName, expired: true }] };
    return { workflow_runs: [run] };
  };
  await assert.rejects(resolveVerifiedPackage({ repository, tag: 'v1.2.3', request }), /Run CI again/);
  assert(calls.every(([method]) => method === 'GET'));
});

test("a missing CI run ends at the limit without publishing or starting a workflow", async () => {
  let clock = 0, requests = 0;
  const request = async (_method, path) => { requests++; return path.includes('/git/ref/') ? reference : { workflow_runs: [] }; };
  await assert.rejects(resolveVerifiedPackage({ repository, tag: 'v1.2.3', request, now: () => clock, sleep: async ms => { clock += ms; }, pollMs: 5, timeoutMs: 10 }), /Timed out/);
  assert.equal(clock, 10); assert.equal(requests, 4);
});

test("verification requires approved bytes, checksum, commit and execution", t => {
  const directory = fixture(t);
  assert.equal(verifyDistribution(directory, resolution).archive.toString(), 'exact archive bytes');
  for (const change of [
    data => { data.version = '9.9.9'; },
    data => { data.sourceCommit = 'b'.repeat(40); },
    data => { data.provenance.runId = '99'; },
    data => { data.provenance.ref = 'refs/heads/feature'; },
    data => { data.verification.status = 'pending'; },
    data => { data.sha256 = '0'.repeat(64); },
  ]) {
    const altered = manifest(); change(altered);
    writeFileSync(join(directory, 'package-manifest.json'), JSON.stringify(altered));
    assert.throws(() => verifyDistribution(directory, resolution));
  }
  writeFileSync(join(directory, 'package-manifest.json'), JSON.stringify(manifest()));
  writeFileSync(join(directory, 'SHA256SUMS'), 'wrong');
  assert.throws(() => verifyDistribution(directory, resolution), /SHA256SUMS/);
});

test("publishing sends the verified bytes and goes public only after both uploads", async t => {
  const directory = fixture(t), calls = [];
  const request = async (method, path, body) => {
    calls.push({ method, path, body });
    if (path.endsWith('/actions/runs/42')) return run;
    if (path.includes('/git/ref/')) return reference;
    if (path.includes('/releases/tags/')) return null;
    if (method === 'POST' && path.endsWith('/releases')) return { id: 7 };
    return { html_url: 'https://github.com/pathbit/AgentDevKit/releases/tag/v1.2.3' };
  };
  const result = await publishVerifiedPackage({ directory, resolution, request });
  assert.equal(result.sha256, manifest().sha256);
  const writes = calls.filter(call => call.method !== 'GET');
  assert.deepEqual(writes.map(call => call.method), ['POST', 'POST', 'POST', 'PATCH']);
  assert.equal(writes[0].body.draft, true);
  assert.deepEqual(writes[1].body, readFileSync(join(directory, manifest().file)));
  assert.deepEqual(writes[2].body, readFileSync(join(directory, 'SHA256SUMS')));
  assert.deepEqual(writes[3].body, { draft: false });
});

test("a failed CI, a moved tag or an existing release blocks every write", async t => {
  const directory = fixture(t);
  for (const scenario of ['failed', 'moved', 'existing']) {
    const request = async (method, path) => {
      assert.equal(method, 'GET');
      if (path.endsWith('/actions/runs/42')) return scenario === 'failed' ? { ...run, conclusion: 'failure' } : run;
      if (path.includes('/git/ref/')) return scenario === 'moved' ? { object: { type: 'commit', sha: 'b'.repeat(40) } } : reference;
      if (path.includes('/releases/tags/')) return { id: 1 };
      assert.fail(path);
    };
    await assert.rejects(publishVerifiedPackage({ directory, resolution, request }));
  }
});

test("an approved source can be checked again without creating a release", async () => {
  const calls = [];
  const request = async (method, path) => {
    calls.push([method, path]);
    assert.equal(method, 'GET');
    return path.endsWith('/actions/runs/42') ? run : reference;
  };
  assert.equal(await assertApprovedSource(resolution, request), undefined);
  assert.equal(calls.length, 2);
  for (const state of [
    { ...run, status: 'in_progress' },
    { ...run, run_attempt: 3 },
    { ...run, head_sha: 'b'.repeat(40) },
    { ...run, event: 'pull_request' },
  ]) await assert.rejects(assertApprovedSource(resolution, async () => state), /not approved/);
  await assert.rejects(assertApprovedSource(resolution, async (_method, path) => path.endsWith('/actions/runs/42') ? run : { object: { type: 'commit', sha: 'b'.repeat(40) } }), /tag changed/);
});

test("an upload failure keeps the draft and publishes nothing partial", async t => {
  const directory = fixture(t), writes = [];
  const request = async (method, path) => {
    if (path.endsWith('/actions/runs/42')) return run;
    if (path.includes('/git/ref/')) return reference;
    if (path.includes('/releases/tags/')) return null;
    if (method !== 'GET') writes.push(method);
    if (path.endsWith('/releases')) return { id: 7 };
    throw new Error('upload failed');
  };
  await assert.rejects(publishVerifiedPackage({ directory, resolution, request }), /upload failed/);
  assert.deepEqual(writes, ['POST', 'POST']);
});

test("staging does not repack; a modified package is refused before it is marked approved", t => {
  const directory = fixture(t), runner = mkdtempSync(join(root, '.agent-tests', 'runner-test-'));
  t.after(() => rmSync(runner, { recursive: true, force: true }));
  const sourceBefore = readFileSync(join(directory, 'package-manifest.json'));
  const staged = markVerified(directory, { RUNNER_TEMP: runner });
  assert.deepEqual(readFileSync(join(directory, 'package-manifest.json')), sourceBefore);
  assert.deepEqual(readFileSync(join(staged, manifest().file)), readFileSync(join(directory, manifest().file)));
  assert.equal(JSON.parse(readFileSync(join(staged, 'package-manifest.json'))).verification.profile, 'full');
  assert.doesNotThrow(() => verifyDistribution(staged, resolution));
  writeFileSync(join(directory, manifest().file), 'tampered');
  assert.throws(() => markVerified(directory, { RUNNER_TEMP: runner }), /changed/);
});

test('the HTTP client limits the token to the official hosts and reports failures', async () => {
  const request = githubRequest({ token: 'fixture', fetchImpl: async (_url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer fixture');
    return { status: 403, ok: false };
  } });
  await assert.rejects(request('GET', '/repos/pathbit/AgentDevKit'), /HTTP 403/);
  await assert.rejects(request('POST', 'https://other.example/upload'), /destination/);
});

// The creation of the tag is isolated from the publication and does not call the network in these tests.
test("auto tag creates the ref for the CI commit and dispatches the release explicitly", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const f = autoTagFixture();
  const result = await autoTagRelease(f.options);
  assert.deepEqual(result, { status: 'dispatched', tag: 'v1.2.3', sourceCommit: commit, created: true });
  assert.deepEqual(f.writes.map(x => [x.path, x.body]), [
    [`/repos/${repository}/git/refs`, { ref: 'refs/tags/v1.2.3', sha: commit }],
    [`/repos/${repository}/actions/workflows/release.yml/dispatches`, { ref: 'v1.2.3', inputs: { tag: 'v1.2.3', expected_commit: commit } }],
  ]);
  assert.ok(f.calls.findIndex(c => c.path.includes('/git/ref/heads/')) < f.calls.findIndex(c => c.path.endsWith('/git/refs')));
});

function autoTagFixture({ currentVersion = version, beforeVersion = '1.2.2', existing = null, release = null, runs = [], onCall } = {}) {
  const before = 'b'.repeat(40), calls = [], writes = [];
  let tagRef = existing;
  const packageInfo = { name: '@pathbit/agentdevkit', version: currentVersion };
  const lock = { name: packageInfo.name, version: currentVersion, lockfileVersion: 3, packages: { '': { ...packageInfo } } };
  const environment = { GITHUB_EVENT_NAME: 'workflow_run', GITHUB_REPOSITORY: repository };
  const event = { action: 'completed', repository: { full_name: repository, default_branch: 'master' }, workflow_run: structuredClone(run) };
  const request = async (method, path, body) => {
    calls.push({ method, path, body }); if (method !== 'GET') writes.push({ method, path, body });
    const override = await onCall?.({ method, path, body, calls, writes, getTag: () => tagRef, setTag: value => { tagRef = value; } });
    if (override?.handled) return override.value;
    if (path.endsWith(`/actions/runs/${run.id}`)) return structuredClone(run);
    if (path.includes(`/actions/runs/${run.id}/artifacts`)) return { artifacts: [{ id: 50, name: `agentdevkit-${commit}-${run.run_attempt}`, expired: false }] };
    if (path.includes('/git/ref/heads/')) return { object: { type: 'commit', sha: commit } };
    if (path.endsWith(`/commits/${commit}`)) return { sha: commit, parents: [{ sha: before }] };
    if (path.includes('/contents/package.json?ref=')) return { encoding: 'base64', content: Buffer.from(JSON.stringify({ name: packageInfo.name, version: beforeVersion })).toString('base64') };
    if (path.endsWith('/git/matching-refs/tags/v')) return [];
    if (path.includes('/git/ref/tags/')) return tagRef;
    if (path.endsWith('/git/refs') && method === 'POST') { tagRef = { object: { type: 'commit', sha: body.sha } }; return tagRef; }
    if (path.includes('/releases/tags/')) return release;
    if (path.includes('/actions/workflows/release.yml/runs?')) return { workflow_runs: runs };
    if (path.endsWith('/actions/workflows/release.yml/dispatches')) return null;
    assert.fail(`unexpected call: ${method} ${path}`);
  };
  return { options: { event, environment, checkoutCommit: commit, packageInfo, lock, request }, event, environment, packageInfo, lock, calls, writes };
}

test("a newly created tag waits to become visible without creating it again or relaxing the commit check", async t => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const expected = { object: { type: 'commit', sha: commit } };
  const different = { object: { type: 'commit', sha: 'd'.repeat(40) } };
  for (const { name, existing, reads, waits, error, writes } of [
    { name: 'appears after two 404s', reads: [null, null, null, expected], waits: [1000, 2000], writes: ['refs', 'dispatches'] },
    { name: 'stays missing', reads: Array(7).fill(null), waits: [1000, 2000, 4000, 8000, 16000], error: /does not show the new tag yet/, writes: ['refs'] },
    { name: 'appears on another commit', reads: [null, null, different], waits: [1000], error: /tag changed/, writes: ['refs'] },
    { name: 'existing tag disappears', existing: expected, reads: [expected, null], waits: [], error: /tag changed/, writes: [] },
  ]) await t.test(name, async () => {
    const observedWaits = [];
    const f = autoTagFixture({ existing, onCall: ({ path }) => {
      if (!path.includes('/git/ref/tags/')) return null;
      assert.ok(reads.length, 'unexpected tag read');
      return { handled: true, value: reads.shift() };
    } });
    const result = autoTagRelease({ ...f.options, sleep: async delay => { observedWaits.push(delay); } });
    if (error) await assert.rejects(result, error);
    else assert.equal((await result).status, 'dispatched');
    assert.deepEqual(observedWaits, waits);
    assert.deepEqual(f.writes.map(call => call.path.split('/').at(-1)), writes);
    assert.equal(reads.length, 0);
  });
});

test("auto tag refuses an untrusted event, a mismatched version and an invalid remote branch before writing", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const changes = [
    f => { f.environment.GITHUB_EVENT_NAME = 'pull_request'; },
    f => { f.event.workflow_run.conclusion = 'failure'; },
    f => { f.event.workflow_run.status = 'in_progress'; },
    f => { f.event.workflow_run.event = 'pull_request'; },
    f => { f.event.workflow_run.head_repository.full_name = 'attacker/fork'; },
    f => { f.event.workflow_run.path = '.github/workflows/other.yml'; },
    f => { f.event.workflow_run.run_attempt = 0; },
    f => { f.options.checkoutCommit = 'c'.repeat(40); },
    f => { f.event.repository.full_name = 'attacker/fork'; },
    f => { f.event.repository.default_branch = 'feature'; },
    f => { f.event.workflow_run.head_sha = 'c'.repeat(40); },
    f => { f.event.workflow_run.head_branch = 'feature'; },
    f => { f.packageInfo.version = '1.2.3-rc.1'; },
    f => { f.packageInfo.name = '@malicious/other'; },
    f => { f.lock.version = '9.0.0'; },
    f => { f.lock.packages[''].version = '9.0.0'; },
  ];
  for (const change of changes) {
    const f = autoTagFixture(); change(f);
    await assert.rejects(autoTagRelease(f.options)); assert.deepEqual(f.writes, []);
  }
  const f = autoTagFixture({ onCall: ({ path }) => path.includes('/git/ref/heads/') ? { handled: true, value: { object: { type: 'commit', sha: 'd'.repeat(40) } } } : null });
  assert.equal((await autoTagRelease(f.options)).reason, 'branch-advanced'); assert.deepEqual(f.writes, []);
});

test("auto tag does not move a published version and rejects a collision or unavailable history", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const existing = { object: { type: 'commit', sha: 'c'.repeat(40) } };
  const published = { tag_name: 'v1.2.3', draft: false };
  const absent = autoTagFixture({ beforeVersion: version });
  assert.equal((await autoTagRelease(absent.options)).status, 'dispatched');
  let f = autoTagFixture({ beforeVersion: version, existing, release: published });
  assert.equal((await autoTagRelease(f.options)).reason, 'version-already-released'); assert.deepEqual(f.writes, []);
  f = autoTagFixture({ beforeVersion: '1.2.2', existing, release: published });
  await assert.rejects(autoTagRelease(f.options), /another commit/); assert.deepEqual(f.writes, []);
  f = autoTagFixture({ beforeVersion: version, existing });
  await assert.rejects(autoTagRelease(f.options), /no published release/); assert.deepEqual(f.writes, []);
  f = autoTagFixture({ onCall: ({ path }) => path.includes('/contents/package.json?') ? { handled: true, value: null } : null });
  await assert.rejects(autoTagRelease(f.options), /previous version is not available/); assert.deepEqual(f.writes, []);
});

test("auto tag checks the exact CI run and the current artifact before any change", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const badRuns = [
    { ...run, conclusion: 'failure' }, { ...run, status: 'in_progress' },
    { ...run, run_attempt: 3 }, { ...run, head_sha: 'd'.repeat(40) },
    { ...run, event: 'pull_request' }, { ...run, head_repository: { full_name: 'attacker/fork' } },
  ];
  for (const bad of badRuns) {
    const f = autoTagFixture({ onCall: ({ path }) => path.endsWith('/actions/runs/42') ? { handled: true, value: bad } : null });
    await assert.rejects(autoTagRelease(f.options), /source CI run/); assert.deepEqual(f.writes, []);
  }
  for (const artifacts of [[], [{ id: 50, name: `agentdevkit-${commit}-1`, expired: false }], [{ id: 50, name: `agentdevkit-${commit}-2`, expired: true }]]) {
    const f = autoTagFixture({ onCall: ({ path }) => path.includes('/actions/runs/42/artifacts') ? { handled: true, value: { artifacts } } : null });
    await assert.rejects(autoTagRelease(f.options), /artifact/); assert.deepEqual(f.writes, []);
  }
});

test("auto tag blocks a version downgrade using integer comparison without overflow", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  for (const [currentVersion, beforeVersion] of [
    ['1.2.3', '1.2.4'], ['1.9.9', '2.0.0'],
    ['99999999999999999999.1.1', '100000000000000000000.0.0'],
    ['1.9007199254740992.2', '1.9007199254740993.0'],
  ]) {
    const f = autoTagFixture({ currentVersion, beforeVersion });
    await assert.rejects(autoTagRelease(f.options), /lower than the previous one/); assert.deepEqual(f.writes, []);
  }
  const f = autoTagFixture({ currentVersion: '100000000000000000000.0.0', beforeVersion: '99999999999999999999.99.99' });
  assert.equal((await autoTagRelease(f.options)).status, 'dispatched');
});

test("a higher tag blocks publication even without a version change; pre-releases are skipped", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  let f = autoTagFixture({ currentVersion: '1.2.3', beforeVersion: '1.2.3', onCall: ({ path }) => path.endsWith('/git/matching-refs/tags/v') ? { handled: true, value: [{ ref: 'refs/tags/v1.2.4' }] } : null });
  await assert.rejects(autoTagRelease(f.options), /lower than an existing tag/); assert.deepEqual(f.writes, []);
  f = autoTagFixture({ onCall: ({ path }) => path.endsWith('/git/matching-refs/tags/v') ? { handled: true, value: [{ ref: 'refs/tags/v9.9.9-rc.1' }, { ref: 'refs/tags/v1.2.2' }, { ref: 'refs/tags/other' }] } : null });
  assert.equal((await autoTagRelease(f.options)).status, 'dispatched');
  f = autoTagFixture({ existing: { object: { type: 'commit', sha: commit } }, onCall: ({ path }) => path.endsWith('/git/matching-refs/tags/v') ? { handled: true, value: [{ ref: 'refs/tags/v2.0.0' }] } : null });
  await assert.rejects(autoTagRelease(f.options), /lower than an existing tag/); assert.deepEqual(f.writes, []);
});

test("auto tag resumes a tag on the same commit and does not dispatch an existing or running release", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const existing = { object: { type: 'commit', sha: commit } };
  let f = autoTagFixture({ existing });
  assert.deepEqual(await autoTagRelease(f.options), { status: 'dispatched', tag: 'v1.2.3', sourceCommit: commit, created: false });
  assert.equal(f.writes.length, 1); assert.match(f.writes[0].path, /dispatches$/);
  f = autoTagFixture({ existing, release: { tag_name: 'v1.2.3', draft: false } });
  assert.equal((await autoTagRelease(f.options)).reason, 'release-exists'); assert.deepEqual(f.writes, []);
  f = autoTagFixture({ existing, release: { tag_name: 'v1.2.3', draft: true } });
  await assert.rejects(autoTagRelease(f.options), /incomplete/); assert.deepEqual(f.writes, []);
  const active = { head_sha: commit, head_branch: 'v1.2.3', path: '.github/workflows/release.yml', status: 'in_progress', repository: { full_name: repository }, head_repository: { full_name: repository } };
  f = autoTagFixture({ existing, runs: [active] });
  assert.equal((await autoTagRelease(f.options)).reason, 'release-in-progress'); assert.deepEqual(f.writes, []);
});

test("auto tag handles annotated tags, races and errors without moving refs", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  const annotated = { object: { type: 'tag', sha: 'c'.repeat(40) } };
  let f = autoTagFixture({ existing: annotated, onCall: ({ path }) => path.includes('/git/tags/') ? { handled: true, value: { object: { type: 'commit', sha: commit } } } : null });
  assert.equal((await autoTagRelease(f.options)).status, 'dispatched');
  f = autoTagFixture({ onCall: ({ method, path, setTag }) => {
    if (method === 'POST' && path.endsWith('/git/refs')) { setTag({ object: { type: 'commit', sha: commit } }); throw new Error('GitHub POST failed: HTTP 409.'); }
    return null;
  } });
  assert.equal((await autoTagRelease(f.options)).status, 'dispatched');
  f = autoTagFixture({ onCall: ({ method, path, setTag }) => {
    if (method === 'POST' && path.endsWith('/git/refs')) { setTag({ object: { type: 'commit', sha: commit } }); throw new Error('GitHub POST failed: HTTP 422.'); }
    return null;
  } });
  assert.equal((await autoTagRelease(f.options)).status, 'dispatched');
  f = autoTagFixture({ onCall: ({ method, path, setTag }) => {
    if (method === 'POST' && path.endsWith('/git/refs')) { setTag({ object: { type: 'commit', sha: 'd'.repeat(40) } }); throw new Error('GitHub POST failed: HTTP 422.'); }
    return null;
  } });
  await assert.rejects(autoTagRelease(f.options), /HTTP 422/); assert.equal(f.writes.length, 1);
  f = autoTagFixture({ onCall: ({ method, path }) => { if (method === 'POST' && path.endsWith('/git/refs')) throw new Error('GitHub POST failed: HTTP 403.'); return null; } });
  await assert.rejects(autoTagRelease(f.options), /HTTP 403/); assert.equal(f.writes.length, 1);
  f = autoTagFixture({ onCall: ({ method, path }) => { if (method === 'POST' && path.endsWith('/dispatches')) throw new Error('GitHub POST failed: HTTP 503.'); return null; } });
  await assert.rejects(autoTagRelease(f.options), /HTTP 503/); assert.equal(f.writes.length, 2);
});

test("a tag created after CI finished stays publishable if the branch advances; a moved tag blocks dispatch", async () => {
  const { autoTagRelease } = await import('../scripts/release/auto-tag.mjs');
  let branchReads = 0;
  let f = autoTagFixture({ onCall: ({ path }) => {
    if (path.includes('/git/ref/heads/')) return { handled: true, value: { object: { type: 'commit', sha: ++branchReads === 1 ? commit : 'd'.repeat(40) } } };
    return null;
  } });
  assert.equal((await autoTagRelease(f.options)).status, 'dispatched'); assert.equal(branchReads, 1);
  let tagReads = 0;
  f = autoTagFixture({ onCall: ({ path }) => {
    if (path.includes('/git/ref/tags/') && ++tagReads === 2) return { handled: true, value: { object: { type: 'commit', sha: 'd'.repeat(40) } } };
    return null;
  } });
  await assert.rejects(autoTagRelease(f.options), /tag changed/);
  assert.deepEqual(f.writes.map(x => x.path), [`/repos/${repository}/git/refs`]);
});

test("the real workflow creates the tag only after CI completes and dispatches the release without waiting", () => {
  const workflow = readFileSync(join(root, '.github/workflows/auto-release.yml'), 'utf8');
  const job = workflow.split('\n  tag:\n')[1];
  assert.ok(job, 'tag job missing');
  assert.match(workflow, /workflow_run:/);
  assert.match(workflow, /workflows:\s*\[CI\]/);
  assert.match(workflow, /types:\s*\[completed\]/);
  assert.match(workflow, /group:\s*automatic-release-\$\{\{\s*github\.event\.workflow_run\.event\s*\}\}-\$\{\{\s*github\.event\.workflow_run\.head_repository\.full_name\s*\}\}-\$\{\{\s*github\.event\.workflow_run\.head_branch\s*\}\}/);
  assert.match(job, /github\.event\.workflow_run\.conclusion\s*==\s*'success'/);
  assert.match(job, /github\.event\.workflow_run\.event\s*==\s*'push'/);
  assert.match(job, /github\.event\.repository\.default_branch/);
  assert.match(job, /ref:\s*\$\{\{\s*github\.event\.workflow_run\.head_sha\s*\}\}/);
  assert.match(job, /persist-credentials:\s*false/);
  assert.match(job, /contents:\s*write/);
  assert.match(job, /actions:\s*write/);
  assert.match(job, /node scripts\/release\/auto-tag\.mjs/);
  assert.doesNotMatch(job, /gh run watch|workflow.*wait/);
});

test("a retry of any required job rebuilds the distribution for the new attempt", () => {
  const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
  const job = name => workflow.split(`\n  ${name}:\n`)[1].split(/^  [\w-]+:\s*$/m)[0];
  const full = job('full'), release = job('package');
  assert.match(full, /^    needs: distribution$/m);
  assert.match(full, /^    if: needs\.distribution\.outputs\.validate == 'true' && \(github\.event_name != 'push' \|\| needs\.distribution\.outputs\.build == 'false'\)$/m);
  assert.match(full, /^    steps: &full_steps$/m);
  assert.match(release, /^    if: github\.event_name == 'push' && needs\.distribution\.outputs\.build == 'true'$/m);
  assert.match(release, /^    steps: \*full_steps$/m);
  // A failed or individually retried matrix cell, language check or
  // scope decision must invalidate the package. Skipped jobs cannot block it.
  assert.match(release, /^    needs: \[distribution, language, verify\]$/m);
  for (const body of [full, release]) {
    assert.match(body, /^    runs-on: ubuntu-latest$/m);
    assert.match(body, /^    timeout-minutes: 60$/m);
  }
  assert.match(full, /^          node-version: 'lts\/-1'$/m);
  assert.match(full, /^          sudo apt-get install -y attr acl$/m);
  assert.match(full, /^          sudo -- "\$node_path" scripts\/release\/pipeline\.mjs native-linux-ownership$/m);
  assert.match(full, /^          NODE_OPTIONS: ''$/m);
  assert.match(full, /^          ADK_REQUIRE_LINUX_XATTR: '1'$/m);
  assert.match(full, /^          ADK_BUILD_DISTRIBUTION: \$\{\{ needs\.distribution\.outputs\.build \}\}$/m);
  assert.match(full, /^        run: node scripts\/release\/pipeline\.mjs full --github-output$/m);
  assert.match(full, /^        id: verify$/m);
  assert.match(full, /^        if: needs\.distribution\.outputs\.build == 'true'$/m);
  assert.match(full, /^          name: agentdevkit-\$\{\{ github\.sha \}\}-\$\{\{ github\.run_attempt \}\}$/m);
  assert.match(full, /^          path: \$\{\{ steps\.verify\.outputs\.artifact_path \}\}$/m);
  assert.match(full, /^          if-no-files-found: error$/m);
  assert.match(full, /^          overwrite: false$/m);
  assert.equal(workflow.match(/uses: actions\/upload-artifact@/g)?.length, 1);
});

test('docs: heading anchors use visible text around inline markup', () => {
  const headings = [
    '# <span title="2 > 1">[Café](guide.md)</span>',
    "## <em title='x > y'>Café</em><!-- note > here -->",
    '## A<!-- hidden -->B<br/>C',
    '## A < B > C',
    '## Keep <unfinished',
  ];
  assert.deepEqual(outline(headings.join('\n')).map(item => item.anchor),
    ['café', 'café-1', 'abc', 'a--b--c', 'keep-unfinished']);
});

test('docs: local link anchors and translation structure', t => {
  const directory = join(fixture(t), 'docs-check');
  const put = (path, text) => { mkdirSync(dirname(join(directory, path)), { recursive: true }); writeFileSync(join(directory, path), text); return join(directory, path); };
  const guide = (title, section, link = '') => `---\ndescription: Fixture.\n---\n\n# ${title}\n\n## ${section}\n\n\`\`\`console\nnpx kit init\n\`\`\`\n\n## ${section}\n${link}`;
  const source = put('docs/guides/cli.md', guide('CLI', 'Café `--json` and naïve output', '\n[top](#cli) [repeated](#café---json-and-naïve-output-1)\n'));
  const readme = put('README.md', '# Kit\n\n[options](docs/guides/cli.md#café---json-and-naïve-output) [code](src/cli.mjs#L10) [outside](https://example.com/#x)\n');
  const portuguese = put('docs/pt-BR/guides/cli.md', guide('CLI', 'Localized `--json` output'));
  assert.deepEqual(outline(readFileSync(source, 'utf8')).map(item => item.label), ['h1', 'h2', 'code:console', 'h2']);
  assert.deepEqual(checkAnchors(directory, [source, readme, portuguese]), { checked: 3, problems: [] });
  const broken = put('docs/guides/broken.md', '# Broken\n\n[a](cli.md#naïve-missing) [b](#missing)\n\n```md\n[c](#inside-code)\n```\n');
  assert.deepEqual(checkAnchors(directory, [broken]).problems,
    ['Missing anchor: docs/guides/broken.md -> cli.md#naïve-missing', 'Missing anchor: docs/guides/broken.md -> #missing']);
  assert.deepEqual(checkTranslations(directory, [source, readme, portuguese]), { compared: 1, problems: [] });
  const spanish = put('docs/es/guides/cli.md', '# CLI\n\n### Opciones\n\n```sh\nnpx kit init\n```\n');
  assert.match(checkTranslations(directory, [spanish]).problems[0], /^Structure differs from the source: docs\/es\/guides\/cli\.md vs docs\/guides\/cli\.md; block 2: expected h2, found h3/);
  put('docs/es/guides/cli.md', '# CLI\n\n## Opciones\n\n```sh\nnpx kit init\n```\n\n## Opciones\n');
  assert.match(checkTranslations(directory, [spanish]).problems[0], /block 3: expected code:console, found code:sh/);
  put('docs/es/guides/cli.md', '# CLI\n\n## Opciones\n\n```console\nnpx kit init\n```\n\n## Opciones\n\n## Extra\n');
  assert.match(checkTranslations(directory, [spanish]).problems[0], /block 5: expected end, found h2/);
  assert.deepEqual(checkTranslations(directory, [put('README.es.md', '# Kit\n'), put('docs/pt-BR/guides/orphan.md', '# Orphan\n')]),
    { compared: 1, problems: ['Translation without source: docs/pt-BR/guides/orphan.md -> docs/guides/orphan.md'] });
  // Each kind of translation points back at its English document.
  assert.deepEqual(['README.pt-BR.md', 'tests/README.es.md', 'docs/pt-BR/CHANGELOG.md', 'docs/es/CONTRIBUTING.md', '.github/PULL_REQUEST_TEMPLATE/es.md', 'docs/pt-BR/kit/README.md', 'docs/es/kit/skills/x/SKILL.md', 'docs/guides/cli.md'].map(translationSource),
    ['README.md', 'tests/README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', '.github/PULL_REQUEST_TEMPLATE.md', '.pbai4devs/README.md', '.pbai4devs/skills/x/SKILL.md', null]);
  // A kit mirror has the structure of its hub document.
  const rule = put('.pbai4devs/rules/x/RULE.md', '# Rule\n\n## Scope\n');
  const mirror = put('docs/es/kit/rules/x/RULE.md', '# Regla\n\n## Alcance\n');
  assert.deepEqual(checkTranslations(directory, [rule, mirror]), { compared: 1, problems: [] });
  put('docs/es/kit/rules/x/RULE.md', '# Regla\n');
  assert.match(checkTranslations(directory, [mirror]).problems[0], /^Structure differs from the source: docs\/es\/kit\/rules\/x\/RULE\.md vs \.pbai4devs\/rules\/x\/RULE\.md; block 2: expected h2, found end/);
});

test('docs check requires the kit documents in the three languages', t => {
  const directory = join(fixture(t), 'docs-kit');
  const put = (path, text) => { mkdirSync(dirname(join(directory, path)), { recursive: true }); writeFileSync(join(directory, path), text); };
  put('.pbai4devs/state/README.md', '# State\n');
  put('docs/maintainers/languages.md', '# Languages\n');
  put('docs/pt-BR/kit/state/README.md', '# Estado\n');
  assert.throws(() => checkDocumentation(directory), { message: 'Missing es documentation for .pbai4devs/state/README.md: docs/es/kit/state/README.md' });
  put('docs/es/kit/state/README.md', '# Estado\n');
  assert.equal(checkDocumentation(directory), 'anchors=0; translations=2; documentation=passed');
});

test('docs check reads the versioned sources even when the checkout has local kit state', t => {
  const directory = join(fixture(t), 'docs-state');
  const put = (path, text) => { mkdirSync(dirname(join(directory, path)), { recursive: true }); writeFileSync(join(directory, path), text); return join(directory, path); };
  put('.pbai4devs/state/README.md', '# State\n');
  // Left by `npm run agents:sync`; it must not narrow the collection to the hub.
  put('.pbai4devs/state/derived.json', JSON.stringify({ schemaVersion: 1, entries: {} }));
  put('docs/guides/cli.md', '# CLI\n\n<a id="Top"></a>\n\n[top](#Top) [a](#missing)\n');
  put('docs/pt-BR/guides/cli.md', '# CLI\n\n## Extra\n');
  assert.throws(() => checkDocumentation(directory), error => {
    assert.deepEqual(error.message.split('\n'), [
      'Missing anchor: docs/guides/cli.md -> #missing',
      'Structure differs from the source: docs/pt-BR/guides/cli.md vs docs/guides/cli.md; block 2: expected end, found h2 (headings and code blocks must be in the same order).',
    ]);
    return true;
  });
  put('docs/guides/cli.md', '# CLI\n\n<a id="Top"></a>\n\n[top](#Top)\n');
  put('docs/pt-BR/guides/cli.md', '# CLI\n');
  assert.equal(checkDocumentation(directory), 'anchors=1; translations=1; documentation=passed');
});
