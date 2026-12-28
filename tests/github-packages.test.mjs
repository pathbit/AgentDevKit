import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { npmExecutable, sha256 } from '../scripts/release/assets.mjs';
import { npmPackEntries } from '../.pbai4devs/scripts/lib/npm.mjs';
import { parseRegistryArgs, publishRegistryPackage } from '../scripts/release/packages.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = '1.2.3', packageName = '@pathbit/agentdevkit';
const repository = 'pathbit/AgentDevKit', commit = 'a'.repeat(40);
const resolution = { schemaVersion: 1, repository, tag: `v${version}`, version, sourceCommit: commit,
  runId: 42, runAttempt: 2, branch: 'master', workflowPath: '.github/workflows/ci.yml', artifactId: 50 };
const run = { head_sha: commit, head_branch: 'master', event: 'push', path: resolution.workflowPath,
  status: 'completed', conclusion: 'success', run_attempt: 2,
  repository: { full_name: repository }, head_repository: { full_name: repository } };
const request = async (_method, path) => path.includes('/actions/runs/')
  ? run : { object: { type: 'commit', sha: commit } };
const npmRuntime = { npm_execpath: npmExecutable(), PATH: process.env.PATH };
const env = { ...process.env, ...npmRuntime, GITHUB_ACTIONS: 'false', NPM_TOKEN: 'test-secret-do-not-log', GH_TOKEN: 'test-github-secret' };

test('the installed npm offers cache reads by digest', () => {
  const cacache = createRequire(npmExecutable())('cacache');
  assert.equal(typeof cacache?.get?.byDigest, 'function');
});

function fixture(t, archive = Buffer.from('exact approved archive bytes'), releaseVersion = version) {
  const base = join(root, '.agent-tests'); mkdirSync(base, { recursive: true });
  const directory = mkdtempSync(join(base, 'github-packages with space é-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = `agentdevkit-${releaseVersion}.tgz`, path = join(directory, file), digest = sha256(archive);
  writeFileSync(path, archive);
  writeFileSync(join(directory, 'package-manifest.json'), JSON.stringify({ version: releaseVersion, file, sha256: digest,
    sourceCommit: commit, provenance: { repository, runId: '42', runAttempt: '2', event: 'push', ref: 'refs/heads/master' },
    verification: { status: 'passed', profile: 'full', sourceCommit: commit } }));
  writeFileSync(join(directory, 'SHA256SUMS'), `${digest}  ${file}\n`);
  writeFileSync(join(directory, 'NOTES.txt'), 'Approved release.');
  return { directory, path, archive,
    integrity: `sha512-${createHash('sha512').update(archive).digest('base64')}` };
}

const success = value => ({ status: 0, stdout: typeof value === 'string' ? value : JSON.stringify(value), stderr: '' });
const failure = code => ({ status: 1, stdout: JSON.stringify({ error: { code, summary: env.NPM_TOKEN } }), stderr: '' });

function mock(fixture, options = {}) {
  const calls = [], sleeps = [], views = [...(options.views || [null, { integrity: fixture.integrity }])];
  const downloads = [...(options.downloads || [true])];
  const tags = [...(options.tags || [options.views?.[0] ? options.metadata?.version || version : '0.0.0', options.metadata?.version || version])];
  let metadataAvailable = false;
  const execute = async (command, args, config) => {
    const action = args[1];
    calls.push({ command, args, config });
    if (action === '--version') return success(options.npmVersion || '11.6.2');
    if (action === 'pack') {
      const entry = { name: packageName, version, integrity: fixture.integrity, ...options.metadata };
      return success(options.packObject ? { [entry.name]: entry } : [entry]);
    }
    if (action === 'view' && args[3] === 'versions') {
      if (options.availableVersions === null) return failure('E404');
      return success(options.availableVersions || [tags[0], metadataAvailable && (options.metadata?.version || version)].filter(Boolean));
    }
    if (action === 'view') {
      const result = views.length > 1 ? views.shift() : views[0];
      metadataAvailable = typeof result === 'object' && result !== null;
      return result === null ? failure('E404') : typeof result === 'string' ? failure(result) : success(result);
    }
    if (action === 'dist-tag') {
      const latest = tags.length > 1 ? tags.shift() : tags[0];
      if (latest === 'E401') return failure(latest);
      return latest === null ? failure('E404') : success(`latest: ${latest}\n`);
    }
    if (action === 'cache') {
      const result = downloads.length > 1 ? downloads.shift() : downloads[0];
      return result === false ? failure('E404') : typeof result === 'string' ? failure(result) : typeof result === 'object' ? result : success('');
    }
    if (action === 'publish') { options.onPublish?.(); return options.publishResult || success({ id: `${packageName}@${version}` }); }
    if (action === 'exec') {
      if (args[args.indexOf('--') + 1] === 'echo') return options.namedResult || success('AGENTDEVKIT_SELECTOR_OK\n');
      const selected = args[args.indexOf('--') + 2];
      const command = selected === '--version' ? 'version' : selected;
      const archive = args.find(value => value.startsWith('--package=')).slice('--package='.length);
      assert.deepEqual(readFileSync(archive), fixture.archive);
      if (command === 'init') assert.ok(existsSync(join(args[args.indexOf('--target') + 1], '.git')));
      const label = command === 'sync' ? 'sync --check' : command;
      return options.execResults?.[label] || options.execResult || success({ ok: true, command, version: options.metadata?.version || version });
    }
    assert.fail(`Unexpected npm action: ${action}`);
  };
  return { calls, sleeps, options: { directory: fixture.directory, resolution, env, request, execute, readCache: async () => options.cachedArchive || fixture.archive,
    sleep: async milliseconds => sleeps.push(milliseconds), maxAttempts: 3, pollMs: 1 } };
}

const withoutVersionLists = calls => calls.filter(call => call.args[3] !== 'versions');
const exactLookups = calls => calls.filter(call => call.args[1] === 'view' && call.args[3] === 'dist');

test("publishes the approved TGZ and proves installation from the registry with a new cache", async t => {
  const f = fixture(t), m = mock(f);
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'published'); assert.equal(result.integrity, f.integrity);
  assert.deepEqual(result.probe, { status: 'passed', version, commands: ['version', 'init', 'doctor', 'sync --check'], anonymous: true, namedSelector: true });
  assert.equal(result.url, 'https://www.npmjs.com/package/@pathbit/agentdevkit');
  assert.equal(result.authentication, 'token');
  const calls = withoutVersionLists(m.calls);
  assert.deepEqual(calls.map(call => call.args[1]), ['pack', 'view', 'dist-tag', 'publish', 'view', 'dist-tag', 'cache', 'exec', 'exec', 'exec', 'exec', 'exec']);
  assert.deepEqual(calls[0].args.slice(1), ['pack', f.path, '--dry-run', '--ignore-scripts', '--json']);
  assert.deepEqual(calls[3].args.slice(1), ['publish', f.path, '--registry=https://registry.npmjs.org', '--access=public', '--tag=latest', '--ignore-scripts', '--json']);
  assert.deepEqual(calls[6].args.slice(1), ['cache', 'add', `${packageName}@${version}`, '--registry=https://registry.npmjs.org', '--ignore-scripts', '--json']);
  const cachedPath = join(dirname(calls[7].config.cwd), 'registry-verified.tgz');
  assert.deepEqual(calls[7].args.slice(1), ['exec', '--yes', '--ignore-scripts', '--registry=https://registry.npmjs.org', `--package=${cachedPath}`, '--', 'agentdevkit', '--version', '--json']);
  const target = join(dirname(calls[7].config.cwd), 'consumer');
  assert.deepEqual(calls[8].args.slice(8), ['init', '--target', target, '--agents', 'codex,claude', '--lang', 'en', '--yes', '--json']);
  assert.deepEqual(calls[9].args.slice(8), ['doctor', '--target', target, '--json']);
  assert.deepEqual(calls[10].args.slice(8), ['sync', '--check', '--target', target, '--json']);
  for (const call of calls.slice(7)) {
    assert.equal(call.config.cwd, calls[7].config.cwd);
    assert.equal(call.config.env.npm_config_cache, calls[7].config.env.npm_config_cache);
    assert.equal(call.config.shell, false);
  }
  assert.notEqual(calls[0].config.env.npm_config_cache, calls[7].config.env.npm_config_cache);
  assert.equal(calls[6].config.env.npm_config_cache, calls[7].config.env.npm_config_cache);
  assert.equal(calls[7].config.env.npm_config_offline, 'true');
  assert.equal(calls[11].config.env.npm_config_offline, 'false');
  assert.ok(calls[11].args.includes(`--package=${packageName}@${version}`));
  assert.deepEqual(calls[11].args.slice(-3), ['--', 'echo', 'AGENTDEVKIT_SELECTOR_OK']);
  assert.ok(!existsSync(calls[0].config.cwd));
  assert.deepEqual(readFileSync(f.path), f.archive);
});

test("version already published with the same bytes is idempotent and still proves the consumer", async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }] });
  m.options.env = { ...npmRuntime, GH_TOKEN: env.GH_TOKEN };
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'skipped');
  assert.equal(result.authentication, 'not-needed');
  assert.deepEqual(withoutVersionLists(m.calls).map(call => call.args[1]), ['pack', 'view', 'dist-tag', 'cache', 'exec', 'exec', 'exec', 'exec', 'exec']);
});

test('npm 12 single-version dist metadata verifies an already published tarball', async t => {
  const f = fixture(t);
  const m = mock(f, { views: [[{ integrity: f.integrity }]] });
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'skipped');
  assert.equal(result.sha256, sha256(f.archive));
  assert.ok(m.calls.some(call => call.args[1] === 'cache'));
  assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
});

test('npm pack output is read as the npm 11 array and as the npm 12 object keyed by package name', async t => {
  const entry = { name: packageName, version, files: [] };
  assert.deepEqual(npmPackEntries(JSON.stringify([entry])), [entry]);
  assert.deepEqual(npmPackEntries(JSON.stringify({ [packageName]: entry })), [entry]);
  for (const text of ['null', '"text"', '7']) assert.deepEqual(npmPackEntries(text), []);
  assert.throws(() => npmPackEntries('npm notice'), SyntaxError);
  const f = fixture(t), m = mock(f, { packObject: true });
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'published'); assert.equal(result.integrity, f.integrity);
  for (const metadata of [{ name: '@other/agentdevkit' }, { version: '9.0.0' }, { integrity: 'sha512-other' }]) {
    const invalid = mock(fixture(t), { packObject: true, metadata });
    await assert.rejects(publishRegistryPackage(invalid.options), /internal integrity in the tarball/);
    assert.equal(invalid.calls.length, 1);
  }
});

test('npm 12 dist metadata rejects ambiguous or mismatched integrity', async t => {
  const f = fixture(t);
  const valid = { integrity: f.integrity };
  for (const dist of [[], [valid, valid], [{ integrity: 'sha512-different' }]]) {
    const m = mock(f, { views: [dist] });
    await assert.rejects(publishRegistryPackage(m.options), /different tarball/);
    assert.ok(!m.calls.some(call => ['publish', 'cache', 'exec'].includes(call.args[1])));
  }
});

test("a delayed release cannot move latest to an older version", async t => {
  const f = fixture(t), m = mock(f, { views: [null], tags: ['1.2.10'] });
  await assert.rejects(publishRegistryPackage(m.options), /older than a stable npm version/);
  assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
});

test("a stale latest tag cannot hide a newer published stable version", async t => {
  const f = fixture(t), m = mock(f, { views: [null], tags: ['1.2.2'], availableVersions: ['1.2.2', '1.2.10'] });
  await assert.rejects(publishRegistryPackage(m.options), /older than a stable npm version/);
  assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
});

test("a missing scoped package can be bootstrapped without ignoring an auth error on an existing package", async t => {
  const f = fixture(t), fresh = mock(f, { views: [null], availableVersions: null, tags: ['E401'] });
  fresh.options.maxAttempts = 1;
  await assert.rejects(publishRegistryPackage(fresh.options), /Publication accepted/);
  assert.equal(fresh.calls.filter(call => call.args[1] === 'publish').length, 1);
  const existing = mock(f, { views: [null], availableVersions: ['1.2.2'], tags: ['E401'] });
  await assert.rejects(publishRegistryPackage(existing.options), /dist-tag failed \(E401\)/);
  assert.ok(!existing.calls.some(call => call.args[1] === 'publish'));
});

test("an accepted version awaiting npm scanning is checked without another publish", async t => {
  const f = fixture(t), m = mock(f, { views: [null, null, { integrity: f.integrity }], tags: [version] });
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'skipped');
  assert.deepEqual(m.sleeps, [1]);
  assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
});

test("registry availability includes the current latest tag", async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], tags: ['1.2.2', version] });
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'skipped');
  assert.deepEqual(m.sleeps, [1]);
  assert.equal(m.calls.filter(call => call.args[1] === 'cache').length, 1);
});

test("a divergent downloaded tarball never runs", async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], cachedArchive: Buffer.from('other bytes') });
  await assert.rejects(publishRegistryPackage(m.options), /differs from the approved artifact/);
  assert.ok(!m.calls.some(call => call.args[1] === 'exec'));
  assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
});

test('the named selector requires the expected marker', async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], namedResult: success('v0.0.0\n') });
  await assert.rejects(publishRegistryPackage(m.options), /npm selector/);
});

test("a missing cache reader is detected before publishing", async t => {
  const f = fixture(t), m = mock(f);
  m.options.readCache = undefined; m.options.cacheReaderFactory = () => { throw new Error('cacache unavailable'); };
  await assert.rejects(publishRegistryPackage(m.options), /cacache unavailable/);
  assert.equal(m.calls.length, 0);
});

test("content conflict never publishes or executes", async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: 'sha512-other' }] });
  await assert.rejects(publishRegistryPackage(m.options), /different tarball/);
  assert.deepEqual(m.calls.map(call => call.args[1]), ['pack', 'view']);
  assert.ok(!existsSync(m.calls[0].config.cwd));
});

test("authentication and network errors are not taken for a missing package and do not expose the token", async t => {
  for (const code of ['E401', 'E403', 'ENETUNREACH', 'ETIMEDOUT']) await t.test(code, async subtest => {
    const f = fixture(subtest), m = mock(f, { views: [code] });
    await assert.rejects(publishRegistryPackage(m.options), error => {
      assert.match(error.message, new RegExp(code));
      assert.ok(!error.message.includes(env.NPM_TOKEN)); return true;
    });
    assert.equal(m.calls.length, 2);
  });
});

test("name, version and internal integrity are checked before consulting the registry", async t => {
  for (const metadata of [{ name: '@other/agentdevkit' }, { version: '9.0.0' }, { integrity: 'sha512-other' }]) {
    const f = fixture(t), m = mock(f, { metadata });
    await assert.rejects(publishRegistryPackage(m.options), /internal integrity in the tarball/);
    assert.equal(m.calls.length, 1);
  }
});

test("changed artifact and different namespace fail without npm", async t => {
  const f = fixture(t), m = mock(f);
  await assert.rejects(publishRegistryPackage({ ...m.options, packageName: '@other/tool' }), /not allowed/);
  writeFileSync(f.path, 'changed');
  await assert.rejects(publishRegistryPackage(m.options), /SHA-256/);
  assert.equal(m.calls.length, 0);
});

test("a revoked CI run or a moved tag prevents publication to the registry", async t => {
  for (const scenario of ['failed', 'moved']) {
    const f = fixture(t), m = mock(f);
    const invalidRequest = async (_method, path) => path.includes('/actions/runs/')
      ? { ...run, conclusion: scenario === 'failed' ? 'failure' : 'success' }
      : { object: { type: 'commit', sha: scenario === 'moved' ? 'b'.repeat(40) : commit } };
    await assert.rejects(publishRegistryPackage({ ...m.options, request: invalidRequest }));
    assert.deepEqual(m.calls.map(call => call.args[1]), ['pack']);
  }
});

test("visibility after publication gets a limited number of retries", async t => {
  const f = fixture(t), m = mock(f, { views: [null, null, null, { integrity: f.integrity }] });
  assert.equal((await publishRegistryPackage(m.options)).status, 'published');
  assert.deepEqual(m.sleeps, [1, 1]);
  const timeout = mock(f, { views: [null] });
  await assert.rejects(publishRegistryPackage(timeout.options), /Publication accepted; availability is pending/);
  assert.equal(exactLookups(timeout.calls).length, 4);
  assert.equal(timeout.calls.filter(call => call.args[1] === 'publish').length, 1);
  assert.deepEqual(timeout.sleeps, [1, 1]);
});

test("standard window tolerates twenty minutes of analysis with a single publication", async t => {
  const f = fixture(t), m = mock(f, { views: [...Array(121).fill(null), { integrity: f.integrity }] });
  delete m.options.maxAttempts; delete m.options.pollMs;
  let elapsed = 0;
  m.options.sleep = async milliseconds => { elapsed += milliseconds; m.sleeps.push(milliseconds); };
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'published');
  assert.equal(elapsed, 20 * 60 * 1000);
  assert.equal(m.sleeps.length, 120);
  assert.ok(m.sleeps.every(milliseconds => milliseconds === 10000));
  assert.equal(m.calls.filter(call => call.args[1] === 'publish').length, 1);
  const lookups = exactLookups(m.calls);
  assert.equal(lookups.length, 122);
  for (const call of lookups) assert.deepEqual(Object.keys(call.config.env).filter(key => /token|secret|password|(?:^|_)auth(?:_|$)/i.test(key)), []);
  assert.equal(result.probe.anonymous, true);
});

test("an expired default window reports pending and never publishes again", async t => {
  const f = fixture(t), m = mock(f, { views: [null] });
  delete m.options.maxAttempts; delete m.options.pollMs;
  let elapsed = 0; m.options.sleep = async milliseconds => { elapsed += milliseconds; };
  await assert.rejects(publishRegistryPackage(m.options), error => {
    assert.match(error.message, /Publication accepted; availability is pending/);
    assert.match(error.message, /do not republish automatically/);
    assert.ok(error.message.includes(`${packageName}@${version}`));
    return true;
  });
  assert.equal(elapsed, 20 * 60 * 1000);
  assert.equal(m.calls.filter(call => call.args[1] === 'publish').length, 1);
  assert.equal(exactLookups(m.calls).length, 122);
  assert.ok(!m.calls.some(call => call.args[1] === 'exec'));
  assert.ok(!existsSync(m.calls[0].config.cwd));
  assert.deepEqual(readFileSync(f.path), f.archive);
});

test("existing version waits for tarball without publishing again and uses verified cache", async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], downloads: [false, false, true] });
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'skipped');
  assert.equal(result.authentication, 'not-needed');
  assert.equal(m.calls.filter(call => call.args[1] === 'publish').length, 0);
  assert.equal(m.calls.filter(call => call.args[1] === 'cache').length, 3);
  assert.deepEqual(m.sleeps, [1, 1]);
  const downloads = m.calls.filter(call => call.args[1] === 'cache');
  for (const call of downloads) {
    assert.equal(call.config.env.npm_config_cache, downloads[0].config.env.npm_config_cache);
    assert.deepEqual(Object.keys(call.config.env).filter(key => /token|secret|password|(?:^|_)auth(?:_|$)/i.test(key)), []);
  }
  assert.equal(downloads[0].config.env.npm_config_cache, m.calls.find(call => call.args[1] === 'exec').config.env.npm_config_cache);
});

test("existing version without tarball uses the same default window and recognizes E404 text", async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], downloads: [{ status: 1, stdout: '', stderr: `npm error code E404\n${env.NPM_TOKEN}` }] });
  delete m.options.maxAttempts; delete m.options.pollMs;
  let elapsed = 0; m.options.sleep = async milliseconds => { elapsed += milliseconds; };
  await assert.rejects(publishRegistryPackage(m.options), error => {
    assert.match(error.message, /Package already registered; availability is pending/);
    assert.match(error.message, /do not republish automatically/);
    assert.ok(!error.message.includes(env.NPM_TOKEN)); return true;
  });
  assert.equal(elapsed, 20 * 60 * 1000);
  assert.equal(m.calls.filter(call => call.args[1] === 'cache').length, 121);
  assert.equal(exactLookups(m.calls).length, 121);
  assert.equal(m.calls.filter(call => call.args[1] === 'publish').length, 0);
  assert.ok(!m.calls.some(call => call.args[1] === 'exec'));
  assert.ok(!existsSync(m.calls[0].config.cwd));
});

test("metadata and tarball delays share attempts after a publication", async t => {
  const f = fixture(t), m = mock(f, { views: [null, null, { integrity: f.integrity }], downloads: [false, true] });
  assert.equal((await publishRegistryPackage(m.options)).status, 'published');
  assert.deepEqual(m.sleeps, [1, 1]);
  assert.equal(exactLookups(m.calls).length, 4);
  assert.equal(m.calls.filter(call => call.args[1] === 'cache').length, 2);
  assert.equal(m.calls.filter(call => call.args[1] === 'publish').length, 1);
});

test("a transient ETARGET from cache is retried without republishing", async t => {
  const f = fixture(t), m = mock(f, { views: [null, { integrity: f.integrity }], downloads: ['ETARGET', true] });
  assert.equal((await publishRegistryPackage(m.options)).status, 'published');
  assert.deepEqual(m.sleeps, [1]);
  assert.equal(m.calls.filter(call => call.args[1] === 'cache').length, 2);
  assert.equal(m.calls.filter(call => call.args[1] === 'publish').length, 1);
});

test("ETARGET outside the download is not treated as propagation", async t => {
  const f = fixture(t), m = mock(f, { views: ['ETARGET'] });
  await assert.rejects(publishRegistryPackage(m.options), /npm view failed \(ETARGET\)/);
  assert.deepEqual(m.sleeps, []);
  assert.ok(!m.calls.some(call => ['publish', 'cache', 'exec'].includes(call.args[1])));
});

test('a text error other than E404 during download stops without exposing credentials', async t => {
  const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], downloads: [{ status: 1, stdout: '', stderr: `npm ERR! code E403\n${env.NPM_TOKEN}` }] });
  await assert.rejects(publishRegistryPackage(m.options), error => {
    assert.match(error.message, /npm cache failed \(E403\)/);
    assert.ok(!error.message.includes(env.NPM_TOKEN)); return true;
  });
  assert.deepEqual(m.sleeps, []);
  assert.ok(!m.calls.some(call => ['publish', 'exec'].includes(call.args[1])));
});

test("publication failure or post-publication integrity interrupts the proof of execution", async t => {
  const f = fixture(t), rejected = mock(f, { publishResult: failure('E403') });
  await assert.rejects(publishRegistryPackage(rejected.options), /E403/);
  assert.deepEqual(withoutVersionLists(rejected.calls).map(call => call.args[1]), ['pack', 'view', 'dist-tag', 'publish']);
  const mismatch = mock(f, { views: [null, { integrity: 'sha512-other' }] });
  await assert.rejects(publishRegistryPackage(mismatch.options), /different tarball/);
  assert.deepEqual(withoutVersionLists(mismatch.calls).map(call => call.args[1]), ['pack', 'view', 'dist-tag', 'publish', 'view']);
});

test("exec must report success and the same version, even when already published", async t => {
  for (const execResult of [failure('E401'), success({ ok: true, command: 'version', version: '9.0.0' }), success('not JSON')]) {
    const f = fixture(t), m = mock(f, { views: [{ integrity: f.integrity }], execResult });
    await assert.rejects(publishRegistryPackage(m.options), /npm exec/);
    assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
  }
});

test("each step requires approved JSON for the same version and stops on failure", async t => {
  const steps = ['version', 'init', 'doctor', 'sync --check'];
  for (const [index, label] of steps.entries()) await t.test(label, async subtest => {
    const command = label === 'sync --check' ? 'sync' : label;
    for (const invalidResult of [failure('E401'), success('not JSON'), success({ ok: false, command, version }),
      success({ ok: true, command: 'wrong', version }), success({ ok: true, command, version: '9.0.0' })]) {
      const f = fixture(subtest), m = mock(f, { views: [{ integrity: f.integrity }], execResults: { [label]: invalidResult } });
      await assert.rejects(publishRegistryPackage(m.options), /npm exec/);
      assert.equal(m.calls.filter(call => call.args[1] === 'exec').length, index + 1);
      assert.ok(!existsSync(m.calls[0].config.cwd));
      assert.deepEqual(readFileSync(f.path), f.archive);
    }
  });
});

test("readings and installation are anonymous; publication only receives its isolated token", async t => {
  const f = fixture(t), m = mock(f);
  const delegate = m.options.execute;
  m.options.env = { ...env, NODE_AUTH_TOKEN: 'unrelated-auth', GITHUB_TOKEN: 'unrelated-github',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'unrelated-oidc', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example',
    ANOTHER_SECRET: 'unrelated-secret', NPM_CONFIG_REGISTRY: 'https://untrusted.example', NPM_CONFIG_OFFLINE: 'true' };
  m.options.execute = async (command, args, config) => {
    assert.ok(!args.join(' ').includes(env.NPM_TOKEN));
    const npmrc = readFileSync(config.env.npm_config_userconfig, 'utf8');
    assert.ok(!npmrc.includes(env.NPM_TOKEN));
    if (args[1] === 'publish') {
      assert.ok(npmrc.includes('//registry.npmjs.org/:_authToken=${NPM_TOKEN}'));
      assert.equal(config.env.NPM_TOKEN, env.NPM_TOKEN);
      assert.equal(config.env.GH_TOKEN, undefined);
    } else {
      assert.doesNotMatch(npmrc, /authToken/);
      assert.deepEqual(Object.keys(config.env).filter(key => /token|secret|password|(?:^|_)auth(?:_|$)/i.test(key)), []);
    }
    assert.equal(config.env.NPM_CONFIG_REGISTRY, undefined);
    assert.equal(config.env.npm_config_registry, 'https://registry.npmjs.org');
    assert.equal(config.env.NPM_CONFIG_OFFLINE, undefined);
    return delegate(command, args, config);
  };
  await publishRegistryPackage(m.options);
});

test("the first publication requires a valid NPM_TOKEN or OIDC and never uses GITHUB_TOKEN for npm", async t => {
  for (const credentials of [{}, { GITHUB_TOKEN: 'github-only', NODE_AUTH_TOKEN: 'github-mapped-by-mistake' }, { NPM_TOKEN: 'bad\ntoken' }]) {
    const f = fixture(t), m = mock(f);
    m.options.env = { ...npmRuntime, ...credentials };
    await assert.rejects(publishRegistryPackage(m.options), /OIDC|NPM_TOKEN/);
    assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
    assert.ok(!existsSync(m.calls[0].config.cwd));
  }
});

test("OIDC uses npm 11.5.1+ only for publication and keeps consumption anonymous", async t => {
  for (const npmVersion of ['11.5.1', '11.21.2', '12.2.0']) await t.test(npmVersion, async subtest => {
    const f = fixture(subtest), m = mock(f, { npmVersion });
    m.options.env = { ...npmRuntime, GITHUB_ACTIONS: 'true', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'oidc-secret' };
    const result = await publishRegistryPackage(m.options);
    assert.equal(result.authentication, 'oidc');
    const published = m.calls.find(call => call.args[1] === 'publish');
    assert.equal(published.config.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, 'oidc-secret');
    assert.equal(published.config.env.NPM_TOKEN, undefined);
    for (const call of m.calls.filter(call => call.args[1] !== 'publish')) assert.equal(call.config.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, undefined);
  });
  for (const fallback of [false, true]) {
    const f = fixture(t), m = mock(f, { npmVersion: '11.5.0' });
    m.options.env = { ...npmRuntime, GITHUB_ACTIONS: 'true', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'oidc-secret', ...(fallback ? { NPM_TOKEN: env.NPM_TOKEN } : {}) };
    if (!fallback) await assert.rejects(publishRegistryPackage(m.options), /11\.5\.1/);
    else {
      assert.equal((await publishRegistryPackage(m.options)).authentication, 'token');
      assert.equal(m.calls.find(call => call.args[1] === 'publish').config.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, undefined);
    }
  }
});

test("a configured token has priority and OIDC is not tried", async t => {
  for (const npmVersion of ['11.5.0', '11.21.2']) await t.test(npmVersion, async subtest => {
    const f = fixture(subtest), m = mock(f, { npmVersion });
    m.options.env = { ...env, GITHUB_ACTIONS: 'true',
      ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example',
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'oidc-not-configured' };
    const result = await publishRegistryPackage(m.options);
    assert.equal(result.authentication, 'token');
    const published = m.calls.find(call => call.args[1] === 'publish');
    assert.equal(published.config.env.NPM_TOKEN, env.NPM_TOKEN);
    assert.equal(published.config.env.ACTIONS_ID_TOKEN_REQUEST_URL, undefined);
    assert.equal(published.config.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, undefined);
    assert.ok(!m.calls.some(call => call.args[1] === '--version'));
    assert.equal(result.probe.anonymous, true);
  });
});

test("real inspection keeps old and current TGZ files without assuming the executable path", async t => {
  for (const release of [{ version: '0.0.3', bin: '.pbai4devs/bin/agentdevkit.mjs' }, { version, bin: 'bin/agentdevkit.mjs' }]) await t.test(release.version, async subtest => {
    const f = fixture(subtest), source = join(f.directory, 'source'); mkdirSync(source);
    writeFileSync(join(source, 'package.json'), JSON.stringify({ name: packageName, version: release.version, bin: { agentdevkit: release.bin },
      ...(release.version === '0.0.3' ? { publishConfig: { registry: 'https://npm.pkg.github.com' } } : {}) }));
    mkdirSync(dirname(join(source, release.bin)), { recursive: true });
    writeFileSync(join(source, release.bin), '#!/usr/bin/env node\nconsole.log("fixture");\n');
    const packed = spawnSync(process.execPath, [npmExecutable(), 'pack', '--ignore-scripts', '--json', '--pack-destination', f.directory], {
      cwd: source, env: { ...env, npm_config_cache: join(f.directory, 'pack-cache'), npm_config_offline: 'true' }, encoding: 'utf8', shell: false,
    });
    assert.equal(packed.status, 0, packed.stderr);
    const archive = readFileSync(join(f.directory, npmPackEntries(packed.stdout)[0].filename));
    const real = fixture(subtest, archive, release.version), m = mock(real, {
      views: [{ integrity: real.integrity }], metadata: { version: release.version },
    });
    m.options.resolution = { ...resolution, version: release.version, tag: `v${release.version}` };
    const delegate = m.options.execute;
    m.options.execute = (command, args, config) => {
      if (args[1] !== 'pack') return delegate(command, args, config);
      if (release.version === '0.0.3') {
        const dryRun = spawnSync(command, [args[0], 'publish', real.path, '--registry=https://registry.npmjs.org', '--access=public', '--ignore-scripts', '--dry-run', '--json'], {
          ...config, env: { ...config.env, npm_config_offline: 'true', npm_config_loglevel: 'notice' },
        });
        assert.equal(dryRun.status, 0, dryRun.stdout + dryRun.stderr);
        assert.match(dryRun.stderr, /Publishing to https:\/\/registry\.npmjs\.org/);
        assert.doesNotMatch(dryRun.stderr, /Publishing to https:\/\/npm\.pkg\.github\.com/);
      }
      assert.equal(config.env.npm_config_offline, 'true');
      return spawnSync(command, args, config);
    };
    assert.equal((await publishRegistryPackage(m.options)).status, 'skipped');
    assert.deepEqual(readFileSync(real.path), archive);
    if (release.version === version) {
      const probe = spawnSync(process.execPath, [npmExecutable(), 'exec', '--yes', '--offline', '--ignore-scripts', `--package=${real.path}`, '--', 'echo', 'AGENTDEVKIT_SELECTOR_OK'], {
        cwd: source, env: { ...env, npm_config_cache: join(f.directory, 'exec-cache'), npm_config_offline: 'true' }, encoding: 'utf8', shell: false, timeout: 60000,
      });
      assert.equal(probe.status, 0, probe.stderr || probe.stdout);
      assert.equal(probe.stdout.trim(), 'AGENTDEVKIT_SELECTOR_OK');
    }
  });
});

test("npm exec does not execute the marker when the selector is missing", t => {
  const f = fixture(t), source = join(f.directory, 'empty'); mkdirSync(source);
  const probe = spawnSync(process.execPath, [npmExecutable(), 'exec', '--yes', '--offline', '--ignore-scripts', '--package=@pathbit/nonexistent-selector-59821@0.0.0', '--', 'echo', 'AGENTDEVKIT_SELECTOR_OK'], {
    cwd: source, env: { ...env, npm_config_cache: join(f.directory, 'empty-cache'), npm_config_offline: 'true' }, encoding: 'utf8', shell: false, timeout: 60000,
  });
  assert.ifError(probe.error);
  assert.notEqual(probe.status, 0);
  assert.match(probe.stderr, /ENOTCACHED/);
  assert.doesNotMatch(probe.stdout, /AGENTDEVKIT_SELECTOR_OK/);
});

function githubMock(f, options = {}) {
  const m = mock(f, options), requests = [];
  m.options.target = 'github';
  m.options.env = { ...env, GITHUB_PACKAGES_TOKEN: 'github-package-secret',
    GITHUB_ACTIONS: 'true', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://unused-oidc.example', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'unused-oidc-secret' };
  m.options.request = async (method, path) => {
    requests.push({ method, path });
    if (path === '/orgs/pathbit/packages/npm/agentdevkit') return options.packageMetadata === undefined
      ? { name: 'agentdevkit', package_type: 'npm', visibility: 'public', repository: { full_name: repository } }
      : options.packageMetadata;
    return request(method, path);
  };
  return { ...m, requests };
}

test("registry is a validated profile without arbitrary hosts or extra arguments", async t => {
  assert.equal(parseRegistryArgs([]), 'npm');
  assert.equal(parseRegistryArgs(['publish']), 'npm');
  assert.equal(parseRegistryArgs(['publish', '--registry', 'npm']), 'npm');
  assert.equal(parseRegistryArgs(['publish', '--registry', 'github']), 'github');
  for (const args of [['publish', '--registry', 'https://npm.pkg.github.com'], ['github'], ['publish', '--registry'],
    ['publish', '--registry', '__proto__'], ['publish', '--registry', { toString: () => 'github' }],
    ['publish', '--registry', 'github', '--force']]) assert.throws(() => parseRegistryArgs(args), /Use publish/);
  const f = fixture(t), m = mock(f);
  for (const target of ['https://untrusted.example', null, { toString: () => 'github' }]) {
    await assert.rejects(publishRegistryPackage({ ...m.options, target }), /Registry not allowed/);
  }
  assert.equal(m.calls.length, 0);
});

test('GitHub publishes the same bytes and authenticates queries and consumption only on that host', async t => {
  const f = fixture(t), m = githubMock(f), delegate = m.options.execute, configs = [];
  m.options.execute = async (command, args, config) => {
    const npmrc = readFileSync(config.env.npm_config_userconfig, 'utf8'); configs.push(npmrc);
    assert.equal(config.env.npm_config_registry, 'https://npm.pkg.github.com');
    assert.equal(config.env.NPM_TOKEN, undefined); assert.equal(config.env.GH_TOKEN, undefined);
    assert.equal(config.env.GITHUB_TOKEN, undefined); assert.equal(config.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, undefined);
    assert.equal(config.env.ACTIONS_ID_TOKEN_REQUEST_URL, undefined);
    assert.ok(!args.join(' ').includes('github-package-secret'));
    assert.ok(!npmrc.includes('github-package-secret')); assert.ok(!npmrc.includes(env.NPM_TOKEN));
    if (args[1] === 'pack' || args[1] === 'exec' && !args.includes(`--package=${packageName}@${version}`)) {
      assert.equal(config.env.GITHUB_PACKAGES_TOKEN, undefined); assert.doesNotMatch(npmrc, /authToken/);
    } else {
      assert.equal(config.env.GITHUB_PACKAGES_TOKEN, 'github-package-secret');
      assert.match(npmrc, /\/\/npm\.pkg\.github\.com\/:_authToken=\$\{GITHUB_PACKAGES_TOKEN\}/);
      assert.doesNotMatch(npmrc, /registry\.npmjs\.org/);
      if (process.platform !== 'win32') assert.equal(lstatSync(config.env.npm_config_userconfig).mode & 0o777, 0o600);
    }
    return delegate(command, args, config);
  };
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'published'); assert.equal(result.registry, 'https://npm.pkg.github.com');
  assert.equal(result.authentication, 'github-token'); assert.equal(result.sha256, sha256(f.archive));
  assert.equal(result.url, 'https://github.com/pathbit/AgentDevKit/pkgs/npm/agentdevkit');
  assert.deepEqual(result.githubPackage, { visibility: 'public', repository });
  assert.equal(result.probe.anonymous, false);
  assert.deepEqual(result.probe.commands, ['version', 'init', 'doctor', 'sync --check']);
  assert.deepEqual(m.calls.find(c => c.args[1] === 'publish').args.slice(1),
    ['publish', f.path, '--registry=https://npm.pkg.github.com', '--access=public', '--tag=latest', '--ignore-scripts', '--json']);
  assert.ok(m.requests.some(r => r.path === '/orgs/pathbit/packages/npm/agentdevkit'));
  assert.ok(!m.calls.some(c => c.args[1] === '--version'));
  assert.ok(configs.length > 4); assert.ok(!existsSync(m.calls[0].config.cwd));
  assert.deepEqual(readFileSync(f.path), f.archive);
  assert.ok(!JSON.stringify(result).includes('secret'));
});

test("an already published GitHub version keeps the version and tarball without publishing again", async t => {
  const f = fixture(t), m = githubMock(f, { views: [{ integrity: f.integrity }] });
  const result = await publishRegistryPackage(m.options);
  assert.equal(result.status, 'skipped'); assert.equal(result.authentication, 'github-token');
  assert.equal(result.probe.anonymous, false);
  assert.ok(!m.calls.some(call => call.args[1] === 'publish'));
  assert.equal(m.calls.filter(call => call.args[1] === 'exec').length, 5);
  assert.deepEqual(readFileSync(f.path), f.archive);
});

test("GitHub requires its own token even for a public package and uses neither the npm token nor OIDC", async t => {
  for (const credentials of [{}, { NPM_TOKEN: 'npm-only' }, { GITHUB_TOKEN: 'wrong-name' },
    { GITHUB_ACTIONS: 'true', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'oidc-only' },
    { GITHUB_PACKAGES_TOKEN: 'bad\ntoken' }]) {
    const f = fixture(t), m = githubMock(f, { views: [{ integrity: f.integrity }] });m.options.env = { ...npmRuntime, ...credentials };
    await assert.rejects(publishRegistryPackage(m.options), /GITHUB_PACKAGES_TOKEN/);
    assert.equal(m.calls.length, 0);
  }
});

test("GitHub does not treat denied authentication as a missing version and does not leak secrets", async t => {
  for (const code of ['E401', 'E403', 'ENETUNREACH']) {
    const f = fixture(t), m = githubMock(f, { views: [code] });
    await assert.rejects(publishRegistryPackage(m.options), error => {
      assert.match(error.message, new RegExp(code)); assert.doesNotMatch(error.message, /github-package-secret|test-secret/); return true;
    });
    assert.ok(!m.calls.some(c => ['publish', 'exec'].includes(c.args[1])));
  }
});

test("GitHub refuses a different integrity and requires public visibility linked to the repository", async t => {
  const bad = fixture(t), mismatch = githubMock(bad, { views: [{ integrity: 'sha512-other' }] });
  await assert.rejects(publishRegistryPackage(mismatch.options), /different tarball/);
  assert.ok(!mismatch.calls.some(c => ['publish', 'exec'].includes(c.args[1])));
  for (const packageMetadata of [null, { name: 'other', package_type: 'npm', visibility: 'public', repository: { full_name: repository } },
    { name: 'agentdevkit', package_type: 'npm', visibility: 'private', repository: { full_name: repository } },
    { name: 'agentdevkit', package_type: 'npm', visibility: 'public', repository: { full_name: 'other/repo' } }]) {
    const f = fixture(t), m = githubMock(f, { views: [{ integrity: f.integrity }], packageMetadata });
    await assert.rejects(publishRegistryPackage(m.options), /GitHub Packages/);
    assert.ok(!m.calls.some(c => c.args[1] === 'exec'));
    assert.ok(m.requests.every(r => r.method === 'GET'));
    assert.deepEqual(readFileSync(f.path), f.archive);
  }
});

test('the GitHub registry flag overrides the npm publishConfig without repacking', async t => {
  const f = fixture(t), source = join(f.directory, 'source'); mkdirSync(source);
  writeFileSync(join(source, 'package.json'), JSON.stringify({ name: packageName, version,
    publishConfig: { registry: 'https://registry.npmjs.org', access: 'public' }, bin: { agentdevkit: 'cli.mjs' } }));
  writeFileSync(join(source, 'cli.mjs'), '#!/usr/bin/env node\nconsole.log("fixture");\n');
  const npm = npmExecutable();
  const packed = spawnSync(process.execPath, [npm, 'pack', '--ignore-scripts', '--json', '--pack-destination', f.directory], {
    cwd: source, env: { ...env, npm_config_cache: join(f.directory, 'pack-cache'), npm_config_offline: 'true' }, encoding: 'utf8', shell: false,
  });
  assert.equal(packed.status, 0, packed.stderr);
  const path = join(f.directory, npmPackEntries(packed.stdout)[0].filename), before = readFileSync(path);
  const result = spawnSync(process.execPath, [npm, 'publish', path, '--registry=https://npm.pkg.github.com', '--access=public', '--ignore-scripts', '--dry-run', '--json'], {
    cwd: source, env: { ...env, npm_config_cache: join(f.directory, 'publish-cache'), npm_config_offline: 'true' }, encoding: 'utf8', shell: false,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /Publishing to https:\/\/npm\.pkg\.github\.com/);
  assert.doesNotMatch(result.stderr, /Publishing to https:\/\/registry\.npmjs\.org/);
  assert.deepEqual(readFileSync(path), before);
});
