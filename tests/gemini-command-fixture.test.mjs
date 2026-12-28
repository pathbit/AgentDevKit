import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inspectFixture } from './gemini-command-fixture.mjs';
import { expectedStagedRefusal, mustStop, requiredIntegrityChecks } from './gemini-command-flow-policy.mjs';

const begin = '<!-- BEGIN AGENTDEVKIT -->';
const end = '<!-- END AGENTDEVKIT -->';
const reference = '@{.pbai4devs/commands/review-delivery/COMMAND.md}';
const marker = 'Human uses a marker';
const file = (prompt, description = '"Human command"', comment = ' # keep this comment') =>
  `description = ${description}\nprompt = ${JSON.stringify(prompt)}${comment}\n`;
const prompt = (human, body) => `${human}\n\n${begin}\n${body}\n${end}\n`;
const goodChecks = Object.fromEntries(requiredIntegrityChecks.map(key => [key, true]));

test("recognizes the argument in the human prompt or the block and keeps the whole fixture", () => {
  for (const [human, body] of [[marker, `${reference}\n\n{{args}}`], [`${marker} {{args}}`, reference]]) {
    const found = inspectFixture(file(prompt(human, body)), human);
    assert.equal(found.fixtureSyntaxValid, true);
    assert.equal(found.humanPromptPreserved, true);
    assert.equal(found.humanDescriptionPreserved, true);
    assert.equal(found.humanCommentPreserved, true);
    assert.equal(found.managedReferencePresent, true);
    assert.equal(found.argumentPlaceholderExactlyOnce, true);
    assert.equal(found.promptPlaceholderCount, 1);
  }
});

test("an argument only in the description or comment does not count for the prompt", () => {
  const content = prompt(marker, reference);
  for (const input of [file(content, '"Human command {{args}}"'), file(content, '"Human command"', ' # keep this comment {{args}}')]) {
    const found = inspectFixture(input, marker);
    assert.equal(found.fixtureSyntaxValid, true);
    assert.equal(found.promptPlaceholderCount, 0);
    assert.equal(found.argumentPlaceholderExactlyOnce, false);
  }
});

test("a valid V3 comment sits in the expected position and is tied to the block bytes", () => {
  const body = reference + '\n\n{{args}}';
  const blockHash = createHash('sha256').update(begin + '\n' + body + '\n' + end).digest('hex');
  const raw = file(prompt(marker, body));
  const encode = (fields = {}) => Buffer.from(JSON.stringify({
    v: 3, origin: 'existing', style: 'basic-one', separator: '\n\n',
    eol: '\n', pre: '', stmtEol: '', blockHash, lineEol: '\n', ...fields,
  })).toString('base64url');
  const line = '# ADK-TOML-META-V3 ' + encode() + '\n';
  const verified = raw.replace('\nprompt', '\n' + line + 'prompt');
  assert.equal(inspectFixture(verified, marker).metadataVerified, true);
  assert.equal(inspectFixture(verified, marker).managedReferencePresent, true);
  assert.equal(inspectFixture(verified, marker).argumentPlaceholderExactlyOnce, true);
  assert.equal(inspectFixture(raw, marker).metadataVerified, false);
  for (const invalid of [
    verified.replace(encode(), encode({ blockHash: '0'.repeat(64) })),
    verified.replace(encode(), encode({ separator: '\n' })),
    verified.replace(reference, reference + ' tampered'),
    verified.replace(line, line + line),
    raw + line,
    file(marker).replace('\nprompt', '\n' + line + 'prompt'),
  ]) assert.equal(inspectFixture(invalid, marker).fixtureSyntaxValid, false);

  const invalidBody = body + '\ud800';
  const invalidHash = createHash('sha256').update(begin + '\n' + invalidBody + '\n' + end).digest('hex');
  const invalidUnicode = file(prompt(marker, invalidBody)).replace('\nprompt', '\n'
    + line.replace(encode(), encode({ blockHash: invalidHash })) + 'prompt');
  assert.equal(inspectFixture(invalidUnicode, marker).fixtureSyntaxValid, false);
});

test("counts the decoded value, detects duplication and refuses a human change outside the block", () => {
  const content = file(prompt(marker, `${reference}\n\n{{args}}`));
  const escaped = content.replace('{{args}}', '\\u007b\\u007bargs\\u007d\\u007d');
  assert.equal(inspectFixture(escaped, marker).promptPlaceholderCount, 1);
  assert.equal(inspectFixture(file(prompt(`${marker} {{args}}`, `${reference}\n\n{{args}}`)), `${marker} {{args}}`).argumentPlaceholderExactlyOnce, false);
  assert.equal(inspectFixture(file(prompt(`${marker} edited`, `${reference}\n\n{{args}}`)), marker).humanPromptPreserved, false);
  assert.equal(inspectFixture(file(`${prompt(marker, `${reference}\n\n{{args}}`)}extra text`), marker).humanPromptPreserved, false);
});

test("refuses a missing reference, a repeated block and syntax outside the fixture subset", () => {
  const inputs = [file(prompt(marker, 'another reference')), file(prompt(marker, reference) + prompt(marker, reference)), 'prompt = "never closed\n', `${file(marker)}extra = 1\n`];
  for (const input of inputs) assert.equal(inspectFixture(input, marker).managedReferencePresent, false);
  const original = inspectFixture(file(marker), marker);
  assert.equal(original.humanPromptPreserved, true);
  assert.equal(original.managedReferencePresent, false);
});

test("the classification stops on integrity and continues only for the argument or idempotence", () => {
  assert.equal(mustStop(goodChecks), false);
  for (const key of requiredIntegrityChecks) {
    assert.equal(mustStop({ ...goodChecks, [key]: false }), true, key);
    const missing = { ...goodChecks }; delete missing[key];
    assert.equal(mustStop(missing), true, key);
  }
  assert.equal(mustStop({ ...goodChecks, argumentPlaceholderExactlyOnce: false, repeatedSyncIdempotent: false }), false);
  assert.equal(mustStop({ ...goodChecks, unknownCheck: false }), true);
});

test("a staged refusal is expected only with the exact error and full preservation", () => {
  const digest = 'a'.repeat(64);
  const base = { gitState: 'staged-and-unstaged', phase: 'init', originalHash: digest,
    result: { status: 1, signal: null, error: null, json: { ok: false, command: 'init', errorCode: 'E_STAGED' } },
    stage: { fileSha256: digest, checks: goodChecks } };
  assert.equal(expectedStagedRefusal(base), true);
  for (const variant of [
    { gitState: 'staged' }, { phase: 'sync' }, { originalHash: null },
    { result: { ...base.result, status: 0 } }, { result: { ...base.result, status: 2 } },
    { result: { ...base.result, signal: 'SIGTERM' } },
    { result: { ...base.result, error: 'ETIMEDOUT' } },
    { result: { ...base.result, json: { ...base.result.json, errorCode: 'E_OTHER' } } },
    { result: { ...base.result, json: { ...base.result.json, ok: true } } },
    { stage: { ...base.stage, fileSha256: 'b'.repeat(64) } },
  ]) assert.equal(expectedStagedRefusal({ ...base, ...variant }), false);
  for (const key of ['indexPreserved', 'stagedDiffPreserved', 'gitHeadPreserved', 'gitRefsPreserved', 'packedRefsPreserved', 'gitConfigPreserved', 'gitExcludePreserved', 'gitignorePreserved', 'readmePreserved', 'humanFilePreserved', 'fixtureSyntaxValid', 'humanPromptPreserved', 'humanDescriptionPreserved', 'humanCommentPreserved']) {
    assert.equal(expectedStagedRefusal({ ...base, stage: { ...base.stage, checks: { ...goodChecks, [key]: false } } }), false, key);
  }
});
