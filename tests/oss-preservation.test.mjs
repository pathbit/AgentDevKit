import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { completeProjectRecovery, inspectProjectRecovery, startProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { applyPlan } from '../src/install.mjs';
import { checkDoctorIssues, checkExcludeOrigin, checkHumanExcludeBytes, checkNativeOwnership, checkOriginals, checkPreservedLinks, checkPreservedManagedEdit, checkStandaloneSync, checkSyncIssues, classifyIgnoreStatus, environment, fileSnapshot, gitSnapshot, hash, linkedDirectoryPaths, mayAliasPath, outputDirectory, parseCliResult, prepareOutput, stateJson, workspace } from './oss-compatibility.mjs';
import { readRegularEntrypoint } from './upgrade-packages.mjs';

test("the upgrade proof refuses a link that appears to keep the mode and content of the note", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-upgrade-entry-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = 'AGENTS.md', absolute = join(root, path), content = Buffer.from('Human instruction.\n');
  writeFileSync(absolute, content);
  const original = fileSnapshot(root, path);
  assert.deepEqual(readRegularEntrypoint(root, path, original), content);
  const lstat = fs.lstatSync, read = fs.readFileSync;
  let reads = 0;
  t.mock.method(fs, 'lstatSync', (file, ...args) => {
    const stat = lstat(file, ...args);
    return file === absolute ? { ...stat, isFile: () => false, isSymbolicLink: () => true } : stat;
  });
  t.mock.method(fs, 'readFileSync', (file, ...args) => {
    if (file === absolute) reads++;
    return read(file, ...args);
  });
  syncBuiltinESMExports();
  try {
    assert.throws(() => readRegularEntrypoint(root, path, original), /must remain a regular file/);
    assert.equal(reads, 0);
  } finally { t.mock.restoreAll(); syncBuiltinESMExports(); }
});

test("visible artifacts are observed and Git failures are refused", () => {
  assert.deepEqual(classifyIgnoreStatus('tmp/probe', 0), { path: 'tmp/probe', ignored: true, status: 0 });
  assert.deepEqual(classifyIgnoreStatus('tmp/probe', 1), { path: 'tmp/probe', ignored: false, status: 1 });
  assert.throws(() => classifyIgnoreStatus('tmp/probe', 128), /Could not query ignore/);
  assert.throws(() => classifyIgnoreStatus('tmp/probe', null), /Could not query ignore/);
});

test("the human exclude proof requires the exact rule and origin", () => {
  const valid = '.git/info/exclude:2:/oss-human-private/\toss-human-private/probe\n';
  assert.doesNotThrow(() => checkExcludeOrigin(valid));
  assert.throws(() => checkExcludeOrigin(valid.replace('.git/info/exclude', '.gitignore')), /was not the effective rule/);
  assert.throws(() => checkExcludeOrigin(valid.replace('/oss-human-private/', '!/oss-human-private/')), /was not the effective rule/);
  assert.throws(() => checkExcludeOrigin(valid + valid), /was not the effective rule/);
});

test("doctor must identify exactly the visible private fixture without omitting other failures", () => {
  const path = '.opencode/settings.local.json';
  const extra = [{ code: 'ignore-ambiguous', path: '.gitignore: !*.cache/' }];
  assert.doesNotThrow(() => checkDoctorIssues({ issues: [{ code: 'private-file-visible', path }] }, path, false));
  assert.doesNotThrow(() => checkDoctorIssues({ issues: [] }, path, true));
  assert.doesNotThrow(() => checkDoctorIssues({ issues: [{ code: 'private-file-visible', path }, ...extra] }, path, false, extra));
  assert.doesNotThrow(() => checkDoctorIssues({ issues: [...extra, { code: 'private-file-visible', path }] }, path, false, extra));
  assert.doesNotThrow(() => checkDoctorIssues({ issues: extra }, path, true, extra));
  assert.throws(() => checkDoctorIssues({ issues: [] }, path, false), /missing or unexpected issues/);
  assert.throws(() => checkDoctorIssues({ issues: [{ code: 'private-file-visible', path }, { code: 'broken' }] }, path, false), /missing or unexpected issues/);
  assert.throws(() => checkDoctorIssues({ issues: [{ code: 'private-file-visible', path: 'other' }] }, path, false), /missing or unexpected issues/);
  assert.throws(() => checkDoctorIssues({ issues: [{ code: 'private-file-visible', path }] }, path, false, extra), /missing or unexpected issues/);
  assert.throws(() => checkDoctorIssues({ issues: [...extra, ...extra, { code: 'private-file-visible', path }] }, path, false, extra), /missing or unexpected issues/);
  assert.throws(() => checkDoctorIssues({}, path, true), /missing or unexpected issues/);
});

test("sync separates visibility warnings from errors beyond the private fixture", () => {
  const path = '.opencode/settings.local.json';
  const extraIssue = { code: 'ignore-ambiguous', path: '.gitignore: !*.cache/' };
  const value = { conflicts: [], localIgnore: { pending: [{ code: 'output-visible', path: 'AGENTS.md' }, { code: 'private-file-visible', path }], trackedOutputs: [] } };
  assert.doesNotThrow(() => checkSyncIssues(value, path, false));
  const expected = structuredClone(value); expected.localIgnore.pending.push(extraIssue);
  assert.doesNotThrow(() => checkSyncIssues(expected, path, false, [extraIssue]));
  expected.localIgnore.pending.reverse();
  assert.doesNotThrow(() => checkSyncIssues(expected, path, false, [extraIssue]));
  assert.doesNotThrow(() => checkSyncIssues({ conflicts: [], localIgnore: { pending: [extraIssue], trackedOutputs: [] } }, path, true, [extraIssue]));
  const extra = structuredClone(value); extra.localIgnore.pending.push({ code: 'ignore-ambiguous', path: '.gitignore' });
  assert.throws(() => checkSyncIssues(extra, path, false), /missing or unexpected issues/);
  const tracked = structuredClone(value); tracked.localIgnore.trackedOutputs.push('.claude/secret');
  assert.throws(() => checkSyncIssues(tracked, path, false), /tracked artifacts/);
  assert.throws(() => checkSyncIssues(value, path, true), /missing or unexpected issues/);
});

test("the standalone sync check compares summary, order, and truncation with the full JSON", () => {
  const summary = '0 outdated; 0 stale; 0 conflicts; 0 missing native sources; 0 old documents; 0 derived indexes; 0 gitignores; ';
  const path = '.opencode/settings.local.json';
  const result = pending => ({ localIgnore: { pending } });
  const single = result([{ code: 'private-file-visible', path }]);
  assert.doesNotThrow(() => checkStandaloneSync(`${summary}1 local excludes.\nPending: private-file-visible: ${path}\n`, single));
  assert.doesNotThrow(() => checkStandaloneSync(`${summary}0 local excludes.\n`, result([])));

  const shortPending = [
    { code: 'private-file-visible', path },
    { code: 'private-file-visible', path: '.agents/.Cache/.agentdevkit-ignore-probe' },
    { code: 'ignore-ambiguous', path: '.gitignore: !*.[Cc]ache/' },
  ];
  const short = `${summary}3 local excludes.\nPending: private-file-visible: ${path}\nPending: private-file-visible: .agents/.Cache/.agentdevkit-ignore-probe\nPending: ignore-ambiguous: .gitignore: !*.[Cc]ache/\n`;
  assert.doesNotThrow(() => checkStandaloneSync(short, result(shortPending)));
  assert.throws(() => checkStandaloneSync(short.replace('3 local excludes', '2 local excludes'), result(shortPending)), /unexpected changes or issues/);

  const longPending = [
    ...Array.from({ length: 13 }, (_, index) => ({ code: 'private-file-visible', path: `.client-${index}/settings.local.json` })),
    { code: 'artifact-unprotected', path: '.agent-tests/probe' },
    { code: 'output-visible', path: 'AGENTS.md' },
  ];
  const visible = longPending.slice(0, 12).map(item => `Pending: ${item.code}: ${item.path}`).join('\n');
  const long = `${summary}13 local excludes.\n${visible}\n+3; use agentdevkit sync --check --json for details.\n`;
  assert.doesNotThrow(() => checkStandaloneSync(long, result(longPending)));
  assert.throws(() => checkStandaloneSync(long.replace('+3;', '+2;'), result(longPending)), /differs from the full JSON/);
  assert.throws(() => checkStandaloneSync(long.replace('Pending: private-file-visible: .client-0/settings.local.json', 'Pending: ignore-ambiguous: unexpected'), result(longPending)), /Unexpected pending preview/);
});

test("the OSS environment does not inherit the host XDG ignore file", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-xdg-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const output = join(root, 'output'), foreign = join(root, 'foreign'), project = join(root, 'project');
  mkdirSync(output); mkdirSync(join(foreign, 'git'), { recursive: true }); mkdirSync(project);
  writeFileSync(join(foreign, 'git', 'ignore'), '.claude/settings.local.json\n');
  assert.equal(spawnSync('git', ['init', '-q', '--template=', project]).status, 0);
  const isolated = environment(output);
  const command = env => spawnSync('git', ['-C', project, 'check-ignore', '--no-index', '--quiet', '--', '.claude/settings.local.json'], { env }).status;
  assert.equal(command({ ...isolated, XDG_CONFIG_HOME: foreign }), 0);
  assert.equal(command(isolated), 1);
});

function outputFixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'agentdevkit-oss-output-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const environment = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
  const git = (args, env = environment) => {
    const result = spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', root, ...args], { env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr); return result;
  };
  git(['init', '--quiet', '--template=']);
  writeFileSync(join(root, '.gitignore'), 'tmp/\n');
  git(['add', '.gitignore']);
  return { root, environment, git, target: 'tmp/oss/run', index: join(root, '.git/index'), config: join(root, '.git/config') };
}

test("the broad EF6 exception can reopen a cache inside the client", t => {
  const f = outputFixture(t), cache = join(f.root, '.claude/.Cache');
  mkdirSync(cache, { recursive: true }); writeFileSync(join(cache, 'probe'), 'fixture\n');
  const visible = () => f.git(['-c', 'core.excludesFile=', 'status', '--short', '--untracked-files=all']).stdout.split('\n').some(line => line.endsWith('.claude/.Cache/probe'));
  writeFileSync(join(f.root, '.gitignore'), '*.[Cc]ache\n');
  assert.equal(visible(), false);
  writeFileSync(join(f.root, '.gitignore'), '*.[Cc]ache\n!*.[Cc]ache/\n');
  assert.equal(visible(), true);
});

test("the OSS destination respects the effective ignore and refuses redirected Git without changing the index", t => {
  const f = outputFixture(t), originalIndex = readFileSync(f.index), originalConfig = readFileSync(f.config);
  for (const name of ['GIT_DIR', 'git_work_tree', 'GIT_INDEX_FILE', 'git_common_dir']) {
    const value = name.toUpperCase() === 'GIT_INDEX_FILE' ? f.index : name.toUpperCase() === 'GIT_WORK_TREE' ? f.root : join(f.root, '.git');
    assert.throws(() => outputDirectory(f.target, { root: f.root, environment: { ...f.environment, [name]: value } }), /redirected/);
    assert.equal(existsSync(join(f.root, f.target)), false);
  }
  assert.equal(outputDirectory(f.target, { root: f.root, environment: f.environment }), join(realpathSync.native(f.root), f.target));
  assert.equal(existsSync(join(f.root, f.target)), false);
  assert.deepEqual(readFileSync(f.index), originalIndex);
  assert.deepEqual(readFileSync(f.config), originalConfig);

  writeFileSync(join(f.root, '.gitignore'), '# no local ignore\n');
  const excludes = join(f.root, 'global-ignore'), config = join(f.root, 'global-gitconfig');
  writeFileSync(excludes, 'tmp/\n');
  writeFileSync(config, `[core]\n\texcludesFile = ${JSON.stringify(excludes)}\n`);
  assert.equal(outputDirectory(f.target, { root: f.root, environment: { ...f.environment, GIT_CONFIG_GLOBAL: config } }), join(realpathSync.native(f.root), f.target));
  writeFileSync(excludes, '');
  assert.throws(() => outputDirectory(f.target, { root: f.root, environment: { ...f.environment, GIT_CONFIG_GLOBAL: config } }), /must ignore/);
  assert.deepEqual(readFileSync(f.index), originalIndex);
  assert.deepEqual(readFileSync(f.config), originalConfig);
});

test("OSS path comparison handles Windows short names without a tilde and tells real entries apart", t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'oss-short-name-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const staged = 'tmp/ALT/human', target = 'tmp/long-directory/run';
  mkdirSync(join(root, 'tmp'));
  assert.equal(mayAliasPath(staged, target, { root, platform: 'win32' }), true);
  assert.equal(mayAliasPath(staged, target, { root, platform: 'linux' }), false);
  mkdirSync(join(root, 'tmp', 'long-directory'));
  assert.equal(mayAliasPath(staged, target, { root, platform: 'win32' }), false);
  mkdirSync(join(root, 'tmp', 'ALT'));
  assert.equal(mayAliasPath(staged, target, { root, platform: 'win32' }), false);
  assert.equal(mayAliasPath('tmp/LONGDI~1/human', target, { root, platform: 'win32' }), existsSync(join(root, 'tmp', 'LONGDI~1')));
});

test("the OSS flow simulated on Windows accepts a missing output ancestor and an existing staged src", t => {
  const f = outputFixture(t);
  mkdirSync(join(f.root, 'src')); writeFileSync(join(f.root, 'src/file.js'), 'human\n');
  f.git(['add', '--', 'src/file.js']);
  const index = readFileSync(f.index), descriptor = Object.getOwnPropertyDescriptor(process, 'platform');
  try {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    assert.equal(mayAliasPath('src/file.js', f.target, { root: f.root }), false);
    assert.equal(mayAliasPath('ALT/file.js', f.target, { root: f.root }), true);
    const output = outputDirectory(f.target, { root: f.root, environment: f.environment });
    prepareOutput(output, f.root).verifyOutput();
  } finally { Object.defineProperty(process, 'platform', descriptor); }
  assert.equal(readFileSync(join(f.root, 'src/file.js'), 'utf8'), 'human\n');
  assert.deepEqual(readFileSync(f.index), index);
});

test('native or simulated Windows refuses a missing staged short name in the OSS destination', t => {
  const f = outputFixture(t), target = 'tmp/long-directory/run';
  mkdirSync(join(f.root, 'tmp'));
  const object = spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', f.root, 'hash-object', '-w', '--stdin'], { env: f.environment, input: 'human', encoding: 'utf8' });
  assert.equal(object.status, 0, object.stderr);
  const add = spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', f.root, 'update-index', '--index-info'], { env: f.environment, input: `100644 ${object.stdout.trim()}\ttmp/ALT/human\n`, encoding: 'utf8' });
  assert.equal(add.status, 0, add.stderr);
  const before = readFileSync(f.index);
  const descriptor = Object.getOwnPropertyDescriptor(process, 'platform');
  try { Object.defineProperty(process, 'platform', { value: 'win32' }); assert.throws(() => outputDirectory(target, { root: f.root, environment: f.environment }), /staged|ambiguous/); }
  finally { Object.defineProperty(process, 'platform', descriptor); }
  assert.equal(existsSync(join(f.root, target)), false); assert.deepEqual(readFileSync(f.index), before);
});

test("the OSS destination rejects conflicting ancestors and Unicode aliases without creating a folder", async t => {
  for (const [staged, target] of [['tmp/oss', 'tmp/oss/run'], ['tmp/oss/Run/human', 'tmp/oss/run'], ['tmp/oss/SS/human', 'tmp/oss/ß']]) await t.test(staged, t => {
    const f = outputFixture(t), file = join(f.root, staged);
    mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, 'human content');
    f.git(['add', '-f', '--', staged]);
    rmSync(join(f.root, 'tmp'), { recursive: true });
    const before = readFileSync(f.index);
    assert.throws(() => outputDirectory(target, { root: f.root, environment: f.environment }), /staged|ambiguous/);
    assert.equal(existsSync(join(f.root, target)), false);
    assert.deepEqual(readFileSync(f.index), before);
  });
});

test("OSS preparation creates an exclusive output with local protection and preserves the index", t => {
  const f = outputFixture(t), index = readFileSync(f.index), config = readFileSync(f.config);
  const output = outputDirectory(f.target, { root: f.root, environment: f.environment });
  const prepared = prepareOutput(output, f.root);
  assert.equal(prepared.outputRoot, output);
  assert.equal(readFileSync(join(output, '.gitignore'), 'utf8'), '# Generated examples stay local.\n*\n');
  assert.doesNotThrow(() => prepared.verifyOutput());
  assert.deepEqual(readFileSync(f.index), index); assert.deepEqual(readFileSync(f.config), config);
  writeFileSync(join(output, '.gitignore'), '# changed protection\n');
  assert.throws(() => prepared.verifyOutput(), /Output protection changed/);
});

test("OSS preparation accepts equivalent paths with short or long names", t => {
  const f = outputFixture(t), index = readFileSync(f.index), config = readFileSync(f.config);
  // GitHub Windows runners often expose TEMP with an 8.3 component. Exercise
  // both spellings when available and the same contract on other platforms.
  const nativeRoot = realpathSync.native(f.root);
  const output = join(nativeRoot, f.target);
  const prepared = prepareOutput(output, f.root);
  assert.equal(prepared.outputRoot, output);
  assert.doesNotThrow(() => prepared.verifyOutput());
  assert.deepEqual(readFileSync(f.index), index); assert.deepEqual(readFileSync(f.config), config);
});

test("OSS preparation refuses an ancestor swapped for a link after validation", t => {
  const f = outputFixture(t), outside = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-outside-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  writeFileSync(join(outside, 'human'), 'preserved');
  mkdirSync(join(f.root, 'tmp'));
  const output = outputDirectory(f.target, { root: f.root, environment: f.environment });
  renameSync(join(f.root, 'tmp'), join(f.root, 'previous-tmp'));
  try { symlinkSync(outside, join(f.root, 'tmp'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip(`Links are unavailable on Windows: ${error.code}`); return; }
    throw error;
  }
  const index = readFileSync(f.index);
  assert.throws(() => prepareOutput(output, f.root), /link/i);
  assert.equal(readFileSync(join(outside, 'human'), 'utf8'), 'preserved');
  assert.equal(existsSync(join(outside, 'oss')), false);
  assert.deepEqual(readFileSync(f.index), index);
});

test("OSS preparation refuses a link in the given path before canonicalizing it", t => {
  const f = outputFixture(t), outside = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-outside-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  try { symlinkSync(outside, join(f.root, 'tmp'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip(`Links are unavailable on Windows: ${error.code}`); return; }
    throw error;
  }
  const index = readFileSync(f.index);
  assert.throws(() => prepareOutput(join(f.root, f.target), f.root), /link/i);
  assert.equal(existsSync(join(outside, 'oss')), false);
  assert.deepEqual(readFileSync(f.index), index);
});

test("OSS queries do not run the configured fsmonitor or change Git", t => {
  const f = outputFixture(t), marker = join(f.root, 'fsmonitor-marker'), hook = join(f.root, 'fsmonitor.sh');
  writeFileSync(hook, '#!/bin/sh\nprintf called >> fsmonitor-marker\nprintf "\\0"\n'); chmodSync(hook, 0o700);
  f.git(['config', 'core.fsmonitor', './fsmonitor.sh']);
  const environment = f.environment;
  const control = spawnSync('git', ['-C', f.root, 'ls-files'], { env: environment, encoding: 'utf8' });
  assert.equal(control.status, 0, control.stderr);
  assert.equal(existsSync(marker), true, 'The control must prove that the hook would run.'); unlinkSync(marker);
  const before = [readFileSync(f.index), readFileSync(f.config)];
  assert.equal(outputDirectory(f.target, { root: f.root, environment }), join(realpathSync.native(f.root), f.target));
  assert.equal(existsSync(marker), false);
  assert.deepEqual([readFileSync(f.index), readFileSync(f.config)], before);
});

test("native human sentinels are not fully adopted even with identical bytes", async t => {
  const paths = ['.claude/skills/human/SKILL.md', '.claude/skills/human/REFERENCE.md', '.claude/agents/reviewer.md', '.claude/settings.local.json'];
  const value = hash('user content');
  assert.doesNotThrow(() => checkNativeOwnership({ files: {}, blocks: { [paths[2]]: value } }, { blocks: { [paths[0]]: value } }, paths));
  for (const path of paths) for (const field of ['main', 'entries', 'outputs', 'files', 'catalogs']) await t.test(`${field}: ${path}`, () => {
    const state = { files: field === 'main' ? { [path]: value } : {} }, derived = field === 'main' ? {} : { [field]: { [path]: value } };
    assert.throws(() => checkNativeOwnership(state, derived, paths), /fully owned/);
  });
});

test("the snapshot includes internal directory targets without following links or accepting external targets", () => {
  const root = join(tmpdir(), 'agentdevkit-oss-link-snapshot');
  const snapshot = { '.codex/skills': { kind: 'symlink', target: '../.claude/skills' },
    '.codex/external': { kind: 'symlink', target: '../../outside' },
    '.codex/chained': { kind: 'symlink', target: '../alias' },
    alias: { kind: 'symlink', target: '.claude/skills' },
    '.claude/skills': { kind: 'directory' }, '.claude/skills/human': { kind: 'directory' },
    '.claude/skills/human/SKILL.md': { kind: 'file' }, '.claude/skills2/other': { kind: 'file' } };
  assert.deepEqual(linkedDirectoryPaths(root, snapshot).sort(), ['.claude/skills', '.claude/skills/human', '.claude/skills/human/SKILL.md'].sort());
});

test("existing links are preserved even without a fallback route in the plan", async t => {
  const link = '.codex/skills', entrypoint = 'CLAUDE.md';
  const snapshot = target => ({ kind: 'symlink', mode: 0o777, target, sha256: hash(target) });
  const before = { [link]: snapshot('../.claude/skills'), [entrypoint]: snapshot('AGENTS.md') };
  const valid = { before, after: structuredClone(before), state: { files: {}, blocks: {} }, derived: {},
    outcome: { plan: [{ path: '.agents/skills/project/demo/SKILL.md', action: 'create' }], preserved: [{ path: entrypoint, reason: 'symbolic-link' }] }, requiredReports: [entrypoint] };
  assert.doesNotThrow(() => checkPreservedLinks(valid));
  for (const [label, change, expected] of [
    ['replaced link', { after: { ...before, [link]: { kind: 'file', mode: 0o777, sha256: hash('../.claude/skills') } } }, /Original link changed/],
    ['changed target', { after: { ...before, [link]: snapshot('../other') } }, /Original link changed/],
    ['changed mode', { after: { ...before, [link]: { ...before[link], mode: 0o700 } } }, /Original link changed/],
    ['file ownership', { state: { files: { [`${link}/demo/SKILL.md`]: 'hash' }, blocks: {} } }, /adopted/],
    ['block ownership', { state: { files: {}, blocks: { [link]: 'hash' } } }, /adopted/],
    ['derived ownership', { derived: { outputs: { [`${link}/demo/SKILL.md`]: 'hash' } } }, /adopted/],
    ['derived block ownership', { derived: { blocks: { [link]: 'hash' } } }, /adopted/],
    ['derived removal', { derived: { removedBlocks: [`${link}/demo/SKILL.md`] } }, /removal state/],
    ['action under a link', { outcome: { ...valid.outcome, plan: [{ path: `${link}/demo/SKILL.md`, action: 'create' }] } }, /The plan changes/],
    ['action on the ancestor', { outcome: { ...valid.outcome, plan: [{ path: '.codex', action: 'remove' }] } }, /The plan changes/],
    ['omitted collision', { outcome: { ...valid.outcome, preserved: [] } }, /colliding link was not reported/],
    ['wrong reason', { outcome: { ...valid.outcome, preserved: [{ path: entrypoint, reason: 'existing-file' }] } }, /colliding link was not reported/],
  ]) await t.test(label, () => assert.throws(() => checkPreservedLinks({ ...valid, ...change }), expected));
});

test("an internal target accepts only regular creations that were planned directly", async t => {
  const root = join(tmpdir(), 'agentdevkit-oss-tree'), link = '.codex/skills', target = '.claude/skills';
  const directory = { kind: 'directory', mode: 0o755 };
  const file = value => ({ kind: 'file', mode: 0o644, sha256: hash(value) });
  const before = { [link]: { kind: 'symlink', mode: 0o777, target: '../.claude/skills', sha256: hash('../.claude/skills') },
    [target]: directory, [`${target}/human.md`]: file('human') };
  const generated = `${target}/project/example/SKILL.md`;
  const after = { ...before, [`${target}/project`]: directory, [`${target}/project/example`]: directory, [generated]: file('planned') };
  const valid = { root, before, after, state: { files: {}, blocks: {} }, derived: {},
    outcome: { plan: [{ path: generated, action: 'create' }], preserved: [] } };
  assert.doesNotThrow(() => checkPreservedLinks(valid));
  for (const [label, change, expected] of [
    ['unplanned file', { after: { ...after, [`${target}/intruder.md`]: file('unexpected') } }, /Unexpected entry/],
    ['unplanned directory', { after: { ...after, [`${target}/intruder`]: directory } }, /Unexpected entry/],
    ['planned empty directory', { after: Object.fromEntries(Object.entries(after).filter(([p]) => p !== generated)) }, /Unexpected entry/],
    ['planned new link', { after: { ...after, [generated]: { kind: 'symlink', mode: 0o777, target: 'other', sha256: hash('other') } } }, /Unexpected entry/],
    ['an update action does not allow creation', { outcome: { ...valid.outcome, plan: [{ path: generated, action: 'update' }] } }, /Unexpected entry/],
    ['a plan through an alias does not allow direct creation', { outcome: { ...valid.outcome, plan: [{ path: `${link}/project/example/SKILL.md`, action: 'create' }] } }, /changes a human link/],
    ['removal of an earlier file', { after: Object.fromEntries(Object.entries(after).filter(([p]) => p !== `${target}/human.md`)) }, /Entry removed/],
    ['replacement of the directory', { after: { ...after, [target]: { kind: 'symlink', mode: 0o777, target: 'elsewhere', sha256: hash('elsewhere') } } }, /Target directory or link changed/],
  ]) await t.test(label, () => assert.throws(() => checkPreservedLinks({ ...valid, ...change }), expected));
  const late = { ...valid, treeBefore: after, after: { ...after, [`${target}/unexpected.md`]: file('late') }, outcome: { plan: [], preserved: [] } };
  assert.throws(() => checkPreservedLinks(late), /Unexpected entry/);
  const adoptedLater = { ...valid, treeBefore: after, after, state: { files: { [`${link}/extra`]: 'hash' }, blocks: {} }, outcome: { plan: [], preserved: [] } };
  assert.throws(() => checkPreservedLinks(adoptedLater), /adopted/);
  const changed = { ...after, [generated]: file('new content') };
  const update = { ...valid, treeBefore: after, after: changed, state: { files: { [generated]: hash('new content') }, blocks: {} }, outcome: { plan: [{ path: generated, action: 'update' }], preserved: [] } };
  assert.doesNotThrow(() => checkPreservedLinks(update));
  assert.throws(() => checkPreservedLinks({ ...update, outcome: { plan: [], preserved: [] } }), /without a proven update/);
  assert.throws(() => checkPreservedLinks({ ...update, state: { files: { [generated]: hash('wrong') }, blocks: {} } }), /without a proven update/);
  assert.throws(() => checkPreservedLinks({ ...update, after: { ...changed, [generated]: { ...changed[generated], mode: 0o600 } } }), /without a proven update/);
  assert.throws(() => checkPreservedLinks({ ...update, after: { ...after, [`${target}/human.md`]: file('changed human') }, treeBefore: after }), /without a proven update/);
});

test("reading state refuses a link at the file or at an ancestor", async t => {
  for (const component of ['.pbai4devs', '.pbai4devs/state', '.pbai4devs/state/agentdevkit.json']) await t.test(component, t => {
    const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-state-link-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const outside = join(root, 'outside'), target = join(root, component);
    mkdirSync(outside); writeFileSync(join(outside, 'sentinel'), '{"outside":true}');
    mkdirSync(join(root, '.pbai4devs/state'), { recursive: true });
    writeFileSync(join(root, '.pbai4devs/state/agentdevkit.json'), '{"inside":true}');
    const isFile = component.endsWith('.json');
    if (isFile) unlinkSync(target); else rmSync(target, { recursive: true });
    try { symlinkSync(isFile ? join(outside, 'sentinel') : outside, target, isFile ? 'file' : process.platform === 'win32' ? 'junction' : 'dir'); }
    catch (error) {
      if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip(`Links are unavailable on Windows: ${error.code}`); return; }
      throw error;
    }
    assert.throws(() => stateJson(root, '.pbai4devs/state/agentdevkit.json'), /Symbolic link|State is not a regular file/);
    assert.equal(readFileSync(join(outside, 'sentinel'), 'utf8'), '{"outside":true}');
  });
});

test("a human file update requires an intact block and preserves the original bytes", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-human-block-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const link = '.codex/skills', destination = '.claude/skills', path = `${destination}/human.md`;
  mkdirSync(join(root, destination), { recursive: true });
  writeFileSync(join(root, path), 'Original human text.\n');
  const original = fileSnapshot(root, path), directory = { kind: 'directory', mode: 0o755 };
  const before = { [link]: { kind: 'symlink', mode: 0o777, target: '../.claude/skills', sha256: hash('../.claude/skills') }, [destination]: directory, [path]: original };
  const block = '<!-- BEGIN AGENTDEVKIT -->\nreference\n<!-- END AGENTDEVKIT -->';
  writeFileSync(join(root, path), `Original human text.\n\n${block}\n`);
  const after = { ...before, [path]: fileSnapshot(root, path) };
  const valid = { root, before, after, state: { files: {}, blocks: { [path]: hash(block) } }, derived: {}, outcome: { plan: [{ path, action: 'update' }], preserved: [] } };
  assert.doesNotThrow(() => checkPreservedLinks(valid));
  writeFileSync(join(root, path), `Lost human change.\n\n${block}\n`);
  assert.throws(() => checkPreservedLinks({ ...valid, after: { ...after, [path]: fileSnapshot(root, path) } }), /without a proven update/);
});

test("OSS verification names the conflicts returned by the CLI without hiding the status", () => {
  const options = { name: 'init-dry-run', expected: 0, version: '0.0.21' };
  const failure = JSON.stringify({ ok: false, version: '0.0.21', conflicts: ['.gitignore: !*.[Cc]ache/'] });
  assert.throws(() => parseCliResult(failure, 1, options), /conflicts: \.gitignore: !\*\.\[Cc\]ache\//);
  assert.throws(() => parseCliResult('not json', 1, options), /not valid JSON/);
  assert.throws(() => parseCliResult(JSON.stringify({ ok: true, version: '0.0.20' }), 0, options), /version that ran/);
  assert.equal(parseCliResult(JSON.stringify({ ok: true, version: '0.0.21' }), 0, options).ok, true);
});

test("OSS verification accepts a preserved human edit and rejects losses or Git changes", async t => {
  const managed = '.pbai4devs/rules/quality/RULE.md', statePath = '.pbai4devs/state/agentdevkit.json';
  const edited = Buffer.from('Preserved human content.\n'), backup = '.pbai4devs/.local/agentdevkit/backups/123-abc';
  const file = value => ({ kind: 'file', mode: 0o644, sha256: hash(value) });
  const before = { '.pbai4devs': { kind: 'directory', mode: 0o755 }, [managed]: file(edited), [statePath]: file('old state'), '.gitignore': file('human ignore'), 'other.txt': file('user data') };
  const backupState = `${backup}/${statePath}`;
  const after = { ...before, [statePath]: file('new state'), '.pbai4devs/.local': { kind: 'directory', mode: 0o755 },
    '.pbai4devs/.local/agentdevkit': { kind: 'directory', mode: 0o755 }, '.pbai4devs/.local/agentdevkit/backups': { kind: 'directory', mode: 0o755 }, [backup]: { kind: 'directory', mode: 0o755 },
    [`${backup}/.pbai4devs`]: { kind: 'directory', mode: 0o755 }, [`${backup}/.pbai4devs/state`]: { kind: 'directory', mode: 0o755 }, [backupState]: before[statePath] };
  const git = { head: 'commit', index: 'staged', indexSha256: hash('binary index'), stagedDiff: 'staged difference', remotes: 'remote', configSha256: hash('config'), exclude: hash('exclude') };
  const valid = { before, after, beforeGit: git, afterGit: { ...git }, managed, edited,
    outcome: { ok: true, conflicts: [], backup, preserved: [{ path: managed, reason: 'edited-managed-file' }] },
    beforeState: { files: { [managed]: hash('original'), 'other.md': hash('other') }, blocks: {}, version: '0.0.21' },
    state: { files: { 'other.md': hash('other') }, blocks: {}, version: '0.0.21' } };
  assert.doesNotThrow(() => checkPreservedManagedEdit(valid));
  for (const [label, change, message] of [
    ['edit', { after: { ...after, [managed]: file('replaced') } }, /edited file or its permissions/],
    ['other', { after: { ...after, 'other.txt': file('changed') } }, /other (preexisting )?files/],
    ['index', { afterGit: { ...git, index: 'changed' } }, /Git/],
    ['index bytes', { afterGit: { ...git, indexSha256: hash('different binary index') } }, /Git/],
    ['ignore', { after: { ...after, '.gitignore': file('changed') } }, /other (preexisting )?files/],
    ['ownership', { state: { ...valid.state, files: { ...valid.state.files, [managed]: hash(edited) } } }, /owned by the kit/],
    ['other ownership', { state: { ...valid.state, files: {} } }, /state changed/],
    ['unreported', { outcome: { ...valid.outcome, preserved: [] } }, /not reported/],
    ['unsafe backup', { outcome: { ...valid.outcome, backup: '../outside' } }, /Backup outside/],
    ['missing backup', { outcome: { ...valid.outcome, backup: undefined } }, /is required/],
    ['missing backup state', { after: Object.fromEntries(Object.entries(after).filter(([p]) => p !== backupState)) }, /backup of the previous state/i],
    ['modified backup state', { after: { ...after, [backupState]: file('different state') } }, /backup of the previous state/i],
    ['backup file link', { after: { ...after, [backupState]: { kind: 'symlink', target: '/outside', mode: 0o777 } } }, /backup of the previous state/i],
    ['backup directory link', { after: { ...after, [`${backup}/.pbai4devs`]: { kind: 'symlink', target: '/outside', mode: 0o777 } } }, /backup path/],
    ['backup mode', { after: { ...after, [backupState]: { ...file('old state'), mode: 0o600 } } }, /backup of the previous state/i],
    ['backup extra', { after: { ...after, [`${backup}/extra.txt`]: file('unexplained') } }, /other (preexisting )?files/],
    ['preexisting backup', { before: { ...before, [backup]: { kind: 'directory', mode: 0o755 } } }, /already existed/],
  ]) await t.test(label, () => assert.throws(() => checkPreservedManagedEdit({ ...valid, ...change }), message));
});

test("OSS verification accepts only the recovery artifacts of the proof update", { timeout: 120000 }, t => {
  const root = realpathSync(mkdtempSync(join(realpathSync(tmpdir()), 'agentdevkit-oss-edit-recovery-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const managed = '.pbai4devs/rules/quality/RULE.md', statePath = '.pbai4devs/state/agentdevkit.json';
  const edited = Buffer.from('Preserved human content.\n');
  const state = { schemaVersion: 1, version: '0.0.31', language: 'pt', files: {}, blocks: {} };
  const beforeState = { ...state, files: { [managed]: hash('original') } };
  const beforeBytes = Buffer.from(JSON.stringify(beforeState) + '\n'), afterBytes = Buffer.from(JSON.stringify(state) + '\n');
  mkdirSync(join(root, '.pbai4devs/rules/quality'), { recursive: true });
  mkdirSync(join(root, '.pbai4devs/state'), { recursive: true });
  writeFileSync(join(root, managed), edited);
  writeFileSync(join(root, statePath), beforeBytes);
  writeFileSync(join(root, '__proto__'), 'human file with an unusual name');
  completeProjectRecovery(startProjectRecovery(root, []));
  const previousRecovery = inspectProjectRecovery(root), before = workspace(root);
  assert.ok(Object.hasOwn(before, '__proto__'));
  const { backup } = applyPlan({
    target: root, canApply: true, language: 'pt', localIgnore: { edits: [] }, retiredRoots: [],
    changes: [{ path: statePath, action: 'update', beforeHash: hash(beforeBytes), content: afterBytes }],
  });
  const after = workspace(root), git = { indexSha256: hash('immutable index') };
  const valid = { root, previousRecovery, before, after, beforeGit: git, afterGit: git, managed, edited,
    outcome: { ok: true, backup, preserved: [{ path: managed, reason: 'edited-managed-file' }] }, beforeState, state: stateJson(root, statePath) };
  assert.doesNotThrow(() => checkPreservedManagedEdit(valid));

  const past = Object.keys(before).find(path => path.endsWith('000000000001.done.json'));
  assert.ok(past);
  assert.throws(() => checkPreservedManagedEdit({ ...valid, after: {
    ...after, [past]: { ...after[past], sha256: hash('changed receipt') },
  } }), /other preexisting files/);
  assert.throws(() => checkPreservedManagedEdit({ ...valid, previousRecovery: { ...previousRecovery, generation: 0 } }), /single recovery generation/);

  const staged = Object.keys(after).find(path => !Object.hasOwn(before, path) && path.endsWith('/stage'));
  assert.ok(staged);
  mkdirSync(join(root, staged, '.git'));
  assert.throws(() => checkPreservedManagedEdit({ ...valid, after: workspace(root) }), /other files.*\/stage\/\.git/);
  rmdirSync(join(root, staged, '.git'));

  const blob = Object.keys(after).find(path => !Object.hasOwn(before, path) && path.endsWith('/blobs/00000001.bin'));
  assert.ok(blob);
  writeFileSync(join(root, blob), 'invalid backup');
  assert.throws(() => checkPreservedManagedEdit({ ...valid, after: workspace(root) }), { code: 'E_RECOVERY_BACKUP_INVALID' });
});

test("OSS verification detects changed index bytes when the entries are unchanged", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-index-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.git')); writeFileSync(join(root, '.git/config'), 'config');
  writeFileSync(join(root, '.git/index'), 'binary index before');
  const git = () => 'stable output';
  const before = gitSnapshot(root, git);
  writeFileSync(join(root, '.git/index'), 'binary index after');
  const after = gitSnapshot(root, git);
  assert.equal(before.index, after.index);
  assert.notEqual(before.indexSha256, after.indexSha256);
  assert.throws(() => checkOriginals(root, { files: {}, git: before }, git), /Git indexSha256 changed/);
});

test("local exclusions may not receive additions or kit changes", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-exclude-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.git/info'), { recursive: true }); writeFileSync(join(root, '.git/config'), 'config');
  const path = join(root, '.git/info/exclude'), original = Buffer.from('# human\n/private/\n');
  writeFileSync(path, original);
  const git = () => '', baseline = { files: {}, git: gitSnapshot(root, git), excludeOriginal: original.toString('base64') };
  writeFileSync(path, Buffer.concat([original, Buffer.from('# BEGIN AGENTDEVKIT LOCAL example\n# END AGENTDEVKIT LOCAL example\n')]));
  assert.throws(() => checkOriginals(root, baseline, git), /human local excludes were changed/);
  writeFileSync(path, original);
  assert.doesNotThrow(() => checkOriginals(root, baseline, git));
  writeFileSync(path, '# modified\n/private/\n');
  assert.throws(() => checkOriginals(root, baseline, git), /human local excludes were changed/);
});

test("snapshot OSS detects mode changes of Git internal files", t => {
  if (process.platform === 'win32') { t.skip('POSIX bits do not prove ACLs on Windows'); return; }
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-mode-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.git/info'), { recursive: true });
  for (const path of ['.git/config', '.git/index', '.git/info/exclude']) { writeFileSync(join(root, path), 'content\n'); chmodSync(join(root, path), 0o600); }
  const git = () => '', baseline = { files: {}, git: gitSnapshot(root, git) };
  for (const [path, field] of [['.git/config', 'configMode'], ['.git/index', 'indexMode'], ['.git/info/exclude', 'excludeMode']]) {
    chmodSync(join(root, path), 0o644);
    assert.throws(() => checkOriginals(root, baseline, git), new RegExp(`Git ${field} changed`));
    chmodSync(join(root, path), 0o600);
  }
  assert.doesNotThrow(() => checkOriginals(root, baseline, git));
});

test("reading the excludes refuses a symbolic ancestor even with equal content", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-exclude-link-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.git')); writeFileSync(join(root, '.git/config'), 'config');
  const external = join(root, 'external'), original = Buffer.from('# human\n/private/\n');
  mkdirSync(external); writeFileSync(join(external, 'exclude'), original);
  try { symlinkSync(external, join(root, '.git/info'), process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip(`Links are unavailable on Windows: ${error.code}`); return; }
    throw error;
  }
  assert.throws(() => checkHumanExcludeBytes(root, original), /Invalid Git path or symbolic link/);
  assert.deepEqual(readFileSync(join(external, 'exclude')), original);
});

test("the human exclude rule stays effective and a later exception is detected", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-ignore-semantics-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^git_/i.test(key)));
  env.GIT_CONFIG_NOSYSTEM = '1'; env.GIT_CONFIG_GLOBAL = join(root, 'no-git-config'); env.GIT_OPTIONAL_LOCKS = '0';
  const git = (...args) => spawnSync('git', ['-c', 'core.excludesFile=', '-C', root, ...args], { env, encoding: 'utf8' });
  assert.equal(git('init', '--quiet', '--template=').status, 0);
  const path = join(root, '.git/info/exclude'); mkdirSync(join(root, '.git/info'), { recursive: true });
  const original = '# human\n/oss-human-private/\n';
  writeFileSync(path, `${original}# BEGIN AGENTDEVKIT LOCAL test\n/other/\n# END AGENTDEVKIT LOCAL test\n`);
  assert.equal(git('check-ignore', '--no-index', '--quiet', '--', 'oss-human-private/probe').status, 0);
  writeFileSync(path, `${original}!/oss-human-private/\n!/oss-human-private/probe\n`);
  assert.ok(readFileSync(path, 'utf8').startsWith(original));
  assert.equal(git('check-ignore', '--no-index', '--quiet', '--', 'oss-human-private/probe').status, 1);
});

test("the Git snapshot refuses links and invalid types before calling Git", async t => {
  for (const path of ['.git/index', '.git/config', '.git/info/exclude', '.git/info', '.git']) await t.test(path, t => {
    const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-git-link-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const outside = join(root, 'outside'), gitPath = join(root, '.git');
    mkdirSync(outside); writeFileSync(join(outside, 'sentinel'), 'outside unchanged\n');
    mkdirSync(join(gitPath, 'info'), { recursive: true });
    writeFileSync(join(gitPath, 'index'), 'index'); writeFileSync(join(gitPath, 'config'), 'config');
    writeFileSync(join(gitPath, 'info/exclude'), 'exclude');
    const target = join(root, path), directory = path === '.git' || path === '.git/info';
    if (directory) rmSync(target, { recursive: true }); else unlinkSync(target);
    try { symlinkSync(directory ? outside : join(outside, 'sentinel'), target, directory ? (process.platform === 'win32' ? 'junction' : 'dir') : 'file'); }
    catch (error) {
      if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip(`Links are unavailable on Windows: ${error.code}`); return; }
      throw error;
    }
    let calls = 0;
    assert.throws(() => gitSnapshot(root, () => { calls++; return ''; }), /Invalid Git path or symbolic link/);
    assert.equal(calls, 0);
    assert.equal(readFileSync(join(outside, 'sentinel'), 'utf8'), 'outside unchanged\n');
  });
  await t.test("the index is not a regular file", t => {
    const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-git-type-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, '.git/index'), { recursive: true }); writeFileSync(join(root, '.git/config'), 'config');
    let calls = 0;
    assert.throws(() => gitSnapshot(root, () => { calls++; return ''; }), /Invalid Git path or symbolic link/);
    assert.equal(calls, 0);
  });
});

test("OSS verification rejects a managed block added to application code", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-code-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.git')); writeFileSync(join(root, '.git/config'), 'config');
  mkdirSync(join(root, 'src')); writeFileSync(join(root, 'src/index.mjs'), 'export const answer = 42;\n');
  const original = fileSnapshot(root, 'src/index.mjs');
  const block = '<!-- BEGIN AGENTDEVKIT -->\nref\n<!-- END AGENTDEVKIT -->';
  writeFileSync(join(root, 'src/index.mjs'), `export const answer = 42;\n\n${block}\n`);
  mkdirSync(join(root, '.pbai4devs/state'), { recursive: true });
  writeFileSync(join(root, '.pbai4devs/state/agentdevkit.json'), JSON.stringify({ blocks: { 'src/index.mjs': hash(block) } }));
  assert.throws(() => checkOriginals(root, { files: { 'src/index.mjs': original }, git: {} }, () => ''), /does not accept a managed block/);
});

test("OSS verification accepts only intact additions to native entrypoints and resources", t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-native-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, '.git')); writeFileSync(join(root, '.git/config'), 'config');
  const entries = ['AGENTS.md', '.claude/agents/reviewer.md', '.github/instructions/quality.instructions.md'];
  const originals = {}, blocks = {};
  const block = '<!-- BEGIN AGENTDEVKIT -->\nref\n<!-- END AGENTDEVKIT -->';
  for (const name of entries) {
    const path = join(root, name); mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, 'Human instructions.\n'); originals[name] = fileSnapshot(root, name);
    writeFileSync(path, `Human instructions.\n\n${block}\n`); blocks[name] = hash(block);
  }
  mkdirSync(join(root, '.pbai4devs/state'), { recursive: true });
  writeFileSync(join(root, '.pbai4devs/state/agentdevkit.json'), JSON.stringify({ blocks }));
  const git = () => 'stable output', baseline = { files: originals, git: gitSnapshot(root, git) };
  assert.doesNotThrow(() => checkOriginals(root, baseline, git));
  writeFileSync(join(root, entries[1]), `Changed instructions.\n\n${block}\n`);
  assert.throws(() => checkOriginals(root, baseline, git), /Original content changed/);
});

test("OSS verification rejects a link replaced by a file with a block", { skip: process.platform === 'win32' ? 'The preservation fixture needs POSIX symlinks and compares their metadata.' : false }, t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-link-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'CLAUDE.md');
  symlinkSync('human.md', path);
  const original = fileSnapshot(root, 'CLAUDE.md');
  assert.equal(original.kind, 'symlink');
  const git = () => '';
  const baseline = { files: { 'CLAUDE.md': original }, git: { head: '', index: '', stagedDiff: '', remotes: '', configSha256: hash('') } };
  mkdirSync(join(root, '.git')); writeFileSync(join(root, '.git/config'), '');
  unlinkSync(path);
  const block = '<!-- BEGIN AGENTDEVKIT -->\n@AGENTS.md\n<!-- END AGENTDEVKIT -->';
  writeFileSync(path, `human.md\n\n${block}\n`); chmodSync(path, original.mode);
  assert.equal(fileSnapshot(root, 'CLAUDE.md').kind, 'file');
  mkdirSync(join(root, '.pbai4devs/state'), { recursive: true });
  writeFileSync(join(root, '.pbai4devs/state/agentdevkit.json'), JSON.stringify({ blocks: { 'CLAUDE.md': hash(block) } }));
  assert.throws(() => checkOriginals(root, baseline, git), /original file type changed/);
});

test("OSS verification does not cross an ancestor replaced by a link even with equal bytes", { skip: process.platform === 'win32' ? 'The preservation fixture needs POSIX symlinks and compares their metadata.' : false }, t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-oss-ancestor-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'src')); writeFileSync(join(root, 'src/index.mjs'), 'original code\n');
  const original = fileSnapshot(root, 'src/index.mjs');
  renameSync(join(root, 'src'), join(root, 'original-src'));
  symlinkSync('original-src', join(root, 'src'), 'dir');
  assert.throws(() => fileSnapshot(root, 'src/index.mjs'), /Symbolic link in an ancestor directory/);
  assert.equal(original.kind, 'file');
});
