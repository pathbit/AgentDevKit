// Client files that an earlier hub generated under names this version no longer uses.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { createPrivateSyncStage, synchronizePrivateStage } from '../../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { assertCatalogReference } from '../../.pbai4devs/scripts/lib/catalog.mjs';
import { isEarlierHub } from '../../.pbai4devs/scripts/lib/adapter-manifest.mjs';
import { adapterRoots } from '../adapters/index.mjs';
import { projectConfigPath } from '../../.pbai4devs/scripts/lib/project-config.mjs';
import { copyResources, read, stat, write } from './filesystem.mjs';

export const isMirrorPath = path => !path.endsWith('/.gitignore') && adapterRoots.some(root => path.startsWith(`${root}/`));

export const hasEarlierSync = target => isEarlierHub(path => Boolean(stat(join(target, path))?.isFile()));

// Generates the installed earlier hub again, in a private stage and in its own words, so that a file
// nobody recorded (a teammate's clone, committed mirrors) can still be told apart from an edited one.
export function earlierMirrors(target, { language, clients }) {
  const handle = createPrivateSyncStage();
  try {
    copyResources(join(target, '.pbai4devs'), join(handle.path, '.pbai4devs'));
    write(handle.path, projectConfigPath, JSON.stringify({ schemaVersion: 1, language, clients }));
    const { ownedOutputs } = synchronizePrivateStage({
      root: handle.path, force: true, localIgnores: false, generateEntrypoints: false, recordDerivedState: false, output() {},
    }, handle, path => assertCatalogReference(target, path));
    return new Map(ownedOutputs.filter(isMirrorPath).map(path => [path, read(handle.path, path)]).filter(([, bytes]) => bytes));
  } catch {
    // A hub that no longer generates leaves only the records as proof; whatever they miss is kept.
    return new Map();
  } finally {
    rmSync(handle.path, { recursive: true, force: true });
  }
}

// Git converts line endings on checkout; that alone is not an edit.
export function sameGeneratedBytes(current, generated) {
  if (!generated) return false;
  if (current.equals(generated)) return true;
  const text = current.toString('utf8');
  return Buffer.from(text).equals(current) && !/(^|[^\r])\n/.test(text) && Buffer.from(text.replaceAll('\r\n', '\n')).equals(generated);
}
