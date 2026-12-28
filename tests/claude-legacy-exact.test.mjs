import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { canMigrateClaudeReference, isLegacyExact, legacyClaudeGitTarget } from '../.pbai4devs/scripts/lib/claude-legacy-exact.mjs';

const source = Buffer.from('---\ntrigger: always_on\ndescription: Synthetic example for projects.\n---\n\n# Synthetic rule\n\nSource body.\n');
// The pointer keeps the words that earlier versions wrote.
const body = '\n# Synthetic rule\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).\n';
const old = Buffer.from('---\ntrigger: always_on\ndescription: Synthetic example for projects.\n---\n' + body);
const current = Buffer.from('---\ndescription: "Synthetic example for projects."\n---\n' + body);

test("legacy reference requires bytes and subset YAML explicit", () => {
  assert(isLegacyExact(source, old, current, 'demo'));
  const text = source.toString('utf8');
  const variants = [
    text.replace('trigger: always_on', 'trigger: manual'),
    text.replace('description:', 'paths: ["src/**"]\ndescription:'),
    text.replace('trigger: always_on', 'trigger: always_on\ntrigger: always_on'),
    ...['null', 'true', 'yes', '- text', 'text # comment', '"broken', '&a text', '|\n  text', '!!str text'].map(value => text.replace(/^description: .*$/m, `description: ${value}`)),
    text.replaceAll('\n', '\r\n'), '\ufeff' + text,
  ];
  for (const v of variants) assert.equal(isLegacyExact(Buffer.from(v), old, current, 'demo'), false, v);
  for (const v of [old.toString().replace('Leia e siga', 'Leia'), old.toString().replace('/demo/', '/other/'), old.toString() + '\n']) assert.equal(isLegacyExact(source, Buffer.from(v), current, 'demo'), false);
  assert.equal(isLegacyExact(source, old, Buffer.concat([current, Buffer.from('\n')]), 'demo'), false);
  assert.equal(isLegacyExact(source, old, current, '../demo'), false);
  assert.equal(isLegacyExact(Buffer.concat([source, Buffer.from([0xff])]), old, current, 'demo'), false);
});

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const target = '.claude/rules/demo/RULE.md';

test("Claude update requires intact registration, canonical origin and even scope", () => {
  const replacement = Buffer.from('---\ndescription: "New description."\n---\n' + body);
  const prove = (prior, next = replacement, changes = {}) => canMigrateClaudeReference({
    target, current: prior, replacement: next, recordedHash: digest(prior), ...changes,
  });
  assert.equal(prove(current), true);
  assert.equal(prove(current, replacement, { recordedHash: undefined }), false);
  assert.equal(prove(current, replacement, { recordedHash: digest(old) }), false);
  assert.equal(prove(current, replacement, { blocked: true }), false);
  assert.equal(prove(old), false, 'The generic legacy form is not the fingerprint of a published version.');
  const scoped = Buffer.from('---\npaths: ["src/**/*.ts"]\n---\n' + body);
  const scopedReplacement = Buffer.from(scoped.toString().replace('# Synthetic rule', '# New title'));
  assert.equal(prove(scoped, scopedReplacement), true);
  assert.equal(prove(scoped), false);
  assert.equal(prove(scoped, Buffer.from(scopedReplacement.toString().replace('src/', 'test/'))), false);
  const original = current.toString();
  for (const bytes of [
    original + '\n', original + '\nHuman edit.\n',
    original.replace('description:', 'ambiguous: true\ndescription:'),
    original.replace('Synthetic example', '\\u0053ynthetic example'),
    original.replace('/demo/', '/other/'),
    original.replace('/demo/', '/d%65mo/'),
    original.replace('Leia e siga', 'Leia'), original.replaceAll('\n', '\r\n'),
  ]) {
    assert.notEqual(bytes, original);
    assert.equal(prove(Buffer.from(bytes)), false, bytes);
  }
});

test("Git removal requires published note and record simultaneously", () => {
  // Exact bytes of the pointer published by 0.0.21.
  const recorded = Buffer.from('---\ntrigger: model_decision\ndescription: Aplique ao preparar, integrar ou publicar alterações Git.\n---\n'
    + '\n# Regras Git\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/git/RULE.md).\n');
  const proof = { target: legacyClaudeGitTarget, current: recorded, replacement: null, recordedHash: digest(recorded) };
  assert.equal(canMigrateClaudeReference(proof), true);
  assert.equal(canMigrateClaudeReference({ ...proof, target }), false);
  assert.equal(canMigrateClaudeReference({ ...proof, recordedHash: undefined }), false);
  const edited = Buffer.from(recorded.toString().replace('Git.\n---', 'Git. Human edit.\n---'));
  assert.equal(canMigrateClaudeReference({ ...proof, current: edited, recordedHash: digest(edited) }), false);
});
