// Fast checks for the fixture reader used by the optional lifecycle matrix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectFixture } from './gemini-toml-lifecycle-reader.mjs';
import { tomlManagedBlockDigest } from '../.pbai4devs/scripts/lib/managed-toml.mjs';
import { mergeTomlContent } from './fixtures/legacy-toml-writer.mjs';
import { mergeManagedContent } from '../.pbai4devs/scripts/lib/managed-content.mjs';

const reference = '@{.pbai4devs/commands/review-delivery/COMMAND.md}';
const humanPrompt = 'human text';
for (const [name, assignment] of [
  ['basic', '"human text"'],
  ['literal', "'human text'"],
  ['basic multiline', '"""human text"""'],
  ['literal multiline', "'''human text'''"],
]) for (const eol of ['\n', '\r\n']) for (const bom of ['', '\ufeff']) {
  test(`${name}/${eol === '\n' ? 'LF' : 'CRLF'}/${bom ? 'BOM' : 'no BOM'}`, () => {
    const prefix = `${bom}description = "human"${eol}`;
    const suffix = ` # note${eol}[config]${eol}value = 1${eol}`;
    const original = `${prefix}prompt = ${assignment.replaceAll('\n', eol)}${suffix}`;
    const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
    assert.deepEqual(inspectFixture(generated.text, { original, prefix, suffix, expectedHash: generated.sha256, humanPrompt, reference }), { margins: true, provenanceValid: true, promptValid: true, humanPrompt: true, references: 1, args: 1 });
  });
}

test("invalid, missing, repeated or wrong-digest metadata is refused", () => {
  const original = 'prompt = "human text"\n';
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  const options = { original, prefix: '', suffix: '\n', expectedHash: generated.sha256, humanPrompt, reference };
  const marker = generated.text.match(/^# ADK-TOML-META-V3 .*\n/m)[0];
  for (const text of [generated.text.replace(marker, ''), generated.text.replace(marker, marker.replace('V3 ', 'V3 %')), marker + generated.text]) {
    assert.equal(inspectFixture(text, options).provenanceValid, false);
    assert.equal(inspectFixture(text, options).margins, false);
  }
  for (const expectedHash of [undefined, '0'.repeat(64)]) {
    assert.equal(inspectFixture(generated.text, { ...options, expectedHash }).provenanceValid, false);
  }
});

test("Extra human content before or after the prompt is not ignored", () => {
  const original = 'description = "human"\nprompt = "human text"\n';
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  const options = { original, prefix: 'description = "human"\n', suffix: '\n', expectedHash: generated.sha256, humanPrompt, reference };
  for (const text of [`# extra line\n${generated.text}`, `${generated.text}# extra line\n`, generated.text.replace('description = "human"', 'description = "changed"'), generated.text.replace('human text', 'changed text'), generated.text.replace('human text', 'human text extra'), generated.text.replace('human text', 'human\\u0020text')]) {
    const result = inspectFixture(text, options);
    assert.equal(result.margins, false);
  }
});

test("missing, invalid or different value is detected", () => {
  const options = { original: '', prefix: '', suffix: '', expectedHash: undefined, humanPrompt, reference };
  for (const text of ['description = "no prompt"\n', 'prompt = 3\n', 'prompt = "never closed\n']) assert.equal(inspectFixture(text, options).promptValid, false);
  const result = inspectFixture(`prompt = "other ${reference} ${reference}"\n`, options);
  assert.equal(result.humanPrompt, false);
  assert.equal(result.references, 2);
  assert.equal(result.args, 0);
  assert.equal(result.provenanceValid, false);
});

test("the V3 marker on the first line after a BOM is recognized", () => {
  const prefix = '\ufeff', suffix = '\r\n';
  const original = `${prefix}prompt = "human text"${suffix}`;
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  const observed = inspectFixture(generated.text, { original, prefix, suffix, expectedHash: generated.sha256, humanPrompt, reference });
  assert.equal(observed.provenanceValid, true);
  assert.equal(observed.margins, true);
});

test("a V3 line inside a human string does not prove legacy block provenance", () => {
  const prefix = 'description = """\n# ADK-TOML-META-V3 abc\n"""\n';
  const legacy = mergeManagedContent(humanPrompt, `${reference}\n\n{{args}}`);
  const text = `${prefix}prompt = ${JSON.stringify(legacy.text)}\n`;
  const expectedHash = tomlManagedBlockDigest(text);
  const observed = inspectFixture(text, { original: `${prefix}prompt = "human text"\n`, prefix, suffix: '\n', expectedHash, humanPrompt, reference });
  assert.equal(observed.provenanceValid, false);
  assert.equal(observed.margins, false);
});

test("a similar line inside a string does not interfere with the real V3 comment", () => {
  const prefix = 'description = """\n# ADK-TOML-META-V3 abc\n"""\n';
  const suffix = '\n';
  const original = `${prefix}prompt = "human text"${suffix}`;
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  const observed = inspectFixture(generated.text, { original, prefix, suffix, expectedHash: generated.sha256, humanPrompt, reference });
  assert.equal(observed.provenanceValid, true);
  assert.equal(observed.margins, true);
});

test("an extra comment or assignment after the value is not ignored", () => {
  const prefix = '', suffix = '\n';
  const original = 'prompt = "human text"\n';
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  for (const extra of [' # extra', '\nother = 1']) {
    const edited = `${generated.text.slice(0, -1)}${extra}\n`;
    const observed = inspectFixture(edited, { original, prefix, suffix, expectedHash: generated.sha256, humanPrompt, reference });
    assert.equal(observed.margins, false);
  }
});

test("an unexpected delimiter change does not pass the byte comparison", () => {
  const original = 'prompt = "human text"\n';
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  const changed = generated.text.replace('prompt = "', 'prompt = """').replace(/"\n$/, '"""\n');
  const result = inspectFixture(changed, { original, prefix: '', suffix: '\n', expectedHash: generated.sha256, humanPrompt, reference });
  assert.equal(result.provenanceValid, true);
  assert.equal(result.margins, false);
});

test("extra text in the managed body does not pass even with a matching digest", () => {
  const original = 'prompt = "human text"\n';
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}\nextra content`);
  const result = inspectFixture(generated.text, { original, prefix: '', suffix: '\n', expectedHash: generated.sha256, humanPrompt, reference });
  assert.equal(result.provenanceValid, true);
  assert.equal(result.margins, false);
});

test("a missing or inconsistent original fixture does not validate the margins", () => {
  const original = 'prompt = "human text"\n';
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  for (const badOriginal of ['', 'wrong description', undefined]) {
    const result = inspectFixture(generated.text, { original: badOriginal, prefix: '', suffix: '\n', expectedHash: generated.sha256, humanPrompt, reference });
    assert.equal(result.margins, false);
  }
  const thrown = inspectFixture(generated.text, { original: undefined, prefix: '', suffix: '\n', expectedHash: generated.sha256, humanPrompt, reference });
  assert.equal(thrown.provenanceValid, false);
});

test('a prompt that was missing at first requires matching original bytes', () => {
  const prefix = '# human\n', suffix = '\n[config]\nvalue = 1\n';
  const original = `${prefix}[config]\nvalue = 1\n`;
  const generated = mergeTomlContent(original, `${reference}\n\n{{args}}`);
  const options = { original, prefix, suffix, expectedHash: generated.sha256, humanPrompt: null, reference };
  assert.equal(inspectFixture(generated.text, options).margins, true);
  assert.equal(inspectFixture(generated.text, { ...options, original: `${original}# extra\n` }).margins, false);
});
