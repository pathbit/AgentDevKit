import { join } from 'node:path';
import { isEarlierHub } from '../../.pbai4devs/scripts/lib/adapter-manifest.mjs';
import { legacyNames } from '../../.pbai4devs/scripts/lib/legacy-names.mjs';
import { stat } from './filesystem.mjs';

// [earlier path, current path] of each resource an earlier version installed under another name.
function renamedResources() {
  const pairs = ['agents', 'commands', 'rules', 'scripts'].flatMap(kind => Object.entries(legacyNames[kind])
    .map(([earlier, current]) => [`${kind}/${earlier}`, `${kind}/${current}`]));
  for (const [earlierCategory, category] of Object.entries(legacyNames.skillCategories)) {
    for (const [earlier, current] of Object.entries(legacyNames.skills)) {
      pairs.push([`skills/${earlierCategory}/${earlier}`, `skills/${category}/${current}`]);
    }
  }
  return pairs;
}

// A hub installed by an earlier version, told by its own files: the earlier synchronization script, or
// several kit resources that exist only under their earlier names.
export function hasEarlierHub(target) {
  const file = path => Boolean(stat(join(target, path))?.isFile());
  if (isEarlierHub(file)) return true;
  if (!file('.pbai4devs/INSTRUCTIONS.md')) return false;
  const exists = path => Boolean(stat(join(target, '.pbai4devs', path)));
  // A single folder with an earlier kit name may be the project's own.
  return renamedResources().filter(([earlier, current]) => exists(earlier) && !exists(current)).length >= 3;
}
