// Upgrades a hub installed by an earlier version to the current names, inside the private stage. An
// untouched kit file is simply retired and its successor written. A resource the project edited moves
// with its whole folder; only its own `name` field and the links to renamed paths are rewritten.
import { rmSync } from 'node:fs';
import { posix } from 'node:path';
import { legacyFiles, legacyNames } from '../../.pbai4devs/scripts/lib/legacy-names.mjs';
import { earlierToolWrapper, toolWrapper } from '../../.pbai4devs/scripts/prepare-tools/SCRIPT.mjs';
import { read, safePath, stat, walk, write } from './filesystem.mjs';

const hub = '.pbai4devs/';
const kinds = ['agents', 'commands', 'rules', 'scripts', 'templates'];
const earlierTools = Object.keys(legacyNames.scripts).find(folder => legacyNames.scripts[folder] === 'prepare-tools');

export function currentHubPath(relative) {
  // A project's state file keeps its earlier name where it already exists.
  if (Object.hasOwn(legacyFiles, relative)) return relative.startsWith('state/') ? relative : legacyFiles[relative];
  const parts = relative.split('/');
  const rename = (index, names) => { if (parts.length > index && Object.hasOwn(names, parts[index])) parts[index] = names[parts[index]]; };
  if (kinds.includes(parts[0])) rename(1, legacyNames[parts[0]]);
  if (parts[0] === 'skills') { rename(1, legacyNames.skillCategories); rename(2, legacyNames.skills); }
  return parts.join('/');
}

// The folder that moves as a whole: a resource, or a single file that sits outside one.
function unitOf(relative) {
  const parts = relative.split('/');
  if (kinds.includes(parts[0]) && parts.length > 2) return parts.slice(0, 2).join('/');
  if (parts[0] === 'skills' && parts.length > 3) return parts.slice(0, 3).join('/');
  return relative;
}

const suiteOf = relative => /^scripts\/[^/]+\/tests\//.exec(relative)?.[0];

// Files to move to their current names, and the edited files that cannot because the new name is taken.
export function planLegacyMoves({ target, existing, supplied, recorded, edited }) {
  const destinations = new Set();
  for (const relative of supplied) {
    const parts = relative.split('/');
    while (parts.length) { destinations.add(parts.join('/')); parts.pop(); }
  }
  const records = recorded.filter(path => path.startsWith(hub)).map(path => path.slice(hub.length));
  const installed = new Set(records.map(unitOf));
  // The earlier `sync` dropped the record of every file the project had edited. In an installation with
  // earlier names, a resource folder with an earlier kit name is therefore the kit's, recorded or not.
  const earlier = records.some(path => currentHubPath(path) !== path);
  const resource = unit => kinds.includes(unit.split('/')[0]) || unit.startsWith('skills/');
  const units = new Map();
  for (const relative of existing) {
    const from = unitOf(relative), to = currentHubPath(from);
    if (from === to || !destinations.has(to) || !(installed.has(from) || earlier && resource(from))) continue;
    if (!units.has(from)) units.set(from, { to, files: [] });
    units.get(from).files.push(relative);
  }
  const moves = [], occupied = [];
  for (const { to, files } of units.values()) {
    const kept = files.filter(relative => edited(hub + relative));
    if (!kept.length) continue;
    if (stat(safePath(target, hub + to))) { occupied.push(...kept.map(relative => hub + relative)); continue; }
    const keptSuites = new Set(kept.map(suiteOf).filter(Boolean));
    for (const relative of files) {
      const next = currentHubPath(relative);
      if (kept.includes(relative) || !supplied.has(next) && keptSuites.has(suiteOf(relative))) moves.push({ from: hub + relative, to: hub + next });
    }
  }
  return { moves, occupied };
}

// Markdown outside fenced code blocks: inline links and reference definitions.
function rewriteMarkdown(text, rewrite) {
  return text.split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*\r?$)/gm).map((part, index) => index % 2 ? part : part
    .replace(/(\]\()(<[^>\n]*>|[^\s)<>]+)/g, (_match, before, href) => before + rewrite(href))
    .replace(/^([ \t]*\[[^\]\n]+\]:[ \t]*)(<[^>\n]*>|[^\s<>]+)/gm, (_match, before, href) => before + rewrite(href))).join('');
}

const rewriteImports = (text, rewrite) => text.replace(/(\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)(['"])(\.\.?\/[^'"\n]*)\2/gm,
  (_match, before, quote, specifier) => {
    const next = rewrite(specifier);
    return `${before}${quote}${next.startsWith('.') ? next : `./${next}`}${quote}`;
  });

// The same link seen from the new place of the file, following a renamed target that left its old path.
function relink(href, from, to, exists) {
  const angle = href.startsWith('<') && href.endsWith('>'), raw = angle ? href.slice(1, -1) : href;
  if (!raw || /^(?:#|\/|[a-z][a-z0-9+.-]*:)/i.test(raw)) return href;
  const cut = raw.search(/[?#]/), written = cut < 0 ? raw : raw.slice(0, cut), suffix = cut < 0 ? '' : raw.slice(cut);
  let decoded;
  try { decoded = decodeURIComponent(written); } catch { return href; }
  const resolved = posix.normalize(posix.join(posix.dirname(from), decoded)).replace(/\/+$/, '');
  if (!resolved.startsWith(hub)) return href;
  let destination = resolved;
  if (!exists(resolved)) {
    destination = hub + currentHubPath(resolved.slice(hub.length));
    if (destination === resolved || !exists(destination)) return href;
  }
  let relative = posix.relative(posix.dirname(to), destination);
  if (relative === posix.relative(posix.dirname(from), resolved)) return href;
  if (written.includes('%')) relative = relative.split('/').map(encodeURIComponent).join('/');
  if (written.startsWith('./') && !relative.startsWith('.')) relative = `./${relative}`;
  const next = `${relative}${written.endsWith('/') ? '/' : ''}${suffix}`;
  return angle || /\s/.test(next) ? `<${next}>` : next;
}

// Clients know a resource by its `name` field, which has to follow the folder.
function renameFrontMatter(text, from, to) {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/, front => front
    .replace(/^(name:[ \t]*)(["']?)([a-z0-9-]+)\2(?=[ \t]*\r?$)/m, (line, key, quote, name) => name === from ? `${key}${quote}${to}${quote}` : line));
}

// Writes the moves and the rewritten links into the stage. `rewritten` lists the files changed in place;
// `originals` keeps the bytes they had in the project, which later checks still compare against.
export function applyLegacyLayout({ target, stage, existing, supplied, moves, preservedHub }) {
  const sources = new Map(moves.map(({ from, to }) => [to, from]));
  for (const { from, to } of moves) {
    write(stage, to, read(target, from), stat(safePath(target, from)).mode & 0o777);
    rmSync(safePath(stage, from), { force: true });
  }
  // Retired and moved files leave empty folders behind in the stage; a link to one of those is still broken.
  const exists = path => {
    const info = stat(safePath(stage, path));
    return Boolean(info) && (!info.isDirectory() || walk(safePath(stage, path)).length > 0);
  };
  const rewritten = [], originals = new Map();
  function update(path, from, transform) {
    const current = read(stage, path) ?? read(target, path);
    const source = current.toString('utf8');
    if (!Buffer.from(source).equals(current)) return;
    const next = transform(source, href => relink(href, from, path, exists));
    if (next === source) return;
    write(stage, path, Buffer.from(next), stat(safePath(target, from)).mode & 0o777);
    if (!sources.has(path)) { originals.set(path, read(target, path)); rewritten.push(path); }
  }
  const code = path => /^\.pbai4devs\/scripts\/.+\.(?:mjs|cjs|js)$/.test(path);
  // Links in the files the project keeps: moved ones, edited kit files and its own.
  const states = walk(safePath(target, `${hub}state`)).filter(name => name.endsWith('.md') && name !== 'README.md')
    .map(name => `${hub}state/${name}`);
  for (const [to, from] of sources) {
    const [was, is] = [from, to].map(path => unitOf(path.slice(hub.length)));
    // Only a file that describes the resource, directly in its folder, carries the name.
    const rename = posix.dirname(to.slice(hub.length)) === is && /\.(?:md|ya?ml)$/i.test(to)
      ? text => renameFrontMatter(text, posix.basename(was), posix.basename(is)) : text => text;
    if (/\.md$/i.test(to)) update(to, from, (text, rewrite) => rename(rewriteMarkdown(text, rewrite)));
    else if (code(to)) update(to, from, rewriteImports);
    else update(to, from, rename);
  }
  for (const path of [...preservedHub, ...states]) {
    if (sources.has(path) || moves.some(move => move.from === path) || !read(target, path)) continue;
    if (/\.md$/i.test(path)) update(path, path, rewriteMarkdown);
    // Only kit scripts: a project's own code is never edited.
    else if (code(path) && supplied.has(path.slice(hub.length))) update(path, path, rewriteImports);
  }
  // A tool added by the project points at the script folder with the earlier template.
  if (!exists(`${hub}scripts/${earlierTools}/SCRIPT.mjs`)) for (const relative of existing) {
    const name = /^tools\/([a-z0-9]+(?:-[a-z0-9]+)*)\/[^/]+\.mjs$/.exec(relative)?.[1];
    if (!name) continue;
    const path = hub + relative, current = read(target, path);
    if (!current || !read(stage, path)?.equals(current)) continue;
    const written = current.toString('utf8');
    if (written.replace(/\r\n/g, '\n') !== earlierToolWrapper(name)) continue;
    write(stage, path, written.includes('\r\n') ? toolWrapper(name).replaceAll('\n', '\r\n') : toolWrapper(name), stat(safePath(target, path)).mode & 0o777);
    originals.set(path, current);
    rewritten.push(path);
  }
  return { rewritten, originals };
}
