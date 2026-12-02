import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { classifyRecoveryEffects } from '../.pbai4devs/scripts/lib/recovery-effects.mjs';
import { mcpManifestPath, parseMcpManifest } from '../.pbai4devs/scripts/lib/mcp-manifest.mjs';
import { startProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { parseArgs } from '../src/cli.mjs';
import { applyPlan } from '../src/installation/apply.mjs';
import { hash, targetIdentity } from '../src/installation/filesystem.mjs';

const executable = fileURLToPath(new URL('../bin/agentdevkit.mjs', import.meta.url));
const manifestWith = servers => JSON.stringify({ schemaVersion: 1, servers }, null, 2) + '\n';

function fixture(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'agentdevkit-mcp-cli-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, ['init', '--quiet']);
  return root;
}

function git(root, args) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

function put(root, path, content) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const manifestBytes = root => readFileSync(join(root, mcpManifestPath));
const manifest = root => parseMcpManifest(manifestBytes(root));
const run = (root, args, expected = 0, raw = false) => {
  const result = spawnSync(process.execPath, [executable, '--target', root, ...raw ? [] : ['--json'], ...args], {
    cwd: root, encoding: 'utf8', timeout: 180000,
  });
  assert.equal(result.status, expected, `${result.error?.message ?? ''}\n${result.stdout}\n${result.stderr}`);
  return raw ? result.stdout : JSON.parse(result.stdout);
};

test('MCP command effects separate source mutations from listing and preview', () => {
  assert.equal(classifyRecoveryEffects(parseArgs(['mcp', 'list'])), 'query');
  assert.equal(classifyRecoveryEffects(parseArgs(['mcp', 'add', 'sample', '--url', 'https://example.test/mcp'])), 'mutation');
  assert.equal(classifyRecoveryEffects(parseArgs(['mcp', 'remove', 'sample', '--dry-run'])), 'planning');
  const args = parseArgs(['mcp', 'set', 'sample', '--dry-run', '--', 'node', '--json', '--target']);
  assert.deepEqual(args.toolArgs, ['--', 'node', '--json', '--target']);
  assert.equal(args.json, false);
  assert.equal(classifyRecoveryEffects(args), 'planning');
  for (const args of [
    ['mcp', 'list', '--dry-run'], ['mcp', 'list', '--'], ['mcp', 'add', 'sample', '--'],
    ['mcp', 'add', '../sample', '--url', 'https://example.test/mcp'],
    ['mcp', 'add', 'sample', '--url', 'https://example.test/mcp', '--from', 'input.json'],
    ['mcp', 'add', 'sample', '--url', 'https://example.test/mcp', '--', 'node'],
    ['mcp', 'remove', 'sample', '--force'], ['mcp', 'list', '--agents', 'codex'],
  ]) assert.throws(() => parseArgs(args), { code: 'E_ARGS' });
  assert.equal(classifyRecoveryEffects({ ...parseArgs(['mcp', 'list']), mcpFrom: 'server.json' }), 'unsupported');
  assert.equal(classifyRecoveryEffects({ ...parseArgs(['sync']), mcpUrl: 'https://example.test/mcp' }), 'unsupported');
});

test('MCP CLI plans and applies HTTP and stdio source changes without launching servers or projecting files', t => {
  const root = fixture(t);
  assert.deepEqual(run(root, ['mcp', 'list']).mcpServers, []);
  const url = 'https://example.test/mcp';
  const preview = run(root, ['mcp', 'add', 'docs', '--url', url, '--dry-run']);
  assert.deepEqual(preview.plan, [{ path: mcpManifestPath, action: 'create', conflict: false }]);
  assert.equal(preview.changed, false);
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
  const added = run(root, ['mcp', 'add', 'docs', '--url', url]);
  assert.equal(added.changed, true);
  assert.match(added.next[0].command, /\binit --dry-run\b/);
  assert.equal(run(root, ['mcp', 'add', 'docs', '--url', url]).changed, false);
  const commandArgs = ['-e', 'require("node:fs").writeFileSync("started.txt","unexpected")', '--json'];
  run(root, ['mcp', 'add', 'local-server', '--', process.execPath, ...commandArgs]);
  assert.deepEqual(manifest(root).servers, {
    docs: { type: 'http', url },
    'local-server': { type: 'stdio', command: process.execPath, args: commandArgs },
  });
  assert.equal(existsSync(join(root, 'started.txt')), false);
  assert.equal(existsSync(join(root, '.mcp.json')), false);
  assert.equal(existsSync(join(root, '.codex')), false);
  assert.deepEqual(run(root, ['mcp', 'list']).mcpServers, [{ id: 'docs', type: 'http' }, { id: 'local-server', type: 'stdio' }]);
  assert.match(run(root, ['mcp', 'list'], 0, true), /local-server · stdio/);
  assert.equal(run(root, ['mcp', 'remove', 'docs', '--dry-run']).changed, false);
  assert.ok(manifest(root).servers.docs);
  run(root, ['mcp', 'remove', 'docs']);
  assert.deepEqual(Object.keys(manifest(root).servers), ['local-server']);
});

test('versioned MCP manifests permit explicit edits without changing unrelated JSON or Git files', t => {
  const root = fixture(t);
  const original = '{\r\n  "schemaVersion": 1,\r\n  "servers": {\r\n    "human": {"type":"http", "url":"https://human.test/mcp"}\r\n  }\r\n}\r\n';
  put(root, mcpManifestPath, original);
  put(root, '.pbai4devs/project.json', '{"schemaVersion":1,"language":"en","clients":["codex"]}\n');
  put(root, 'server.json', JSON.stringify({
    type: 'http', url: 'https://example.test/mcp', headers: { Authorization: 'Bearer ${TEST_MCP_TOKEN}' }, clients: ['codex'],
  }));
  git(root, ['add', '--', mcpManifestPath]);
  git(root, ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'Fixture']);
  const gitFiles = ['.git/index', '.git/config', '.git/info/exclude'];
  const beforeGit = gitFiles.map(path => readFileSync(join(root, path)));
  const added = run(root, ['mcp', 'add', 'new-server', '--from', 'server.json']);
  assert.equal(added.changed, true);
  assert.match(added.next[0].command, /\bsync --dry-run\b/);
  assert.equal(readFileSync(join(root, added.backup, mcpManifestPath), 'utf8'), original);
  assert.ok(manifestBytes(root).toString().includes('"human": {"type":"http", "url":"https://human.test/mcp"}'));
  assert.deepEqual(run(root, ['mcp', 'list']).mcpServers, [
    { id: 'human', type: 'http' }, { id: 'new-server', type: 'http', clients: ['codex'] },
  ]);
  assert.ok(!JSON.stringify(added).includes('TEST_MCP_TOKEN'));
  assert.ok(!run(root, ['mcp', 'list'], 0, true).includes('TEST_MCP_TOKEN'));
  assert.deepEqual(gitFiles.map(path => readFileSync(join(root, path))), beforeGit);
  const addedBytes = manifestBytes(root);
  assert.equal(run(root, ['mcp', 'add', 'new-server', '--url', 'https://other.test/mcp'], 1).error.code, 'E_MCP_EXISTS');
  assert.deepEqual(manifestBytes(root), addedBytes);
  run(root, ['mcp', 'set', 'new-server', '--url', 'https://other.test/mcp']);
  assert.equal(manifest(root).servers['new-server'].url, 'https://other.test/mcp');
  run(root, ['mcp', 'remove', 'new-server']);
  assert.equal(manifestBytes(root).toString(), original);
});

test('MCP manifest refuses invalid JSON, duplicate keys and inline authentication without exposing payloads', t => {
  const root = fixture(t);
  const sentinel = 'example-secret-do-not-print';
  const valid = manifestWith({ docs: { type: 'http', url: 'https://example.test/mcp' } });
  put(root, mcpManifestPath, valid);
  for (const definition of [
    '{"type":"http","type":"stdio","command":"node"}',
    '{"type":"http","url":"https://example.test/mcp","headers":{"authorization":"Bearer ' + sentinel + '"}}',
    '{"type":"http","url":"https://example.test/mcp","headers":{"X-API-Key":"' + sentinel + '"}}',
    '{"type":"http","url":"https://example.test/mcp","headers":{"X-Test":"one","x-test":"two"}}',
    '{"type":"stdio","command":"node","clients":["missing"]}',
    '{"type":"stdio","command":"node","tools":["*","restricted"]}',
    '{"type":"' + sentinel,
  ]) {
    put(root, 'server.json', definition);
    const result = run(root, ['mcp', 'add', 'candidate', '--from', 'server.json'], 1);
    assert.equal(result.error.code, 'E_MCP_CONFIG');
    assert.ok(!JSON.stringify(result).includes(sentinel));
    assert.equal(manifestBytes(root).toString(), valid);
  }
  const credentials = 'https://account:' + sentinel + '@example.test/mcp';
  assert.ok(!JSON.stringify(run(root, ['mcp', 'add', 'candidate', '--url', credentials], 1)).includes(sentinel));
  const invalid = '{"schemaVersion":1,"servers":{},"servers":{"x":"' + sentinel + '"}}';
  put(root, mcpManifestPath, invalid);
  assert.equal(run(root, ['mcp', 'add', 'other', '--url', 'https://example.test/mcp'], 1).error.code, 'E_MCP_CONFIG');
  assert.equal(manifestBytes(root).toString(), invalid);
});

test('MCP source edits protect staged contents, stale plans and pending recovery', t => {
  const root = fixture(t);
  const first = manifestWith({ docs: { type: 'http', url: 'https://example.test/mcp' } });
  const changed = manifestWith({ docs: { type: 'http', url: 'https://changed.test/mcp' } });
  put(root, mcpManifestPath, first);
  git(root, ['add', '--', mcpManifestPath]);
  put(root, mcpManifestPath, changed);
  const result = run(root, ['mcp', 'remove', 'docs'], 1);
  assert.equal(result.error.code, 'E_STAGED');
  assert.equal(manifestBytes(root).toString(), changed);
  git(root, ['add', '--', mcpManifestPath]);
  const stale = {
    target: root, targetSnapshot: targetIdentity(root), language: 'en', mode: 'mcp',
    versioned: false, canApply: true, localIgnore: null, changes: [{ path: mcpManifestPath, action: 'update', beforeHash: hash(first), content: Buffer.from(first) }],
  };
  assert.throws(() => applyPlan(stale), { code: 'E_CHANGED' });
  assert.equal(manifestBytes(root).toString(), changed);
  const operation = startProjectRecovery(root, []);
  assert.equal(run(root, ['mcp', 'remove', 'docs'], 1).recovery.id, operation.id);
  assert.equal(run(root, ['mcp', 'remove', 'docs', '--dry-run'], 1).planStatus, 'inconclusive');
  assert.equal(manifestBytes(root).toString(), changed);
});

test('MCP collisions appear in sync previews and doctor with redacted values', t => {
  const root = fixture(t);
  run(root, ['init', '--yes', '--agents', 'claude', '--lang', 'en', '--purpose', 'agents']);
  run(root, ['mcp', 'add', 'docs', '--url', 'https://example.test/mcp']);
  const sentinel = 'example-native-secret-do-not-print';
  const native = JSON.stringify({ mcpServers: {
    docs: { type: 'http', url: 'https://human.test/mcp', headers: { Authorization: 'Bearer ' + sentinel } },
  } });
  put(root, '.mcp.json', native);
  const issue = { code: 'mcp-entry-conflict', path: '.mcp.json', id: 'docs' };
  const preview = run(root, ['sync', '--dry-run'], 1);
  const doctor = run(root, ['doctor'], 1);
  assert.ok(preview.mcpDiagnostics.some(item => item.code === issue.code && item.path === issue.path && item.id === issue.id));
  assert.ok(doctor.issues.some(item => item.code === issue.code && item.path === issue.path && item.id === issue.id));
  assert.ok(!JSON.stringify([preview, doctor]).includes(sentinel));
  assert.match(run(root, ['doctor'], 1, true), /MCP · docs · .*\.mcp\.json/);
  assert.equal(readFileSync(join(root, '.mcp.json'), 'utf8'), native);
});
