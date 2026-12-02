import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mcpDestinations, renderMcpServer } from '../.pbai4devs/scripts/lib/mcp-adapters.mjs';

const destination = id => mcpDestinations.find(item => item.id === id);
const render = (id, server) => renderMcpServer(destination(id), server);
const http = { type: 'http', url: 'https://example.test/mcp' };
const stdio = { type: 'stdio', command: 'node', args: ['tools/server.mjs'] };

test('renders HTTP and stdio in the native transport shape of each project file', () => {
  const cases = {
    claude: [http, stdio],
    codex: [{ url: http.url }, { command: stdio.command, args: stdio.args }],
    cursor: [{ url: http.url }, stdio],
    copilot: [{ ...http, tools: ['*'] }, { ...stdio, tools: ['*'] }],
    vscode: [http, stdio],
    opencode: [{ type: 'remote', url: http.url }, { type: 'local', command: ['node', 'tools/server.mjs'] }],
    antigravity: [{ serverUrl: http.url }, { command: stdio.command, args: stdio.args }],
    zcode: [{ url: http.url }, { command: stdio.command, args: stdio.args }],
    kimi: [{ url: http.url }, { command: stdio.command, args: stdio.args }],
    mimo: [{ type: 'remote', url: http.url }, { type: 'local', command: ['node', 'tools/server.mjs'] }],
  };
  assert.deepEqual(mcpDestinations.map(({ id }) => id).sort(), Object.keys(cases).sort());
  for (const [id, [remote, local]] of Object.entries(cases)) {
    assert.deepEqual(render(id, http), remote, id);
    assert.deepEqual(render(id, stdio), local, id);
  }
});

test('preserves the scope, map shape and local loading rules of client destinations', () => {
  assert.deepEqual(destination('claude').clients, ['claude', 'minimax']);
  assert.deepEqual(destination('codex').key, ['mcp_servers']);
  assert.deepEqual(destination('vscode').key, ['servers']);
  assert.deepEqual(destination('opencode').key, ['mcp', 'servers']);
  assert.deepEqual(destination('opencode').alternatives, ['opencode.jsonc', '.opencode/opencode.json', '.opencode/opencode.jsonc']);
  assert.deepEqual(destination('mimo').key, ['mcp']);
  assert.equal(destination('copilot').format, 'json');
  assert.deepEqual(destination('copilot').precedence, [{ path: '.mcp.json', format: 'json', key: ['mcpServers'], allowBare: true }]);
  assert.deepEqual(destination('zcode').shadowed, [{ path: '.agents/mcp.json', key: ['mcpServers'] }]);
  assert.equal(mcpDestinations.some(({ clients }) => clients.includes('deepseek')), false);
});

test('translates variable references for clients that can consume them without resolving values', () => {
  const env = { MCP_TOKEN: '${MCP_TOKEN}', MODE: 'read-only' };
  const local = { ...stdio, env };
  const remote = {
    ...http,
    headers: { Authorization: 'Bearer ${MCP_TOKEN}', 'X-Client': 'project', 'X-Api-Key': '${MCP_KEY}' },
  };
  assert.deepEqual(render('codex', local), { command: stdio.command, args: stdio.args, env_vars: ['MCP_TOKEN'], env: { MODE: 'read-only' } });
  assert.deepEqual(render('codex', remote), {
    url: remote.url, bearer_token_env_var: 'MCP_TOKEN',
    env_http_headers: { 'X-Api-Key': 'MCP_KEY' }, http_headers: { 'X-Client': 'project' },
  });
  assert.deepEqual(render('claude', remote), remote);
  assert.deepEqual(render('cursor', local).env, { MCP_TOKEN: '${env:MCP_TOKEN}', MODE: 'read-only' });
  assert.equal(render('vscode', remote).headers.Authorization, 'Bearer ${env:MCP_TOKEN}');
  assert.equal(render('opencode', remote).headers.Authorization, 'Bearer {env:MCP_TOKEN}');
  assert.equal(render('mimo', local).environment.MCP_TOKEN, '{env:MCP_TOKEN}');
  assert.equal(render('kimi', { ...http, headers: { Authorization: 'Bearer ${MCP_TOKEN}' } }).bearerTokenEnvVar, 'MCP_TOKEN');
  assert.throws(() => render('codex', { ...stdio, env: { SOME_VAR: '${MCP_TOKEN}' } }), { code: 'E_MCP_UNSUPPORTED' });
  assert.throws(() => render('antigravity', remote), { code: 'E_MCP_UNSUPPORTED' });
  assert.throws(() => render('vscode', { ...stdio, args: ['${MCP_TOKEN:-sentinel}'] }), error =>
    error.code === 'E_MCP_UNSUPPORTED' && !error.message.includes('sentinel'));
});

test('adds allowlists only where they can be enforced', () => {
  const remote = { ...http, tools: ['search'] };
  assert.deepEqual(render('copilot', remote).tools, ['search']);
  assert.deepEqual(render('codex', remote).enabled_tools, ['search']);
  assert.deepEqual(render('kimi', remote).enabledTools, ['search']);
  assert.deepEqual(render('antigravity', remote).enabledTools, ['search']);
  assert.throws(() => render('vscode', remote), { code: 'E_MCP_UNSUPPORTED' });
  assert.throws(() => render('claude', remote), { code: 'E_MCP_UNSUPPORTED' });
  assert.deepEqual(render('claude', { ...http, tools: ['*'] }), http);
});
