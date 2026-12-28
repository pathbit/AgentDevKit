import '../../lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { projectRoot, requireNode } from '../../lib/runtime.mjs';
import { adapterManifest } from '../../lib/adapters.mjs';
import { findNpmCli, npmPackEntries } from '../../lib/npm.mjs';
import { synchronize } from '../../sync-agents/SCRIPT.mjs';
import { copyAgentStructure, createExampleOutput, mayAliasPath, prepareExamples as prepare, registeredRoots, resourceTargets, runner, SCENARIOS, verifySyncRepair } from '../SCRIPT.mjs';

const isolatedGitSettings = { GIT_CONFIG_GLOBAL: process.env.GIT_CONFIG_GLOBAL, GIT_CONFIG_NOSYSTEM: '1', GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' };
const isolatedGitEnvironment = (source = process.env) => ({ ...Object.fromEntries(Object.entries(source).filter(([key]) => !/^GIT_/i.test(key))), ...isolatedGitSettings });

// This test process operates only on synthetic repositories. Never let an
// inherited Git directory, index, or injected config redirect a fixture.
const spawnSync = (command, args, options = {}) => {
  if (command !== 'git') return childProcess.spawnSync(command, args, options);
  const env = isolatedGitEnvironment(options.env || process.env);
  return childProcess.spawnSync(command, ['-c', 'core.fsmonitor=false', ...args], { ...options, env });
};

// Small fixtures isolate the copy; the source-only case uses the real renderer.
const prepareExamples = options => prepare({ ...options, renderResources: () => {} });

requireNode();
function fixture(t) {
  // Match the physical spelling used by createExampleOutput, including the
  // long form of a Windows temporary directory with an 8.3 alias.
  const home = realpathSync.native(tmpdir());
  const space = mkdtempSync(join(home, 'maturity-unit-'));
  const root = join(space, 'source'), outputs = join(space, 'outputs');
  mkdirSync(root); mkdirSync(outputs);
  const oldEnv = Object.fromEntries(['TMPDIR', 'TMP', 'TEMP'].map(key => [key, process.env[key]]));
  for (const key of Object.keys(oldEnv)) process.env[key] = space;
  t.after(() => { for (const [key, value] of Object.entries(oldEnv)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } rmSync(space, { recursive: true, force: true }); });
  const put = (name, content = '') => { const file = join(root, name); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); return file; };
  put('.pbai4devs/mirrors.conf', 'agent|.codex|flat\nagent|.github|flat\nagent|.agents|flat\nagent|.agent|flat\nagent|.gemini|flat\ngitignore|.vscode\n');
  put('.pbai4devs/skills.json', '{"entries":[{"path":".pbai4devs/skills/project/demo"}]}');
  put('.pbai4devs/skills/project/demo/SKILL.md', '---\nname: demo\ndescription: Fixture.\n---\n\n# Demo\n');
  put('.codex/skills/demo/SKILL.md', 'pointer'); put('.github/skills/demo/SKILL.md', 'pointer');
  for (const client of ['.agents', '.agent', '.gemini']) put(`${client}/skills/demo/SKILL.md`, 'pointer');
  put('.gemini/commands/demo.toml', 'description = "Fixture"\nprompt = "Read the shared resource."\n');
  put('.vscode/settings.json', '{"fixture":true}\n');
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'README.md', '.gitattributes', '.editorconfig']) put(name, 'fixture\n');
  // npm packages omit the root .gitignore; use a synthetic equivalent there.
  const sourceIgnore = join(projectRoot, '.gitignore');
  put('.gitignore', existsSync(sourceIgnore) ? readFileSync(sourceIgnore) : '/tmp/\n/temp/\n');
  put('.pbai4devs/scripts/inspect-project/SCRIPT.mjs', readFileSync(join(projectRoot, '.pbai4devs/scripts/inspect-project/SCRIPT.mjs')));
  put('.pbai4devs/scripts/lib/adapter-manifest.mjs', readFileSync(join(projectRoot, '.pbai4devs/scripts/lib/adapter-manifest.mjs')));
  put('.pbai4devs/scripts/lib/legacy-names.mjs', readFileSync(join(projectRoot, '.pbai4devs/scripts/lib/legacy-names.mjs')));
  put('.pbai4devs/scripts/lib/runtime.mjs', readFileSync(join(projectRoot, '.pbai4devs/scripts/lib/runtime.mjs')));
  put('.pbai4devs/scripts/lib/state-path.mjs', readFileSync(join(projectRoot, '.pbai4devs/scripts/lib/state-path.mjs')));
  put('.pbai4devs/scripts/lib/project-metadata.mjs', readFileSync(join(projectRoot, '.pbai4devs/scripts/lib/project-metadata.mjs')));
  return { root, put, space, outputs, outputRoot: join(outputs, 'suite') };
}

function controlledSource(root) {
  const source = join(root, 'controlled-source');
  // Only four explicit resources; exclude local state and additional skills.
  for (const path of ['.pbai4devs/skills/project/create-skill/SKILL.md', '.pbai4devs/templates/gitignore/clients.json', '.pbai4devs/templates/gitignore/agents.ignore', '.pbai4devs/templates/gitignore/shared.ignore']) {
    let current = projectRoot;
    for (const part of path.split('/')) {
      current = join(current, part);
      assert.equal(lstatSync(current).isSymbolicLink(), false, `The source cannot be a link: ${path}`);
    }
    const destination = join(source, path);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(projectRoot, path), destination);
  }
  writeFileSync(join(source, '.gitignore'), 'node_modules/\n');
  return source;
}

function gitFixtureSnapshot(directory) {
  const snapshot = {};
  const visit = (current, prefix = '') => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const name = prefix ? `${prefix}/${entry.name}` : entry.name, file = join(current, entry.name);
      if (entry.isDirectory()) visit(file, name);
      else if (entry.isFile()) snapshot[name] = createHash('sha256').update(readFileSync(file)).digest('hex');
      else throw new Error(`Unexpected Git fixture entry: ${name}`);
    }
  };
  visit(directory);
  return snapshot;
}

test('preparing examples does not inherit an external Git directory, worktree, or index', t => {
  const { root, space, outputRoot } = fixture(t), external = join(space, 'external');
  const env = isolatedGitEnvironment();
  let result = spawnSync('git', ['init', '--quiet', '--template=', external], { env, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(external, 'human.txt'), 'staged content\n');
  result = spawnSync('git', ['-C', external, 'add', '--', 'human.txt'], { env, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const gitDir = join(external, '.git'), before = gitFixtureSnapshot(gitDir);
  const keys = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { GIT_DIR: gitDir, GIT_WORK_TREE: external, GIT_INDEX_FILE: join(gitDir, 'index'), GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.bare', GIT_CONFIG_VALUE_0: 'true' });
  let example;
  try { [example] = prepareExamples({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: true }); }
  finally { for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; } }
  assert.deepEqual(gitFixtureSnapshot(gitDir), before, 'External Git files were changed.');
  assert.ok(lstatSync(join(example.root, '.git')).isDirectory(), 'The local repository of the example is missing.');
  result = spawnSync('git', ['-C', example.root, 'rev-parse', '--show-toplevel'], { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.equal(realpathSync(result.stdout.trim()), realpathSync(example.root));
});

test('the index comparison handles Windows short names without a tilde and keeps real entries apart', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'maturity-short-name-'));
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

test('simulated Windows accepts a missing output ancestor next to an existing staged src', t => {
  const { root } = fixture(t), target = join(root, 'tmp', 'long-directory', 'run');
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n'); mkdirSync(join(root, 'src'));
  writeFileSync(join(root, 'src', 'file.js'), 'human\n');
  result = spawnSync('git', ['-C', root, 'add', '--', 'src/file.js'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const index = readFileSync(join(root, '.git/index')), descriptor = Object.getOwnPropertyDescriptor(process, 'platform');
  try {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    assert.equal(mayAliasPath('src/file.js', 'tmp/long-directory/run', { root }), false);
    assert.equal(mayAliasPath('ALT/file.js', 'tmp/long-directory/run', { root }), true);
    const output = createExampleOutput({ sourceRoot: root, outputRoot: target });
    output.verifyOutput();
  } finally { Object.defineProperty(process, 'platform', descriptor); }
  assert.equal(readFileSync(join(root, 'src', 'file.js'), 'utf8'), 'human\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test('native or simulated Windows refuses a staged short name that is missing on disk, without changing the index', t => {
  const { root } = fixture(t), target = join(root, 'tmp', 'long-directory');
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n'); mkdirSync(join(root, 'tmp'));
  result = spawnSync('git', ['-C', root, 'hash-object', '-w', '--stdin'], { input: 'human', encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const hash = result.stdout.trim();
  result = spawnSync('git', ['-C', root, 'update-index', '--index-info'], { input: `100644 ${hash}\ttmp/ALT/human\n`, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const before = readFileSync(join(root, '.git/index'));
  const descriptor = Object.getOwnPropertyDescriptor(process, 'platform');
  try { Object.defineProperty(process, 'platform', { value: 'win32' }); assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: target }), /Git index/); }
  finally { Object.defineProperty(process, 'platform', descriptor); }
  assert.equal(existsSync(target), false); assert.deepEqual(readFileSync(join(root, '.git/index')), before);
});

test('a decomposed Unicode alias in the index blocks a composed output before creation', t => {
  const { root } = fixture(t), target = join(root, 'tmp', 'é', 'run');
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  result = spawnSync('git', ['-C', root, 'config', 'core.precomposeunicode', 'false'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n'); mkdirSync(join(root, 'tmp'));
  const staged = join(root, 'tmp', 'e\u0301'); writeFileSync(staged, 'human');
  result = spawnSync('git', ['-C', root, 'add', '-f', '--', 'tmp/e\u0301'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  unlinkSync(staged); const index = readFileSync(join(root, '.git/index'));
  assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /Git index/);
  assert.equal(existsSync(target), false); assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test('a decomposed source prefix finds the composed alias in the index', t => {
  const { space } = fixture(t), repo = join(space, 'repo-unicode');
  let result = spawnSync('git', ['init', '--quiet', '--template=', repo], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  result = spawnSync('git', ['-C', repo, 'config', 'core.precomposeunicode', 'false'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(repo, '.gitignore'), '**/tmp/\n');
  const composed = join(repo, 'zzzé'); mkdirSync(join(composed, 'tmp', 'case'), { recursive: true });
  writeFileSync(join(composed, 'tmp', 'case', 'human.txt'), 'human');
  result = spawnSync('git', ['-C', repo, 'add', '-f', '--', 'zzzé/tmp/case/human.txt'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  rmSync(composed, { recursive: true });
  const sourceRoot = join(repo, 'zzze\u0301'); mkdirSync(sourceRoot);
  const target = join(sourceRoot, 'tmp', 'case'), index = readFileSync(join(repo, '.git/index'));
  assert.throws(() => createExampleOutput({ sourceRoot, outputRoot: target }), /Git index/);
  assert.equal(existsSync(target), false); assert.deepEqual(readFileSync(join(repo, '.git/index')), index);
});

test('the local ignore check follows the effective and injected global Git configuration', t => {
  const { root, space } = fixture(t), home = join(space, 'test-home'); mkdirSync(home);
  const configuredIgnore = join(space, 'configured-ignore'), emptyIgnore = join(space, 'empty-ignore');
  writeFileSync(configuredIgnore, 'tmp/\n'); writeFileSync(emptyIgnore, '');
  const defaultConfig = join(home, '.gitconfig'), globalConfig = join(space, 'global-config');
  writeFileSync(defaultConfig, `[core]\n excludesfile = ${JSON.stringify(configuredIgnore)}\n`);
  writeFileSync(globalConfig, '');
  const gitEnv = isolatedGitEnvironment();
  Object.assign(gitEnv, { HOME: home, GIT_CONFIG_GLOBAL: globalConfig, GIT_CONFIG_NOSYSTEM: '1' });
  const init = spawnSync('git', ['init', '--quiet', '--template=', root], { env: gitEnv, encoding: 'utf8' }); assert.equal(init.status, 0, init.stderr);
  writeFileSync(join(root, '.gitignore'), '');
  const keys = ['HOME', 'GIT_CONFIG_GLOBAL', 'GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, { HOME: home, GIT_CONFIG_GLOBAL: globalConfig, GIT_CONFIG_NOSYSTEM: '1' });
  try {
    const target = join(root, 'tmp', 'explicit-global-disabled');
    assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: target }), /must be ignored by Git/);
    assert.equal(existsSync(target), false);
    writeFileSync(globalConfig, `[core]\n excludesfile = ${JSON.stringify(configuredIgnore)}\n`);
    Object.assign(process.env, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.excludesfile', GIT_CONFIG_VALUE_0: emptyIgnore });
    const injected = join(root, 'tmp', 'injected-override');
    assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: injected }), /must be ignored by Git/);
    assert.equal(existsSync(injected), false);
    process.env.GIT_CONFIG_VALUE_0 = configuredIgnore;
    const accepted = createExampleOutput({ sourceRoot: root, outputRoot: join(root, 'tmp', 'effective-ignore') });
    assert.ok(existsSync(accepted.outputRoot));
  } finally { for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; } }
});

test('the ignore check follows a missing, zero, or incomplete GIT_CONFIG_COUNT injection', t => {
  const { root, space } = fixture(t), config = join(space, 'effective-config');
  const ignored = join(space, 'ignored-global'), empty = join(space, 'empty-global');
  writeFileSync(ignored, '/tmp/\n'); writeFileSync(empty, ''); writeFileSync(config, '');
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '');
  const names = ['GIT_CONFIG_GLOBAL', 'GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0'];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  const cases = [
    { id: 'absent-unignored', count: undefined, base: empty, injected: ignored, status: 1 },
    { id: 'zero-unignored', count: '0', base: empty, injected: ignored, status: 1 },
    { id: 'absent-ignored', count: undefined, base: ignored, injected: empty, status: 0 },
    { id: 'zero-ignored', count: '0', base: ignored, injected: empty, status: 0 },
    { id: 'incomplete-key', count: '1', base: ignored, injected: undefined, status: 128 },
    { id: 'incomplete-pair', count: '1', base: ignored, injected: null, status: 128 },
  ];
  try {
    for (const item of cases) {
      result = spawnSync('git', ['config', '--file', config, 'core.excludesfile', item.base], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
      for (const name of names) delete process.env[name];
      Object.assign(process.env, { GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: '1' });
      if (item.count !== undefined) process.env.GIT_CONFIG_COUNT = item.count;
      if (item.injected !== null) process.env.GIT_CONFIG_KEY_0 = 'core.excludesfile';
      if (typeof item.injected === 'string') process.env.GIT_CONFIG_VALUE_0 = item.injected;
      const env = { ...process.env }, target = join(root, 'tmp', item.id);
      result = childProcess.spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', root, 'check-ignore', '--no-index', '-q', '--', `tmp/${item.id}/`], { env, encoding: 'utf8' });
      assert.equal(result.status, item.status, `${item.id}: ${result.stderr}`);
      if (item.status === 0) assert.equal(createExampleOutput({ sourceRoot: root, outputRoot: target }).outputRoot, target);
      else {
        assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: target }), item.status === 1 ? /must be ignored by Git/ : /valid Git repository/);
        assert.equal(existsSync(target), false);
      }
    }
  } finally { for (const name of names) { if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name]; } }
});

test('local output refuses an alternate Git index without changing any index', t => {
  const { root, space } = fixture(t), alternate = join(space, 'alternate-index');
  const env = isolatedGitEnvironment();
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { env, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n'); mkdirSync(join(root, 'tmp', 'run'), { recursive: true });
  writeFileSync(join(root, 'tmp', 'run', 'human.txt'), 'human');
  // Explicit exception: the alternate index is a newly created test fixture.
  result = childProcess.spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', root, 'add', '-f', '--', 'tmp/run/human.txt'], { env: { ...env, GIT_INDEX_FILE: alternate }, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  rmSync(join(root, 'tmp', 'run'), { recursive: true });
  const alternateBefore = readFileSync(alternate), defaultPath = join(root, '.git/index');
  const defaultBefore = existsSync(defaultPath) ? readFileSync(defaultPath) : null;
  const previous = process.env.GIT_INDEX_FILE; process.env.GIT_INDEX_FILE = alternate;
  try { assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(root, 'tmp', 'run') }), /alternate Git index/); }
  finally { if (previous === undefined) delete process.env.GIT_INDEX_FILE; else process.env.GIT_INDEX_FILE = previous; }
  assert.equal(existsSync(join(root, 'tmp', 'run')), false); assert.deepEqual(readFileSync(alternate), alternateBefore);
  assert.deepEqual(existsSync(defaultPath) ? readFileSync(defaultPath) : null, defaultBefore);
});

test('local output accepts a repository whose name ends with a space', t => {
  if (process.platform === 'win32') { t.skip('Windows does not allow a directory with a trailing space through the normal path.'); return; }
  const { space } = fixture(t), root = join(space, 'repo-space ');
  const initialized = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(initialized.status, 0, initialized.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n');
  const target = join(root, 'tmp', 'run');
  assert.equal(createExampleOutput({ sourceRoot: root, outputRoot: target }).outputRoot, target);
  assert.ok(existsSync(join(target, '.gitignore')));
});

const unicodeAliasTest = 'Git index blocks output with an ambiguous Unicode case alias';
test(unicodeAliasTest, t => {
  const { root } = fixture(t);
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n');
  const hash = spawnSync('git', ['-C', root, 'hash-object', '-w', '--stdin'], { input: 'fixture\n', encoding: 'utf8' }); assert.equal(hash.status, 0, hash.stderr);
  const rows = ['SS', 's', 'ff'].map(name => `100644 ${hash.stdout.trim()}\ttmp/${name}/human.txt\n`).join('');
  result = spawnSync('git', ['-C', root, 'update-index', '--index-info'], { input: rows, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const index = readFileSync(join(root, '.git/index'));
  for (const name of ['ß', 'ſ', 'ﬀ']) {
    const target = join(root, 'tmp', name);
    assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: target }), /Git index/);
    assert.equal(existsSync(target), false);
  }
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test('Git queries do not run a local or injected fsmonitor', t => {
  if (process.platform === 'win32') { t.skip('The sentinel hook uses /bin/sh.'); return; }
  const { root, space } = fixture(t), hook = join(space, 'monitor-hook'), marker = join(space, 'monitor-ran');
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(root, '.gitignore'), '/tmp/\n'); writeFileSync(join(root, 'human.txt'), 'human');
  result = spawnSync('git', ['-C', root, 'add', '--', 'human.txt'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(hook, '#!/bin/sh\nprintf invoked > "$HOOK_SENTINEL"\nprintf "v1\\0"\n'); chmodSync(hook, 0o700);
  const keys = ['HOOK_SENTINEL', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.HOOK_SENTINEL = marker;
  try {
    result = spawnSync('git', ['-C', root, 'config', 'core.fsmonitor', hook], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
    const plainEnv = isolatedGitEnvironment();
    result = childProcess.spawnSync('git', ['-C', root, 'status', '--porcelain'], { env: plainEnv, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(marker), 'The fixture did not run the hook.'); unlinkSync(marker);
    createExampleOutput({ sourceRoot: root, outputRoot: join(root, 'tmp', 'local-config') });
    assert.equal(existsSync(marker), false, 'A query ran the hook from the local configuration.');
    result = spawnSync('git', ['-C', root, 'config', '--unset', 'core.fsmonitor'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
    Object.assign(process.env, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.fsmonitor', GIT_CONFIG_VALUE_0: hook });
    const injectedEnv = { ...isolatedGitEnvironment(), GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.fsmonitor', GIT_CONFIG_VALUE_0: hook };
    result = childProcess.spawnSync('git', ['-C', root, 'status', '--porcelain'], { env: injectedEnv, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(marker), 'The injected fixture did not run the hook.'); unlinkSync(marker);
    createExampleOutput({ sourceRoot: root, outputRoot: join(root, 'tmp', 'injected-config') });
    assert.equal(existsSync(marker), false, 'A query ran the hook from the injected configuration.');
  } finally { for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; } }
});

test('fixtures isolate external Git even when the suite gets a contaminated environment', { timeout: 60000 }, t => {
  const { space } = fixture(t), external = join(space, 'external-test-suite');
  let result = spawnSync('git', ['init', '--quiet', '--template=', external], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(external, 'human.txt'), 'staged\n');
  result = spawnSync('git', ['-C', external, 'add', '--', 'human.txt'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const gitDir = join(external, '.git'), before = gitFixtureSnapshot(gitDir);
  const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: external, GIT_INDEX_FILE: join(gitDir, 'index'), GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.bare', GIT_CONFIG_VALUE_0: 'true' };
  delete env.NODE_TEST_CONTEXT;
  const runner = join(projectRoot, '.pbai4devs/scripts/test-maturity/tests/TEST.mjs');
  result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', `--test-name-pattern=^${unicodeAliasTest}$`, runner], { env, encoding: 'utf8', timeout: 30000 });
  assert.ifError(result.error); assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.ok(result.stdout.split(/\r?\n/).includes(`ok 1 - ${unicodeAliasTest}`), result.stdout);
  assert.deepEqual(gitFixtureSnapshot(gitDir), before, 'The suite changed the external Git repository.');
});

test('the scenario runner disables the fsmonitor from the user global configuration', t => {
  if (process.platform === 'win32') { t.skip('The sentinel hook uses /bin/sh.'); return; }
  const { space } = fixture(t), scenario = join(space, 'runner-work'), gitConfig = join(space, 'runner-gitconfig');
  mkdirSync(scenario);
  const hook = join(space, 'runner-hook'), marker = join(space, 'runner-hook-ran');
  writeFileSync(hook, '#!/bin/sh\nprintf invoked > "$HOOK_SENTINEL"\nprintf "v1\\0"\n'); chmodSync(hook, 0o700);
  writeFileSync(gitConfig, `[core]\n fsmonitor = ${hook}\n`);
  writeFileSync(join(scenario, 'probe.mjs'), `import { spawnSync } from 'node:child_process'; import { writeFileSync } from 'node:fs';\nconst env = { ...process.env, GIT_CONFIG_GLOBAL: ${JSON.stringify(gitConfig)}, GIT_CONFIG_NOSYSTEM: '1' };\nfor (const args of [['init', '--quiet', '--template='], ['add', 'human.txt'], ['status', '--porcelain']]) { if (args[0] === 'add') writeFileSync('human.txt', 'fixture'); const r = spawnSync('git', args, { env, encoding: 'utf8' }); if (r.status !== 0) { console.error(r.stderr); process.exit(1); } }\n`);
  const oldSentinel = process.env.HOOK_SENTINEL;
  process.env.HOOK_SENTINEL = marker;
  try {
    runner(scenario, 'logs', [])('probe.mjs');
    assert.equal(existsSync(marker), false, 'The runner ran the global fsmonitor.');
    const plainEnv = { ...isolatedGitEnvironment(), GIT_CONFIG_GLOBAL: gitConfig };
    const normal = childProcess.spawnSync('git', ['-C', scenario, 'status', '--porcelain'], { env: plainEnv, encoding: 'utf8' });
    assert.equal(normal.status, 0, normal.stderr); assert.equal(existsSync(marker), true, 'The global fixture did not enable the hook.');
  } finally {
    if (oldSentinel === undefined) delete process.env.HOOK_SENTINEL; else process.env.HOOK_SENTINEL = oldSentinel;
  }
});

test('a scenario subprocess is isolated from external Git and initializes a local repository', t => {
  const { space } = fixture(t), external = join(space, 'runner-external'), scenario = join(space, 'runner-scenario');
  const env = isolatedGitEnvironment();
  let result = spawnSync('git', ['init', '--quiet', '--template=', external], { env, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  writeFileSync(join(external, 'human.txt'), 'staged content\n');
  result = spawnSync('git', ['-C', external, 'add', '--', 'human.txt'], { env, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const gitDir = join(external, '.git'), before = gitFixtureSnapshot(gitDir);
  mkdirSync(scenario);
  writeFileSync(join(scenario, 'probe.mjs'), "import { spawnSync } from 'node:child_process';\nconst r = spawnSync('git', ['init', '--quiet', '--template='], { encoding: 'utf8' });\nif (r.status !== 0) { console.error(r.stderr); process.exit(1); }\n");
  const keys = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { GIT_DIR: gitDir, GIT_WORK_TREE: external, GIT_INDEX_FILE: join(gitDir, 'index') });
  const commands = [];
  try { runner(scenario, 'logs', commands)('probe.mjs'); }
  finally { for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; } }
  assert.equal(commands.length, 1); assert.equal(commands[0].status, 0);
  assert.deepEqual(gitFixtureSnapshot(gitDir), before, 'External Git files were changed.');
  assert.ok(lstatSync(join(scenario, '.git')).isDirectory());
  result = spawnSync('git', ['-C', scenario, 'rev-parse', '--show-toplevel'], { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.equal(realpathSync(result.stdout.trim()), realpathSync(scenario));
});

test('the copy takes resources and settings and leaves out payloads, caches, and secrets', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/tools/demo/TOOL.json', '{}'); put('.pbai4devs/tools/demo/SCRIPT.mjs', 'export {};'); put('.pbai4devs/tools/demo/README.md', '# Tool');
  put('.pbai4devs/templates/demo/TEMPLATE.md', '# Template');
  put('.pbai4devs/scripts/demo/tests/fixture.json', '{"keep":true}');
  put('.pbai4devs/external-skills/README.md', '# External'); put('.pbai4devs/external-skills/CATALOG.json', '{}');
  put('.env.example', 'PORT=3000\n');
  const excluded = ['.pbai4devs/tools/demo/.local/package/README.md', '.pbai4devs/tools/demo/download.exe', '.pbai4devs/tools/.cache/archive', '.pbai4devs/tools/bin/demo.mjs', '.pbai4devs/external-skills/.local/upstream/SKILL.md', '.pbai4devs/scripts/demo/node_modules/pkg/index.js', '.pbai4devs/scripts/demo/.env', '.pbai4devs/scripts/demo/report.log', '.env', '.codex/auth.json', '.github/credentials.json', '.vscode/settings.local.json', '.pbai4devs/scripts/demo/private.pem', '.pbai4devs/scripts/demo/config.local.toml', '.codex/.credentials.json', '.agents/.local/token.json', '.gemini/auth.json'];
  excluded.push('.pbai4devs/scripts/demo/playwright-report/index.html', '.pbai4devs/scripts/demo/TEST-RESULTS/report.json', '.pbai4devs/scripts/demo/TmP/generated.json', '.gemini/Temp/context.json', '.gemini/Sessions/state.json', '.pbai4devs/scripts/demo/history.jsonl', '.pbai4devs/skills/demo/.PLAYWRIGHT-MCP/session.json');
  excluded.push('.pbai4devs/bin/agentdevkit.mjs', '.pbai4devs/src/cli.mjs', '.pbai4devs/release/pipeline.mjs', '.pbai4devs/tests/cli.test.mjs', '.pbai4devs/DEVELOPMENT.md');
  excluded.push('bin/agentdevkit.mjs', 'src/cli.mjs', 'scripts/release/pipeline.mjs', 'tests/cli.test.mjs', 'examples/README.md');
  const kept = ['.pbai4devs/scripts/demo/tests/fixtures/cache/input.json', '.pbai4devs/scripts/demo/tests/fixtures/playwright-response.json', '.pbai4devs/templates/demo/compose.local.yml.template'];
  for (const file of kept) put(file, 'versioned fixture');
  for (const file of excluded) put(file, 'do not copy');
  const destination = join(root, 'copy');
  const result = copyAgentStructure(root, destination);
  assert.ok(result.copiedFiles > 10);
  for (const file of excluded) assert.equal(existsSync(join(destination, file)), false, file);
  for (const file of excluded) assert.equal(readFileSync(join(root, file), 'utf8'), 'do not copy', `Source changed: ${file}`);
  for (const file of ['.pbai4devs/tools/demo/TOOL.json', '.pbai4devs/tools/demo/SCRIPT.mjs', '.pbai4devs/external-skills/CATALOG.json', '.pbai4devs/templates/demo/TEMPLATE.md', '.pbai4devs/scripts/demo/tests/fixture.json', '.vscode/settings.json', '.gitattributes', '.env.example', '.agents/skills/demo/SKILL.md', '.agent/skills/demo/SKILL.md', '.gemini/skills/demo/SKILL.md', '.gemini/commands/demo.toml', 'GEMINI.md']) assert.ok(existsSync(join(destination, file)), file);
  for (const file of kept) assert.equal(readFileSync(join(destination, file), 'utf8'), 'versioned fixture');
  assert.deepEqual(result.roots, ['.pbai4devs', '.codex', '.github', '.agents', '.agent', '.gemini', '.vscode']);
});

test('an existing explicit destination is refused without changing user or generated projects', t => {
  const { root, put, outputRoot } = fixture(t);
  mkdirSync(join(outputRoot, 'notes'), { recursive: true });
  writeFileSync(join(outputRoot, 'notes/keep.txt'), 'preserved');
  put('examples/README.md', 'Human guide.');
  const options = { sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false };
  assert.throws(() => prepareExamples(options), /output folder already exists/);
  assert.equal(readFileSync(join(outputRoot, 'notes/keep.txt'), 'utf8'), 'preserved');
  assert.equal(readFileSync(join(root, 'examples/README.md'), 'utf8'), 'Human guide.');
  const output = join(outputRoot, 'new-run');
  const [example] = prepareExamples({ ...options, outputRoot: output });
  writeFileSync(join(example.root, 'human-note.txt'), 'do not delete');
  const report = readFileSync(join(output, 'REPORT.json'));
  assert.throws(() => prepareExamples({ ...options, outputRoot: output, scenarios: [SCENARIOS[1]] }), /output folder already exists/);
  assert.throws(() => prepareExamples({ ...options, outputRoot: join(example.root, 'new'), scenarios: [SCENARIOS[1]] }), /earlier run/);
  assert.deepEqual(readFileSync(join(output, 'REPORT.json')), report);
  assert.equal(readFileSync(join(example.root, 'human-note.txt'), 'utf8'), 'do not delete');
  assert.throws(() => prepareExamples({ ...options, outputRoot: join(outputRoot, 'invalid'), scenarios: [{ ...SCENARIOS[0], id: '../outside' }] }), /unique, safe IDs/);
  assert.equal(existsSync(join(outputRoot, 'invalid')), false);
});

test('an ancestor swapped for a symlink before creation does not write outside', t => {
  const { root, outputRoot } = fixture(t);
  const outside = mkdtempSync(join(dirname(root), 'maturity-outside-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  mkdirSync(outputRoot, { recursive: true });
  const externalSentinel = join(outside, 'sentinel.txt');
  writeFileSync(externalSentinel, 'external preserved\n');
  const linkProbe = join(root, 'probe-link');
  try { symlinkSync(outside, linkProbe, process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create symbolic links.'); return; } throw error; }
  unlinkSync(linkProbe);
  const canonical = realpathSync(outputRoot);
  const original = childProcess.spawnSync;
  let injected = false;
  childProcess.spawnSync = function (file, args, options) {
    if (!injected && file === process.execPath && args?.[0] === '-e' && options?.cwd === canonical) {
      injected = true;
      renameSync(outputRoot, `${outputRoot}-original`);
      symlinkSync(outside, outputRoot, process.platform === 'win32' ? 'junction' : 'dir');
    }
    return original.call(this, file, args, options);
  };
  syncBuiltinESMExports();
  try {
    assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: join(outputRoot, 'new'), scenarios: [SCENARIOS[0]], initializeGit: false }), /exclusive directory|ancestor|symbolic link/i);
    assert.equal(injected, true);
    assert.deepEqual(readdirSync(outside), ['sentinel.txt']);
    assert.equal(readFileSync(externalSentinel, 'utf8'), 'external preserved\n');
  } finally {
    childProcess.spawnSync = original;
    syncBuiltinESMExports();
  }
});

test('swapping the output during a write is detected without claiming atomicity', t => {
  const { root, outputRoot } = fixture(t);
  mkdirSync(outputRoot);
  const target = join(outputRoot, 'race-output'), outside = mkdtempSync(join(root, 'race-outside-'));
  const sentinel = join(outside, 'sentinel'); writeFileSync(sentinel, 'Do not change.\n');
  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  const probe = join(root, 'race-link-probe');
  try { symlinkSync(outside, probe, linkType); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) { t.skip('Symbolic links are unavailable.'); return; } throw error; }
  unlinkSync(probe);
  const original = fs.writeFileSync; let injected = false;
  try {
    fs.writeFileSync = (file, ...args) => {
      if (!injected && String(file) === join(target, '.maturity-suite.json')) {
        renameSync(target, `${target}-moved`); symlinkSync(outside, target, linkType); injected = true;
      }
      return original.call(fs, file, ...args);
    };
    syncBuiltinESMExports();
    assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /link|changed/i);
  } finally { fs.writeFileSync = original; syncBuiltinESMExports(); }
  assert.equal(injected, true);
  assert.equal(readFileSync(sentinel, 'utf8'), 'Do not change.\n');
  // A write already in progress may have created the marker in the external folder.
  // The check detects the swap, but it is not an atomic directory operation.
  assert.equal(existsSync(join(outside, '.maturity-suite.json')), true);
  assert.equal(existsSync(join(outside, 'REPORT.json')), false);
});

test('each default destination is unique, stays out of Git, and keeps earlier evidence', t => {
  const { root, space } = fixture(t);
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', shell: false });
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr); return result.stdout;
  };
  git('init', '--template=', '--quiet');
  const options = { sourceRoot: root, scenarios: [SCENARIOS[0]], initializeGit: false };
  const [first] = prepareExamples(options);
  const firstOutput = dirname(first.root);
  assert.equal(dirname(firstOutput), space);
  const human = 'Human evidence that must not be deleted.\n';
  writeFileSync(join(first.root, 'human.txt'), human);
  const reportFile = join(firstOutput, 'REPORT.json');
  const oldReport = readFileSync(reportFile);
  const [second] = prepareExamples(options);
  assert.notEqual(dirname(second.root), firstOutput);
  assert.equal(readFileSync(join(first.root, 'human.txt'), 'utf8'), human);
  assert.deepEqual(readFileSync(reportFile), oldReport);
  for (const output of [firstOutput, dirname(second.root)]) {
    const probe = spawnSync('git', ['-C', output, 'rev-parse', '--git-dir'], { env: { ...process.env, LC_ALL: 'C' }, encoding: 'utf8', shell: false });
    assert.equal(probe.status, 128); assert.match(probe.stderr, /not a git repository/i);
    assert.match(readFileSync(join(output, '.gitignore'), 'utf8'), /^#.*\n\*\n$/);
  }
});

test('an output inside Git that is not ignored is refused before copying or changing the index', t => {
  const { root, put } = fixture(t);
  const git = (...args) => { const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git('init', '--quiet', '--template=');
  put('.gitignore', '/other-folder/\n'); put('user.txt', 'staged human content\n'); git('add', '--', '.gitignore', 'user.txt');
  mkdirSync(join(root, 'examples/generated'), { recursive: true });
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  let copied = false; const original = fs.copyFileSync;
  fs.copyFileSync = (...args) => { copied = true; return original(...args); }; syncBuiltinESMExports();
  try { assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: join(root, 'examples/generated/run'), scenarios: [SCENARIOS[0]], initializeGit: false }), /must be ignored by Git/); }
  finally { fs.copyFileSync = original; syncBuiltinESMExports(); }
  assert.equal(copied, false); assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.equal(readFileSync(join(root, 'user.txt'), 'utf8'), 'staged human content\n');
  assert.equal(existsSync(join(root, 'examples/generated/run')), false);
});

test('an explicitly ignored tmp works without changing the index or ignoring user files', t => {
  const { root, put } = fixture(t), tmp = join(root, 'tmp'), target = join(tmp, 'run');
  const git = (...args) => { const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git('init', '--quiet', '--template='); put('.gitignore', '/tmp/\n'); put('human.txt', 'staged\n'); git('add', '--', '.gitignore', 'human.txt'); mkdirSync(tmp);
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  const [example] = prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false });
  assert.equal(example.root, join(target, SCENARIOS[0].id));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.equal(git('check-ignore', '--no-index', '--', 'tmp/run/agents-only/README.md').trim(), 'tmp/run/agents-only/README.md');
  git('add', '-A'); assert.equal(git('ls-files', '--', 'tmp/run').trim(), '');
});

test('a still missing tmp root ignored by a directory-only rule is accepted', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp');
  const init = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(init.status, 0, init.stderr);
  put('.gitignore', '/tmp/\n'); put('human.txt', 'preserved\n');
  const add = spawnSync('git', ['-C', root, 'add', '--', '.gitignore', 'human.txt'], { encoding: 'utf8' }); assert.equal(add.status, 0, add.stderr);
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  assert.equal(existsSync(target), false);
  const result = createExampleOutput({ sourceRoot: root, outputRoot: target });
  assert.equal(result.outputRoot, target);
  const ignored = spawnSync('git', ['-C', root, 'check-ignore', '--no-index', '-q', '--', 'tmp/'], { encoding: 'utf8' }); assert.equal(ignored.status, 0, ignored.stderr);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.equal(readFileSync(join(root, 'human.txt'), 'utf8'), 'preserved\n');
});

test('an output whose ancestor is a staged file missing on disk is refused', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'run');
  const init = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(init.status, 0, init.stderr);
  put('.gitignore', '/tmp/\n'); put('tmp', 'staged human file\n');
  const add = spawnSync('git', ['-C', root, 'add', '-f', '--', '.gitignore', 'tmp'], { encoding: 'utf8' }); assert.equal(add.status, 0, add.stderr);
  unlinkSync(join(root, 'tmp'));
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: target }), /Git index/);
  assert.equal(existsSync(join(root, 'tmp')), false);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
});

test('missing ancestors under an ignored tmp are created without touching user content or the index', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'examples', 'run');
  const git = (...args) => { const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git('init', '--quiet', '--template='); put('.gitignore', '/tmp/\n'); put('human.txt', 'staged human\n'); git('add', '--', '.gitignore', 'human.txt');
  const beforeIndex = readFileSync(join(root, '.git/index')), beforeIgnore = readFileSync(join(root, '.gitignore'));
  const [example] = prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false });
  assert.equal(example.root, join(target, SCENARIOS[0].id));
  assert.equal(git('check-ignore', '--no-index', '--', 'tmp/examples/run/agents-only/README.md').trim(), 'tmp/examples/run/agents-only/README.md');
  assert.equal(readFileSync(join(root, 'human.txt'), 'utf8'), 'staged human\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), beforeIndex); assert.deepEqual(readFileSync(join(root, '.gitignore')), beforeIgnore);
});

test('no local ancestor is created when the ignore rules do not protect the destination', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'examples', 'run');
  const initialized = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(initialized.status, 0, initialized.stderr);
  put('.gitignore', '/other-folder/\n');
  assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /must be ignored by Git/);
  assert.equal(existsSync(join(root, 'tmp')), false); assert.equal(readFileSync(join(root, '.gitignore'), 'utf8'), '/other-folder/\n');
});

test('a link created concurrently at a missing ancestor is not followed', t => {
  const { root, put, space } = fixture(t), outside = join(space, 'outside-user'), target = join(root, 'tmp', 'examples', 'run');
  mkdirSync(outside); writeFileSync(join(outside, 'human.txt'), 'do not change\n');
  const probe = join(space, 'link-capability');
  try { symlinkSync(outside, probe, process.platform === 'win32' ? 'junction' : 'dir'); unlinkSync(probe); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) { t.skip('Symbolic links are unavailable.'); return; } throw error; }
  const git = (...args) => { const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git('init', '--quiet', '--template='); put('.gitignore', '/tmp/\n'); put('human.txt', 'staged\n'); git('add', '--', '.gitignore', 'human.txt');
  const index = readFileSync(join(root, '.git/index')), ignore = readFileSync(join(root, '.gitignore'));
  const original = childProcess.spawnSync; let injected = false;
  childProcess.spawnSync = (command, args, ...rest) => {
    if (!injected && command === process.execPath && args[0] === '-e' && args[2] === 'tmp') { injected = true; symlinkSync(outside, join(root, 'tmp'), process.platform === 'win32' ? 'junction' : 'dir'); }
    return original(command, args, ...rest);
  };
  syncBuiltinESMExports();
  try { assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /exclusive directory|link/i); }
  finally { childProcess.spawnSync = original; syncBuiltinESMExports(); }
  assert.equal(injected, true); assert.equal(lstatSync(join(root, 'tmp')).isSymbolicLink(), true);
  assert.equal(readFileSync(join(outside, 'human.txt'), 'utf8'), 'do not change\n'); assert.equal(existsSync(join(outside, 'examples')), false);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index); assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
});

test('the whole index is read, and Unicode aliases or ambiguities are blocked', t => {
  const { root, put } = fixture(t);
  const git = (args, input) => { const r = spawnSync('git', ['-C', root, ...args], { input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git(['init', '--quiet', '--template=']); put('.gitignore', '/[Tt][Mm][Pp]/\n');
  const hash = git(['hash-object', '-w', '--stdin'], 'fixture\n').trim();
  const rows = Array.from({ length: 12000 }, (_, i) => `100644 ${hash}\tmonorepo/nested/${String(i).padStart(6, '0')}.txt\n`);
  rows.push(`100644 ${hash}\tTmP/Kelvin/human.txt\n`); git(['update-index', '--index-info'], rows.join(''));
  const beforeIndex = readFileSync(join(root, '.git/index')), beforeIgnore = readFileSync(join(root, '.gitignore'));
  const original = childProcess.spawnSync, observations = [];
  childProcess.spawnSync = (command, args, ...rest) => { const result = original(command, args, ...rest); if (command === 'git' && args.includes('ls-files')) observations.push({ args, stdout: result.stdout }); return result; };
  syncBuiltinESMExports();
  try {
    assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: join(root, 'tmp', 'kelvin'), scenarios: [SCENARIOS[0]], initializeGit: false }), /Git index/);
    assert.equal(existsSync(join(root, 'tmp')), false);
    // On Windows a missing short directory name can alias another missing
    // index entry. Create this unrelated parent so its identity proves that
    // it is distinct from the staged Unicode path.
    mkdirSync(join(root, 'tmp', 'other'), { recursive: true });
    const [example] = prepareExamples({ sourceRoot: root, outputRoot: join(root, 'tmp', 'other', 'run'), scenarios: [SCENARIOS[0]], initializeGit: false });
    assert.equal(example.root, join(root, 'tmp', 'other', 'run', SCENARIOS[0].id));
  } finally { childProcess.spawnSync = original; syncBuiltinESMExports(); }
  assert.ok(observations.length > 0); for (const call of observations) {
    assert.equal(call.args.includes('--'), false, JSON.stringify(call.args));
    assert.match(call.stdout, /monorepo\/nested/);
  }
  assert.deepEqual(readFileSync(join(root, '.git/index')), beforeIndex); assert.deepEqual(readFileSync(join(root, '.gitignore')), beforeIgnore);
});

test('a nested project accepts an ignored output and keeps the staged sibling project', t => {
  const { space } = fixture(t), repo = space, source = join(repo, 'packages', 'app'), sibling = join(repo, 'packages', 'other');
  mkdirSync(source, { recursive: true }); mkdirSync(sibling, { recursive: true });
  const git = (...args) => { const r = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git('init', '--quiet', '--template='); writeFileSync(join(repo, '.gitignore'), '/packages/app/tmp/\n');
  writeFileSync(join(source, 'README.md'), '# Human\n'); mkdirSync(join(sibling, 'tmp', 'run'), { recursive: true });
  writeFileSync(join(sibling, 'tmp', 'run', 'human.txt'), 'staged sibling\n'); git('add', '--', '.gitignore', 'packages/app/README.md', 'packages/other/tmp/run/human.txt');
  const index = readFileSync(join(repo, '.git/index')), ignore = readFileSync(join(repo, '.gitignore'));
  const target = join(source, 'tmp', 'examples', 'run');
  const result = createExampleOutput({ sourceRoot: source, outputRoot: target });
  assert.equal(result.outputRoot, target); assert.equal(git('check-ignore', '--no-index', '--', 'packages/app/tmp/examples/run').trim(), 'packages/app/tmp/examples/run');
  assert.equal(readFileSync(join(sibling, 'tmp', 'run', 'human.txt'), 'utf8'), 'staged sibling\n');
  assert.deepEqual(readFileSync(join(repo, '.git/index')), index); assert.deepEqual(readFileSync(join(repo, '.gitignore')), ignore);
});

test('a nested project finds staged Unicode aliases in the prefix and in the destination', t => {
  const { space } = fixture(t), repo = space, source = join(repo, 'packages', 'app'); mkdirSync(source, { recursive: true });
  const git = (args, input) => { const r = spawnSync('git', ['-C', repo, ...args], { input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git(['init', '--quiet', '--template=']); writeFileSync(join(repo, '.gitignore'), '/packages/app/tmp/\n');
  const hash = git(['hash-object', '-w', '--stdin'], 'fixture\n').trim();
  const rows = Array.from({ length: 12000 }, (_, i) => `100644 ${hash}\tunrelated/large/${String(i).padStart(6, '0')}.txt\n`);
  rows.push(`100644 ${hash}\tpacKages/aPP/tMp/Kelvin/human.txt\n`); git(['update-index', '--index-info'], rows.join(''));
  const index = readFileSync(join(repo, '.git/index')), ignore = readFileSync(join(repo, '.gitignore'));
  const original = childProcess.spawnSync, observations = [];
  childProcess.spawnSync = (command, args, ...rest) => { const result = original(command, args, ...rest); if (command === 'git' && args.includes('ls-files')) observations.push({ args, stdout: result.stdout }); return result; };
  syncBuiltinESMExports();
  try { assert.throws(() => createExampleOutput({ sourceRoot: source, outputRoot: join(source, 'tmp', 'kelvin') }), /Git index/); }
  finally { childProcess.spawnSync = original; syncBuiltinESMExports(); }
  assert.equal(existsSync(join(source, 'tmp')), false); assert.ok(observations.length > 0);
  for (const call of observations) {
    assert.equal(call.args.includes('--'), false, JSON.stringify(call.args));
    assert.match(call.stdout, /unrelated\/large/);
  }
  assert.deepEqual(readFileSync(join(repo, '.git/index')), index); assert.deepEqual(readFileSync(join(repo, '.gitignore')), ignore);
});

test('the whole index is read when the nested prefix does not allow a safe Unicode filter', t => {
  const { space } = fixture(t), repo = space, source = join(repo, 'kappa', 'app'); mkdirSync(source, { recursive: true });
  const git = (args, input) => { const r = spawnSync('git', ['-C', repo, ...args], { input, encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git(['init', '--quiet', '--template=']); writeFileSync(join(repo, '.gitignore'), '/kappa/app/tmp/\n');
  const hash = git(['hash-object', '-w', '--stdin'], 'fixture\n').trim();
  git(['update-index', '--index-info'], `100644 ${hash}\tKappa/app/tMp/run/human.txt\n`);
  const index = readFileSync(join(repo, '.git/index')), ignore = readFileSync(join(repo, '.gitignore'));
  const original = childProcess.spawnSync, observations = [];
  childProcess.spawnSync = (command, args, ...rest) => { const result = original(command, args, ...rest); if (command === 'git' && args.includes('ls-files')) observations.push(args); return result; };
  syncBuiltinESMExports();
  try { assert.throws(() => createExampleOutput({ sourceRoot: source, outputRoot: join(source, 'tmp', 'run') }), /Git index/); }
  finally { childProcess.spawnSync = original; syncBuiltinESMExports(); }
  assert.ok(observations.length > 0); for (const args of observations) assert.equal(args.includes('--'), false, JSON.stringify(args));
  assert.equal(existsSync(join(source, 'tmp')), false); assert.deepEqual(readFileSync(join(repo, '.git/index')), index); assert.deepEqual(readFileSync(join(repo, '.gitignore')), ignore);
});

test('a nested project refuses a staged alias in an intermediate path component', t => {
  const { space } = fixture(t), repo = space, source = join(repo, 'packages', 'kit'); mkdirSync(source, { recursive: true });
  const git = (args, input) => { const r = spawnSync('git', ['-C', repo, ...args], { input, encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git(['init', '--quiet', '--template=']); writeFileSync(join(repo, '.gitignore'), '/packages/kit/tmp/\n');
  const hash = git(['hash-object', '-w', '--stdin'], 'fixture\n').trim();
  git(['update-index', '--index-info'], `100644 ${hash}\tpackages/KIT/tmp/run/human.txt\n`);
  const index = readFileSync(join(repo, '.git/index')), ignore = readFileSync(join(repo, '.gitignore'));
  assert.throws(() => createExampleOutput({ sourceRoot: source, outputRoot: join(source, 'tmp', 'run') }), /Git index/);
  assert.equal(existsSync(join(source, 'tmp')), false); assert.deepEqual(readFileSync(join(repo, '.git/index')), index); assert.deepEqual(readFileSync(join(repo, '.gitignore')), ignore);
});

test('a staged Unicode alias is refused when lowercasing expands into ASCII plus a combining mark', t => {
  const { space } = fixture(t), repo = space, source = join(repo, 'i\u0307dea', 'app'); mkdirSync(source, { recursive: true });
  const git = (args, input) => { const r = spawnSync('git', ['-C', repo, ...args], { input, encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git(['init', '--quiet', '--template=']); writeFileSync(join(repo, '.gitignore'), '/i\u0307dea/app/tmp/\n');
  const hash = git(['hash-object', '-w', '--stdin'], 'fixture\n').trim();
  git(['update-index', '--index-info'], `100644 ${hash}\tİdea/app/tmp/run/human.txt\n`);
  const index = readFileSync(join(repo, '.git/index')), ignore = readFileSync(join(repo, '.gitignore'));
  assert.throws(() => createExampleOutput({ sourceRoot: source, outputRoot: join(source, 'tmp', 'run') }), /Git index/);
  assert.equal(existsSync(join(source, 'tmp')), false); assert.deepEqual(readFileSync(join(repo, '.git/index')), index); assert.deepEqual(readFileSync(join(repo, '.gitignore')), ignore);
});

test('mixed-case TMP and TEMP destinations require an effective ignore rule', t => {
  const { root, put } = fixture(t);
  const initialized = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(initialized.status, 0, initialized.stderr);
  put('.gitignore', '/[Tt][Mm][Pp]/\n/[Tt][Ee][Mm][Pp]/\n');
  for (const directory of ['TmP', 'TeMp']) {
    const parent = join(root, directory); mkdirSync(parent);
    const target = join(parent, 'case');
    const [example] = prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false });
    assert.equal(example.root, join(target, SCENARIOS[0].id));
    const ignored = spawnSync('git', ['-C', root, 'check-ignore', '--no-index', '-q', '--', `${directory}/case/README.md`], { encoding: 'utf8' });
    assert.equal(ignored.status, 0, ignored.stderr);
  }
});

test('an ignored destination with a staged entry missing on disk is refused', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'run');
  const git = (...args) => { const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }); assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git('init', '--quiet', '--template='); put('.gitignore', '/tmp/\n'); put('tmp/run/human.txt', 'staged human content\n'); git('add', '-f', '--', 'tmp/run/human.txt');
  rmSync(target, { recursive: true }); const index = readFileSync(join(root, '.git/index'));
  assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /Git index/);
  assert.equal(existsSync(target), false); assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(git('show', ':tmp/run/human.txt'), 'staged human content\n');
});

test('a concurrent change that removes the local ignore rule is detected without hiding the limit', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'run');
  let r = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
  put('.gitignore', '/tmp/\n'); mkdirSync(join(root, 'tmp')); let injected = false;
  const original = fs.copyFileSync;
  fs.copyFileSync = (...args) => { const value = original(...args); if (!injected) { injected = true; writeFileSync(join(root, '.gitignore'), '# removed by the user\n'); } return value; };
  syncBuiltinESMExports();
  try { assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /must be ignored by Git/); }
  finally { fs.copyFileSync = original; syncBuiltinESMExports(); }
  assert.equal(injected, true); assert.equal(readFileSync(join(root, '.gitignore'), 'utf8'), '# removed by the user\n');
  // A concurrent process can run git add -f between the checks: this is not
  // an atomic guarantee that files will never be staged.
});

test('removing the run ignore file is detected without editing the project ignore file', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'run');
  const initialized = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(initialized.status, 0, initialized.stderr);
  put('.gitignore', '/tmp/\n'); mkdirSync(join(root, 'tmp')); let injected = false;
  const original = fs.copyFileSync;
  fs.copyFileSync = (...args) => { const value = original(...args); if (!injected) { injected = true; unlinkSync(join(target, '.gitignore')); } return value; };
  syncBuiltinESMExports();
  try { assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /Output protection changed/); }
  finally { fs.copyFileSync = original; syncBuiltinESMExports(); }
  assert.equal(injected, true); assert.equal(readFileSync(join(root, '.gitignore'), 'utf8'), '/tmp/\n');
});

test('a TMPDIR inside Git is refused, even outside the source and ignored', t => {
  const { root, space } = fixture(t), repo = join(space, 'synthetic-repo'); mkdirSync(repo);
  const initialized = spawnSync('git', ['init', '--quiet', '--template=', repo], { encoding: 'utf8' }); assert.equal(initialized.status, 0, initialized.stderr);
  writeFileSync(join(repo, '.gitignore'), '/local-temp/\n'); const local = join(repo, 'local-temp'); mkdirSync(local);
  for (const key of ['TMPDIR', 'TMP', 'TEMP']) process.env[key] = local;
  assert.throws(() => prepareExamples({ sourceRoot: root, scenarios: [SCENARIOS[0]], initializeGit: false }), /inside a Git repository/);
  assert.deepEqual(readdirSync(local), []);
});

test('destinations in bare and working repositories are refused despite inherited GIT_DIR and GIT_CEILING_DIRECTORIES', t => {
  const { root, space } = fixture(t), bare = join(space, 'bare.git'), repo = join(space, 'git-work'); mkdirSync(repo);
  for (const args of [['init', '--bare', '--quiet', bare], ['init', '--quiet', '--template=', repo]]) { const r = spawnSync('git', args, { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); }
  const previous = { GIT_DIR: process.env.GIT_DIR, GIT_CEILING_DIRECTORIES: process.env.GIT_CEILING_DIRECTORIES };
  process.env.GIT_DIR = join(space, 'irrelevant'); process.env.GIT_CEILING_DIRECTORIES = repo;
  try {
    assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(bare, 'unsafe') }), /inside a Git repository/);
    assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(repo, 'unsafe') }), /inside a Git repository/);
  } finally { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } }
  assert.equal(existsSync(join(bare, 'unsafe')), false); assert.equal(existsSync(join(repo, 'unsafe')), false);
});

test('a bare repository is refused before asking a Git that lies about the directory', t => {
  const { root, space } = fixture(t), bare = join(space, 'bare.git'), parent = join(bare, 'outputs');
  const r = spawnSync('git', ['init', '--bare', '--quiet', bare], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); mkdirSync(parent);
  const head = readFileSync(join(bare, 'HEAD')), config = readFileSync(join(bare, 'config')); let invoked = false;
  const original = childProcess.spawnSync; childProcess.spawnSync = (cmd, ...args) => { if (cmd === 'git') { invoked = true; return { status: 128, stderr: 'fatal: not a git repository\n' }; } return original(cmd, ...args); };
  syncBuiltinESMExports();
  try { assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(parent, 'case') }), /inside a Git repository/); }
  finally { childProcess.spawnSync = original; syncBuiltinESMExports(); }
  assert.equal(invoked, false); assert.equal(existsSync(join(parent, 'case')), false);
  assert.deepEqual(readFileSync(join(bare, 'HEAD')), head); assert.deepEqual(readFileSync(join(bare, 'config')), config);
});

test('a bare repository is refused even with a fake Git in PATH', t => {
  if (process.platform === 'win32') { t.skip('The fake executable fixture uses /bin/sh; the bare protection is tested above.'); return; }
  const { root, space } = fixture(t), bare = join(space, 'bare.git'), parent = join(bare, 'outputs'), bin = join(space, 'fake-bin');
  const r = spawnSync('git', ['init', '--bare', '--quiet', bare], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); mkdirSync(parent); mkdirSync(bin);
  const fake = join(bin, 'git'); writeFileSync(fake, '#!/bin/sh\nprintf "fatal: not a git repository\\n" >&2\nexit 128\n'); chmodSync(fake, 0o700);
  const oldPath = process.env.PATH; process.env.PATH = bin;
  try { assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(parent, 'case') }), /inside a Git repository/); }
  finally { process.env.PATH = oldPath; }
  assert.equal(existsSync(join(parent, 'case')), false);
});

test('a symlinked temporary folder and an unavailable Git are refused', t => {
  const { root, space, outputs } = fixture(t), alias = join(space, 'temp-link');
  try { symlinkSync(outputs, alias, process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) { t.skip('Symbolic links are unavailable.'); return; } throw error; }
  for (const key of ['TMPDIR', 'TMP', 'TEMP']) process.env[key] = alias;
  assert.throws(() => createExampleOutput({ sourceRoot: root }), /cannot be a (symbolic )?link/);
  for (const key of ['TMPDIR', 'TMP', 'TEMP']) process.env[key] = space;
  const previousPath = process.env.PATH; process.env.PATH = '';
  try { assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(outputs, 'no-git') }), /Could not check Git/); }
  finally { process.env.PATH = previousPath; }
  assert.equal(existsSync(join(outputs, 'no-git')), false);
});

test('without Git initialization the API prepares outside repositories even with no Git in PATH', t => {
  const { root, outputRoot } = fixture(t);
  const previousPath = process.env.PATH; process.env.PATH = '';
  try {
    const [example] = prepareExamples({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false });
    assert.ok(existsSync(join(example.root, '.pbai4devs/skills/project/demo/SKILL.md')));
    assert.equal(existsSync(join(example.root, '.git')), false);
    assert.match(readFileSync(join(outputRoot, '.gitignore'), 'utf8'), /\*/);
  } finally { process.env.PATH = previousPath; }
});

test('without Git the API still blocks repositories and local output it cannot prove ignored', t => {
  const { root, space } = fixture(t), repo = join(space, 'repo'), bare = join(space, 'bare.git');
  for (const args of [['init', '--quiet', '--template=', repo], ['init', '--bare', '--quiet', bare], ['init', '--quiet', '--template=', root]]) {
    const result = spawnSync('git', args, { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  }
  writeFileSync(join(root, '.gitignore'), '/tmp/\n');
  const previousPath = process.env.PATH; process.env.PATH = '';
  try {
    const options = { sourceRoot: root, scenarios: [SCENARIOS[0]], initializeGit: false };
    for (const target of [join(repo, 'generated'), join(bare, 'generated')]) {
      assert.throws(() => prepareExamples({ ...options, outputRoot: target }), /inside a Git repository/);
      assert.equal(existsSync(target), false);
    }
    const local = join(root, 'tmp', 'generated');
    assert.throws(() => prepareExamples({ ...options, outputRoot: local }), /Could not check Git/);
    assert.equal(existsSync(local), false);
  } finally { process.env.PATH = previousPath; }
});

test('without Git the API refuses a worktree set externally in the environment', t => {
  const { root, outputRoot } = fixture(t);
  const previous = Object.fromEntries(['PATH', 'GIT_DIR', 'GIT_WORK_TREE'].map(key => [key, process.env[key]]));
  process.env.PATH = '';
  try {
    for (const key of ['GIT_DIR', 'GIT_WORK_TREE']) {
      delete process.env.GIT_DIR; delete process.env.GIT_WORK_TREE;
      process.env[key] = join(root, 'external');
      assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false }), /externally defined worktree/);
      assert.equal(existsSync(outputRoot), false);
    }
  } finally {
    for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  }
});

test('a Git executable that succeeds with no output does not prove the local ignore rule', t => {
  if (process.platform === 'win32') { t.skip('The fake executable fixture uses /bin/sh.'); return; }
  const { root, space } = fixture(t), bin = join(space, 'fake-bin'), target = join(root, 'tmp', 'case');
  const initialized = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(initialized.status, 0, initialized.stderr);
  mkdirSync(bin); writeFileSync(join(root, '.gitignore'), '/tmp/\n');
  writeFileSync(join(bin, 'git'), [
    '#!/bin/sh',
    'for arg in "$@"; do',
    '  case "$arg" in',
    '    rev-parse) printf "%s\\n" "$FAKE_TEST_ROOT" ;;',
    '    check-ignore) /bin/cat >/dev/null ;;',
    '  esac',
    'done',
    'exit 0',
    '',
  ].join('\n'));
  chmodSync(join(bin, 'git'), 0o700);
  const oldPath = process.env.PATH, oldRoot = process.env.FAKE_TEST_ROOT;
  process.env.PATH = bin; process.env.FAKE_TEST_ROOT = root;
  try {
    assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /Invalid Git response while checking the ignore rules/);
    assert.equal(existsSync(target), false);
  } finally {
    process.env.PATH = oldPath;
    if (oldRoot === undefined) delete process.env.FAKE_TEST_ROOT; else process.env.FAKE_TEST_ROOT = oldRoot;
  }
});

test('a malformed index query response blocks the output before any directory is created', t => {
  const { root, put } = fixture(t), target = join(root, 'tmp', 'case');
  let result = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  put('.gitignore', '/tmp/\n'); put('human.txt', 'existing');
  result = spawnSync('git', ['-C', root, 'add', '--', 'human.txt'], { encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr);
  const index = readFileSync(join(root, '.git/index'));
  const original = childProcess.spawnSync;
  childProcess.spawnSync = (cmd, args, ...rest) => cmd === 'git' && args.includes('ls-files') ? { status: 0, stdout: 'incomplete', stderr: '' } : original(cmd, args, ...rest);
  syncBuiltinESMExports();
  try {
    assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: target, scenarios: [SCENARIOS[0]], initializeGit: false }), /Invalid Git response while checking the index/);
  } finally { childProcess.spawnSync = original; syncBuiltinESMExports(); }
  assert.equal(existsSync(target), false); assert.deepEqual(readFileSync(join(root, '.git/index')), index);
});

test('both CLIs refuse --output inside Git before creating a project', t => {
  const { space } = fixture(t), repo = join(space, 'repo'), target = join(repo, 'tmp', 'output'); mkdirSync(repo);
  let r = spawnSync('git', ['init', '--quiet', '--template=', repo], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
  mkdirSync(join(repo, 'tmp')); writeFileSync(join(repo, '.gitignore'), '/tmp/\n'); writeFileSync(join(repo, 'human'), 'staged\n');
  r = spawnSync('git', ['-C', repo, 'add', '--', '.gitignore', 'human'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
  const index = readFileSync(join(repo, '.git/index')), ignore = readFileSync(join(repo, '.gitignore'));
  const commands = [
    // legacy-name: the earlier scenario ID is still accepted.
    [join(projectRoot, '.pbai4devs/scripts/test-maturity/SCRIPT.mjs'), 'prepare', '--case', 'somente-agentes', '--output', target],
    [join(projectRoot, 'tests/example-workflows.mjs'), '0.0.30', '--tarball', join(space, 'unused.tgz'), '--output', target],
  ];
  for (const [script, ...args] of commands) {
    if (!existsSync(script)) continue; // Product-only workflow is not shipped in npm.
    r = spawnSync(process.execPath, [script, ...args], { cwd: projectRoot, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(r.status, 0); assert.match(r.stderr, /inside a Git repository/); assert.equal(existsSync(target), false);
    assert.deepEqual(readFileSync(join(repo, '.git/index')), index); assert.deepEqual(readFileSync(join(repo, '.gitignore')), ignore);
  }
});

test('an earlier workflow destination is not replaced and gets no nested run', t => {
  const { root, outputRoot } = fixture(t);
  const first = createExampleOutput({ sourceRoot: root, outputRoot, prefix: 'agentdevkit-workflows-' });
  const marker = join(first.outputRoot, '.agentdevkit-example-output.json');
  const original = readFileSync(marker); writeFileSync(join(first.outputRoot, 'human.txt'), 'keep\n');
  assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: join(first.outputRoot, 'new') }), /earlier run/);
  assert.throws(() => createExampleOutput({ sourceRoot: root, outputRoot: first.outputRoot }), /output folder already exists/);
  assert.deepEqual(readFileSync(marker), original); assert.equal(readFileSync(join(first.outputRoot, 'human.txt'), 'utf8'), 'keep\n');
  assert.equal(existsSync(join(first.outputRoot, 'new')), false);
});

test('existing examples in the source are kept and new destinations outside the tree are accepted', t => {
  const { root, put, space, outputs } = fixture(t);
  const options = { sourceRoot: root, scenarios: [SCENARIOS[0]], initializeGit: false };
  put('examples/generated/.gitignore', '!README.md\n');
  put('examples/generated/.maturity-suite.json', '{"owner":"test-maturity"}\n');
  put('examples/generated/agents-only/.maturity-case.json', '{"owner":"test-maturity","id":"agents-only"}\n');
  put('examples/generated/agents-only/note.txt', 'Earlier human content.\n');
  put('examples/generated/REPORT.json', '{"result":"earlier"}\n');
  const [generated] = prepareExamples(options);
  assert.equal(dirname(dirname(generated.root)), space);
  assert.equal(readFileSync(join(root, 'examples/generated/.gitignore'), 'utf8'), '!README.md\n');
  assert.equal(readFileSync(join(root, 'examples/generated/agents-only/note.txt'), 'utf8'), 'Earlier human content.\n');
  assert.equal(readFileSync(join(root, 'examples/generated/REPORT.json'), 'utf8'), '{"result":"earlier"}\n');
  for (const target of ['new-case', 'cases']) {
    const outputRoot = join(outputs, target);
    const [example] = prepareExamples({ ...options, outputRoot });
    assert.equal(example.root, join(outputRoot, SCENARIOS[0].id));
  }
});

test('an interrupted preparation does not change the earlier result or report success', t => {
  const { root, put, space } = fixture(t);
  const options = { sourceRoot: root, scenarios: [SCENARIOS[0]], initializeGit: false };
  const [first] = prepareExamples(options);
  const firstOutput = dirname(first.root);
  const report = join(firstOutput, 'REPORT.json');
  const previous = readFileSync(report);
  put('.pbai4devs/state/agentdevkit.json', JSON.stringify({ blocks: null }));
  assert.throws(() => prepareExamples(options), /installation state/i);
  assert.deepEqual(readFileSync(report), previous);
  const failed = readdirSync(space).filter(name => name.startsWith('agentdevkit-maturity-') && join(space, name) !== firstOutput);
  assert.equal(failed.length, 1);
  const index = join(space, failed[0], 'README.md');
  assert.match(readFileSync(index, 'utf8'), /status: preparing/);
  assert.equal(existsSync(join(space, failed[0], 'REPORT.json')), false);
  assert.doesNotMatch(readFileSync(index, 'utf8'), /status: passed|\| passed \|/);
});

test('symbolic entry files are kept and reported without following their targets', t => {
  const { root, space, outputs } = fixture(t);
  const original = readFileSync(join(root, 'AGENTS.md'));
  const external = join(space, 'external.txt');
  writeFileSync(external, 'External content to keep.\n');
  for (const name of ['CLAUDE.md', 'GEMINI.md']) rmSync(join(root, name));
  try {
    symlinkSync('AGENTS.md', join(root, 'CLAUDE.md'));
    symlinkSync(external, join(root, 'GEMINI.md'));
  } catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create links.'); return; }
    throw error;
  }
  const outputRoot = join(outputs, 'symbolic-entries');
  const [example] = prepare({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false, renderResources() {} });
  assert.deepEqual(example.copied.omittedEntrypoints, ['CLAUDE.md', 'GEMINI.md']);
  assert.equal(existsSync(join(example.root, 'CLAUDE.md')), false);
  assert.equal(existsSync(join(example.root, 'GEMINI.md')), false);
  assert.equal(fs.readlinkSync(join(root, 'CLAUDE.md')), 'AGENTS.md');
  assert.equal(fs.readlinkSync(join(root, 'GEMINI.md')), external);
  assert.deepEqual(readFileSync(join(root, 'AGENTS.md')), original);
  assert.equal(readFileSync(external, 'utf8'), 'External content to keep.\n');
  const report = JSON.parse(readFileSync(join(outputRoot, 'REPORT.json'), 'utf8'));
  assert.deepEqual(report.copies[0].omittedEntrypoints, ['CLAUDE.md', 'GEMINI.md']);
});

test('the example ignores local artifacts without changing the source .gitignore', t => {
  const { root, put, outputs } = fixture(t);
  put('.gitignore', 'node_modules/\n');
  let git = spawnSync('git', ['init', '--quiet', '--template=', root], { encoding: 'utf8' });
  assert.equal(git.status, 0, git.stderr);
  git = spawnSync('git', ['-C', root, 'add', '--', '.gitignore'], { encoding: 'utf8' });
  assert.equal(git.status, 0, git.stderr);
  const original = readFileSync(join(root, '.gitignore'));
  const index = readFileSync(join(root, '.git/index'));
  const [example] = prepareExamples({ sourceRoot: root, outputRoot: join(outputs, 'ignore'), scenarios: [SCENARIOS[0]], initializeGit: true });
  assert.deepEqual(readFileSync(join(root, '.gitignore')), original);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(example.root, '.gitignore')), original);
  assert.equal(readFileSync(join(example.root, '.agent-tests/.gitignore'), 'utf8'), '*\n');
  git = spawnSync('git', ['-C', example.root, 'check-ignore', '--no-index', '-q', '.agent-tests/proof.log'], { encoding: 'utf8' });
  assert.equal(git.status, 0, git.stderr);
});

test('package-source mode ignores the client selection, mirrors, and local preferences', t => {
  const { root, put, outputRoot } = fixture(t);
  put('package.json', JSON.stringify({
    name: '@pathbit/agentdevkit', version: '1.0.0', files: ['.pbai4devs/'],
    scripts: { prepack: 'node -e "require(\'fs\').writeFileSync(\'prepack-called\', \'\')"' },
  }));
  put('.pbai4devs/.npmignore', '/local-note.md\n');
  const state = put('.pbai4devs/state/agentdevkit.json', '{invalid local state');
  const excludes = [
    '.pbai4devs/skills.json', '.pbai4devs/catalog.json',
    '.pbai4devs/state/derived.json', '.pbai4devs/state/configuration/STATE.md',
    '.pbai4devs/local-note.md', '.pbai4devs/tools/demo/.local/control.txt',
    '.claude/rules/git/RULE.md', '.codex/skills/demo/SKILL.md', '.gemini/commands/demo.toml',
    'AGENTS.md', 'CLAUDE.md', 'GEMINI.md',
  ];
  for (const path of excludes) put(path, `original local: ${path}`);
  const manifests = {
    '.pbai4devs/mirrors.conf': 'agent|.claude|grouped\nagent|.gemini|grouped\n',
    // legacy-name: a manifest that an earlier version left behind.
    '.pbai4devs/espelhos.conf': 'agente|.claude|agrupado\nagente|.gemini|agrupado\n',
  };
  for (const [path, content] of Object.entries(manifests)) put(path, content);
  const [example] = prepareExamples({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false, sourceOnly: true });
  assert.deepEqual(example.copied.roots, ['.pbai4devs']);
  assert.deepEqual(example.copied.catalogSnapshots, []);
  assert.deepEqual(example.copied.entrypoints, {});
  const source = '.pbai4devs/skills/project/demo/SKILL.md';
  assert.deepEqual(readFileSync(join(example.root, source)), readFileSync(join(root, source)));
  for (const path of excludes) {
    assert.equal(existsSync(join(example.root, path)), false, path);
    assert.equal(readFileSync(join(root, path), 'utf8'), `original local: ${path}`);
  }
  assert.equal(existsSync(join(example.root, '.agent-tests/test-maturity/original-catalogs')), false);
  for (const [path, content] of Object.entries(manifests)) {
    assert.equal(existsSync(join(example.root, path)), false, path);
    assert.equal(readFileSync(join(root, path), 'utf8'), content, path);
  }
  assert.equal(readFileSync(state, 'utf8'), '{invalid local state');
  assert.equal(existsSync(join(root, 'prepack-called')), false);
  assert.equal(JSON.parse(readFileSync(join(outputRoot, 'REPORT.json'), 'utf8')).sourceMode, 'package-source');
});

test('without proven state the user entry files are kept even when a template exists', t => {
  const { root, put } = fixture(t);
  const template = '---\ndescription: Generic entry.\n---\n\n# Project agents\n';
  put('AGENTS.md', '# Distributor product\n\n[PRD](docs/prd.md)\n');
  put('.pbai4devs/templates/entrypoints/AGENTS.md', template);
  const destination = join(root, 'copy');
  const copied = copyAgentStructure(root, destination);
  assert.equal(readFileSync(join(destination, 'AGENTS.md'), 'utf8'), '# Distributor product\n\n[PRD](docs/prd.md)\n');
  assert.equal(readFileSync(join(destination, 'CLAUDE.md'), 'utf8'), 'fixture\n');
  assert.equal(copied.entrypoints['AGENTS.md'], 'AGENTS.md');
  assert.equal(copied.entrypoints['CLAUDE.md'], 'CLAUDE.md');
  assert.equal(readFileSync(join(root, 'AGENTS.md'), 'utf8'), '# Distributor product\n\n[PRD](docs/prd.md)\n');
});

test('copies respect the selected clients and the entry files of partial installations', async t => {
  for (const [client, manifest, entrypoints] of [
    ['claude', 'agent|.claude|flat\n', ['AGENTS.md', 'CLAUDE.md']],
    ['codex', 'agent|.codex|grouped\nagent|.agents|grouped\n', ['AGENTS.md']],
  ]) await t.test(client, t => {
    const { root, put } = fixture(t);
    put('.pbai4devs/mirrors.conf', manifest);
    put('.claude/skills/demo/SKILL.md', 'pointer');
    for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
      put(`.pbai4devs/templates/entrypoints/${name}`, `# Template ${name}\n`);
      if (!entrypoints.includes(name)) rmSync(join(root, name));
    }
    const destination = join(root, 'copy');
    const copied = copyAgentStructure(root, destination);
    assert.deepEqual(Object.keys(copied.entrypoints), entrypoints);
    for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
      assert.equal(existsSync(join(destination, name)), entrypoints.includes(name), name);
      assert.ok(existsSync(join(destination, '.pbai4devs/templates/entrypoints', name)));
    }
    assert.equal(existsSync(join(destination, '.vscode')), false);
    assert.equal(existsSync(join(root, '.vscode/settings.json')), true);
    assert.equal(existsSync(join(destination, '.github')), false);
    assert.equal(existsSync(join(destination, '.gemini')), false);
    if (client === 'claude') {
      assert.deepEqual(copied.roots, ['.pbai4devs', '.claude']);
      assert.equal(existsSync(join(destination, '.codex')), false);
      assert.equal(existsSync(join(destination, '.agents')), false);
    } else {
      assert.deepEqual(copied.roots, ['.pbai4devs', '.codex', '.agents']);
      assert.equal(existsSync(join(destination, '.claude')), false);
    }
  });
});

test('editor settings require an explicit manifest entry', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', 'agent|.codex|flat\nagent|.vscode|flat\ngitignore|.vscode\n');
  const destination = join(root, 'copy');
  const copied = copyAgentStructure(root, destination);
  assert.deepEqual(copied.roots, ['.pbai4devs', '.codex', '.vscode']);
  assert.equal(readFileSync(join(destination, '.vscode/settings.json'), 'utf8'), '{"fixture":true}\n');
});

test('a partial installation keeps user entry files and edited blocks', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', 'agent|.codex|grouped\nagent|.agents|grouped\n');
  const block = '<!-- BEGIN AGENTDEVKIT -->\nManaged entry.\n<!-- END AGENTDEVKIT -->';
  put('.pbai4devs/state/agentdevkit.json', JSON.stringify({ schemaVersion: 1, version: '1.0.0', language: 'pt', clients: ['codex'], files: {}, blocks: { 'AGENTS.md': createHash('sha256').update(block).digest('hex') } }));
  put('AGENTS.md', `# Agents\n\n${block}\n`);
  const human = '# Personal Claude\r\n\r\nKeep byte for byte: café, naïve.\r\n';
  put('CLAUDE.md', human);
  rmSync(join(root, 'GEMINI.md'));
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) put(`.pbai4devs/templates/entrypoints/${name}`, `# Template ${name}\n`);
  const destination = join(root, 'copy');
  const copied = copyAgentStructure(root, destination);
  assert.equal(readFileSync(join(destination, 'AGENTS.md'), 'utf8'), '# Template AGENTS.md\n');
  assert.deepEqual(readFileSync(join(destination, 'CLAUDE.md')), Buffer.from(human));
  assert.doesNotMatch(readFileSync(join(destination, 'CLAUDE.md'), 'utf8'), /BEGIN AGENTDEVKIT/);
  assert.equal(copied.entrypoints['AGENTS.md'], '.pbai4devs/templates/entrypoints/AGENTS.md');
  assert.equal(copied.entrypoints['CLAUDE.md'], 'CLAUDE.md');
  assert.equal(existsSync(join(destination, 'GEMINI.md')), false);
  assert.equal(existsSync(join(destination, '.claude')), false);
  assert.equal(existsSync(join(destination, '.vscode')), false);
  put('AGENTS.md', `# Agents\n\n${block.replace('Managed', 'Edited')}\n`);
  const changed = join(root, 'changed-copy');
  copyAgentStructure(root, changed);
  assert.deepEqual(readFileSync(join(changed, 'AGENTS.md')), readFileSync(join(root, 'AGENTS.md')));
});

test('pointers are located by the layout of each kind and by native overrides', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', [
    'agent|.claude|grouped', 'format|.claude|skills|flat',
    'agent|.codex|flat', 'format|.codex|skills|grouped',
    'native|.codex/skills/alias/SKILL.md|.pbai4devs/skills/project/demo/SKILL.md',
  ].join('\n') + '\n');
  assert.deepEqual(resourceTargets(root, '.pbai4devs/skills/project/demo/SKILL.md'), [
    '.claude/skills/demo/SKILL.md', '.codex/skills/project/demo/SKILL.md', '.codex/skills/alias/SKILL.md',
  ]);
});

test('an earlier manifest with its earlier words is still read', t => {
  const { root, put } = fixture(t);
  rmSync(join(root, '.pbai4devs/mirrors.conf'));
  // legacy-name: the file name and the words that earlier versions wrote.
  put('.pbai4devs/espelhos.conf', [
    'agente|.claude|agrupado', 'formato|.claude|skills|plano', // legacy-name
    'agente|.codex|plano', 'formato|.codex|skills|agrupado', // legacy-name
    'nativo|.codex/skills/alias/SKILL.md|.pbai4devs/skills/project/demo/SKILL.md', // legacy-name
  ].join('\n') + '\n');
  assert.deepEqual(registeredRoots(root), ['.claude', '.codex']);
  assert.deepEqual(resourceTargets(root, '.pbai4devs/skills/project/demo/SKILL.md'), [
    '.claude/skills/demo/SKILL.md', '.codex/skills/project/demo/SKILL.md', '.codex/skills/alias/SKILL.md',
  ]);
});

test('a kind with no mirror is respected and Gemini routes in a hand-written manifest are excluded', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', [
    'agent|.agents|grouped',
    'agent|.codex|grouped', 'format|.codex|skills|none',
    'agent|.gemini|grouped', 'format|.gemini|commands|file',
    'fallback|.gemini|.agents|skills', 'fallback|.codex|.gemini|skills',
    'native|.GeMiNi/commands/demo.toml|.pbai4devs/commands/project/demo/COMMAND.md',
  ].join('\n') + '\n');
  mkdirSync(join(root, '.agents/skills/project/demo/SKILL.md'), { recursive: true });
  mkdirSync(join(root, '.gemini/skills/project/demo/SKILL.md'), { recursive: true });
  const skill = resourceTargets(root, '.pbai4devs/skills/project/demo/SKILL.md');
  assert.deepEqual(skill, ['.agents/skills/project/demo/SKILL.md']);
  const command = resourceTargets(root, '.pbai4devs/commands/project/demo/COMMAND.md', 'commands');
  assert.ok(command.includes('.codex/commands/project/demo/COMMAND.md'));
  assert.ok(!command.some(target => /^\.gemini\//i.test(target)));
});

test('the Codex fallback applies only to the skill whose primary route is blocked', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', [
    'agent|.agents|grouped', 'agent|.codex|grouped',
    'format|.codex|skills|none', 'fallback|.codex|.agents|skills',
  ].join('\n') + '\n');
  const blocked = '.pbai4devs/skills/project/demo/SKILL.md';
  const available = '.pbai4devs/skills/project/other/SKILL.md';
  const target = join(root, '.agents/skills/project/demo/SKILL.md');
  mkdirSync(target, { recursive: true });
  assert.deepEqual(resourceTargets(root, blocked), ['.codex/skills/project/demo/SKILL.md']);
  assert.deepEqual(resourceTargets(root, available), ['.agents/skills/project/other/SKILL.md']);
  rmSync(target, { recursive: true });
  assert.deepEqual(resourceTargets(root, blocked), ['.agents/skills/project/demo/SKILL.md']);
});

test('a checkout without a manifest uses only the hub until a selection is saved', t => {
  const { root, put } = fixture(t);
  const manifest = join(root, '.pbai4devs/mirrors.conf');
  rmSync(manifest);
  const source = '.pbai4devs/skills/project/demo/SKILL.md';
  assert.deepEqual(registeredRoots(root), []);
  assert.deepEqual(resourceTargets(root, source), []);
  put('.pbai4devs/state/agentdevkit.json', '{}');
  assert.ok(registeredRoots(root).includes('.claude'), 'A legacy state without a selection keeps all.');
  put('.pbai4devs/state/agentdevkit.json', JSON.stringify({ clients: ['claude'] }));
  assert.deepEqual(registeredRoots(root), ['.claude']);
  assert.deepEqual(resourceTargets(root, source), ['.claude/skills/demo/SKILL.md']);
  assert.equal(existsSync(manifest), false);
});

for (const selection of ['none', 'claude']) test(`maturity checks the repair of a managed output with selection ${selection}`, t => {
  const { root } = fixture(t);
  const sourceRoot = join(root, `source-${selection}`);
  copyAgentStructure(controlledSource(root), sourceRoot);
  const statePath = join(sourceRoot, '.pbai4devs/state/agentdevkit.json');
  mkdirSync(dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify({ schemaVersion: 1, version: '0.0.35', clients: [selection], files: {}, blocks: {} }));
  const roots = registeredRoots(sourceRoot);
  assert.deepEqual(roots, selection === 'none' ? [] : ['.claude']);
  for (const client of roots) assert.equal(existsSync(join(sourceRoot, client)), false, client);
  const [example] = prepare({ sourceRoot, scenarios: [SCENARIOS[0]], initializeGit: false });
  assert.deepEqual(example.copied.roots, ['.pbai4devs', ...roots]);
  const skill = '.pbai4devs/skills/project/create-skill/SKILL.md';
  const hubOnly = selection === 'none';
  const mirror = '.claude/skills/create-skill/SKILL.md';
  assert.deepEqual(resourceTargets(example.root, skill), hubOnly ? [] : [mirror]);
  const path = hubOnly ? '.pbai4devs/catalog.json' : mirror;
  const before = readFileSync(join(example.root, path));
  const steps = [];
  const repair = verifySyncRepair(example.root, example.copied.roots, (script, args, expected, label) => {
    assert.equal(script, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
    const result = synchronize({ root: example.root, check: args.includes('--check'), localIgnores: false, output() {} });
    assert.equal(result.exitCode, expected, label);
    steps.push([label, result.exitCode]);
    return { log: `${label}.log` };
  });
  assert.deepEqual(steps, [['sync-damage-detected', 1], ['sync-repair', 0], ['sync-repaired', 0]]);
  assert.deepEqual(repair, { kind: hubOnly ? 'catalog' : 'pointer', path, log: 'sync-repaired.log' });
  assert.deepEqual(readFileSync(join(example.root, path)), before);
  if (hubOnly) for (const client of ['.agents', '.claude', '.codex', '.gemini']) assert.equal(existsSync(join(example.root, client)), false, client);
  for (const file of ['src/cli.mjs', 'bin/agentdevkit.mjs', 'scripts/release/pipeline.mjs', 'tests/cli.test.mjs']) assert.equal(existsSync(join(example.root, file)), false, file);
});

for (const withState of [false, true]) test(`prepare keeps user catalogs in the copy and in the source (state=${withState})`, t => {
  const { root } = fixture(t), sourceRoot = join(root, `source-catalog-${withState}`);
  copyAgentStructure(controlledSource(root), sourceRoot);
  // Source checkouts do not include generated manifests; provide this fixture
  // explicitly instead of depending on ignored files in the developer's tree.
  writeFileSync(join(sourceRoot, '.pbai4devs/mirrors.conf'), adapterManifest(sourceRoot, { clients: ['codex'] }));
  const state = join(sourceRoot, '.pbai4devs/state/agentdevkit.json');
  const derived = join(sourceRoot, '.pbai4devs/state/derived.json');
  rmSync(state, { force: true }); rmSync(derived, { force: true }); // Only copies created in this fixture.
  if (withState) {
    mkdirSync(dirname(state), { recursive: true });
    writeFileSync(state, JSON.stringify({ schemaVersion: 1, version: '0.0.24', language: 'pt', clients: ['codex'], files: {}, blocks: {} }) + '\n');
  }
  const originals = {};
  for (const name of ['catalog.json', 'skills.json', 'agents.json', 'rules.json']) {
    const file = join(sourceRoot, '.pbai4devs', name), content = `{ "human file": ${JSON.stringify(name)} }\n`;
    writeFileSync(file, content); originals[name] = content;
  }
  for (const path of ['.pbai4devs/.gitignore', '.codex/.gitignore']) {
    const file = join(sourceRoot, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, '# BEGIN AGENT IGNORE\n# Human change inside the block\n!/do-not-delete/\n# END AGENT IGNORE\n');
  }
  const skill = '.pbai4devs/skills/project/local-team/SKILL.md';
  const skillFile = join(sourceRoot, skill);
  mkdirSync(dirname(skillFile), { recursive: true });
  writeFileSync(skillFile, '---\nname: local-team\ndescription: Own content.\n---\n\n# Local team\n');
  const sourceIgnore = readFileSync(join(sourceRoot, '.gitignore'));
  const sourceConfig = readFileSync(join(sourceRoot, '.pbai4devs/mirrors.conf'));
  const [example] = prepare({ sourceRoot, scenarios: [SCENARIOS[0]], initializeGit: false });
  assert.equal(example.copied.catalogSnapshots.length, 4);
  for (const [name, content] of Object.entries(originals)) {
    assert.equal(readFileSync(join(sourceRoot, '.pbai4devs', name), 'utf8'), content);
    assert.equal(readFileSync(join(example.root, '.agent-tests/test-maturity/original-catalogs', name), 'utf8'), content);
    assert.doesNotMatch(readFileSync(join(example.root, '.pbai4devs', name), 'utf8'), /human file/);
  }
  for (const path of ['.pbai4devs/.gitignore', '.codex/.gitignore']) {
    const original = readFileSync(join(sourceRoot, path));
    const saved = example.copied.overriddenSnapshots.find(item => item.source === path);
    assert.ok(saved, path);
    assert.deepEqual(readFileSync(join(example.root, saved.snapshot)), original);
    assert.match(original.toString('utf8'), /Human change/);
    if (path === '.codex/.gitignore') assert.equal(existsSync(join(example.root, path)), false);
    else assert.doesNotMatch(readFileSync(join(example.root, path), 'utf8'), /Human change/);
  }
  assert.equal(readFileSync(join(example.root, skill), 'utf8'), readFileSync(skillFile, 'utf8'));
  assert.deepEqual(readFileSync(join(sourceRoot, '.gitignore')), sourceIgnore);
  assert.deepEqual(readFileSync(join(sourceRoot, '.pbai4devs/mirrors.conf')), sourceConfig);
  const report = JSON.parse(readFileSync(join(dirname(example.root), 'REPORT.json'), 'utf8'));
  assert.deepEqual(report.copies[0].catalogSnapshots, example.copied.catalogSnapshots);
  assert.match(readFileSync(join(example.root, 'README.md'), 'utf8'), /not a test on the original project/);
  assert.equal(existsSync(state), withState);
});

test('overwritten files are saved even when their client is not selected', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', 'agent|.codex|flat\n');
  const files = ['.vscode/settings.json', '.github/workflows/legacy.yml'];
  for (const path of files) put(path, `Team content: ${path}\r\n`);
  const [example] = prepareExamples({ sourceRoot: root, scenarios: [SCENARIOS.find(item => item.id === 'legacy')], initializeGit: false });
  for (const path of files) {
    const saved = example.copied.overriddenSnapshots.filter(item => item.source === path);
    assert.equal(saved.length, 1, path);
    assert.deepEqual(readFileSync(join(example.root, saved[0].snapshot)), readFileSync(join(root, path)));
  }
});

test('a file of an unselected client with a symbolic ancestor is refused', t => {
  const { root, put } = fixture(t);
  put('.pbai4devs/mirrors.conf', 'agent|.codex|flat\n');
  const outside = mkdtempSync(join(root, 'outside-'));
  writeFileSync(join(outside, 'settings.json'), 'External content.\n');
  rmSync(join(root, '.vscode'), { recursive: true });
  try { symlinkSync(outside, join(root, '.vscode'), 'dir'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) { t.skip('Symbolic links are unavailable.'); return; } throw error; }
  assert.throws(() => prepareExamples({ sourceRoot: root, scenarios: [SCENARIOS.find(item => item.id === 'legacy')], initializeGit: false }), /link/i);
  assert.equal(readFileSync(join(outside, 'settings.json'), 'utf8'), 'External content.\n');
});

test('source files replaced by fixtures are saved byte for byte', t => {
  const { root, put } = fixture(t);
  const files = ['README.md', 'Makefile', '.dockerignore', '.env.example', '.pbai4devs/state/README.md', '.pbai4devs/state/configuration/STATE.md', '.vscode/settings.json', '.github/workflows/legacy.yml'];
  const contents = Object.fromEntries(files.map(file => [file, `Synthetic human content: ${file}\r\n`]));
  for (const [file, content] of Object.entries(contents)) put(file, content);
  const cases = [SCENARIOS.find(item => item.id === 'configured-app'), SCENARIOS.find(item => item.id === 'legacy')];
  const examples = prepareExamples({ sourceRoot: root, scenarios: cases, initializeGit: false });
  for (const example of examples) {
    for (const { source, snapshot } of example.copied.overriddenSnapshots) {
      assert.equal(readFileSync(join(example.root, snapshot), 'utf8'), contents[source], source);
      assert.equal(readFileSync(join(root, source), 'utf8'), contents[source], source);
    }
    for (const path of ['README.md', 'Makefile', '.pbai4devs/state/README.md', '.pbai4devs/state/configuration/STATE.md']) assert.ok(example.copied.overriddenSnapshots.some(item => item.source === path), path);
    const expected = example.id === 'legacy' ? ['.vscode/settings.json', '.github/workflows/legacy.yml'] : ['.dockerignore', '.env.example'];
    for (const path of expected) assert.ok(example.copied.overriddenSnapshots.some(item => item.source === path), path);
  }
});

test('the output cannot overwrite source resources or leave the allowed test folders', t => {
  const { root, outputRoot } = fixture(t);
  const original = readFileSync(join(root, '.pbai4devs/mirrors.conf'), 'utf8');
  for (const location of ['.pbai4devs/generated', '.github', '.codex', '.agents', '.agent', '.gemini', 'examples', 'tmp', 'output']) {
    assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot: join(root, location), scenarios: [SCENARIOS[0]], initializeGit: false }), /Local output|parent folder/);
    assert.equal(readFileSync(join(root, '.pbai4devs/mirrors.conf'), 'utf8'), original);
    assert.equal(existsSync(join(root, location, '.maturity-suite.json')), false);
  }
  const examples = prepareExamples({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false });
  assert.equal(examples.length, 1);
  assert.equal(readFileSync(join(root, '.pbai4devs/mirrors.conf'), 'utf8'), original);
});

test('eight copies cover the six levels and keep the legacy and monorepo layouts', t => {
  const { root, outputRoot } = fixture(t);
  const examples = prepareExamples({ sourceRoot: root, outputRoot, initializeGit: false });
  assert.equal(examples.length, 8);
  for (const example of examples) {
    assert.doesNotMatch(readFileSync(join(example.root, 'README.md'), 'utf8'), /\n{3,}/);
    const result = spawnSync(process.execPath, ['.pbai4devs/scripts/inspect-project/SCRIPT.mjs'], { cwd: example.root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.maturity.level, example.expected, example.id);
    assert.equal(report.contract.complete, example.complete, example.id);
  }
  const legacy = examples.find(example => example.id === 'legacy');
  assert.ok(existsSync(join(legacy.root, 'legacy/server.mjs')));
  assert.match(readFileSync(join(legacy.root, 'package.json'), 'utf8'), /dev:old/);
  const monorepo = examples.find(example => example.id === 'monorepo');
  assert.ok(existsSync(join(monorepo.root, 'apps/café dashboard/package.json')));
  assert.ok(existsSync(join(monorepo.root, 'packages/naïve-math/package.json')));
  assert.equal(existsSync(join(monorepo.root, 'src')), false);
});

test('configured scenarios add missing files without changing the source or copied files', t => {
  const { root, put, outputRoot } = fixture(t);
  mkdirSync(outputRoot);
  const files = ['.gitignore', '.gitattributes', '.editorconfig'];
  const source = Object.fromEntries(files.map(file => [file, `# own settings of ${file}\n`]));
  // The two missing files simulate a distributed installation; the existing
  // one proves that preparation does not replace copied settings.
  rmSync(join(root, '.gitattributes'));
  rmSync(join(root, '.editorconfig'));
  put('.gitignore', source['.gitignore']);
  const scenarios = SCENARIOS.filter(example => ['configured-app', 'maintenance', 'initial-app'].includes(example.id));
  const examples = prepareExamples({ sourceRoot: root, outputRoot: join(outputRoot, 'partial'), scenarios, initializeGit: false });
  assert.equal(readFileSync(join(root, '.gitignore'), 'utf8'), source['.gitignore']);
  for (const file of ['.gitattributes', '.editorconfig']) assert.equal(existsSync(join(root, file)), false, file);
  for (const example of examples) {
    assert.equal(readFileSync(join(example.root, '.gitignore'), 'utf8'), source['.gitignore']);
    if (!example.configured) {
      for (const file of ['.gitattributes', '.editorconfig']) assert.equal(existsSync(join(example.root, file)), false, file);
      continue;
    }
    for (const file of ['.gitattributes', '.editorconfig']) assert.ok(readFileSync(join(example.root, file), 'utf8').trim(), file);
    const inspected = spawnSync(process.execPath, ['.pbai4devs/scripts/inspect-project/SCRIPT.mjs', '--check'], { cwd: example.root, encoding: 'utf8' });
    assert.ifError(inspected.error);
    assert.equal(inspected.status, 0, inspected.stderr || inspected.stdout);
    assert.equal(JSON.parse(inspected.stdout).contract.complete, true, example.id);
  }
  // Retest with every file absent, as in the released npm tarball.
  rmSync(join(root, '.gitignore'));
  const configured = scenarios.find(example => example.id === 'configured-app');
  const missing = prepareExamples({ sourceRoot: root, outputRoot: join(outputRoot, 'missing'), scenarios: [configured], initializeGit: false })[0];
  for (const file of files) {
    assert.equal(existsSync(join(root, file)), false, file);
    assert.ok(readFileSync(join(missing.root, file), 'utf8').trim(), file);
  }
  for (const file of files) put(file, source[file]);
  const preserved = prepareExamples({ sourceRoot: root, outputRoot: join(outputRoot, 'present'), scenarios: [configured], initializeGit: false })[0];
  for (const file of files) {
    assert.equal(readFileSync(join(root, file), 'utf8'), source[file]);
    assert.equal(readFileSync(join(preserved.root, file), 'utf8'), source[file]);
  }
});

test('the standard, legacy, and monorepo examples serve real HTTP and close', t => {
  const { root, outputRoot } = fixture(t);
  const scenarios = SCENARIOS.filter(example => ['initial-app', 'legacy', 'monorepo'].includes(example.id));
  const examples = prepareExamples({ sourceRoot: root, outputRoot, scenarios, initializeGit: false });
  for (const example of examples) {
    const environment = { ...process.env }; delete environment.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, ['--test', ...example.application.tests], { cwd: example.root, env: environment, encoding: 'utf8', timeout: 30000 });
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /AC-001/); assert.match(result.stdout, /AC-002/);
    if (example.id === 'monorepo') assert.match(result.stdout, /AC-003/);
  }
});

test('source and output links are refused, including broken ones', t => {
  const { root, put, outputRoot } = fixture(t);
  const target = put('payload.txt', 'outside the copy');
  const link = join(root, '.pbai4devs/scripts/alias.mjs');
  try { symlinkSync(target, link); }
  catch (error) { if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create file symlinks.'); return; } throw error; }
  assert.throws(() => copyAgentStructure(root, join(root, 'copy')), /refuses symbolic links/);
  rmSync(link); symlinkSync(join(root, 'missing.mjs'), link);
  assert.throws(() => copyAgentStructure(root, join(root, 'copy')), /refuses symbolic links/);
  rmSync(link);
  mkdirSync(dirname(outputRoot), { recursive: true });
  symlinkSync(join(root, 'missing-output'), outputRoot, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => prepareExamples({ sourceRoot: root, outputRoot, scenarios: [SCENARIOS[0]], initializeGit: false }), /cannot be a (symbolic )?link/);
});

const exampleWorkflowTimeout = process.platform === 'win32' ? 300000 : 180000;
const exampleFixtureTimeout = process.platform === 'win32' ? 420000 : 240000;

test('the two-project generator uses the local package offline and stays out of Git', { timeout: exampleFixtureTimeout }, t => {
  const runner = join(projectRoot, 'tests/example-workflows.mjs'), packageFile = join(projectRoot, 'package.json');
  if (!existsSync(runner) || !existsSync(packageFile)) { t.skip('The development runner is not shipped in the package.'); return; }
  const npm = findNpmCli(); assert.ok(npm, 'The npm CLI is required.');
  const { outputs, space } = fixture(t), tarDir = join(space, 'package'), target = join(outputs, 'workflows'); mkdirSync(tarDir);
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_|^git_|^node_options$|^node_test_context$/i.test(key)));
  Object.assign(env, isolatedGitSettings);
  const userConfig = join(space, 'npmrc-user'), globalConfig = join(space, 'npmrc-global'); writeFileSync(userConfig, ''); writeFileSync(globalConfig, '');
  Object.assign(env, { npm_config_cache: join(space, 'npm-cache'), npm_config_userconfig: userConfig, npm_config_globalconfig: globalConfig, npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' });
  const packed = spawnSync(process.execPath, [npm, 'pack', '--ignore-scripts', '--json', '--pack-destination', tarDir], { cwd: projectRoot, env, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.ifError(packed.error); assert.equal(packed.status, 0, packed.stderr); const tar = join(tarDir, npmPackEntries(packed.stdout)[0].filename);
  const version = JSON.parse(readFileSync(packageFile, 'utf8')).version;
  const external = join(space, 'workflow-external');
  let externalGit = spawnSync('git', ['init', '--quiet', '--template=', external], { env, encoding: 'utf8' }); assert.equal(externalGit.status, 0, externalGit.stderr);
  writeFileSync(join(external, 'human.txt'), 'staged\n');
  externalGit = spawnSync('git', ['-C', external, 'add', '--', 'human.txt'], { env, encoding: 'utf8' }); assert.equal(externalGit.status, 0, externalGit.stderr);
  const externalDir = join(external, '.git'), externalBefore = gitFixtureSnapshot(externalDir);
  const contaminatedEnv = { ...env, GIT_DIR: externalDir, GIT_WORK_TREE: external, GIT_INDEX_FILE: join(externalDir, 'index') };
  const r = spawnSync(process.execPath, [runner, version, '--tarball', tar, '--output', target], { cwd: projectRoot, env: contaminatedEnv, encoding: 'utf8', timeout: exampleWorkflowTimeout, maxBuffer: 16 * 1024 * 1024 });
  assert.ifError(r.error); assert.equal(r.status, 0, `${r.stderr}\n${r.stdout}`);
  assert.deepEqual(gitFixtureSnapshot(externalDir), externalBefore, 'The runner changed the external Git repository.');
  const report = JSON.parse(readFileSync(join(target, 'REPORT.json'), 'utf8'));
  assert.equal(report.status, 'passed'); assert.equal(report.examples.length, 2);
  for (const example of report.examples) {
    assert.equal(example.stages.length, 3); assert.ok(example.stages.every(stage => stage.status === 'passed'));
    assert.ok(lstatSync(join(example.directory, '.git')).isDirectory(), 'The local repository of the example is missing.');
    const probeLocal = spawnSync('git', ['-C', example.directory, 'rev-parse', '--show-toplevel'], { env, encoding: 'utf8' });
    assert.equal(probeLocal.status, 0, probeLocal.stderr); assert.equal(realpathSync(probeLocal.stdout.trim()), realpathSync(example.directory));
  }
  const probe = spawnSync('git', ['-C', target, 'rev-parse', '--git-dir'], { env: { ...process.env, LC_ALL: 'C' }, encoding: 'utf8' });
  assert.equal(probe.status, 128); assert.match(probe.stderr, /not a git repository/i);
  const previousReport = readFileSync(join(target, 'REPORT.json')), mismatch = join(outputs, 'mismatch');
  const wrongVersion = version === '0.0.0' ? '0.0.1' : '0.0.0';
  const bad = spawnSync(process.execPath, [runner, wrongVersion, '--tarball', tar, '--output', mismatch], { cwd: projectRoot, env, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.ifError(bad.error); assert.notEqual(bad.status, 0);
  assert.deepEqual(readFileSync(join(target, 'REPORT.json')), previousReport);
  // The runner stops at the version check, before any example.
  const refused = JSON.parse(readFileSync(join(mismatch, 'REPORT.json'), 'utf8'));
  assert.equal(refused.status, 'failed'); assert.equal(refused.examples.length, 0);
  assert.match(refused.error, /vers/i); assert.ok(bad.stderr.includes(refused.error), bad.stderr);
});
