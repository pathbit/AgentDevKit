import test from 'node:test';
import assert from 'node:assert/strict';
// The parser is distributed with the kit; it is not an independent check.
import toml from '../.pbai4devs/scripts/lib/smol-toml.cjs';
import { stripTomlContent } from '../.pbai4devs/scripts/lib/managed-toml.mjs';
import { mergeTomlContent } from './fixtures/legacy-toml-writer.mjs';

const body = '@{.pbai4devs/commands/demo/COMMAND.md}';
const formats = [
  ['basic', 'prompt = "human"\n', '"'],
  ['literal', "prompt = 'human'\n", "'"],
  ['basic multiline', 'prompt = """human"""\n', '"""'],
  ['literal multiline', "prompt = '''human'''\n", "'''"],
];

for (const [name, source, delimiter] of formats) {
  test(`keeps a later edit: ${name}`, () => {
    const first = mergeTomlContent(source, body);
    const generatedDelimiter = name === 'literal' ? "'''" : delimiter;
    const closing = first.text.lastIndexOf(generatedDelimiter);
    const edited = `${first.text.slice(0, closing)}added${first.text.slice(closing)}`;
    const updated = mergeTomlContent(edited, `${body}\nnew guidance`, { expectedHash: first.sha256 });
    const prompt = toml.parse(updated.text).prompt;
    assert.ok(prompt.indexOf('added') > prompt.indexOf('<!-- END AGENTDEVKIT -->'));
    const originalClosing = source.lastIndexOf(delimiter);
    const expected = `${source.slice(0, originalClosing)}added${source.slice(originalClosing)}`;
    assert.equal(stripTomlContent(updated.text, updated.sha256), expected);
  });
}

test('a prompt created and then edited stays when the block is removed', () => {
  const first = mergeTomlContent('# human\n', body);
  const closing = first.text.lastIndexOf('"');
  const edited = `${first.text.slice(0, closing)}human content${first.text.slice(closing)}`;
  const expected = '# human\nprompt = "human content"\n';
  assert.equal(stripTomlContent(edited, first.sha256), expected);
  const updated = mergeTomlContent(edited, `${body}\nnew guidance`, { expectedHash: first.sha256 });
  assert.equal(stripTomlContent(updated.text, updated.sha256), expected);
});
