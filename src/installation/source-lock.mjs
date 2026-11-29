import { packageInfo } from '../config.mjs';
import { fail, hash, read, resourceAllowed } from './filesystem.mjs';

export const sourceLockPath = '.pbai4devs/source-lock.json';

export function isHubSource(path) {
  const prefix = '.pbai4devs/';
  return path.startsWith(prefix) && !/[\\:\x00-\x1f\x7f]/.test(path)
    && path.split('/').every(part => part && part !== '.' && part !== '..')
    && resourceAllowed(path.slice(prefix.length)) && path !== '.pbai4devs/.gitignore';
}

export function parseSourceLock(bytes) {
  if (bytes === null) return null;
  const invalid = () => fail('E_SOURCE_LOCK', 'Invalid AgentDevKit source lock.');
  let lock;
  try { lock = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)); } catch { invalid(); }
  if (lock?.schemaVersion !== 1 || typeof lock.version !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][0-9a-z.+-]+)?$/i.test(lock.version)
    || !lock.files || typeof lock.files !== 'object' || Array.isArray(lock.files)
    || Object.entries(lock.files).some(([path, digest]) => !isHubSource(path) || typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest))) invalid();
  return lock;
}

export function mergeSourceOwnership(target, localFiles, lockedFiles) {
  const files = { ...localFiles, ...lockedFiles };
  for (const [path, digest] of Object.entries(lockedFiles)) {
    const recorded = localFiles?.[path];
    if (!recorded || recorded === digest) continue;
    const bytes = read(target, path);
    if (bytes && hash(bytes) === recorded) files[path] = recorded;
  }
  return files;
}

export function updatedSourceLock(oldLock, desired, bundled, preservedHub) {
  const files = {};
  for (const relative of bundled) {
    const path = `.pbai4devs/${relative}`, content = desired.get(path);
    if (!isHubSource(path) || !content || preservedHub.has(path)) continue;
    files[path] = hash(content);
  }
  if (!oldLock && !Object.keys(files).length) return null;
  const next = { schemaVersion: 1, version: packageInfo.version, files };
  if (oldLock && oldLock.version === next.version && Object.keys(oldLock.files).length === Object.keys(files).length
    && Object.entries(files).every(([path, digest]) => oldLock.files[path] === digest)) return null;
  return Buffer.from(`${JSON.stringify(next, null, 2)}\n`);
}
