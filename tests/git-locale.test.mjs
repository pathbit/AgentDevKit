import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import childProcess from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import { noGitRepository, planLocalIgnore, planUntrack } from '../.pbai4devs/scripts/lib/gitignore.mjs';
import { applyPlan, planInstallation } from '../src/install.mjs';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(repository, 'bin/agentdevkit.mjs');
const runtimeSupported = !process.versions.bun && Number(process.versions.node.split('.')[0]) >= 24;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'adk-git-locale-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'human.txt'), 'human content\n');
  return root;
}

function withFrenchLocale(t) {
  const keys = ['LC_ALL', 'LANG', 'LANGUAGE'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  t.after(() => { for (const key of keys) previous[key] === undefined ? delete process.env[key] : process.env[key] = previous[key]; });
  process.env.LC_ALL = 'C.UTF-8';
  process.env.LANG = 'C.UTF-8';
  process.env.LANGUAGE = 'fr';
}

function run(root, program, args) {
  return childProcess.spawnSync(program, args, { cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
}

test("the user locale does not prevent querying a project without Git", t => {
  withFrenchLocale(t);
  const root = fixture(t), file = join(root, 'human.txt'), before = readFileSync(file);
  const plan = planLocalIgnore(root);
  assert.equal(plan.status, 'no-git');
  assert.deepEqual(plan.edits, []);
  const untrack = planUntrack(root, { 'human.txt': sha(before) });
  assert.deepEqual(untrack.paths, []);
  assert.deepEqual(untrack.conflicts, []);
  assert.deepEqual(readFileSync(file), before);
  assert.equal(existsSync(join(root, '.git')), false);
  assert.equal(process.env.LANGUAGE, 'fr');
  assert.equal(process.env.LC_ALL, 'C.UTF-8');
});

test("init without Git works with a foreign locale and does not change human content", { skip: !runtimeSupported ? 'The kit CLI requires Node.js 24 or later in this fixture.' : false, timeout: 120000 }, t => {
  withFrenchLocale(t);
  const root = fixture(t), file = join(root, 'human.txt'), before = readFileSync(file);
  const result = run(root, process.execPath, [cli, 'init', '--target', root, '--agents', 'codex', '--yes', '--json']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.ok, true);
  assert.deepEqual(readFileSync(file), before);
  assert.equal(existsSync(join(root, '.git')), false);
});

test("a Git configuration error does not turn the project into one without Git", t => {
  withFrenchLocale(t);
  const root = fixture(t), gitDir = join(root, '.git');
  const initialized = run(root, 'git', ['init', '--quiet']);
  assert.equal(initialized.status, 0, initialized.stderr);
  const human = readFileSync(join(root, 'human.txt'));
  const config = join(gitDir, 'config');
  writeFileSync(config, '[invalid configuration\n');
  const invalidConfig = readFileSync(config);
  assert.throws(() => planLocalIgnore(root));
  assert.throws(() => planUntrack(root, { 'human.txt': sha(human) }));
  assert.deepEqual(readFileSync(config), invalidConfig);
  assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
});

test("a global configuration error does not turn the project into one without Git", t => {
  withFrenchLocale(t);
  const root = fixture(t), file = join(root, 'human.txt'), human = readFileSync(file);
  const badConfig = join(root, 'git-config-invalid');
  writeFileSync(badConfig, '[invalid configuration\n');
  const previous = process.env.GIT_CONFIG_GLOBAL;
  t.after(() => { if (previous === undefined) delete process.env.GIT_CONFIG_GLOBAL; else process.env.GIT_CONFIG_GLOBAL = previous; });
  process.env.GIT_CONFIG_GLOBAL = badConfig;
  assert.throws(() => planLocalIgnore(root));
  assert.throws(() => planUntrack(root, { 'human.txt': sha(human) }));
  assert.deepEqual(readFileSync(file), human);
  assert.equal(existsSync(join(root, '.git')), false);
});

test("init refuses an invalid global Git configuration before changing the project", { skip: !runtimeSupported ? 'The kit CLI requires Node.js 24 or later in this fixture.' : false, timeout: 120000 }, t => {
  withFrenchLocale(t);
  const root = fixture(t), human = readFileSync(join(root, 'human.txt'));
  const badConfig = join(root, 'git-config-invalid');
  writeFileSync(badConfig, '[invalid configuration\n');
  const config = readFileSync(badConfig), names = readdirSync(root).sort();
  const previous = process.env.GIT_CONFIG_GLOBAL;
  t.after(() => { if (previous === undefined) delete process.env.GIT_CONFIG_GLOBAL; else process.env.GIT_CONFIG_GLOBAL = previous; });
  process.env.GIT_CONFIG_GLOBAL = badConfig;
  const result = run(root, process.execPath, [cli, 'init', '--target', root, '--agents', 'codex', '--yes', '--json']);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.ok, false);
  assert.equal(output.error.code, 'E_GIT');
  assert.match(output.error.detail, /exit status \d+.*Check the Git installation and configuration/);
  assert.doesNotMatch(output.error.detail, /git-config-invalid|invalid configuration\n/);
  assert.deepEqual(readdirSync(root).sort(), names);
  assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
  assert.deepEqual(readFileSync(badConfig), config);
});

test("classifying a Git query requires proven absence and rejects signals", t => {
  const root = fixture(t);
  const absent = { status: 128, signal: null, stderr: Buffer.from('fatal: not a git repository\n') };
  const unavailable = { status: null, signal: null, error: Object.assign(new Error('Git unavailable'), { code: 'ENOENT' }) };
  assert.equal(noGitRepository(root, absent), true);
  assert.equal(noGitRepository(root, unavailable), true);
  assert.equal(noGitRepository(root, { ...absent, status: 1 }), false);
  assert.equal(noGitRepository(root, { ...absent, signal: 'SIGTERM' }), false);
  assert.equal(noGitRepository(root, { status: 128, signal: null, stderr: 'fatal: invalid configuration' }), false);
  assert.equal(noGitRepository(root, { status: null, signal: null, error: Object.assign(new Error('failure'), { code: 'EACCES' }) }), false);
  mkdirSync(join(root, '.git'));
  const nested = join(root, 'nested'); mkdirSync(nested);
  assert.equal(noGitRepository(nested, absent), false);
  assert.equal(noGitRepository(nested, unavailable), false);
});

test("apply refuses an invalid Git configuration and preserves the project", { skip: !runtimeSupported ? 'The kit CLI requires Node.js 24 or later in this fixture.' : false, timeout: 120000 }, t => {
  withFrenchLocale(t);
  const root = fixture(t), human = readFileSync(join(root, 'human.txt'));
  const badConfig = join(root, 'git-config-invalid');
  writeFileSync(badConfig, '[invalid configuration\n');
  const config = readFileSync(badConfig), names = readdirSync(root).sort();
  const plan = planInstallation({ target: root, mode: 'init', clients: ['codex'] });
  assert.equal(plan.canApply, true);
  const previous = process.env.GIT_CONFIG_GLOBAL;
  t.after(() => { if (previous === undefined) delete process.env.GIT_CONFIG_GLOBAL; else process.env.GIT_CONFIG_GLOBAL = previous; });
  process.env.GIT_CONFIG_GLOBAL = badConfig;
  assert.throws(() => applyPlan(plan), { code: 'E_GIT' });
  assert.deepEqual(readdirSync(root).sort(), names);
  assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
  assert.deepEqual(readFileSync(badConfig), config);
});

test("init without a Git executable refuses an ancestor marker and preserves the index", { skip: !runtimeSupported ? 'The kit CLI requires Node.js 24 or later in this fixture.' : false, timeout: 120000 }, t => {
  const root = fixture(t), nested = join(root, 'nested');
  for (const args of [['init', '--quiet'], ['add', '--', 'human.txt']]) {
    const result = run(root, 'git', args);
    assert.equal(result.status, 0, result.stderr);
  }
  mkdirSync(nested);
  const human = readFileSync(join(root, 'human.txt'));
  const index = readFileSync(join(root, '.git', 'index'));
  const env = { ...process.env, PATH: '' };
  const probe = childProcess.spawnSync('git', ['--version'], { cwd: nested, env, encoding: 'utf8' });
  if (probe.error?.code !== 'ENOENT') return t.skip('Could not isolate the absence of Git on this system.');
  const result = childProcess.spawnSync(process.execPath, [cli, 'init', '--target', nested, '--agents', 'codex', '--yes', '--json'], { cwd: nested, env, encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).ok, false);
  assert.deepEqual(readdirSync(nested), []);
  assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
  assert.deepEqual(readFileSync(join(root, '.git', 'index')), index);
});

test("a foreign locale preserves the index and the excludes of a valid repository", t => {
  withFrenchLocale(t);
  const root = fixture(t), human = readFileSync(join(root, 'human.txt'));
  for (const args of [['init', '--quiet'], ['add', '--', 'human.txt']]) {
    const result = run(root, 'git', args);
    assert.equal(result.status, 0, result.stderr);
  }
  const paths = ['.git/index', '.git/config', '.git/info/exclude'].map(path => join(root, path));
  const before = paths.map(path => existsSync(path) ? readFileSync(path) : null);
  assert.equal(planLocalIgnore(root).status, 'git');
  const untrack = planUntrack(root, { 'human.txt': sha(human) });
  assert.deepEqual(untrack.conflicts, []);
  assert.deepEqual(untrack.paths, ['human.txt']);
  paths.forEach((path, index) => assert.deepEqual(existsSync(path) ? readFileSync(path) : null, before[index]));
  assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
});

for (const scenario of ['signal', 'unexpected status', 'Git missing with a marker', 'Git missing without a marker']) {
  test(`${scenario} gives a conservative result in both planners`, t => {
    withFrenchLocale(t);
    const fixtureRoot = fixture(t), human = readFileSync(join(fixtureRoot, 'human.txt'));
    const root = scenario === 'Git missing with a marker' ? join(fixtureRoot, 'nested') : fixtureRoot;
    if (root !== fixtureRoot) {
      mkdirSync(join(fixtureRoot, '.git'));
      mkdirSync(root);
      writeFileSync(join(root, 'human.txt'), human);
    }
    const spawn = childProcess.spawnSync, observations = [];
    t.mock.method(childProcess, 'spawnSync', (program, args, options) => {
      if (program !== 'git') return spawn(program, args, options);
      observations.push({ locale: options.env.LC_ALL, language: options.env.LANGUAGE });
      if (scenario === 'signal') return { status: null, signal: 'SIGTERM', stderr: 'fatal: not a git repository', stdout: '' };
      if (scenario === 'unexpected status') return { status: 1, signal: null, stderr: 'fatal: not a git repository', stdout: '' };
      return { status: null, signal: null, error: Object.assign(new Error('Git unavailable'), { code: 'ENOENT' }), stderr: '', stdout: '' };
    });
    syncBuiltinESMExports();
    try {
      if (scenario === 'Git missing without a marker') {
        assert.equal(planLocalIgnore(root).status, 'no-git');
        const untrack = planUntrack(root, { 'human.txt': sha(human) });
        assert.deepEqual(untrack.paths, []);
        assert.deepEqual(untrack.conflicts, []);
        assert.equal(untrack.index, '');
        assert.equal(existsSync(join(root, '.git')), false);
      } else {
        assert.throws(() => planLocalIgnore(root));
        assert.throws(() => planUntrack(root, { 'human.txt': sha(human) }));
      }
    } finally {
      t.mock.restoreAll();
      syncBuiltinESMExports();
    }
    assert.equal(observations.length, 2);
    assert.ok(observations.every(item => item.locale === 'C' && item.language === 'C'));
    assert.deepEqual(readFileSync(join(root, 'human.txt')), human);
  });
}
