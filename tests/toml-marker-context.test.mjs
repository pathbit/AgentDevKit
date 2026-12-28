import test from 'node:test';
import assert from 'node:assert/strict';
import { stripTomlContent } from '../.pbai4devs/scripts/lib/managed-toml.mjs';
import { mergeTomlContent } from './fixtures/legacy-toml-writer.mjs';

const body = '@{.pbai4devs/commands/demo/COMMAND.md}';

test("a marker inside a multiline TOML string is neither a comment nor metadata", () => {
  const source = 'description = """\n# ADK-TOML-META-V3 example\n"""\nprompt = "human"\n';
  const result = mergeTomlContent(source, body);
  assert.equal(stripTomlContent(result.text, result.sha256), source);
});

test("orphaned, duplicated, and malformed markers are refused", () => {
  const source = 'prompt = "human"\n';
  const generated = mergeTomlContent(source, body);
  const orphan = `# ADK-TOML-META-V3 invalid\n${source}`;
  const malformed = generated.text.replace('# ADK-TOML-META-V3 ', '# ADK-TOML-META-V3 %');
  const duplicated = `# ADK-TOML-META-V3 abc\n${generated.text}`;
  assert.throws(() => mergeTomlContent(orphan, body), { code: 'E_MANAGED_BLOCK' });
  for (const text of [malformed, duplicated]) {
    assert.throws(() => mergeTomlContent(text, body, { expectedHash: generated.sha256 }), { code: 'E_MANAGED_BLOCK' });
    assert.throws(() => stripTomlContent(text, generated.sha256), { code: 'E_MANAGED_BLOCK' });
  }
});
