import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import smol from '../.pbai4devs/scripts/lib/smol-toml.cjs';
import { extractTomlManagedBlock, stripTomlContent, tomlManagedBlockDigest } from '../.pbai4devs/scripts/lib/managed-toml.mjs';
import { mergeTomlContent } from './fixtures/legacy-toml-writer.mjs';

const body = '@{.pbai4devs/commands/review-delivery/COMMAND.md}';
// Parser shipped with the kit: valid semantics, without claiming independence.
const promptValue = text => smol.parse(text, { integersAsBigInt: true }).prompt;
const sha = value => createHash('sha256').update(value).digest('hex');
function withoutMetadata(text) {
  const matches = [...text.matchAll(/^# ADK-TOML-META-V3 ([A-Za-z0-9_-]+)(\r?\n)/gm)];
  assert.equal(matches.length, 1, 'there must be exactly one provenance comment');
  const match = matches[0], metadata = JSON.parse(Buffer.from(match[1], 'base64url').toString('utf8'));
  assert.equal(metadata.v, 3);
  assert.equal(metadata.lineEol, match[2]);
  const block = extractTomlManagedBlock(text);
  assert.ok(block);
  assert.equal(metadata.blockHash, sha(block));
  assert.equal(tomlManagedBlockDigest(text), sha(JSON.stringify(['agentdevkit-toml-composite-v1', block, match[0]])));
  return text.slice(0, match.index) + text.slice(match.index + match[0].length);
}

test('extends a basic string and keeps everything outside the prompt value', () => {
  const source = String.raw`# my command
description = "My rules"
prompt  = "Read \"this\" and C:\\tmp\n{{args}}" # keep
[settings]
model = "local"
`;
  const result = mergeTomlContent(source, body);
  assert.ok(withoutMetadata(result.text).startsWith('# my command\ndescription = "My rules"\nprompt  = '));
  assert.ok(result.text.endsWith(' # keep\n[settings]\nmodel = "local"\n'));
  assert.ok(promptValue(result.text).startsWith('Read "this" and C:\\tmp\n{{args}}'));
  assert.equal(extractTomlManagedBlock(result.text), result.block);
  assert.equal(tomlManagedBlockDigest(result.text), result.sha256);
  assert.equal(mergeTomlContent(result.text, body, { expectedHash: result.sha256 }).text, result.text);
  assert.equal(stripTomlContent(result.text, result.sha256), source);
});

test('supports all four string forms and a leading multiline newline', () => {
  const cases = [
    ['"line\\nnext"', 'line\nnext'],
    ["'C:\\my\\rules {{args}}'", 'C:\\my\\rules {{args}}'],
    ['"""\nFirst\n  second\n"""', 'First\n  second\n'],
    ["'''\nMy \\rules\nwith 'quotes'\n'''", "My \\rules\nwith 'quotes'\n"],
    ['""""quote""""', '"quote"'],
    ["''''quote''''", "'quote'"],
  ];
  for (const [encoded, expected] of cases) {
    const source = `prompt = ${encoded}\n`;
    const result = mergeTomlContent(source, body);
    withoutMetadata(result.text);
    assert.ok(promptValue(result.text).startsWith(expected), encoded);
    assert.equal(stripTomlContent(result.text, result.sha256), source, encoded);
  }
});

test('decodes Unicode scalar escapes and multiline continuations', () => {
  const source = 'prompt = """\\\n   Caf\\u00E9 \\\n    world \\U0001F600 \\b\\t\\f\\r\\"\\\\\n"""\n';
  const result = mergeTomlContent(source, body);
  assert.ok(promptValue(result.text).startsWith('Café world 😀 \b\t\f\r"\\\n'));
  withoutMetadata(result.text);
  assert.equal(mergeTomlContent(result.text, body, { expectedHash: result.sha256 }).changed, false);
  assert.equal(stripTomlContent(result.text, result.sha256), source);
});

test('keeps the BOM, CRLF, quoted keys and comments', () => {
  const prefix = '\ufeff# command\r\ndescription = \'My description\'\r\n"prompt" = ';
  const suffix = ' # my comment\r\n[config]\r\nmodel = "local"\r\n';
  const source = prefix + "'''\r\nMy line\r\nAnother line'''" + suffix;
  const result = mergeTomlContent(Buffer.from(source), body);
  assert.ok(withoutMetadata(result.text).startsWith(prefix));
  assert.ok(result.text.endsWith(suffix));
  assert.ok(promptValue(result.text).startsWith(promptValue(source)));
  assert.equal(tomlManagedBlockDigest(result.text), result.sha256);
  assert.equal(stripTomlContent(result.text, result.sha256), source);
});

test("inserts a missing prompt before tables without changing a table prompt", () => {
  const source = '# my command\ndescription = "Description"\n[config]\nprompt = "Another meaning"\n';
  const result = mergeTomlContent(source, body);
  assert.ok(withoutMetadata(result.text).startsWith('# my command\ndescription = "Description"\nprompt = '));
  assert.ok(result.text.endsWith('[config]\nprompt = "Another meaning"\n'));
  assert.equal(extractTomlManagedBlock(source), null);
  assert.equal(mergeTomlContent(result.text, body, { expectedHash: result.sha256 }).changed, false);
  assert.equal(stripTomlContent(result.text, result.sha256), source);
});

test('ignores the word prompt and headers inside other strings and arrays', () => {
  const source = 'description = """\nprompt = \'fake\'\n[not-a-table]\n"""\nnotes = ["x", { prompt = "inner" }, # comment\n "y"]\nprompt = \'My instruction\'\n';
  const result = mergeTomlContent(source, body);
  assert.ok(withoutMetadata(result.text).startsWith(source.slice(0, source.lastIndexOf('prompt ='))));
  assert.ok(promptValue(result.text).startsWith('My instruction'));
  assert.equal(stripTomlContent(result.text, result.sha256), source);
});

test('human edits before, after and inside the prompt are kept', () => {
  const first = mergeTomlContent('description = "Original"\nprompt = "Human"\n', body);
  const edited = first.text.replace('Original', 'Updated').replace('Human', 'Human revised') + '# final note\n';
  const result = mergeTomlContent(edited, body + '\nNew reference.', { expectedHash: first.sha256 });
  assert.ok(result.text.startsWith('description = "Updated"'));
  assert.ok(result.text.endsWith('# final note\n'));
  assert.ok(promptValue(result.text).startsWith('Human revised'));
  withoutMetadata(result.text);
  assert.equal(stripTomlContent(result.text, result.sha256), 'description = "Updated"\nprompt = "Human revised"\n# final note\n');
});

test('a tampered, incomplete or duplicated block is not replaced', () => {
  const first = mergeTomlContent('prompt = "My text"\n', body);
  for (const edited of [
    first.text.replace('review-delivery', 'my-edit'),
    first.text.replace('<!-- END AGENTDEVKIT -->', 'end'),
    'prompt = ' + JSON.stringify(promptValue(first.text) + '\n' + first.block) + '\n',
  ]) assert.throws(() => mergeTomlContent(edited, body, { expectedHash: first.sha256 }), { code: 'E_MANAGED_BLOCK' });
  assert.throws(() => stripTomlContent(first.text, '0'.repeat(64)), { code: 'E_MANAGED_BLOCK' });
});

test('refuses a duplicate prompt, conflicting tables and non-string values', () => {
  for (const source of [
    'prompt = "a"\n"prompt" = "b"\n',
    'prompt.child = "a"\n',
    '[prompt]\ntext = "a"\n',
    'prompt = "a"\n[prompt.child]\ntext = "b"\n',
    'prompt = ["a"]\n',
    'prompt = true\n',
    'prompt = "a" invalid = "b"\n',
    'prompt = "unterminated\n',
  ]) assert.throws(() => mergeTomlContent(source, body), { code: 'E_MANAGED_BLOCK' }, source);
});

test('refuses invalid Unicode and escapes, a lone CR and invalid bytes', () => {
  for (const value of [
    'prompt = "\\uD800"\n', 'prompt = "\\U00110000"\n', 'prompt = "\\uZZZZ"\n',
    'prompt = "\\x41"\n', 'prompt = "\\/"\n', 'prompt = "\\e"\n',
    'prompt = "abc\rdef"\n', 'prompt = "\x7f"\n', 'prompt = "\ud800"\n',
    'prompt = """abc\\  def"""\n',
  ]) assert.throws(() => mergeTomlContent(value, body), { code: 'E_MANAGED_BLOCK' }, value);
  assert.throws(() => mergeTomlContent(Buffer.from([0xff]), body), { code: 'E_MANAGED_BLOCK' });
});

test('keeps escaped control characters valid in the generated TOML', () => {
  const result = mergeTomlContent('prompt = "value\\u007F"\n', body);
  assert.ok(result.text.includes('\\u007F'));
  assert.ok(!result.text.includes('\x7f'));
  assert.ok(promptValue(result.text).startsWith('value\x7f'));
});
