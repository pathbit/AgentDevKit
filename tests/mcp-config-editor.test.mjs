import test from 'node:test';
import assert from 'node:assert/strict';
import { openMcpConfig, parseUniqueJson } from '../.pbai4devs/scripts/lib/mcp-config-editor.mjs';

const entry = { command: 'node', args: ['server.mjs'], env: { TOKEN: 'SERVER_TOKEN' } };
const remote = { url: 'http://127.0.0.1:4321/mcp' };
const error = { code: 'E_MCP_CONFIG' };
const changes = (name, value) => new Map([[name, value]]);

test('classifies duplicate JSON keys by their decoded name and keeps safe object keys', () => {
  assert.throws(() => parseUniqueJson('{"mcpServers":{},"mcp\u0053ervers":{}}'), error);
  assert.throws(() => parseUniqueJson('{"nested":[{"id":1,"id":2}]}'), error);
  assert.throws(() => parseUniqueJson('{"invalid":1,}'), error);
  assert.deepEqual(parseUniqueJson('\uFEFF{"__proto__":{"safe":true}}'), { ['__proto__']: { safe: true } });
});

test('adds and removes only the named JSON property with exact BOM, CRLF and unrelated bytes', () => {
  const original = '\uFEFF{\r\n\t"preferences": { "space":true },\r\n\t"mcpServers": {\r\n\t\t"other": {"command":"other"}\r\n\t}\r\n}\r\n';
  const edit = openMcpConfig(original, 'json', ['mcpServers']);
  const added = edit.update(changes('project', entry));
  const loaded = openMcpConfig(added, 'json', ['mcpServers']);
  assert.deepEqual(loaded.entries.get('project'), entry);
  assert.equal(loaded.entryText('other'), edit.entryText('other'));
  assert.equal(loaded.update(changes('project', entry)), added);
  assert.equal(loaded.update(changes('project', null)), original);
  assert.match(added, /^\uFEFF/);
  assert.equal(added.replaceAll('\r\n', '').includes('\n'), false);
  assert.equal(openMcpConfig(null, 'json', ['mcpServers']).update(new Map()), '');
});

test('creates missing nested JSON namespace without reformatting an existing sibling', () => {
  const original = '{ "mcp": {"setting": "keep  this"}, "logging":true }';
  const updated = openMcpConfig(original, 'json', ['mcp', 'servers']).update(changes('project', entry));
  const value = parseUniqueJson(updated);
  assert.deepEqual(value, { mcp: { setting: 'keep  this', servers: { project: entry } }, logging: true });
  assert.match(updated, /"setting": "keep  this"/);
  assert.throws(() => openMcpConfig('{"mcp":{"servers":false}}', 'json', ['mcp', 'servers']), error);
});

test('keeps JSONC trailing commas and comments attached to other entries', () => {
  const original = [
    '{',
    '  "mcp": {',
    '    // Servers for this project',
    '    "servers": {',
    '      // Kept on the original lines',
    '      "ownedByUser": { "command": "test", }, // Native entry',
    '    },',
    '  },',
    '}',
    '',
  ].join('\n');
  const config = openMcpConfig(original, 'jsonc', ['mcp', 'servers']);
  const updated = config.update(changes('project', entry));
  const edited = openMcpConfig(updated, 'jsonc', ['mcp', 'servers']);
  assert.deepEqual(edited.entries.get('project'), entry);
  assert.equal(edited.entryText('ownedByUser'), config.entryText('ownedByUser'));
  assert.equal(edited.update(changes('project', null)), original);
  assert.throws(() => openMcpConfig('{"mcp": /* unclosed}', 'jsonc', ['mcp']), error);
  assert.throws(() => openMcpConfig('{"mcp":{"a":{},/*note*/"a":{}},}', 'jsonc', ['mcp']), error);
});

test('refuses JSONC replacement and removal when human comments touch the matched entry', () => {
  const original = openMcpConfig('{"mcp":{"project":{"url":"http://local"}}}', 'jsonc', ['mcp']);
  const commented = openMcpConfig('{"mcp":{"project":{/* private note */"url":"http://local"}}}', 'jsonc', ['mcp']);
  assert.notEqual(original.entryText('project'), commented.entryText('project'));
  assert.throws(() => commented.update(changes('project', remote)), error);
  const trailing = openMcpConfig('{"mcp":{"project":{"url":"http://local"} /* note */}}', 'jsonc', ['mcp']);
  assert.notEqual(original.entryText('project'), trailing.entryText('project'));
  assert.throws(() => trailing.update(changes('project', null)), error);
  const inserted = trailing.update(changes('other', remote));
  const next = openMcpConfig(inserted, 'jsonc', ['mcp']);
  assert.equal(next.entryText('project'), trailing.entryText('project'));
  assert.equal(next.entryText('other').includes('note'), false);
});

test('interprets documented bare MCP maps only when the client allows it', () => {
  const original = '{ "other": {"command":"user"}, /* legacy */ }';
  const config = openMcpConfig(original, 'jsonc', ['mcpServers'], { allowBare: true });
  assert.deepEqual(config.entries.get('other'), { command: 'user' });
  const edited = config.update(changes('project', { type: 'http', ...remote }));
  const loaded = openMcpConfig(edited, 'jsonc', ['mcpServers'], { allowBare: true });
  assert.equal(loaded.entries.size, 2);
  assert.equal(loaded.update(changes('project', null)), original);
  const initial = openMcpConfig('{}', 'jsonc', ['mcpServers'], { allowBare: true });
  assert.deepEqual(parseUniqueJson(initial.update(changes('project', remote))), { mcpServers: { project: remote } });
  assert.throws(() => openMcpConfig('{"other": {"command": "x"}, "settings": true}', 'jsonc', ['mcpServers'], { allowBare: true }), error);
  assert.equal(openMcpConfig(original, 'jsonc', ['mcpServers']).entries.size, 0);
});

test('updates named TOML sections without moving human sections or parsing headers inside strings', () => {
  const original = '\uFEFF' + [
    'title = """',
    '[mcp_servers.not_a_header]',
    '"""',
    'large = 9_007_199_254_740_993',
    '',
    '# Leave this file as found.',
    '[mcp_servers.user] # Retain the shared server.',
    'url = "http://localhost:9000/mcp#fragment"',
    '',
    '[after]',
    'options = [',
    '  "one", # Human comment',
    '  "two",',
    ']',
    '',
  ].join('\r\n');
  const edit = openMcpConfig(original, 'toml', ['mcp_servers']);
  assert.deepEqual([...edit.entries.keys()], ['user']);
  const added = edit.update(changes('team.project', entry));
  assert.ok(added.startsWith(original));
  assert.match(added, /\[mcp_servers\."team\.project"\.env\]/);
  const loaded = openMcpConfig(added, 'toml', ['mcp_servers']);
  assert.deepEqual(loaded.entries.get('team.project'), entry);
  assert.equal(loaded.entryText('user'), edit.entryText('user'));
  assert.equal(loaded.update(changes('team.project', null)), original);
  assert.equal(added.replaceAll('\r\n', '').includes('\n'), false);
  const changed = loaded.update(changes('team.project', remote));
  assert.ok(changed.startsWith(original));
  assert.deepEqual(openMcpConfig(changed, 'toml', ['mcp_servers']).entries.get('team.project'), remote);
});

test('edits a TOML inline map and preserves bytes of other entries and the outer comment', () => {
  const original = 'number = 1\nmcp = { servers = { old = { url = "http://local" } } } # Project settings\n';
  const edit = openMcpConfig(original, 'toml', ['mcp', 'servers']);
  const updated = edit.update(changes('added', entry));
  const loaded = openMcpConfig(updated, 'toml', ['mcp', 'servers']);
  assert.deepEqual(loaded.entries.get('added'), entry);
  assert.equal(loaded.entryText('old'), edit.entryText('old'));
  assert.equal(loaded.update(changes('added', null)), original);
  const replaced = loaded.update(changes('added', remote));
  assert.deepEqual(openMcpConfig(replaced, 'toml', ['mcp', 'servers']).entries.get('added'), remote);
  assert.ok(replaced.endsWith(' # Project settings\n'));
});

test('includes comments inside named TOML contributions in ownership evidence and refuses edits', () => {
  const original = openMcpConfig('[mcp_servers.project]\nurl = "http://local"\n', 'toml', ['mcp_servers']);
  const commented = openMcpConfig('[mcp_servers.project]\n# A local note\nurl = "http://local"\n', 'toml', ['mcp_servers']);
  assert.notEqual(original.entryText('project'), commented.entryText('project'));
  assert.match(commented.entryText('project'), /local note/);
  assert.throws(() => commented.update(changes('project', remote)), error);
  const trailing = openMcpConfig('[mcp_servers.project]\nurl = "http://local" # A local note\n', 'toml', ['mcp_servers']);
  assert.throws(() => trailing.update(changes('project', null)), error);
});

test('refuses unsafe TOML edits and invalid input without including contents in errors', () => {
  assert.throws(() => openMcpConfig('[mcp_servers]\nsecret = "VALUE"\nsecret = "OTHER"\n', 'toml', ['mcp_servers']), error);
  assert.throws(() => openMcpConfig('[mcp_servers\n', 'toml', ['mcp_servers']), error);
  assert.throws(() => openMcpConfig('mcp_servers = []', 'toml', ['mcp_servers']), error);
  const dotted = openMcpConfig('mcp_servers = { project.url = "http://local" }\n', 'toml', ['mcp_servers']);
  assert.deepEqual(dotted.entries.get('project'), { url: 'http://local' });
  assert.throws(() => dotted.update(changes('project', null)), error);
  const arrayTable = openMcpConfig('[[mcp_servers.project]]\nurl = "http://local"\n', 'toml', ['mcp_servers']);
  assert.throws(() => arrayTable.update(changes('project', null)), error);
});


test('retains standalone JSONC comments before a separating comma when removing a server', () => {
  const original = [
    '{ "mcp": {',
    '    "project": { "command": "example" }',
    '    // Comment before the separator',
    '    ,',
    '    "other": { "command": "stable" }',
    '} }',
  ].join('\n');
  const config = openMcpConfig(original, 'jsonc', ['mcp']);
  const updated = config.update(changes('project', null));
  assert.match(updated, /\/\/ Comment before the separator/);
  const next = openMcpConfig(updated, 'jsonc', ['mcp']);
  assert.deepEqual([...next.entries], [['other', { command: 'stable' }]]);
  assert.equal(next.entryText('other'), config.entryText('other'));
});
