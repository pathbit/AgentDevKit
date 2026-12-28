import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync, existsSync, copyFileSync, symlinkSync, unlinkSync, chmodSync, statSync, renameSync, realpathSync } from 'node:fs';
import { resolve, join, dirname, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { hostname } from 'node:os';
import { ToolManager, platformKey, validateRelease, validateToolConfig, loadCatalog, main, toolEnvironment, binaryInvocation, toolActions, toolWrapper } from '../SCRIPT.mjs';
import { requireNode } from '../../lib/runtime.mjs';
import './bootstrap.test.mjs';
import './native-release.test.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const tool = (name = 'test-tool', group = 'base') => ({ name, description: 'Fixture tool.', group, source: `https://github.com/owner/${name}`, download: { provider: 'npm', package: name, registry: 'https://registry.npmjs.org/', repository: `owner/${name}`, channel: 'latest' }, platforms: [platformKey()], scripts: { entry: 'SCRIPT.mjs' }, probe: ['--version'] });
const release = (version, name = 'test-tool') => ({ name, version, repository: { url: `git+https://github.com/owner/${name}.git` }, dist: { tarball: `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`, integrity: 'sha512-fixture' } });
function createSymlink(t, target, path, type) {
  try { symlinkSync(target, path, type); return true; }
  catch (error) {
    if (!['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.skip('The system does not allow creating test symlinks.');
    return false;
  }
}
function packageFiles(prefix, name, version, { tamper = false, broken = false, noBin = false } = {}) {
  const base = join(prefix, 'node_modules', name); mkdirSync(base, { recursive: true });
  writeFileSync(join(base, 'package.json'), JSON.stringify({ name, version, ...(!noBin ? { bin: 'cli.cjs' } : {}) }));
  writeFileSync(join(base, 'cli.cjs'), `#!/usr/bin/env node
if (${broken}) process.exit(9);
if (process.argv[2] === 'exit') process.exit(37);
if (process.argv[2] === 'require-env' && process.env.TOOL_FIXTURE_HOME !== process.argv[3]) process.exit(43);
if (process.argv[2] === 'require-literal' && process.env.DISABLE_TELEMETRY !== process.argv[3]) process.exit(44);
if (process.argv[2] === 'require-runtime' && process.env.PATH.split(require('node:path').delimiter)[0] !== process.argv[3]) process.exit(45);
if (process.argv[2] === 'echo') console.log(JSON.stringify(process.argv.slice(3)));
else if (process.argv[2] === 'env') console.log(JSON.stringify({state:process.env.TOOL_FIXTURE_HOME,keep:process.env.TOOL_FIXTURE_KEEP}));
else console.log(${JSON.stringify(version)});
`);
  writeFileSync(join(prefix, 'package-lock.json'), JSON.stringify({ packages: { [`node_modules/${name}`]: { integrity: tamper ? 'sha512-different' : 'sha512-fixture' } } }));
}
function fixture(t, catalog = { 'test-tool': tool() }, options = {}) {
  mkdirSync(join(project, '.agent-tests'), { recursive: true });
  const root = mkdtempSync(join(project, '.agent-tests/café tools with space-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, config] of Object.entries(catalog)) { const folder = join(root, '.pbai4devs/tools', name); mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, 'TOOL.json'), JSON.stringify(config)); writeFileSync(join(folder, 'SCRIPT.mjs'), toolWrapper(name)); }
  const common = join(root, '.pbai4devs/scripts/prepare-tools'); mkdirSync(common, { recursive: true });
  copyFileSync(join(project, '.pbai4devs/scripts/prepare-tools/SCRIPT.mjs'), join(common, 'SCRIPT.mjs'));
  mkdirSync(join(root, '.pbai4devs/scripts/lib'), { recursive: true });
  copyFileSync(join(project, '.pbai4devs/scripts/lib/runtime.mjs'), join(root, '.pbai4devs/scripts/lib/runtime.mjs'));
  copyFileSync(join(project, '.pbai4devs/scripts/lib/native-release.mjs'), join(root, '.pbai4devs/scripts/lib/native-release.mjs'));
  copyFileSync(join(project, '.pbai4devs/scripts/lib/legacy-names.mjs'), join(root, '.pbai4devs/scripts/lib/legacy-names.mjs'));
  const state = { version: '1.0.0', installs: 0, fetches: 0, fail: false, tamper: false, broken: false, noBin: false };
  const manager = new ToolManager({ root, catalog, fetchRelease: async name => { state.fetches++; return release(state.version, name); }, install(prefix, name, version) { state.installs++; if (state.fail) throw new Error('synthetic download failed'); packageFiles(prefix, name, version, state); }, ...options });
  return { root, manager, state, local: join(root, '.pbai4devs/tools/test-tool/.local') };
}

function setupNpm(root, { version = '10.0.0', exitCode = 0 } = {}) {
  const path = join(root, 'fake-npm-check.cjs');
  writeFileSync(path, `if(process.execPath !== ${JSON.stringify(process.execPath)} || process.argv[2] !== '--version') process.exit(71); console.log(${JSON.stringify(version)}); process.exit(${exitCode});\n`);
  return path;
}

// Discovery and validation take place before any installation or execution.
test('TOOL.json is the single source; invalid settings and dangerous paths fail', t => {
  const { root } = fixture(t); assert.deepEqual(Object.keys(loadCatalog(root)), ['test-tool']);
  assert.equal(loadCatalog(root)['test-tool'].download.channel, 'latest');
  assert.throws(() => validateToolConfig('../outside', tool()), /Invalid tool name/);
  assert.throws(() => validateToolConfig('test-tool', { ...tool(), download: { ...tool().download, registry: 'https://evil.example/' } }), /Unsupported download/);
  assert.throws(() => validateToolConfig('test-tool', { ...tool(), scripts: { entry: '../SCRIPT.mjs' } }), /Invalid script/);
  writeFileSync(join(root, '.pbai4devs/tools/test-tool/TOOL.json'), '{invalid'); assert.throws(() => loadCatalog(root), SyntaxError);
});

test('incomplete metadata does not become an executable tool', () => {
  for (const change of [{ description: '' }, { description: undefined }, { source: undefined }, { source: 'file:///tmp/tool' }, { group: '' }, { platforms: [] }, { platforms: [platformKey(), platformKey()] }, { probe: [] }, { probe: ['bad\0arg'] }, { binary: '../tool' }]) {
    assert.throws(() => validateToolConfig('test-tool', { ...tool(), ...change }));
  }
});

test("the catalog requires the real pointer of the correct tool and ignores only known state folders", async t => {
  for (const scenario of ['missing-script', 'directory-script', 'wrong-tool', 'missing-config']) await t.test(scenario, subtest => {
    const { root } = fixture(subtest); const folder = join(root, '.pbai4devs/tools/test-tool');
    if (scenario === 'missing-config') rmSync(join(folder, 'TOOL.json'));
    else {
      rmSync(join(folder, 'SCRIPT.mjs'));
      if (scenario === 'directory-script') mkdirSync(join(folder, 'SCRIPT.mjs'));
      if (scenario === 'wrong-tool') writeFileSync(join(folder, 'SCRIPT.mjs'), toolWrapper('other-tool'));
    }
    assert.throws(() => loadCatalog(root), /Missing or invalid|pointer differs/);
  });
  await t.test('state', subtest => {
    const { root } = fixture(subtest);
    for (const folder of ['bin', 'npm-cache', '.cache']) { const path = join(root, '.pbai4devs/tools', folder); mkdirSync(path); writeFileSync(join(path, 'TOOL.json'), 'invalid'); }
    assert.deepEqual(Object.keys(loadCatalog(root)), ['test-tool']);
  });
});

test('a symbolic tool pointer does not escape the source', t => {
  const { root } = fixture(t); const script = join(root, '.pbai4devs/tools/test-tool/SCRIPT.mjs'); rmSync(script);
  if (!createSymlink(t, join(root, 'outside.mjs'), script)) return;
  assert.throws(() => loadCatalog(root), /cannot be a link/);
});

test('common actions point to the executable pointer and use check for local health', async t => {
  const { root, manager, state } = fixture(t); await manager.install('test-tool');
  const actions = toolActions('test-tool', tool());
  assert.deepEqual(Object.keys(actions), ['install', 'update', 'check', 'info', 'run', 'unlock']);
  assert.equal(actions.run.requiresArguments, true);
  for (const action of ['check', 'info']) {
    const [runtime, ...args] = actions[action].argv;
    assert.equal(runtime, 'node'); assert.equal(actions[action].executor, 'node');
    const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    if (action === 'info') assert.equal(JSON.parse(result.stdout).installed.version, '1.0.0');
  }
  assert.equal(state.installs, 1); assert.equal(state.fetches, 1);
});

test("a package without a binary does not leave an installation marked as ready", async t => {
  const { manager, state, local } = fixture(t); state.noBin = true;
  await assert.rejects(manager.install('test-tool'), /Missing or invalid executable/);
  assert.equal(existsSync(join(local, 'CURRENT.json')), false);
  assert.equal(manager.info('test-tool').installed, null);
  assert.throws(() => manager.run('test-tool', ['--version']), /Tool not installed/);
});

test('the platform, package, and official source are checked before installing', async t => {
  const { manager, state } = fixture(t);
  assert.throws(() => platformKey('win32', 'ia32'), /Unsupported OS or architecture/);
  assert.throws(() => validateRelease('test-tool', tool(), { ...release('1.0.0'), repository: 'https://evilgithub.com/owner/test-tool' }), /source repository does not match/);
  assert.throws(() => validateRelease('test-tool', tool(), { ...release('1.0.0'), name: 'different' }), /Invalid name or version/);
  assert.throws(() => validateRelease('test-tool', tool(), { ...release('1.0.0'), dist: { ...release('1.0.0').dist, tarball: 'https://evil.example/tool.tgz' } }), /Invalid tarball or integrity/);
  assert.throws(() => manager.check('__proto__'), /Unknown tool/);
  manager.catalog['test-tool'] = { ...tool(), platforms: [process.platform === 'darwin' ? 'linux-x64' : 'darwin-arm64'] };
  await assert.rejects(manager.install('test-tool'), /Unsupported platform for test-tool/); assert.equal(state.fetches, 0);
});

test("install reuses without the network; check, info, and run do not install; argv and exit code are preserved", async t => {
  const { root, manager, state, local } = fixture(t);
  assert.throws(() => manager.check('test-tool'), /Tool not installed/); assert.equal(existsSync(local), false);
  assert.equal(manager.info('test-tool').installed, null); assert.equal(existsSync(local), false);
  assert.equal((await manager.install('test-tool')).changed, true); assert.equal(state.fetches, 1); assert.equal(state.installs, 1);
  const snapshot = readFileSync(join(local, 'CURRENT.json'), 'utf8');
  manager.fetchRelease = async () => { throw new Error('Must not use the network'); };
  assert.equal((await manager.install('test-tool')).changed, false);
  assert.equal(manager.check('test-tool').version, '1.0.0'); assert.equal(manager.info('test-tool').installed.layout, 'local');
  assert.equal(manager.run('test-tool', ['exit']), 37);
  assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), snapshot); assert.equal(state.installs, 1);
  const arg = 'café value with space;$(do not run)';
  const cli = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/prepare-tools/SCRIPT.mjs'), '--tool', 'test-tool', 'run', 'echo', arg], { encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stderr); assert.deepEqual(JSON.parse(cli.stdout), [arg]);
  const launcher = join(root, '.pbai4devs/tools/bin/test-tool.mjs');
  assert.ok(existsSync(launcher)); assert.equal(existsSync(join(root, '.pbai4devs/tools/bin/test-tool.cmd')), false);
  const viaLauncher = spawnSync(process.execPath, [launcher, 'echo', arg], { encoding: 'utf8' });
  assert.equal(viaLauncher.status, 0, viaLauncher.stderr); assert.deepEqual(JSON.parse(viaLauncher.stdout), [arg]);
  const viaWrapper = spawnSync(process.execPath, [join(root, '.pbai4devs/tools/test-tool/SCRIPT.mjs'), 'run', 'echo', arg], { encoding: 'utf8' });
  assert.equal(viaWrapper.status, 0, viaWrapper.stderr); assert.deepEqual(JSON.parse(viaWrapper.stdout), [arg]);
});

test("launchers refuse directory, file, and dangling links without writing outside", async t => {
  for (const kind of ['directory', 'file', 'dangling']) await t.test(kind, subtest => {
    const { root, manager } = fixture(subtest);
    const bin = join(manager.home, 'bin'), outside = join(root, 'outside');
    if (kind === 'directory') {
      mkdirSync(outside);
      if (!createSymlink(subtest, outside, bin, 'dir')) return;
    } else {
      mkdirSync(bin);
      if (kind === 'file') writeFileSync(outside, 'preserve');
      if (!createSymlink(subtest, outside, join(bin, 'test-tool.mjs'), 'file')) return;
    }
    assert.throws(() => manager.launchers('test-tool'), /cannot be a link/);
    if (kind === 'directory') assert.deepEqual(readdirSync(outside), []);
    else if (kind === 'file') assert.equal(readFileSync(outside, 'utf8'), 'preserve');
    else assert.equal(existsSync(outside), false);
  });
});

test("install keeps the user's own shortcuts even with the tool installed; update refuses a changed launcher before downloading", async t => {
  const { manager, state, local } = fixture(t);
  const name = 'test-tool';
  const bin = join(manager.home, 'bin'), launcher = join(bin, `${name}.mjs`);
  const human = [name, `${name}.cmd`, `${name}.ps1`, `${name}.sh`].map(suffix => join(bin, suffix));
  mkdirSync(bin, { recursive: true });
  for (const path of human) writeFileSync(path, '# My local shortcut\n');
  await manager.install(name);
  const generated = readFileSync(launcher, 'utf8');
  const before = statSync(launcher);
  assert.equal((await manager.install(name)).changed, false);
  assert.equal(readFileSync(launcher, 'utf8'), generated);
  assert.equal(statSync(launcher).mtimeMs, before.mtimeMs);
  for (const path of human) assert.equal(readFileSync(path, 'utf8'), '# My local shortcut\n');

  const modified = generated.replace("['run'", "['own'");
  assert.notEqual(modified, generated);
  assert.equal(modified.length, generated.length);
  writeFileSync(launcher, modified);
  const receipt = readFileSync(join(local, 'CURRENT.json'));
  state.version = '2.0.0';
  for (const action of ['install', 'update']) await assert.rejects(manager[action](name), /local launcher differs; the file was preserved:.*test-tool\.mjs/);
  assert.equal(readFileSync(launcher, 'utf8'), modified);
  for (const path of human) assert.equal(readFileSync(path, 'utf8'), '# My local shortcut\n');
  assert.deepEqual(readFileSync(join(local, 'CURRENT.json')), receipt);
  assert.equal(state.fetches, 1);
  assert.equal(state.installs, 1);
});

test("unlock recovers only a local lock whose PID is proven dead", async t => {
  const { manager, local, state } = fixture(t);
  assert.deepEqual(manager.unlock('test-tool'), { name: 'test-tool', removed: false, state: 'missing' });
  assert.equal(existsSync(local), false);
  const child = spawnSync(process.execPath, ['-e', ''], { encoding: 'utf8' }); assert.equal(child.status, 0);
  const lock = join(local, '.update-lock'); mkdirSync(lock, { recursive: true });
  writeFileSync(join(lock, 'owner.json'), JSON.stringify({ pid: child.pid, hostname: hostname() }));
  assert.equal(manager.lockStatus('test-tool').state, 'stale');
  await assert.rejects(manager.withLock('test-tool', async () => true), /Stale lock/);
  assert.deepEqual(manager.unlock('test-tool'), { name: 'test-tool', removed: true, state: 'stale' });
  assert.equal(existsSync(lock), false);
  await manager.withLock('test-tool', async () => assert.equal(JSON.parse(readFileSync(join(lock, 'owner.json'))).hostname, hostname()));
  assert.equal(state.fetches, 0); assert.equal(state.installs, 0);
  await assert.rejects(main(['unlock', 'all'], manager), /Unknown tool/);
  await assert.rejects(main(['unlock', 'test-tool', 'extra'], manager), /single tool/);
});

test('unlock keeps active and uncertain locks and a concurrent recovery', async t => {
  for (const scenario of ['active', 'legacy', 'remote', 'invalid', 'recovering']) await t.test(scenario, subtest => {
    const { manager, local } = fixture(subtest); const lock = join(local, '.update-lock'); mkdirSync(lock, { recursive: true });
    const owner = scenario === 'legacy' ? { pid: 2147483647 } : { pid: process.pid, hostname: scenario === 'remote' ? `${hostname()}-other` : hostname() };
    const content = scenario === 'invalid' ? '{invalid' : JSON.stringify(owner); writeFileSync(join(lock, 'owner.json'), content);
    if (scenario === 'recovering') writeFileSync(join(lock, 'recovery.json'), 'another recovery');
    assert.throws(() => manager.unlock('test-tool'), scenario === 'recovering' ? /EEXIST/ : /Lock active|Lock indeterminate/);
    assert.equal(readFileSync(join(lock, 'owner.json'), 'utf8'), content);
    assert.equal(existsSync(join(lock, 'recovery.json')), scenario === 'recovering');
  });
});

test('unlock detects an owner change before removing the lock', t => {
  const { manager, local } = fixture(t); const lock = join(local, '.update-lock'); mkdirSync(lock, { recursive: true });
  writeFileSync(join(lock, 'owner.json'), JSON.stringify({ pid: 2147483647, hostname: hostname() }));
  const replacement = JSON.stringify({ pid: process.pid, hostname: hostname() });
  manager.lockStatus = () => { writeFileSync(join(lock, 'owner.json'), replacement); return { state: 'stale', lock }; };
  assert.throws(() => manager.unlock('test-tool'), /changed during/);
  assert.equal(readFileSync(join(lock, 'owner.json'), 'utf8'), replacement);
  assert.equal(existsSync(join(lock, 'recovery.json')), false);
});

test("update looks up latest; download, integrity, and probe failures keep the installation", async t => {
  const { manager, state, local } = fixture(t); await manager.install('test-tool');
  assert.equal((await manager.update('test-tool')).changed, false); assert.equal(state.fetches, 2); assert.equal(state.installs, 1);
  const before = readFileSync(join(local, 'CURRENT.json'), 'utf8'); state.version = '2.0.0'; state.fail = true;
  await assert.rejects(manager.update('test-tool'), /synthetic download failed/); state.fail = false; state.tamper = true;
  await assert.rejects(manager.update('test-tool'), /does not match/); state.tamper = false; state.broken = true;
  await assert.rejects(manager.update('test-tool'), /test-tool/); state.broken = false; state.noBin = true;
  await assert.rejects(manager.update('test-tool'), /Missing or invalid executable/); state.noBin = false;
  assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), before); assert.equal(manager.check('test-tool').version, '1.0.0');
  assert.ok(readdirSync(local).every(name => !name.startsWith('.stage-') && (name === 'CURRENT.json' || !name.startsWith('CURRENT.')) && name !== '.update-lock'));
  assert.equal((await manager.update('test-tool')).version, '2.0.0'); assert.equal(manager.check('test-tool').version, '2.0.0');
});

test('a failure writing CURRENT restores the earlier target and the package in use', async t => {
  const { manager, state, local } = fixture(t); await manager.install('test-tool');
  const before = readFileSync(join(local, 'CURRENT.json'), 'utf8'); state.version = '2.0.0';
  const cache = join(local, 'versions', `2.0.0-${platformKey()}`); packageFiles(cache, 'test-tool', '2.0.0'); writeFileSync(join(cache, 'preserve.txt'), 'cached');
  manager.commitState = () => { throw new Error('CURRENT unavailable'); };
  await assert.rejects(manager.update('test-tool'), /CURRENT unavailable/);
  assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), before); assert.equal(readFileSync(join(cache, 'preserve.txt'), 'utf8'), 'cached');
  assert.equal(manager.check('test-tool').version, '1.0.0'); assert.ok(!existsSync(join(local, '.update-lock')));
});

test('an existing or broken symbolic versions folder is refused before downloading or writing', async t => {
  for (const broken of [false, true]) await t.test(broken ? 'broken' : 'existing', async subtest => {
    const { root, manager, state, local } = fixture(subtest);
    const outside = join(root, 'outside'); mkdirSync(outside);
    writeFileSync(join(outside, 'keep.txt'), 'preserved'); mkdirSync(local);
    if (!createSymlink(subtest, broken ? join(outside, 'missing') : outside, join(local, 'versions'), process.platform === 'win32' ? 'junction' : 'dir')) return;
    for (const action of ['install', 'update']) await assert.rejects(manager[action]('test-tool'), /cannot be a link/);
    assert.equal(state.fetches, 0); assert.equal(state.installs, 0);
    assert.deepEqual(readdirSync(outside), ['keep.txt']);
    assert.equal(readFileSync(join(outside, 'keep.txt'), 'utf8'), 'preserved');
    assert.equal(existsSync(join(local, 'CURRENT.json')), false);
    assert.equal(existsSync(join(local, '.update-lock')), false);
  });
});

test("a symbolic CURRENT receipt or version target is neither followed nor replaced", async t => {
  for (const kind of ['current', 'target', 'broken-target']) await t.test(kind, async subtest => {
    const { root, manager, state, local } = fixture(subtest); await manager.install('test-tool');
    const receipt = readFileSync(join(local, 'CURRENT.json'));
    const outside = join(root, 'outside'); mkdirSync(outside); writeFileSync(join(outside, 'keep.txt'), 'preserved');
    if (kind === 'current') {
      writeFileSync(join(outside, 'CURRENT.json'), receipt); rmSync(join(local, 'CURRENT.json'));
      if (!createSymlink(subtest, join(outside, 'CURRENT.json'), join(local, 'CURRENT.json'))) return;
      assert.throws(() => manager.check('test-tool'), /cannot be a link/);
    } else {
      state.version = '2.0.0';
      if (!createSymlink(subtest, kind === 'target' ? outside : join(outside, 'missing'), join(local, 'versions', `2.0.0-${platformKey()}`), process.platform === 'win32' ? 'junction' : 'dir')) return;
    }
    const before = readdirSync(outside), installs = state.installs;
    await assert.rejects(manager.update('test-tool'), /cannot be a link/);
    assert.equal(state.installs, installs); assert.deepEqual(readdirSync(outside), before);
    assert.equal(readFileSync(join(outside, 'keep.txt'), 'utf8'), 'preserved');
    assert.deepEqual(readFileSync(kind === 'current' ? join(outside, 'CURRENT.json') : join(local, 'CURRENT.json')), receipt);
  });
});

test('swapping the versions folder during fetch or install does not escape the local tree', async t => {
  for (const phase of ['fetch', 'install']) await t.test(phase, async subtest => {
    const { root, manager, state, local } = fixture(subtest); await manager.install('test-tool');
    const receipt = readFileSync(join(local, 'CURRENT.json')); state.version = '2.0.0';
    const outside = join(root, 'outside'); mkdirSync(outside);
    const probe = join(local, 'symlink-probe');
    if (!createSymlink(subtest, outside, probe, process.platform === 'win32' ? 'junction' : 'dir')) return;
    unlinkSync(probe);
    const versions = join(local, 'versions'), kept = join(local, 'versions-kept'); let linked = false;
    const replace = () => {
      renameSync(versions, kept);
      symlinkSync(outside, versions, process.platform === 'win32' ? 'junction' : 'dir'); linked = true;
    };
    if (phase === 'fetch') manager.fetchRelease = async () => { replace(); return release('2.0.0'); };
    else manager.installPackage = (prefix, name, version) => { packageFiles(prefix, name, version); replace(); };
    try {
      await assert.rejects(manager.update('test-tool'), /cannot be a link/);
      assert.deepEqual(readdirSync(outside), []); assert.deepEqual(readFileSync(join(local, 'CURRENT.json')), receipt);
    } finally { if (linked) { unlinkSync(versions); renameSync(kept, versions); } }
    assert.equal(manager.check('test-tool').version, '1.0.0');
    assert.equal(existsSync(join(local, '.update-lock')), false);
  });
});

test('migration refuses links in the legacy versions folder and the shared cache without moving data', async t => {
  for (const kind of ['legacy-versions', 'cache']) await t.test(kind, async subtest => {
    const { root, manager, state } = fixture(subtest);
    const home = join(root, '.pbai4devs/tools'), legacy = join(home, 'test-tool');
    const outside = join(root, 'outside'); mkdirSync(outside); writeFileSync(join(outside, 'keep.txt'), 'preserved');
    if (kind === 'legacy-versions') {
      writeFileSync(join(legacy, 'CURRENT.json'), JSON.stringify({ name: 'test-tool', version: '1.0.0', platform: platformKey() }));
      if (!createSymlink(subtest, outside, join(legacy, 'versions'), process.platform === 'win32' ? 'junction' : 'dir')) return;
    } else {
      mkdirSync(join(home, 'npm-cache')); writeFileSync(join(home, 'npm-cache/keep.txt'), 'old cache');
      if (!createSymlink(subtest, outside, join(home, '.cache'), process.platform === 'win32' ? 'junction' : 'dir')) return;
    }
    await assert.rejects(manager.install('test-tool'), /cannot be a link/);
    assert.equal(state.fetches, 0); assert.equal(state.installs, 0);
    assert.deepEqual(readdirSync(outside), ['keep.txt']);
    assert.equal(readFileSync(join(outside, 'keep.txt'), 'utf8'), 'preserved');
    if (kind === 'legacy-versions') assert.ok(existsSync(join(legacy, 'CURRENT.json')));
    else assert.equal(readFileSync(join(home, 'npm-cache/keep.txt'), 'utf8'), 'old cache');
  });
});

test('two updates do not race on one tool or delete another lock', async t => {
  const { manager, state, local } = fixture(t); let enter; let proceed;
  const entered = new Promise(resolve => { enter = resolve; });
  const allowed = new Promise(resolve => { proceed = resolve; });
  manager.fetchRelease = async () => { state.fetches++; enter(); await allowed; return release('1.0.0'); };
  const first = manager.update('test-tool'); await entered;
  await assert.rejects(manager.update('test-tool'), /in progress/); assert.ok(existsSync(join(local, '.update-lock')));
  proceed(); await first; assert.equal(state.fetches, 1); assert.equal(state.installs, 1); assert.ok(!existsSync(join(local, '.update-lock')));
});

test("migration moves the old installation and cache without the network or a new download", async t => {
  const { root, manager, state, local } = fixture(t);
  const legacy = join(root, '.pbai4devs/tools/test-tool'); const prefix = join(legacy, 'versions', `1.0.0-${platformKey()}`);
  packageFiles(prefix, 'test-tool', '1.0.0');
  const metadata = JSON.stringify({ name: 'test-tool', version: '1.0.0', platform: platformKey() })+'\n'; writeFileSync(join(legacy, 'CURRENT.json'), metadata);
  const oldCache = join(root, '.pbai4devs/tools/npm-cache'); mkdirSync(oldCache); writeFileSync(join(oldCache, 'cache-marker'), 'preserved');
  manager.fetchRelease = async () => { throw new Error('Migration must not use the network'); };
  assert.equal(manager.check('test-tool').layout, 'legacy'); assert.equal(existsSync(local), false);
  await manager.install('test-tool'); assert.equal(manager.check('test-tool').layout, 'local');
  assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), metadata); assert.equal(existsSync(join(legacy, 'CURRENT.json')), false); assert.equal(existsSync(join(legacy, 'versions')), false);
  assert.equal(readFileSync(join(root, '.pbai4devs/tools/.cache/npm/cache-marker'), 'utf8'), 'preserved'); assert.equal(state.installs, 0); assert.equal(state.fetches, 0);
});

test("renaming the hub keeps the package, caches, and relative launcher without the network", async t => {
  const { root, manager, state, local } = fixture(t);
  await manager.install('test-tool');
  const hub = join(root, '.pbai4devs'); const oldHub = join(root, '.agents');
  const receipt = readFileSync(join(local, 'CURRENT.json'), 'utf8');
  const packageFile = join(manager.current('test-tool').prefix, 'node_modules/test-tool/cli.cjs');
  const packageBefore = readFileSync(packageFile, 'utf8');
  for (const kind of ['npm', 'runtime/node/test-platform']) {
    const folder = join(hub, 'tools/.cache', kind); mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'preserved.txt'), kind);
  }
  renameSync(hub, oldHub);
  const launcher = join(oldHub, 'tools/bin/test-tool.mjs');
  const contents = readFileSync(launcher);
  renameSync(oldHub, hub);
  const repaired = new ToolManager({ root, npm: () => setupNpm(root),
    fetchRelease: async () => { throw new Error('A rename must not query the registry'); },
    install: () => { throw new Error('A rename must not reinstall the package'); } });
  const result = await repaired.setup('all');
  assert.equal(result.status, 'passed'); assert.equal(result.results[0].changed, false);
  assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), receipt);
  assert.equal(readFileSync(packageFile, 'utf8'), packageBefore);
  assert.equal(state.installs, 1); assert.equal(state.fetches, 1);
  for (const kind of ['npm', 'runtime/node/test-platform']) assert.equal(readFileSync(join(hub, 'tools/.cache', kind, 'preserved.txt'), 'utf8'), kind);
  const restored = join(hub, 'tools/bin/test-tool.mjs');
  assert.deepEqual(readFileSync(restored), contents);
  const proof = spawnSync(process.execPath, [restored, 'echo', 'migrated hub'], { encoding: 'utf8' });
  assert.equal(proof.status, 0, proof.stderr); assert.deepEqual(JSON.parse(proof.stdout), ['migrated hub']);
  assert.equal(existsSync(oldHub), false);
  const moved = `${root}-moved`; renameSync(root, moved);
  t.after(() => rmSync(moved, { recursive: true, force: true }));
  const relocated = spawnSync(process.execPath, [join(moved, '.pbai4devs/tools/bin/test-tool.mjs'), 'echo', 'moved repository'], { encoding: 'utf8' });
  assert.equal(relocated.status, 0, relocated.stderr); assert.deepEqual(JSON.parse(relocated.stdout), ['moved repository']);
});

test('install replaces the launcher written before the script folder was renamed', async t => {
  const { root, manager } = fixture(t);
  await manager.install('test-tool');
  const launcher = join(manager.home, 'bin/test-tool.mjs');
  const current = readFileSync(launcher, 'utf8');
  // legacy-name: the folder an earlier version wrote into the launcher.
  const earlier = current.replace('/scripts/prepare-tools/', '/scripts/preparar-ferramentas/');
  assert.notEqual(earlier, current);
  writeFileSync(launcher, earlier);
  manager.launchers('test-tool', { verifyOnly: true });
  assert.equal(readFileSync(launcher, 'utf8'), earlier);
  assert.equal((await manager.install('test-tool')).changed, false);
  assert.equal(readFileSync(launcher, 'utf8'), current);
  const proof = spawnSync(process.execPath, [launcher, 'echo', 'launcher renewed'], { encoding: 'utf8', cwd: root });
  assert.equal(proof.status, 0, proof.stderr); assert.deepEqual(JSON.parse(proof.stdout), ['launcher renewed']);
  const edited = earlier.replace("['run'", "['own'");
  assert.equal(edited.length, earlier.length);
  writeFileSync(launcher, edited);
  assert.throws(() => manager.launchers('test-tool'), /local launcher differs; the file was preserved/);
  assert.equal(readFileSync(launcher, 'utf8'), edited);
});

test('an executable symlink out of the installation and a conflicting layout are refused', async t => {
  const { root, manager, local } = fixture(t); await manager.install('test-tool');
  writeFileSync(join(root, '.pbai4devs/tools/test-tool/CURRENT.json'), JSON.stringify({ name: 'test-tool', version: '0.1.0', platform: platformKey() }));
  mkdirSync(join(root, '.pbai4devs/tools/test-tool/versions')); await assert.rejects(manager.install('test-tool'), /legacy layout exist/); assert.ok(existsSync(join(local, 'CURRENT.json')));
  await t.test('external symbolic executable', subtest => {
    const info = manager.current('test-tool'); const binary = join(info.prefix, 'node_modules/test-tool/cli.cjs'); rmSync(binary);
    if (!createSymlink(subtest, process.execPath, binary)) return;
    assert.throws(() => manager.check('test-tool'), /outside the local installation/);
  });
});

test("envPaths isolates state in probes and run without changing the global environment or allowing escapes", async t => {
  for (const key of ['HOME', 'home', 'CODEX_HOME', 'Path', 'INVALID-NAME']) assert.throws(() => validateToolConfig('test-tool', { ...tool(), envPaths: { [key]: 'state' } }), /environment variable/);
  for (const location of ['', '.', '..', '../outside', '/tmp/outside', 'state/../outside', 'C:\\outside', 'C:outside', 'state\\outside']) assert.throws(() => validateToolConfig('test-tool', { ...tool(), envPaths: { TOOL_FIXTURE_HOME: location } }), /must be relative/);
  assert.throws(() => validateToolConfig('test-tool', { ...tool(), envPaths: [] }), /Invalid envPaths/);
  const config = { ...tool(), envPaths: { TOOL_FIXTURE_HOME: 'state' } };
  const { root, manager, local } = fixture(t, { 'test-tool': config });
  const expected = join(local, 'state'); const original = process.env.TOOL_FIXTURE_HOME;
  const environment = toolEnvironment(config, local);
  assert.equal(environment.TOOL_FIXTURE_HOME, expected); assert.equal(environment.HOME, process.env.HOME);
  const pathKey = Object.keys(environment).find(key => key.toUpperCase() === 'PATH');
  assert.ok(pathKey, 'The inherited PATH must remain present.');
  assert.equal(environment[pathKey], process.env.PATH);
  assert.equal(process.env.TOOL_FIXTURE_HOME, original);
  manager.catalog['test-tool'].probe = ['require-env', expected];
  await manager.install('test-tool'); assert.equal(manager.check('test-tool').version, '1.0.0');
  const result = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/prepare-tools/SCRIPT.mjs'), '--tool', 'test-tool', 'run', 'env'], { encoding: 'utf8', env: { ...process.env, TOOL_FIXTURE_HOME: 'global-default', TOOL_FIXTURE_KEEP: 'untouched' } });
  assert.equal(result.status, 0, result.stderr); assert.deepEqual(JSON.parse(result.stdout), { state: expected, keep: 'untouched' });
  assert.equal(process.env.TOOL_FIXTURE_HOME, original); assert.ok(!existsSync(expected));
  for (const [name, target] of [['symbolic directory', root], ['broken symbolic link', join(root, 'missing-target')]]) {
    await t.test(name, subtest => {
      if (!createSymlink(subtest, target, expected, 'dir')) return;
      subtest.after(() => unlinkSync(expected));
      assert.throws(() => toolEnvironment(config, local), /cannot be a link/);
    });
  }
});

test("focused help and the concise listing do not create state or dump configuration", t => {
  const { root, local } = fixture(t);
  const script = join(root, '.pbai4devs/scripts/prepare-tools/SCRIPT.mjs');
  const help = spawnSync(process.execPath, [script, '--tool', 'test-tool'], { encoding: 'utf8' });
  assert.equal(help.status, 0); assert.match(help.stdout, /^test-tool:/); assert.doesNotMatch(help.stdout, /base\|all|--tool/);
  const list = spawnSync(process.execPath, [script, 'list'], { encoding: 'utf8' });
  assert.equal(list.status, 0); const entry = JSON.parse(list.stdout);
  assert.deepEqual(Object.keys(entry).sort(), ['group', 'installed', 'issue', 'name', 'platform', 'supported']);
  assert.equal(entry.installed, null); assert.equal(existsSync(local), false);
});

test('the simple interface, aliases, and --tool route without an implicit update', async () => {
  const seen = []; const info = name => ({ name, version: '1.0.0', platform: platformKey() });
  const manager = { catalog: { base: { group: 'base' }, desktop: { group: 'desktop' } }, entry(name) { if(!Object.hasOwn(this.catalog,name)) throw new Error('unknown'); }, info, run(name,args) { seen.push(['run',name,...args]);return 37; }, async install(name){seen.push(['install',name]);return info(name);},async update(name){seen.push(['update',name]);return info(name);},check(name){seen.push(['check',name]);return info(name);} };
  await main([],manager); await main(['--tool','base'],manager); assert.deepEqual(seen,[]);
  await main(['install','base'],manager); await main(['--update','all'],manager); await main(['--tool','desktop','check'],manager); await main(['--check','base'],manager);
  assert.deepEqual(seen,[['install','base'],['update','base'],['update','desktop'],['check','desktop'],['check','base']]);
  assert.equal(await main(['--tool','desktop','run','echo','a b'],manager),37); assert.deepEqual(seen.at(-1),['run','desktop','echo','a b']);
  assert.equal(await main(['--run','base','exit'],manager),37);
  await assert.rejects(main(['--tool','base','update','extra'],manager),/Too many arguments/);
  await assert.rejects(main(['unknown'],manager),/Usage/);
  // A call the script cannot read ends with 64; a failure of the operation itself ends with 1.
  const script = join(project, '.pbai4devs/scripts/prepare-tools/SCRIPT.mjs');
  const unread = spawnSync(process.execPath, [script, 'unknown'], { encoding: 'utf8' });
  assert.equal(unread.status, 64); assert.match(unread.stderr, /^Usage: setup /);
  assert.equal(spawnSync(process.execPath, [script, 'list', 'extra'], { encoding: 'utf8' }).status, 64);
  assert.equal(spawnSync(process.execPath, [script, 'info', 'missing-tool'], { encoding: 'utf8' }).status, 1);
});

test("literal env accepts only strings and unprotected variables", () => {
  assert.equal(validateToolConfig('test-tool', { ...tool(), env: { DISABLE_TELEMETRY: '1', EMPTY_VALUE: '' } }).env.EMPTY_VALUE, '');
  for (const key of ['HOME', 'home', 'CODEX_HOME', 'Path', 'INVALID-NAME']) assert.throws(() => validateToolConfig('test-tool', { ...tool(), env: { [key]: 'literal' } }), /environment variable/);
  for (const value of [null, 1, false, {}, [], 'bad\0value']) assert.throws(() => validateToolConfig('test-tool', { ...tool(), env: { TEST_VALUE: value } }), /Invalid environment value/);
  for (const value of [null, [], 'value']) assert.throws(() => validateToolConfig('test-tool', { ...tool(), env: value }), /Invalid env/);
  assert.throws(() => validateToolConfig('test-tool', { ...tool(), env: { STATE: 'literal' }, envPaths: { state: 'state' } }), /Duplicate environment variable/);
});

test("Node 24 is the only runtime; earlier versions fail before changing files", async t => {
  assert.doesNotThrow(() => requireNode(24, '24.0.0', 'linux'));
  assert.doesNotThrow(() => requireNode(24, '24.13.1', 'win32'));
  assert.doesNotThrow(() => requireNode(24, '24.13.1-pre', 'linux'));
  assert.throws(() => requireNode(24, '24.13.1-pre', 'win32'), /24\.13\.1/);
  assert.doesNotThrow(() => requireNode(24, '25.4.0', 'win32'));
  assert.throws(() => requireNode(24, '25.3.0', 'win32'), /24\.13\.1/);
  assert.doesNotThrow(() => requireNode(24, '26.13.0'));
  for (const version of ['22.22.0', '20.19.0', '', 'invalid']) assert.throws(() => requireNode(24, version, 'linux'), /Use Node\.js >=24 with npm\. If it is not installed/);
  const { manager, state, local } = fixture(t, { 'test-tool': tool() }, { nodeVersion: '22.22.0' });
  assert.equal(manager.info('test-tool').supported, false);
  await assert.rejects(manager.install('test-tool'), /Node.js >=24/);
  assert.equal(state.fetches, 0); assert.equal(state.installs, 0); assert.equal(existsSync(local), false);
});

test('definitions use one SCRIPT.mjs and refuse wrappers and old runtimes', () => {
  assert.equal(validateToolConfig('test-tool', tool()).scripts.entry, 'SCRIPT.mjs');
  for (const scripts of [{ entry: 'SCRIPT.sh' }, { posix: 'SCRIPT.sh', windows: 'SCRIPT.cmd', powershell: 'SCRIPT.ps1' }, { entry: 'SCRIPT.mjs', windows: 'SCRIPT.cmd' }]) {
    assert.throws(() => validateToolConfig('test-tool', { ...tool(), scripts }), /Invalid script/);
  }
  assert.throws(() => validateToolConfig('test-tool', { ...tool(), nodeMinimum: '22.0.0' }), /shared Node >=24 requirement/);
});

test('list and info report incompatible tools, and the all preflight prevents partial changes', async t => {
  const cases = [{ ...tool('unsupported-tool'), platforms: [process.platform === 'darwin' ? 'linux-x64' : 'darwin-arm64'] }];
  for (const unsupported of cases) {
    const catalog = { 'test-tool': tool(), 'unsupported-tool': unsupported };
    const { manager, state, root, local } = fixture(t, catalog);
    const info = manager.info('unsupported-tool'); assert.equal(info.supported, false); assert.equal(info.runtime, null); assert.match(info.issue, /Unsupported platform|not found/);
    assert.equal(manager.info('test-tool').supported, true);
    await main(['list'], manager); await main(['info', 'all'], manager);
    for (const mode of ['install', 'update']) await assert.rejects(main([mode, 'all'], manager), /no tool was changed/);
    assert.equal(state.fetches, 0); assert.equal(state.installs, 0); assert.equal(existsSync(local), false);
    assert.equal(existsSync(join(root, '.pbai4devs/tools/unsupported-tool/.local')), false);
  }
});

test('general groups select their tools and explicit names keep precedence', async t => {
  const catalog = { 'test-tool': tool(), 'source-a': tool('source-a', 'source'), 'source-b': tool('source-b', 'source') };
  const { manager, state } = fixture(t, catalog);
  await main(['install', 'source'], manager); assert.equal(state.installs, 2); assert.equal(state.fetches, 2);
  assert.equal(manager.info('test-tool').installed, null);
  await main(['check', 'source'], manager); assert.equal(state.installs, 2); assert.equal(state.fetches, 2);
  manager.catalog.source = tool('source', 'base');
  await main(['install', 'source'], manager); assert.equal(state.installs, 3);
  assert.equal(manager.current('source').version, '1.0.0');
});

test('literal env reaches probes and run; the chosen PATH and state stay inside the subprocess', async t => {
  const original = { literal: process.env.DISABLE_TELEMETRY, path: process.env.PATH };
  const config = { ...tool(), env: { DISABLE_TELEMETRY: '1' }, probe: ['require-literal', '1'] };
  const { manager, local } = fixture(t, { 'test-tool': config });
  await manager.install('test-tool'); assert.equal(manager.check('test-tool').version, '1.0.0');
  assert.equal(manager.run('test-tool', ['require-literal', '1']), 0);
  const runtime = manager.runtime('test-tool');
  assert.equal(toolEnvironment(config, local, runtime).PATH.split(delimiter)[0], dirname(runtime.file));
  assert.equal(manager.run('test-tool', ['require-runtime', dirname(runtime.file)]), 0);
  assert.equal(process.env.DISABLE_TELEMETRY, original.literal); assert.equal(process.env.PATH, original.path);
});

test("npm and the CLI use the current Node, with no install scripts and no real npm", async t => {
  const config = { ...tool(), env: { DISABLE_TELEMETRY: '1' }, probe: ['require-literal', '1'] };
  const { root, local } = fixture(t, { 'test-tool': config });
  const npm = join(root, 'fake-npm/npm-cli.cjs'); mkdirSync(dirname(npm), { recursive: true });
  writeFileSync(npm, `const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
${packageFiles.toString()}
const args = process.argv.slice(2); const prefix = args[args.indexOf('--prefix') + 1];
packageFiles(prefix, 'test-tool', '1.0.0');
writeFileSync(join(prefix, 'npm-proof.json'), JSON.stringify({args,path:process.env.PATH,literal:process.env.DISABLE_TELEMETRY,strict:process.env.npm_config_engine_strict}));
`);
  const manager = new ToolManager({ root, catalog: { 'test-tool': config }, npm: () => npm, fetchRelease: async () => release('1.0.0') });
  const installed = await manager.install('test-tool'); const proof = JSON.parse(readFileSync(join(installed.prefix, 'npm-proof.json'), 'utf8'));
  assert.ok(proof.args.includes('--ignore-scripts')); assert.ok(proof.args.includes('--omit=dev')); assert.equal(proof.strict, 'true'); assert.equal(proof.literal, '1');
  assert.equal(proof.path.split(delimiter)[0], dirname(process.execPath));
  assert.equal(binaryInvocation(installed.prefix, 'test-tool')[0], process.execPath);
  assert.equal(installed.nodePath, process.execPath); assert.equal(installed.node, process.version);
  assert.equal(manager.check('test-tool').version, '1.0.0'); assert.equal(manager.run('test-tool', ['require-runtime', dirname(process.execPath)]), 0);
  assert.equal(JSON.parse(readFileSync(join(local, 'CURRENT.json'), 'utf8')).nodePath, process.execPath);
});

test('npm receives a canonical staging path when the root uses a symbolic alias', async t => {
  const config = tool(); const { root } = fixture(t, { 'test-tool': config });
  const alias = join(root, 'project-alias');
  if (!createSymlink(t, root, alias, 'dir')) return;
  const npm = join(root, 'fake-npm.cjs');
  writeFileSync(npm, `const { mkdirSync, writeFileSync, realpathSync } = require('node:fs');
const { join } = require('node:path');
${packageFiles.toString()}
const prefix = process.argv[process.argv.indexOf('--prefix') + 1];
if (prefix !== realpathSync(prefix) || process.cwd() !== prefix) process.exit(91);
packageFiles(prefix, 'test-tool', '1.0.0');
writeFileSync(join(prefix, 'canonical-proof.json'), JSON.stringify({prefix,cwd:process.cwd()}));
`);
  const manager = new ToolManager({ root: alias, catalog: { 'test-tool': config }, npm: () => npm, fetchRelease: async () => release('1.0.0') });
  const installed = await manager.install('test-tool');
  const proof = JSON.parse(readFileSync(join(installed.prefix, 'canonical-proof.json'), 'utf8'));
  assert.equal(proof.cwd, proof.prefix); assert.ok(proof.prefix.startsWith(realpathSync(root)));
  assert.equal(manager.check('test-tool').version, '1.0.0');
});

test('default setup prepares every compatible tool and confirms each installation', async t => {
  const unsupported = { ...tool('unsupported-tool'), platforms: [process.platform === 'darwin' ? 'linux-x64' : 'darwin-arm64'] };
  const { root, manager, state, local } = fixture(t, { 'test-tool': tool(), 'unsupported-tool': unsupported });
  manager.npm = () => setupNpm(root);
  let installed = false; let checksAfterInstall = 0;
  const install = manager.install.bind(manager); const check = manager.check.bind(manager);
  manager.install = async name => { const result = await install(name); installed = true; return result; };
  manager.check = name => { if (installed) checksAfterInstall++; return check(name); };
  const result = await manager.setup();
  assert.equal(result.selection, 'all'); assert.equal(result.exitCode, 0); assert.equal(result.status, 'passed');
  assert.equal(result.nodePath, process.execPath);
  assert.deepEqual(result.summary, { passed: 1, failed: 0, notApplicable: 1 });
  assert.equal(result.npm.version, '10.0.0'); assert.equal(result.results[0].phase, 'check'); assert.equal(checksAfterInstall, 1);
  assert.equal(result.results[1].status, 'not-applicable'); assert.equal(result.results[1].exitCode, null);
  assert.equal(existsSync(join(root, '.pbai4devs/tools/unsupported-tool/.local')), false);
  assert.equal(state.installs, 1); assert.equal(state.fetches, 1); assert.ok(existsSync(join(local, 'CURRENT.json')));
});

test("general setup keeps opt-in tools out, and an explicit group prepares them", async t => {
  const optional = { ...tool('workflow-tool'), group: 'workflow', optIn: true };
  const { root, manager, state } = fixture(t, { 'test-tool': tool(), 'workflow-tool': optional });
  manager.npm = () => setupNpm(root);
  assert.throws(() => validateToolConfig('workflow-tool', { ...optional, optIn: 'true' }), /Invalid optIn flag/);
  assert.equal(loadCatalog(root)['workflow-tool'].optIn, true);
  const general = await manager.setup();
  assert.equal(general.exitCode, 0);
  assert.deepEqual(general.results.map(item => item.name), ['test-tool']);
  assert.equal(state.fetches, 1);
  assert.equal(existsSync(join(root, '.pbai4devs/tools/workflow-tool/.local')), false);
  const explicit = await manager.setup('workflow');
  assert.equal(explicit.exitCode, 0);
  assert.deepEqual(explicit.results.map(item => item.name), ['workflow-tool']);
  assert.equal(state.fetches, 2);
});

test("setup checks npm before changing anything, even when the tool is already healthy", async t => {
  const { root, manager, state, local } = fixture(t); await manager.install('test-tool');
  const before = readFileSync(join(local, 'CURRENT.json'), 'utf8');
  manager.npm = () => join(root, 'npm-missing.cjs');
  const result = await manager.setup();
  assert.equal(result.exitCode, 1); assert.equal(result.results[0].phase, 'preflight'); assert.match(result.results[0].reason, /npm is unavailable/);
  assert.equal(state.installs, 1); assert.equal(state.fetches, 1); assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), before);
});

test("setup refuses a missing, broken, or invalid npm without creating tool state", async t => {
  for (const scenario of ['missing', 'broken', 'invalid']) await t.test(scenario, async subtest => {
    const { root, manager, state, local } = fixture(subtest);
    const path = scenario === 'missing' ? join(root, 'missing-npm.cjs') : setupNpm(root, scenario === 'broken' ? { exitCode: 19 } : { version: 'not-a-version' });
    manager.npm = () => path;
    const result = await manager.setup();
    assert.equal(result.exitCode, 1); assert.equal(result.summary.failed, 1); assert.equal(result.results[0].phase, 'preflight');
    if (scenario === 'broken') assert.equal(result.results[0].exitCode, 19);
    assert.match(result.results[0].reason, /https:\/\/nodejs.org\/en\/download/);
    assert.equal(state.fetches, 0); assert.equal(state.installs, 0); assert.equal(existsSync(local), false);
  });
});

test('setup collects install and check failures and continues with the other tools', async t => {
  const catalog = Object.fromEntries(['first', 'second', 'third'].map(name => [name, tool(name)]));
  const { root, manager } = fixture(t, catalog); manager.npm = () => setupNpm(root);
  const seen = [];
  manager.install = async name => { seen.push(`install:${name}`); if (name === 'first') throw Object.assign(new Error('install failure'), { exitCode: 17 }); return { changed: true }; };
  manager.check = name => { seen.push(`check:${name}`); if (name === 'second') throw Object.assign(new Error('probe failure'), { exitCode: 23 }); return { version: '1.0.0' }; };
  const result = await manager.setup();
  assert.equal(result.exitCode, 1); assert.deepEqual(result.summary, { passed: 1, failed: 2, notApplicable: 0 });
  assert.deepEqual(result.results.map(item => [item.name, item.status, item.phase, item.exitCode]), [['first', 'failed', 'install', 17], ['second', 'failed', 'check', 23], ['third', 'passed', 'check', 0]]);
  assert.deepEqual(seen, ['install:first', 'install:second', 'check:second', 'install:third', 'check:third']);
});

test('group setup marks N/A, but an incompatible explicit name fails without installing', async t => {
  const catalog = { 'unsupported-tool': { ...tool('unsupported-tool', 'desktop'), platforms: [process.platform === 'darwin' ? 'linux-x64' : 'darwin-arm64'] } };
  const { manager, state, local } = fixture(t, catalog);
  manager.npm = () => { throw new Error('Must not check npm without compatible tools'); };
  const group = await manager.setup('desktop'); assert.equal(group.status, 'not-applicable'); assert.equal(group.exitCode, 0);
  const explicit = await manager.setup('unsupported-tool'); assert.equal(explicit.status, 'failed'); assert.equal(explicit.exitCode, 1); assert.equal(explicit.results[0].status, 'failed');
  assert.equal(state.fetches, 0); assert.equal(state.installs, 0); assert.equal(existsSync(local), false);
});

test('CLI default setup all returns the aggregate code and rejects extra arguments', async t => {
  const { root, manager } = fixture(t); manager.npm = () => setupNpm(root);
  assert.equal(await main(['setup'], manager), 0);
  manager.npm = () => join(root, 'missing.cjs');
  assert.equal(await main(['--setup', 'all'], manager), 1);
  await assert.rejects(main(['setup', 'all', 'extra'], manager), /Too many arguments/);
});

test("executables accept valid platforms and relative paths without allowing arbitrary commands", () => {
  const base = { ...tool(), platforms: ['linux-x64', 'darwin-arm64'] };
  assert.deepEqual(validateToolConfig('test-tool', { ...base, executables: { 'linux-x64': ['bin/probe with space'] } }).executables, { 'linux-x64': ['bin/probe with space'] });
  for (const executables of [null, [], 'bin/probe', {}, { 'win32-x64': ['bin/probe'] }, { 'linux-arm64': ['bin/probe'] }, { 'linux-x64': [] }, { 'linux-x64': 'bin/probe' }, { 'linux-x64': ['bin/probe', 'bin/probe'] }]) {
    assert.throws(() => validateToolConfig('test-tool', { ...base, executables }), /[Ee]xecutable/);
  }
  for (const file of ['/tmp/probe', '../probe', 'bin/../probe', './probe', 'bin//probe', 'bin/', 'C:/probe', 'C:\\probe', 'bin\\probe', '', 'bad\0path', null]) {
    assert.throws(() => validateToolConfig('test-tool', { ...base, executables: { 'linux-x64': [file] } }), /relative/);
  }
});

test("optional executables validate packages and paths without allowing escapes", () => {
  const target = platformKey(); const base = tool();
  const good = { [target]: [{ package: '@owner/cli-host', file: 'bin/probe' }] };
  assert.deepEqual(validateToolConfig('test-tool', { ...base, optionalExecutables: good }).optionalExecutables, good);
  for (const item of [
    { package: '../outside', file: 'bin/probe' }, { package: '@owner/cli-host', file: '../outside' },
    { package: '@owner/cli-host', file: '/absolute' }, { package: '@owner/cli-host', file: 'C:\\outside' },
    { package: '@owner/cli-host', file: 'bin/probe', extra: true }
  ]) assert.throws(() => validateToolConfig('test-tool', { ...base, optionalExecutables: { [target]: [item] } }), /optional|relative/);
  assert.throws(() => validateToolConfig('test-tool', { ...base, optionalExecutables: { [target]: [good[target][0], good[target][0]] } }), /relative/);
});

test("update accepts the optional layout and keeps the earlier version if a dependency fails", async t => {
  const targets = process.platform === 'win32' ? [platformKey()] : [platformKey(), 'win32-x64'];
  for (const target of targets) await t.test(target, async subtest => {
    const name = '@owner/cli-host'; const isWindowsTarget = target.startsWith('win32-');
    const config = { ...tool(), platforms: [target], ...(!isWindowsTarget ? { executables: { [target]: ['bin/legacy'] } } : {}), optionalExecutables: { [target]: [{ package: name, file: 'bin/probe' }] } };
    const [platform, arch] = target.split('-');
    const { manager, state, local, root } = fixture(subtest, { 'test-tool': config }, { platform, arch });
    let scenario = 'legacy'; const outside = join(root, 'outside-native'); const probe = join(root, 'probe-executed'); writeFileSync(outside, 'untouched'); chmodSync(outside, 0o644);
    const officialTarball = version => `https://registry.npmjs.org/${name}/-/cli-host-${version}.tgz`;
    manager.fetchOptional = async (pkgName, version) => ({ name: pkgName, version, dist: { tarball: officialTarball(version), integrity: 'sha512-fixture' } });
    manager.installPackage = (prefix, pkgName, version) => {
      packageFiles(prefix, pkgName, version);
      const base = join(prefix, 'node_modules', pkgName); mkdirSync(join(base, 'bin'));
      if (scenario === 'legacy') { writeFileSync(join(base, 'bin/legacy'), 'legacy'); return; }
      const manifestFile = join(base, 'package.json'); const manifest = JSON.parse(readFileSync(manifestFile));
      manifest.optionalDependencies = { [name]: version }; writeFileSync(manifestFile, JSON.stringify(manifest));
      writeFileSync(join(base, 'cli.cjs'), `require('node:fs').writeFileSync(${JSON.stringify(probe)}, 'executed'); console.log(${JSON.stringify(version)});`);
      if (scenario === 'missing') return;
      const optional = join(prefix, 'node_modules', name);
      if (scenario === 'package-link') { mkdirSync(dirname(optional), { recursive: true }); symlinkSync(root, optional, 'dir'); return; }
      mkdirSync(join(optional, 'bin'), { recursive: true });
      writeFileSync(join(optional, 'package.json'), JSON.stringify({ name, version: scenario === 'version' ? '9.9.9' : version }));
      const lockFile = join(prefix, 'package-lock.json'); const lock = JSON.parse(readFileSync(lockFile));
      lock.packages[`node_modules/${name}`] = { version, integrity: scenario === 'integrity' ? 'sha512-other-registry' : 'sha512-fixture', resolved: scenario === 'registry' ? `https://example.invalid/${name}/-/cli-host-${version}.tgz` : officialTarball(version) };
      writeFileSync(lockFile, JSON.stringify(lock));
      if (scenario === 'escape') symlinkSync(outside, join(optional, 'bin/probe'));
      else { writeFileSync(join(optional, 'bin/probe'), 'probe'); chmodSync(join(optional, 'bin/probe'), 0o644); }
      if (scenario === 'legacy-escape') symlinkSync(outside, join(base, 'bin/legacy'));
    };
    await manager.install('test-tool'); const before = readFileSync(join(local, 'CURRENT.json'), 'utf8'); state.version = '2.0.0';
    for (scenario of ['missing', 'version', 'integrity', 'registry', ...(process.platform === 'win32' ? [] : ['escape', 'package-link', ...(!isWindowsTarget ? ['legacy-escape'] : [])])]) {
      await assert.rejects(manager.update('test-tool'), /Missing optional executable|does not match|outside the package|cannot be a link/);
      assert.equal(readFileSync(join(local, 'CURRENT.json'), 'utf8'), before);
      assert.equal(manager.check('test-tool').version, '1.0.0');
      assert.equal(existsSync(probe), false);
      assert.ok(readdirSync(local).every(entry => !entry.startsWith('.stage-')));
    }
    if (process.platform !== 'win32') assert.equal(statSync(outside).mode & 0o777, 0o644);
    scenario = 'optional'; const updated = await manager.update('test-tool');
    assert.equal(updated.version, '2.0.0'); assert.equal(manager.check('test-tool').version, '2.0.0');
    if (process.platform !== 'win32') assert.equal(statSync(join(updated.prefix, 'node_modules', name, 'bin/probe')).mode & 0o777, 0o755);
  });
});

test("only the platform binaries are prepared in staging before the real probe runs", { skip: process.platform === 'win32' && 'The binary fixture runs a POSIX script through /bin/sh.' }, async t => {
  const other = process.platform === 'darwin' ? 'linux-x64' : 'darwin-arm64';
  const config = { ...tool(), platforms: [platformKey(), other], executables: { [platformKey()]: ['native/probe with space'], [other]: ['native/unused'] } };
  const { manager } = fixture(t, { 'test-tool': config });
  manager.installPackage = (prefix, name, version) => {
    packageFiles(prefix, name, version);
    const base = join(prefix, 'node_modules', name); mkdirSync(join(base, 'native'));
    const native = join(base, 'native/probe with space');
    writeFileSync(native, `#!${process.execPath}\nconsole.log(${JSON.stringify(version)});\n`); chmodSync(native, 0o644);
    writeFileSync(join(base, 'native/unused'), 'unselected'); chmodSync(join(base, 'native/unused'), 0o644);
    writeFileSync(join(base, 'cli.cjs'), `const {spawnSync}=require('node:child_process');const target=require('node:path').join(__dirname,'native/probe with space');const r=spawnSync(target,process.argv.slice(2),{stdio:'inherit'});if(r.error)throw r.error;process.exit(r.status??1);\n`);
  };
  const result = await manager.install('test-tool');
  assert.equal(result.version, '1.0.0'); assert.equal(manager.check('test-tool').version, '1.0.0');
  assert.equal(statSync(join(result.prefix, 'node_modules/test-tool/native/probe with space')).mode & 0o777, 0o755);
  assert.equal(statSync(join(result.prefix, 'node_modules/test-tool/native/unused')).mode & 0o777, 0o644);
});

test("executables reject a missing file, a directory, and a symlink out of the package without promoting staging", { skip: process.platform === 'win32' && 'The binary fixture runs a POSIX script through /bin/sh.' }, async t => {
  for (const scenario of ['missing', 'directory', 'external-symlink']) await t.test(scenario, async subtest => {
    const config = { ...tool(), executables: { [platformKey()]: ['native/probe'] } };
    const { root, manager, local } = fixture(subtest, { 'test-tool': config });
    const outside = join(root, 'outside-native'); writeFileSync(outside, 'untouched'); chmodSync(outside, 0o644);
    manager.installPackage = (prefix, name, version) => {
      packageFiles(prefix, name, version); const base = join(prefix, 'node_modules', name); mkdirSync(join(base, 'native'));
      if (scenario === 'directory') mkdirSync(join(base, 'native/probe'));
      if (scenario === 'external-symlink') symlinkSync(outside, join(base, 'native/probe'));
    };
    await assert.rejects(manager.install('test-tool'), /ENOENT|not a regular file|outside the package/);
    assert.equal(existsSync(join(local, 'CURRENT.json')), false);
    assert.equal(statSync(outside).mode & 0o777, 0o644);
    assert.ok(readdirSync(local).every(name => !name.startsWith('.stage-')));
  });
});
