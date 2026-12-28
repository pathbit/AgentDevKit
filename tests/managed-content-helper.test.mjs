import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractManagedBlock, managedBlockDigest, mergeManagedContent, resolveEntrypoint, stripManagedContent } from '../.pbai4devs/scripts/lib/managed-content.mjs';

const reference = 'Read and follow [source](.pbai4devs/INSTRUCTIONS.md).';

test('appending keeps the BOM, front matter, CRLF and human bytes', () => {
  const human = '\ufeff---\r\nname: my-agent\r\ntools: [Read]\r\n---\r\n\r\n# My agent\r\n\r\nMy rule without newline';
  const first = mergeManagedContent(Buffer.from(human), reference);
  assert.ok(first.text.startsWith(human));
  assert.ok(first.block.includes('\r\n'));
  assert.equal(first.text.replace(/\r\n/g, '').includes('\n'), false);
  assert.equal(mergeManagedContent(first.text, reference, { expectedHash: first.sha256 }).changed, false);
  const edited = first.text.replace('My rule', 'My new rule') + '\r\nLater human note.\r\n';
  const updated = mergeManagedContent(edited, reference + '\nAnother reference.', { expectedHash: first.sha256 });
  assert.equal(stripManagedContent(updated.text, updated.sha256), stripManagedContent(edited, first.sha256));
  assert.ok(updated.text.includes('My new rule'));
  assert.ok(updated.text.endsWith('Later human note.\r\n'));
  const draft = first.text + '\r\n```js\r\nHuman draft';
  assert.ok(mergeManagedContent(draft, reference + '\nUpdated.', { expectedHash: first.sha256 }).text.endsWith('```js\r\nHuman draft'));
});

test('a changed, duplicated or incomplete block is never overwritten', () => {
  const first = mergeManagedContent('# Project\n', reference);
  for (const value of [first.text.replace(reference, 'My change.'), first.text + first.block, first.text.replace('<!-- END AGENTDEVKIT -->', '')]) {
    assert.throws(() => mergeManagedContent(value, reference, { expectedHash: first.sha256 }), { code: 'E_MANAGED_BLOCK' });
  }
  assert.throws(() => stripManagedContent(first.text, '0'.repeat(64)), { code: 'E_MANAGED_BLOCK' });
  assert.throws(() => mergeManagedContent(first.text, 'Other content.'), { code: 'E_MANAGED_BLOCK' });
});

test("examples inside fences are not treated as kit content", () => {
  const human = '# Manual\n\n```md\n<!-- BEGIN AGENTDEVKIT -->\nHuman example.\n<!-- END AGENTDEVKIT -->\n```\n';
  assert.equal(extractManagedBlock(human), null);
  const result = mergeManagedContent(human, reference);
  assert.ok(result.text.startsWith(human));
  assert.equal(managedBlockDigest(result.text), result.sha256);
  assert.equal(extractManagedBlock(stripManagedContent(result.text, result.sha256)), null);
});

test('nothing is appended to incomplete Markdown or invalid bytes', () => {
  assert.throws(() => mergeManagedContent('# Manual\n```md\n', reference), { code: 'E_MANAGED_BLOCK' });
  assert.throws(() => mergeManagedContent(Buffer.from([0xff, 0xfe]), reference));
  assert.throws(() => mergeManagedContent(Buffer.from('binary\0data'), reference), { code: 'E_MANAGED_BLOCK' });
});

test('resolution reuses the existing letter case and refuses ambiguous names', t => {
  const root = mkdtempSync(join(tmpdir(), 'agentdevkit-managed-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'agents.md'), '# My instructions\n');
  assert.equal(resolveEntrypoint(root, 'AGENTS.md'), 'agents.md');
  assert.equal(resolveEntrypoint(root, 'CLAUDE.md'), 'CLAUDE.md');
  // Some platforms cannot represent case-only siblings; a directory can still be resolved without being read.
  mkdirSync(join(root, 'gemini.md'));
  assert.equal(resolveEntrypoint(root, 'GEMINI.md'), 'gemini.md');
  assert.throws(() => resolveEntrypoint(root, 'OTHER.md'), { code: 'E_MANAGED_BLOCK' });
});

test('removal restores the bytes that existed before the block', () => {
  for (const human of ['# Project\n', '# Project\r\n\r\nTeam rule.\r\n', 'CRLF line\r\nLF line\n', '']) {
    const merged = mergeManagedContent(Buffer.from(human), reference);
    assert.equal(stripManagedContent(merged.text, merged.sha256), human, JSON.stringify(human));
  }
  // Text written after the block keeps the blank line; only the lines of the block leave.
  const merged = mergeManagedContent('# Project\n', reference);
  assert.equal(stripManagedContent(`${merged.text}Human note.\n`, merged.sha256), '# Project\n\nHuman note.\n');
  assert.equal(stripManagedContent(`# Project\n${merged.block}`, merged.sha256), '# Project\n');
  // These two endings produce the same merged text as '# Project\n', so removal returns that form.
  for (const human of ['# Project', '# Project\n\n']) {
    const result = mergeManagedContent(human, reference);
    assert.equal(result.text, merged.text);
    assert.equal(stripManagedContent(result.text, result.sha256), '# Project\n');
  }
});
