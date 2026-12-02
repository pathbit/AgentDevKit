import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { openMcpConfig } from '../.pbai4devs/scripts/lib/mcp-config-editor.mjs';
import { mcpDestinations, renderMcpServer } from '../.pbai4devs/scripts/lib/mcp-adapters.mjs';
import { adapters } from '../.pbai4devs/scripts/lib/adapters.mjs';
import { mcpManifestPath } from '../.pbai4devs/scripts/lib/mcp-manifest.mjs';
import { stageMcpRegistrations } from '../.pbai4devs/scripts/lib/mcp-native.mjs';
import { mcpStatePath, planMcpSync } from '../.pbai4devs/scripts/lib/mcp-sync.mjs';
import { synchronize } from '../.pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs';
import { applyPlan, planInstallation } from '../src/install.mjs';

const kit = fileURLToPath(new URL('../', import.meta.url));
const catalog = servers => JSON.stringify({ schemaVersion: 1, servers }, null, 2) + '\n';
const fixtureServer = { type: 'http', url: 'http://127.0.0.1:27788/mcp' };
const put = (root, path, content) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const windows = process.platform === 'win32';

function cli(root, args, expected = 0) {
  const result = spawnSync(process.execPath, [join(kit, 'bin/agentdevkit.mjs'), ...args, '--target', root, '--json'], {
    cwd: root, encoding: 'utf8', timeout: windows ? 240000 : 120000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, expected, result.stderr + result.stdout);
  return JSON.parse(result.stdout);
}

test('registered MCPs cover every supported project adapter and diagnose the remaining client', () => {
  const stdio = { type: 'stdio', command: 'node', args: ['fixture.mjs', '--stdio'] };
  const files = new Map([[mcpManifestPath, Buffer.from(catalog({ remote: fixtureServer, local: stdio }))]]);
  const plan = () => planMcpSync({ clients: adapters.map(adapter => adapter.id), read: path => files.get(path) ?? null });
  const result = plan();
  assert.deepEqual([...result.conflicts], []);
  for (const destination of mcpDestinations) {
    const content = result.writes.get(destination.path);
    // Copilot CLI reads the same root as Claude when both are selected.
    const path = destination.id === 'copilot' ? '.mcp.json' : destination.path;
    const editor = openMcpConfig(result.writes.get(path).toString('utf8'), destination.format, destination.key);
    if (destination.id === 'copilot') {
      assert.equal(content, undefined);
      assert.equal(editor.entries.get('remote').url, fixtureServer.url);
      assert.deepEqual(editor.entries.get('local').args, stdio.args);
    } else {
      assert.deepEqual(editor.entries.get('remote'), renderMcpServer(destination, fixtureServer), destination.id);
      assert.deepEqual(editor.entries.get('local'), renderMcpServer(destination, stdio), destination.id);
    }
  }
  assert.ok(result.issues.some(issue => issue.code === 'mcp-client-unsupported' && issue.client === 'deepseek'));
  for (const [path, bytes] of result.writes) files.set(path, bytes);
  assert.equal(plan().writes.size, 0);
  files.set(mcpManifestPath, Buffer.from(catalog({})));
  for (const [path, bytes] of plan().writes) files.set(path, bytes);
  for (const destination of mcpDestinations) {
    if (destination.id === 'copilot') continue;
    assert.equal(openMcpConfig(files.get(destination.path).toString('utf8'), destination.format, destination.key).entries.size, 0);
  }
});

test('sync runs supported native registration commands in private projects only', {
  skip: windows ? 'Fixture executables use a POSIX interpreter line.' : false,
  timeout: 120000,
}, t => {
  const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'agentdevkit-mcp-native-test-')));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const root = join(fixture, 'project');
  const bin = join(fixture, 'bin');
  const profile = join(fixture, 'personal');
  const log = join(fixture, 'calls.jsonl');
  mkdirSync(root);
  mkdirSync(bin);
  put(profile, 'config.json', '{"personal":true}\n');
  assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
  put(root, '.gitignore', read(kit, '.gitignore'));
  const launcher = `#!${process.execPath}
const { appendFileSync, writeFileSync } = require('node:fs');
const client = require('node:path').basename(process.argv[1]);
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(log)}, JSON.stringify({
  client, args, cwd: process.cwd(), claude: process.env.CLAUDE_CONFIG_DIR,
  xdg: process.env.XDG_CONFIG_HOME, secret: Boolean(process.env.FIXTURE_MCP_TOKEN),
}) + '\\n');
if (client === 'claude') {
  const [mcp, command, scope, project, id, payload] = args;
  if (mcp !== 'mcp' || command !== 'add-json' || scope !== '--scope' || project !== 'project') process.exit(2);
  writeFileSync('.mcp.json', JSON.stringify({ mcpServers: { [id]: JSON.parse(payload) } }));
} else if (client === 'opencode') {
  const [mcp, command, urlFlag, url, id] = args;
  if (mcp !== 'mcp' || command !== 'add' || urlFlag !== '--url') process.exit(2);
  writeFileSync('opencode.json', JSON.stringify({ mcp: { servers: { [id]: { type: 'remote', url } } } }));
} else process.exit(2);
`;
  for (const name of ['claude', 'opencode', 'codex', 'copilot', 'code']) {
    writeFileSync(join(bin, name), launcher, { mode: 0o700 });
  }
  const workspaceBin = join(root, 'fixtures-bin');
  const dependencyBin = join(fixture, 'node_modules', '.bin');
  const aliasedBin = join(fixture, 'aliased-bin');
  const unsafeLog = join(fixture, 'unsafe-calls');
  const unsafe = `#!${process.execPath}\nrequire('node:fs').writeFileSync(${JSON.stringify(unsafeLog)}, 'untrusted');\n`;
  mkdirSync(workspaceBin);
  mkdirSync(dependencyBin, { recursive: true });
  symlinkSync(workspaceBin, aliasedBin);
  for (const name of ['claude', 'opencode']) {
    writeFileSync(join(workspaceBin, name), unsafe, { mode: 0o700 });
    writeFileSync(join(dependencyBin, name), unsafe, { mode: 0o700 });
  }
  const environment = {
    PATH: [workspaceBin, aliasedBin, dependencyBin, bin, process.env.PATH].join(delimiter),
    CLAUDE_CONFIG_DIR: profile, XDG_CONFIG_HOME: profile, FIXTURE_MCP_TOKEN: 'fixture-secret',
  };
  for (const [name, value] of Object.entries(environment)) {
    const previous = process.env[name];
    process.env[name] = value;
    t.after(() => { if (previous === undefined) delete process.env[name]; else process.env[name] = previous; });
  }
  cli(root, ['init', '--agents', 'claude,opencode,codex,copilot', '--purpose', 'agents', '--yes']);
  const invokeHere = (args, status = 0) => {
    const invocation = spawnSync(process.execPath, [join(kit, 'bin/agentdevkit.mjs'), ...args, '--json'], {
      cwd: root, encoding: 'utf8', timeout: 120000,
    });
    assert.equal(invocation.status, status, invocation.stderr + invocation.stdout);
    assert.doesNotMatch(invocation.stdout, /fixture-secret/);
    return JSON.parse(invocation.stdout);
  };
  invokeHere(['mcp', 'add', 'sample', '--url', fixtureServer.url]);
  invokeHere(['sync', '--dry-run']);
  invokeHere(['sync', '--check'], 1);
  assert.equal(existsSync(log), false);
  const applied = invokeHere(['sync']);
  const expected = ['claude', 'opencode'].map(client => ({ client, id: 'sample', method: 'native' }));
  assert.deepEqual(applied.mcpRegistrations, expected);
  assert.equal(JSON.parse(read(root, '.mcp.json')).mcpServers.sample.url, fixtureServer.url);
  assert.ok(existsSync(join(root, '.codex/config.toml')));
  assert.ok(existsSync(join(root, '.vscode/mcp.json')));
  invokeHere(['sync', '--check']);
  const calls = () => readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  assert.equal(calls().length, 2);
  put(root, mcpManifestPath, catalog({ sample: { ...fixtureServer, url: 'http://127.0.0.1:27789/mcp' } }));
  const direct = synchronize({ root, localIgnores: false, output() {} });
  assert.deepEqual(direct.mcpRegistrations, expected);
  assert.equal(calls().length, 4);
  for (const call of calls()) {
    assert.match(call.cwd, /agentdevkit-native-mcp-/);
    assert.ok(relative(root, call.cwd).startsWith('..'));
    assert.ok(call.claude !== profile && call.xdg !== profile && !call.secret);
    assert.equal(existsSync(call.cwd), false);
  }
  assert.equal(read(profile, 'config.json'), '{"personal":true}\n');
  assert.equal(existsSync(join(profile, '.mcp.json')), false);
  assert.equal(existsSync(join(profile, 'opencode.json')), false);
  assert.equal(existsSync(unsafeLog), false);
  const previousTemp = process.env.TMPDIR;
  try {
    process.env.TMPDIR = workspaceBin;
    assert.deepEqual(stageMcpRegistrations([{ client: 'claude', id: 'sample', entry: fixtureServer }], root), [
      { client: 'claude', id: 'sample', method: 'file' },
    ]);
  } finally {
    if (previousTemp === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = previousTemp;
  }
  assert.equal(calls().length, 4);
});

test('init, direct sync, and CLI agree on the native configuration of selected MCP clients', {
  timeout: windows ? 600000 : 120000,
}, t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-mcp-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
  put(root, '.gitignore', read(kit, '.gitignore'));
  const humanToml = '# Existing Codex settings\nmodel = "example"\n';
  const humanClaude = { command: 'node', args: ['own-server.mjs'] };
  put(root, '.codex/config.toml', humanToml);
  put(root, '.mcp.json', JSON.stringify({ mcpServers: { human: humanClaude } }, null, 2) + '\n');
  put(root, '.opencode/opencode.jsonc', '{\n  // Preserve the project configuration.\n  "provider": {},\n}\n');
  const second = { ...fixtureServer, clients: ['codex'] };
  put(root, mcpManifestPath, catalog({ sample: fixtureServer, onlyCodex: second }));
  const common = ['--agents', 'claude,codex,copilot,opencode', '--lang', 'en', '--purpose', 'agents', '--yes'];
  const preview = cli(root, ['init', ...common, '--dry-run']);
  const paths = ['.mcp.json', '.codex/config.toml', '.vscode/mcp.json', '.opencode/opencode.jsonc'];
  for (const name of paths) assert.ok(preview.plan.some(item => item.path === name), name);
  assert.equal(existsSync(join(root, '.vscode/mcp.json')), false);
  cli(root, ['init', ...common]);

  assert.deepEqual(JSON.parse(read(root, '.mcp.json')).mcpServers.human, humanClaude);
  assert.equal(JSON.parse(read(root, '.mcp.json')).mcpServers.sample.url, fixtureServer.url);
  assert.ok(read(root, '.codex/config.toml').startsWith(humanToml));
  assert.equal(existsSync(join(root, '.github/mcp.json')), false);
  assert.match(read(root, '.codex/config.toml'), /mcp_servers.onlyCodex/);
  assert.equal(JSON.parse(read(root, '.vscode/mcp.json')).servers.sample.url, fixtureServer.url);
  assert.equal(openMcpConfig(read(root, '.opencode/opencode.jsonc'), 'jsonc', ['mcp', 'servers']).entries.get('sample').url, fixtureServer.url);
  assert.match(read(root, '.opencode/opencode.jsonc'), /Preserve the project configuration/);
  assert.equal(existsSync(join(root, '.cursor/mcp.json')), false);
  assert.equal(synchronize({ root, check: true, localIgnores: false, output() {} }).exitCode, 0);

  const beforeUpdate = read(root, mcpManifestPath);
  cli(root, ['update', '--yes']);
  assert.equal(read(root, mcpManifestPath), beforeUpdate);

  const changed = { ...fixtureServer, url: 'http://127.0.0.1:27789/mcp' };
  put(root, mcpManifestPath, catalog({ sample: changed, onlyCodex: second }));
  assert.equal(synchronize({ root, localIgnores: false, output() {} }).exitCode, 0);
  assert.equal(JSON.parse(read(root, '.mcp.json')).mcpServers.sample.url, changed.url);
  assert.match(read(root, '.codex/config.toml'), /27789/);
  cli(root, ['sync', '--check']);

  put(root, mcpManifestPath, catalog({ onlyCodex: second }));
  cli(root, ['sync']);
  assert.deepEqual(JSON.parse(read(root, '.mcp.json')).mcpServers, { human: humanClaude });
  assert.ok(read(root, '.codex/config.toml').startsWith(humanToml));
  assert.equal(openMcpConfig(read(root, '.codex/config.toml'), 'toml', ['mcp_servers']).entries.has('sample'), false);
  assert.equal(JSON.parse(read(root, '.vscode/mcp.json')).servers.sample, undefined);
  assert.equal(synchronize({ root, check: true, localIgnores: false, output() {} }).exitCode, 0);
  assert.throws(() => synchronize({
    root, check: true, localIgnores: false,
    output(message) {
      if (message.includes('desatualizadas')) put(root, mcpManifestPath, catalog({}));
    },
  }), /Arquivo mudou apos planejar.*servers\.json/);
});

test('MCP planner never adopts an equivalent entry, and releases edited entries', () => {
  const files = new Map([[mcpManifestPath, Buffer.from(catalog({ sample: fixtureServer }))]]);
  const plan = () => planMcpSync({ clients: ['claude'], read: path => files.get(path) ?? null });
  const apply = result => {
    assert.deepEqual([...result.conflicts], []);
    for (const [path, bytes] of result.writes) files.set(path, bytes);
  };
  files.set('.mcp.json', Buffer.from(JSON.stringify({ mcpServers: { sample: fixtureServer } })));
  assert.equal(plan().writes.size, 0);
  assert.equal(files.has(mcpStatePath), false);
  files.delete('.mcp.json');
  apply(plan());
  assert.equal(files.has(mcpStatePath), true);
  files.set('.mcp.json', Buffer.from(JSON.stringify({ mcpServers: { sample: { ...fixtureServer, url: 'http://127.0.0.1:27790/mcp' } } })));
  const contested = plan();
  assert.deepEqual([...contested.conflicts], ['.mcp.json']);
  assert.equal(contested.writes.has('.mcp.json'), false);
  files.set(mcpManifestPath, Buffer.from(catalog({})));
  const removed = plan();
  assert.equal(removed.writes.has('.mcp.json'), false);
  assert.ok(removed.issues.some(item => item.code === 'mcp-entry-edited'));
  apply(removed);
  assert.equal(plan().writes.size, 0);
});

test('Claude-only sync preserves restrictive Copilot entries shadowed by the shared root file', () => {
  const read = new Map([
    [mcpManifestPath, Buffer.from(catalog({ sample: fixtureServer }))],
    ['.github/mcp.json', Buffer.from(JSON.stringify({ mcpServers: {
      sample: { ...fixtureServer, tools: ['read'] },
      unrelated: { ...fixtureServer, tools: ['*'] },
    } }))],
  ]);
  const result = planMcpSync({ clients: ['claude'], read: path => read.get(path) ?? null });
  assert.deepEqual([...result.conflicts], ['.github/mcp.json']);
  assert.deepEqual(result.issues.map(issue => issue.id), ['sample', 'unrelated']);
  assert.equal(result.writes.has('.mcp.json'), false);
});

test('adding Claude reconciles an earlier Copilot projection after an MCP URL change', () => {
  const files = new Map([[mcpManifestPath, Buffer.from(catalog({ sample: fixtureServer }))]]);
  const plan = clients => planMcpSync({ clients, read: path => files.get(path) ?? null });
  const apply = result => {
    assert.deepEqual([...result.conflicts], []);
    for (const [path, content] of result.writes) files.set(path, content);
  };
  apply(plan(['copilot']));
  const changed = { ...fixtureServer, url: 'http://127.0.0.1:27789/mcp' };
  files.set(mcpManifestPath, Buffer.from(catalog({ sample: changed })));
  apply(plan(['claude', 'copilot']));
  assert.equal(JSON.parse(files.get('.mcp.json')).mcpServers.sample.url, changed.url);
  assert.equal(JSON.parse(files.get('.github/mcp.json')).mcpServers.sample, undefined);
  assert.equal(JSON.parse(files.get('.vscode/mcp.json')).servers.sample.url, changed.url);
  assert.equal(plan(['claude', 'copilot']).writes.size, 0);
  assert.equal(plan(['copilot']).writes.size, 0);
});

test('Copilot requires compatible scope when an existing or planned root hides the CLI file', () => {
  const files = new Map([[mcpManifestPath, Buffer.from(catalog({
    sample: fixtureServer, privateCli: { ...fixtureServer, clients: ['copilot'] },
  }))]]);
  const plan = clients => planMcpSync({ clients, read: path => files.get(path) ?? null });
  for (const clients of [['claude', 'copilot'], ['copilot']]) {
    const result = plan(clients);
    assert.deepEqual([...result.conflicts], ['.mcp.json']);
    assert.ok(result.issues.some(issue => ['mcp-entry-shadowed', 'mcp-scope-shared'].includes(issue.code) && issue.id === 'privateCli'));
    assert.equal(result.writes.has('.github/mcp.json'), false);
    files.set('.mcp.json', Buffer.from('{"mcpServers":{}}'));
  }
});

test('Claude-only entries stay out of a shared root when the project also selects Copilot', () => {
  const server = { ...fixtureServer, clients: ['claude'] };
  const result = planMcpSync({
    clients: ['claude', 'copilot'],
    read: path => path === mcpManifestPath ? Buffer.from(catalog({ sample: server })) : null,
  });
  assert.deepEqual([...result.conflicts], ['.mcp.json']);
  assert.equal(result.writes.has('.mcp.json'), false);
  assert.ok(result.issues.some(issue => issue.code === 'mcp-scope-shared' && issue.id === 'sample' && issue.client === 'copilot'));
});

test('Copilot can add an entry to a shared root when all its readers are in scope', () => {
  const files = new Map([
    [mcpManifestPath, Buffer.from(catalog({ sample: { ...fixtureServer, clients: ['claude', 'copilot', 'minimax'] } }))],
    ['.mcp.json', Buffer.from('{"mcpServers":{}}')],
  ]);
  const result = planMcpSync({ clients: ['copilot'], read: path => files.get(path) ?? null });
  assert.deepEqual([...result.conflicts], []);
  assert.equal(JSON.parse(result.writes.get('.mcp.json')).mcpServers.sample.url, fixtureServer.url);
  assert.equal(result.writes.has('.github/mcp.json'), false);
});

test('Copilot accepts an existing bare stdio configuration without taking ownership', () => {
  const server = { type: 'stdio', command: 'node', args: ['test-server.mjs'] };
  const read = new Map([
    [mcpManifestPath, Buffer.from(catalog({ sample: server }))],
    ['.github/mcp.json', Buffer.from(JSON.stringify({ sample: { ...server, type: 'local' } }))],
  ]);
  const result = planMcpSync({ clients: ['copilot'], read: path => read.get(path) ?? null });
  assert.deepEqual([...result.conflicts], []);
  assert.equal(result.writes.has('.github/mcp.json'), false);
  assert.equal(result.writes.has('.vscode/mcp.json'), true);
});

test('Copilot reports malformed JSON in both native project configuration layers', () => {
  for (const path of ['.github/mcp.json', '.mcp.json']) {
    const files = new Map([
      [mcpManifestPath, Buffer.from(catalog({ sample: fixtureServer }))],
      [path, Buffer.from('{ // Copilot CLI rejects this comment.\n "mcpServers": {},\n}')],
    ]);
    const result = planMcpSync({ clients: ['copilot'], read: name => files.get(name) ?? null });
    assert.deepEqual([...result.conflicts], [path]);
    assert.ok(result.issues.some(issue => issue.code === 'mcp-config-invalid' && issue.path === path));
  }
});

test('OpenCode legacy server entries prevent projection of the same ID across project layers', () => {
  const files = new Map([
    [mcpManifestPath, Buffer.from(catalog({ sample: fixtureServer }))],
    ['opencode.json', Buffer.from(JSON.stringify({ mcp: { sample: { type: 'remote', url: fixtureServer.url, enabled: false } } }))],
    ['.opencode/opencode.jsonc', Buffer.from('{}')],
  ]);
  const result = planMcpSync({ clients: ['opencode'], read: path => files.get(path) ?? null });
  assert.deepEqual([...result.conflicts], ['opencode.json']);
  assert.equal(result.writes.size, 0);
});

test('a native Copilot tool filter remains usable without an unrestricted editor projection', () => {
  const files = new Map([[mcpManifestPath, Buffer.from(catalog({ sample: { ...fixtureServer, tools: ['read'] } }))]]);
  const plan = () => planMcpSync({ clients: ['copilot'], read: path => files.get(path) ?? null });
  const result = plan();
  assert.deepEqual([...result.conflicts], []);
  assert.deepEqual(JSON.parse(result.writes.get('.github/mcp.json')).mcpServers.sample.tools, ['read']);
  assert.equal(result.writes.has('.vscode/mcp.json'), false);
  assert.ok(result.issues.some(item => item.code === 'mcp-server-unsupported' && item.path === '.vscode/mcp.json'));
  files.set('.vscode/mcp.json', Buffer.from(JSON.stringify({ servers: { sample: fixtureServer } })));
  assert.deepEqual([...plan().conflicts], ['.vscode/mcp.json']);
});

test('canonical MCP validation keeps recognizable literal credentials out of projected files', () => {
  const forbidden = [
    { type: 'http', url: 'https://example.invalid/mcp?token=fixture-not-a-secret' },
    { type: 'stdio', command: 'node', env: { MCP_API_KEY: 'fixture-not-a-secret' } },
  ];
  for (const server of forbidden) {
    const read = path => path === mcpManifestPath ? Buffer.from(catalog({ sample: server })) : null;
    assert.throws(() => planMcpSync({ clients: ['codex'], read }), error =>
      error.code === 'E_MCP_CONFIG' && !error.message.includes('fixture-not-a-secret'));
  }
});

test('apply rejects a stale MCP declaration before changing the native files', t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'agentdevkit-mcp-input-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.equal(spawnSync('git', ['init', '-q', root]).status, 0);
  put(root, '.gitignore', read(kit, '.gitignore'));
  put(root, mcpManifestPath, catalog({ sample: fixtureServer }));
  const plan = planInstallation({ target: root, clients: ['codex'] });
  assert.equal(plan.canApply, true);
  assert.ok(plan.changes.some(change => change.path === '.codex/config.toml'));
  put(root, mcpManifestPath, catalog({}));
  assert.throws(() => applyPlan(plan), { code: 'E_CHANGED' });
  assert.equal(existsSync(join(root, '.codex/config.toml')), false);
  assert.equal(read(root, mcpManifestPath), catalog({}));
});
