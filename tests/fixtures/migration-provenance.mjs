import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// Some macOS hosts mark new files and directories at creation. Check the real
// fixture before the CLI runs. Only the exact system attribute qualifies.
export function protectedRemoval(root, paths) {
  if (process.platform !== 'darwin') return null;
  const name = 'com.apple.provenance';
  const attributes = () => paths.flatMap(path => {
    const file = join(root, path);
    const names = execFileSync('/usr/bin/xattr', ['-s', '--', file]);
    if (!names.length) return [];
    assert.ok(names.equals(Buffer.from(name + '\n')), 'unexpected fixture metadata');
    return [[path, digest(execFileSync('/usr/bin/xattr', ['-s', '-px', name, file]))]];
  });
  const expected = attributes();
  if (!expected.length) return null;

  // Include project files, local state and the Git index in the refusal check.
  const snapshot = () => readdirSync(root, { recursive: true }).sort().map(path => {
    const file = join(root, path), info = lstatSync(file);
    assert.ok(info.isFile() || info.isDirectory());
    return [path, info.mode, info.isFile() ? digest(readFileSync(file)) : null];
  });
  const before = snapshot();
  return (t, error) => {
    assert.equal(error.code, 'E_PROTECTED_METADATA');
    assert.equal(error.path, expected[0][0]);
    assert.deepEqual(attributes(), expected);
    assert.deepEqual(snapshot(), before);
    t.diagnostic('macOS protected the fixture. Verified refusal and unchanged file bytes, modes and provenance.');
  };
}

export function migrationProtection(root, paths) {
  const verify = protectedRemoval(root, paths);
  if (!verify) return null;
  return (t, status, body) => {
    assert.equal(status, 1);
    assert.equal(body.ok, false);
    verify(t, body.error);
  };
}
