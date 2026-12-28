import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { diagnosePreservedDerivedToml } from '../src/install.mjs';

const target = '.gemini/commands/team-check.toml';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test("diagnosis tells apart a read failure, absence and divergence without inferring ownership", () => {
  const recorded = { [target]: sha(Buffer.from('old record')) }, preserved = new Map([[target, { reason: 'existing-file' }]]);
  const inspect = read => diagnosePreservedDerivedToml(recorded, preserved, {}, read);
  assert.deepEqual(inspect(() => { throw Object.assign(new Error('private data'), { code: 'EACCES' }); }), [{ code: 'derived-file-unverified', path: target }]);
  assert.deepEqual(inspect(() => null), [{ code: 'derived-file-missing', path: target }]);
  assert.deepEqual(inspect(() => undefined), [{ code: 'derived-file-unverified', path: target }]);
  assert.deepEqual(inspect(() => Buffer.from('human content')), [{ code: 'derived-file-diverged', path: target }]);
  assert.deepEqual(inspect(() => Buffer.from('old record')), []);
  assert.deepEqual(diagnosePreservedDerivedToml(recorded, new Map(), {}, () => { throw Error('should not read'); }), []);
});
