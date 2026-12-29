import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { diagnose } from '../SCRIPT.mjs';
import { findExecutable, projectRoot, requireNode } from '../../lib/runtime.mjs';

test('diagnosis works with Node only and reports missing optional dependencies', t => {
  const output = join(projectRoot, '.agent-tests'); mkdirSync(output, { recursive: true });
  const root = mkdtempSync(join(output, 'diagnose-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const report = diagnose({ root, environment: { PATH: '' }, probe: () => { throw new Error('No optional process expected.'); } });
  assert.equal(report.runtime.name, 'node'); assert.equal(report.runtime.executable, process.execPath);
  assert.equal(report.npm, null); assert.equal(report.git, null);
  assert.equal(report.docker.executable, null); assert.equal(report.docker.compose, false);
  assert.equal(report.docker.composeStatus, 'not-found'); assert.equal(report.docker.daemonStatus, 'not-found');
  assert.deepEqual(report.tools, []); assert.equal(existsSync(join(root, '.pbai4devs')), false);
  assert.deepEqual(report.claudeHooks, { project: { status: 'absent' }, local: { status: 'absent' }, agents: { status: 'absent' } });
  assert.equal(existsSync(join(root, '.claude')), false);
});

function hookFixture(t) {
  const output = join(projectRoot, '.agent-tests'); mkdirSync(output, { recursive: true });
  const root = mkdtempSync(join(output, 'diagnose-hooks-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const folder = join(root, '.claude');
  mkdirSync(join(folder, 'agents'), { recursive: true });
  const inspect = () => diagnose({ root, environment: { PATH: '' }, probeDocker: false }).claudeHooks;
  return { root, folder, inspect };
}

test('Claude diagnostics count handlers separately for each source and report only recognized event names', t => {
  const { folder, inspect } = hookFixture(t);
  const settings = JSON.stringify({ disableAllHooks: true, hooks: {
    PreToolUse: [
      { matcher: 'private-matcher', hooks: [{ type: 'command', command: 'private-command' }, { type: 'http', url: 'https://private.invalid/' }] },
      { hooks: [{ type: 'mcp_tool', server: 'private-server', tool: 'private-tool' }] },
    ],
    Stop: [{ hooks: [{ type: 'prompt', prompt: 'private-prompt' }, { type: 'agent', prompt: 'private-description' }] }],
  } });
  writeFileSync(join(folder, 'settings.json'), settings);
  writeFileSync(join(folder, 'settings.local.json'), '{"disableAllHooks":false,"env":{"token":"private-value"}}');
  writeFileSync(join(folder, 'agents/private-name.md'), '\uFEFF---\r\nname: private-agent\r\nhooks:\r\n  Stop: []\r\n---\r\n');
  writeFileSync(join(folder, 'agents/other.md'), '---\ndescription: |\n  hooks: example\n---\nhooks: in the body\n');
  assert.deepEqual(inspect(), {
    project: { status: 'disabled', disableAllHooks: true, handlers: 5, events: { PreToolUse: 3, Stop: 2 } },
    local: { status: 'none', disableAllHooks: false, handlers: 0, events: {} },
    agents: { status: 'scanned', files: 2, markers: 1 },
  });
  assert.equal(readFileSync(join(folder, 'settings.json'), 'utf8'), settings);
});

test('malformed settings, unknown events, unreadable frontmatter and limits stay inconclusive and private', t => {
  const { folder, inspect } = hookFixture(t);
  const file = join(folder, 'settings.json');
  writeFileSync(join(folder, 'settings.local.json'), '{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"private"}]}]}}');
  writeFileSync(join(folder, 'agents/private-path.md'), '---\nhooks: private\n');
  for (const input of [
    '{private', 'null', '[]', '{"hooks":null}', '{"disableAllHooks":"private"}',
    '{"hooks":{"private-event":[],"__proto__":{},"Stop":[null]}}',
    '{"hooks":{"Stop":[{"hooks":[{"type":"command"},{"type":"private"}]}]}}',
    Buffer.from([0xff]), ' '.repeat(65537),
  ]) {
    writeFileSync(file, input);
    const report = inspect();
    assert.equal(report.project.status, 'unverified');
    assert.equal(report.agents.status, 'unverified');
    assert.deepEqual(report.local, { status: 'configured', disableAllHooks: null, handlers: 1, events: { Stop: 1 } });
    assert.doesNotMatch(JSON.stringify(report), /private|__proto__/);
  }
  assert.equal(inspect().project.reason, 'limit');
  for (let n = 0; n < 64; n++) writeFileSync(join(folder, 'agents', n + '.md'), '---\nhooks: {}\n---\n');
  assert.equal(inspect().agents.reason, 'limit');
});

test('Claude diagnostics decline linked and non-regular sources without disclosing targets', t => {
  const { root, folder, inspect } = hookFixture(t);
  const outside = join(root, 'private');
  mkdirSync(outside);
  writeFileSync(join(outside, 'settings.json'), '{"disableAllHooks":true}');
  writeFileSync(join(outside, 'secret.md'), '---\nhooks: {}\n---\n');
  linkSync(join(outside, 'settings.json'), join(folder, 'settings.json'));
  mkdirSync(join(folder, 'settings.local.json'));
  const blocked = { status: 'unverified', reason: 'unsafe-path' };
  assert.deepEqual(inspect().project, blocked);
  assert.deepEqual(inspect().local, blocked);
  rmSync(join(folder, 'agents'), { recursive: true });
  const type = process.platform === 'win32' ? 'junction' : 'dir';
  symlinkSync(outside, join(folder, 'agents'), type);
  assert.deepEqual(inspect().agents, blocked);
  rmSync(folder, { recursive: true });
  symlinkSync(outside, folder, type);
  assert.deepEqual(inspect(), { project: blocked, local: blocked, agents: blocked });
  assert.equal(readFileSync(join(outside, 'settings.json'), 'utf8'), '{"disableAllHooks":true}');
});

test("Docker query failure does not prove that daemon or Compose are stopped", t => {
  const output = join(projectRoot, '.agent-tests'); mkdirSync(output, { recursive: true });
  const root = mkdtempSync(join(output, 'diagnose-docker-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const docker = join(root, process.platform === 'win32' ? 'docker.exe' : 'docker');
  writeFileSync(docker, process.platform === 'win32' ? 'fixture' : '#!/bin/sh\nbase=${0%/*}\nprintf called > "$base/docker-invoked"\n'); chmodSync(docker, 0o755);
  const environment = { PATH: root };
  for (const outcome of [
    { status: 1, stderr: 'private detail' },
    { status: null, error: Object.assign(new Error('private detail'), { code: 'EACCES' }) },
    { status: null, error: Object.assign(new Error('private detail'), { code: 'ETIMEDOUT' }) },
    { status: null, signal: 'SIGTERM' },
  ]) {
    const failed = diagnose({ root, environment, probe: (_file, _args, options) => { assert.equal(options.env, environment); return outcome; } });
    assert.equal(failed.docker.daemon, false);
    assert.equal(failed.docker.compose, false);
    assert.equal(failed.docker.daemonStatus, 'unverified');
    assert.equal(failed.docker.composeStatus, 'unverified');
    assert.ok(!JSON.stringify(failed).includes('private detail'));
  }
  const calls = [];
  const success = diagnose({ root, environment, probe: (file, args, options) => { calls.push({ file, args, options }); return { status: 0 }; } });
  assert.equal(success.docker.daemon, true);
  assert.equal(success.docker.compose, true);
  assert.equal(success.docker.daemonStatus, 'available');
  assert.equal(success.docker.composeStatus, 'available');
  assert.deepEqual(calls.map(call => call.args), [['compose', 'version'], ['info', '--format', '{{.ServerVersion}}']]);
  assert.ok(calls.every(call => call.file === docker && call.options.env === environment && call.options.timeout === 5000 && call.options.windowsHide === true));
  const mixed = diagnose({ root, environment, probe: (_file, args) => ({ status: args[0] === 'compose' ? 0 : 1 }) });
  assert.equal(mixed.docker.composeStatus, 'available');
  assert.equal(mixed.docker.daemonStatus, 'unverified');
  const skipped = diagnose({ root, environment, probeDocker: false, probe: () => { throw new Error('Must not call Docker.'); } });
  assert.equal(skipped.docker.daemon, false);
  assert.equal(skipped.docker.daemonStatus, 'not-requested');
  assert.equal(skipped.docker.composeStatus, 'not-requested');
  const absent = diagnose({ root, environment: { PATH: '' }, probeDocker: false, probe: () => { throw new Error('Must not call Docker.'); } });
  assert.equal(absent.docker.executable, null);
  assert.equal(absent.docker.daemonStatus, 'not-found');
  assert.equal(absent.docker.composeStatus, 'not-found');
  const sentinel = join(root, 'docker-invoked');
  if (process.platform !== 'win32') {
    assert.equal(spawnSync(docker, [], { env: {} }).status, 0);
    assert.equal(existsSync(sentinel), true, 'the control must record the run');
    rmSync(sentinel);
  }
  const cli = spawnSync(process.execPath, [join(projectRoot, '.pbai4devs/scripts/diagnose-environment/SCRIPT.mjs'), '--no-docker-probe'], {
    encoding: 'utf8', timeout: 10000, env: { ...process.env, PATH: root, Path: root },
  });
  assert.equal(cli.status, 0, cli.stderr);
  const cliDocker = JSON.parse(cli.stdout).docker;
  assert.equal(cliDocker.daemonStatus, 'not-requested');
  assert.equal(cliDocker.composeStatus, 'not-requested');
  assert.equal(existsSync(sentinel), false);
  const selector = spawnSync(process.execPath, [join(projectRoot, '.pbai4devs/scripts/run-script/SCRIPT.mjs'), '--raw', 'diagnose-environment', '--no-docker-probe'], {
    encoding: 'utf8', timeout: 10000, env: { ...process.env, PATH: root, Path: root },
  });
  assert.equal(selector.status, 0, selector.stderr);
  assert.equal(JSON.parse(selector.stdout).docker.daemonStatus, 'not-requested');
  assert.equal(existsSync(sentinel), false);
  const typo = spawnSync(process.execPath, [join(projectRoot, '.pbai4devs/scripts/diagnose-environment/SCRIPT.mjs'), '--no-docker-probee'], {
    encoding: 'utf8', timeout: 10000, env: { ...process.env, PATH: root, Path: root },
  });
  assert.notEqual(typo.status, 0);
  assert.match(typo.stderr, /Usage:/);
  assert.equal(existsSync(sentinel), false);
  const selectorTypo = spawnSync(process.execPath, [join(projectRoot, '.pbai4devs/scripts/run-script/SCRIPT.mjs'), '--raw', 'diagnose-environment', '--no-docker-probee'], {
    encoding: 'utf8', timeout: 10000, env: { ...process.env, PATH: root, Path: root },
  });
  assert.notEqual(selectorTypo.status, 0);
  assert.match(selectorTypo.stderr, /Usage:/);
  assert.equal(existsSync(sentinel), false);
});

test("diagnostic without scanning does not use process and network monitored APIs", t => {
  // The controls prove spamSync and https.request; the other substitutions
  // are additional observations, not a complete barrier against network.
  const output = join(projectRoot, '.agent-tests'); mkdirSync(output, { recursive: true });
  const root = mkdtempSync(join(output, 'diagnose-offline-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const docker = join(root, process.platform === 'win32' ? 'docker.exe' : 'docker');
  writeFileSync(docker, 'fixture'); chmodSync(docker, 0o755);
  const marker = join(root, 'unexpected-operation'), preload = join(root, 'guard.mjs');
  writeFileSync(preload, `
import cp from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import dns from 'node:dns';
import { writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const blocked = () => { writeFileSync(process.env.ADK_TEST_MARKER, 'called'); throw new Error('unexpected operation'); };
for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) cp[name] = blocked;
for (const [object, names] of [[http, ['request', 'get']], [https, ['request', 'get']], [net, ['connect', 'createConnection']], [tls, ['connect']], [dns, ['lookup', 'resolve']]]) {
  for (const name of names) object[name] = blocked;
}
globalThis.fetch = blocked;
syncBuiltinESMExports();
`);
  const guardEnv = { ...process.env, NODE_OPTIONS: '', PATH: root, Path: root, ADK_TEST_MARKER: marker, DOCKER_HOST: 'tcp://127.0.0.1:1' };
  for (const source of [
    "import { spawnSync } from 'node:child_process'; try { spawnSync('forbidden'); } catch {}",
    "import { request } from 'node:https'; try { request('invalid:'); } catch {}",
  ]) {
    const control = spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, '--input-type=module', '-e', source], { encoding: 'utf8', timeout: 10000, env: guardEnv });
    assert.equal(control.status, 0, control.stderr);
    assert.equal(existsSync(marker), true, 'the control must detect the operation');
    rmSync(marker);
  }
  const result = spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, join(projectRoot, '.pbai4devs/scripts/diagnose-environment/SCRIPT.mjs'), '--no-docker-probe'], {
    encoding: 'utf8', timeout: 10000, env: guardEnv,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).docker.daemonStatus, 'not-requested');
  const { root: project, folder } = hookFixture(t);
  writeFileSync(join(folder, 'settings.json'), JSON.stringify({ hooks: { SessionStart: [{ hooks: [
    { type: 'command', command: 'private-command' }, { type: 'http', url: 'https://private.invalid' },
  ] }] } }));
  const script = pathToFileURL(join(projectRoot, '.pbai4devs/scripts/diagnose-environment/SCRIPT.mjs')).href;
  const source = `import { diagnose } from ${JSON.stringify(script)};
    console.log(JSON.stringify(diagnose({root: process.argv[1], probeDocker: false}).claudeHooks));`;
  const hooks = spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, '--input-type=module', '-e', source, project], {
    encoding: 'utf8', timeout: 10000, env: guardEnv,
  });
  assert.equal(hooks.status, 0, hooks.stderr);
  assert.equal(JSON.parse(hooks.stdout).project.handlers, 2);
  assert.doesNotMatch(hooks.stdout + hooks.stderr, /private/);
  assert.equal(existsSync(marker), false, 'no monitored API may be called');
});

test('the common requirement refuses old Node and finds executables without a shell', t => {
  assert.throws(() => requireNode(24, '22.22.0'), /Node.js >=24/);
  assert.doesNotThrow(() => requireNode(24, '24.13.0', 'linux'));
  assert.throws(() => requireNode(24, '24.13.0', 'win32'), /24\.13\.1/);
  const output = join(projectRoot, '.agent-tests'); mkdirSync(output, { recursive: true });
  const root = mkdtempSync(join(output, 'runtime-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, process.platform === 'win32' ? 'fixture.exe' : 'fixture');
  writeFileSync(file, 'fixture'); chmodSync(file, 0o755);
  assert.equal(findExecutable(file), file);
  assert.equal(findExecutable('fixture', { PATH: dirname(file) }), file);
  assert.equal(findExecutable('missing', { PATH: dirname(file) }), null);
});

test("isMain recognizes main path by alias without executing imports as input", t => {
  const output = join(projectRoot, '.agent-tests'); mkdirSync(output, { recursive: true });
  const root = mkdtempSync(join(output, 'runtime alias naïve-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const real = join(root, 'real'), alias = join(root, 'alias'); mkdirSync(real);
  try { symlinkSync(real, alias, process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (!['EPERM', 'EACCES'].includes(error.code)) throw error;
    t.skip('The system does not allow creating a directory alias.'); return;
  }
  const script = join(real, 'entry.mjs');
  const runtime = pathToFileURL(join(projectRoot, '.pbai4devs/scripts/lib/runtime.mjs')).href;
  writeFileSync(script, `import { isMain } from ${JSON.stringify(runtime)};\nconst main = isMain(import.meta.url);\nconsole.log(main ? 'entry' : 'imported');\nif (main && process.env.ADK_RUNTIME_IMPORT) { const target = process.env.ADK_RUNTIME_IMPORT; delete process.env.ADK_RUNTIME_IMPORT; await import(target); }\n`);
  const run = (args, extra = {}) => {
    const env = { ...process.env, ...extra }; if (!Object.hasOwn(extra, 'NODE_OPTIONS')) delete env.NODE_OPTIONS;
    if (!Object.hasOwn(extra, 'NODE_PRESERVE_SYMLINKS_MAIN')) delete env.NODE_PRESERVE_SYMLINKS_MAIN;
    if (!Object.hasOwn(extra, 'NODE_PRESERVE_SYMLINKS')) delete env.NODE_PRESERVE_SYMLINKS;
    const result = spawnSync(process.execPath, args, { encoding: 'utf8', env, timeout: 30000, windowsHide: true });
    assert.equal(result.status, 0, result.stderr); return result.stdout.trim().split(/\r?\n/);
  };
  assert.deepEqual(run([script]), ['entry']);
  assert.deepEqual(run([join(alias, 'entry.mjs')]), ['entry']);
  const fileAlias = join(root, 'entry-link.mjs');
  try {
    symlinkSync(script, fileAlias, 'file');
    assert.deepEqual(run([fileAlias]), ['entry']);
  } catch (error) { if (!['EPERM', 'EACCES'].includes(error.code)) throw error; }
  const importer = join(root, 'importer.mjs');
  writeFileSync(importer, `await import(${JSON.stringify(pathToFileURL(join(alias, 'entry.mjs')).href)});\n`);
  assert.deepEqual(run([importer]), ['imported']);
  writeFileSync(importer, `await import(${JSON.stringify(pathToFileURL(script).href + '?imported')});\n`);
  assert.deepEqual(run([importer]), ['imported']);
  assert.deepEqual(run(['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(script).href)});`, script]), ['imported']);
  assert.deepEqual(run(['--input-type=module', `--eval=await import(${JSON.stringify(pathToFileURL(script).href)});`, script]), ['imported']);
  const physical = pathToFileURL(script).href, logical = pathToFileURL(join(alias, 'entry.mjs')).href;
  assert.deepEqual(run(['--preserve-symlinks-main', join(alias, 'entry.mjs')], { ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  assert.deepEqual(run(['--preserve-symlinks-main=false', join(alias, 'entry.mjs')], { ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  assert.deepEqual(run(['--preserve-symlinks-main=ignored', join(alias, 'entry.mjs')], { ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  assert.deepEqual(run(['--preserve-symlinks', script], { ADK_RUNTIME_IMPORT: logical }), ['entry', 'imported']);
  assert.deepEqual(run(['--preserve-symlinks', join(alias, 'entry.mjs')], { ADK_RUNTIME_IMPORT: logical }), ['entry', 'imported']);
  assert.deepEqual(run([join(alias, 'entry.mjs')], { NODE_OPTIONS: '--preserve-symlinks', ADK_RUNTIME_IMPORT: logical }), ['entry', 'imported']);
  assert.deepEqual(run([join(alias, 'entry.mjs')], { NODE_OPTIONS: '--preserve-symlinks-main', ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  assert.deepEqual(run(['--no-preserve-symlinks-main', join(alias, 'entry.mjs')], { NODE_OPTIONS: '--preserve-symlinks-main' }), ['entry']);
  assert.deepEqual(run([join(alias, 'entry.mjs')], { NODE_PRESERVE_SYMLINKS_MAIN: '1', ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  assert.deepEqual(run(['--no-preserve-symlinks-main', join(alias, 'entry.mjs')], { NODE_PRESERVE_SYMLINKS_MAIN: '1' }), ['entry']);
  const positiveText = join(root, 'preload --preserve-symlinks-main');
  const negativeText = join(root, 'preload --no-preserve-symlinks-main');
  for (const file of [positiveText, negativeText]) writeFileSync(file, '// preload without effects\n');
  assert.deepEqual(run(['--require', positiveText, join(alias, 'entry.mjs')]), ['entry']);
  assert.deepEqual(run([join(alias, 'entry.mjs')], { NODE_OPTIONS: `--require ${JSON.stringify(positiveText)}` }), ['entry']);
  assert.deepEqual(run(['--preserve-symlinks-main', '--require', negativeText, join(alias, 'entry.mjs')], { ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  assert.deepEqual(run([join(alias, 'entry.mjs')], { NODE_OPTIONS: `--preserve-symlinks-main --require ${JSON.stringify(negativeText)}`, ADK_RUNTIME_IMPORT: physical }), ['entry', 'imported']);
  const toolAlias = join(root, 'tool');
  symlinkSync(join(projectRoot, '.pbai4devs/scripts/manage-external-skills'), toolAlias, process.platform === 'win32' ? 'junction' : 'dir');
  assert.match(run([join(toolAlias, 'SCRIPT.mjs'), '--help']).join('\n'), /Usage:/);
});
