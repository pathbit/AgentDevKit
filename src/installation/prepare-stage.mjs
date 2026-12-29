import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { adapterManifestPath, isEarlierHub } from '../../.pbai4devs/scripts/lib/adapter-manifest.mjs';
import { legacyManifest, legacyNames } from '../../.pbai4devs/scripts/lib/legacy-names.mjs';
import { header } from '../../.pbai4devs/scripts/sync-agents/references.mjs';
import { writeAdapterManifest } from '../adapters/index.mjs';
import { packageRoot } from '../config.mjs';
import { hash, fail, safePath, write, read, stat, copyResources, bundledResource, sameBytes } from './filesystem.mjs';
import { applyLegacyLayout, currentHubPath, planLegacyMoves } from './legacy-layout.mjs';
import { stagedContains } from './git-index.mjs';
import { actualStatePath } from './state.mjs';

const syncUpgrade = path => Object.assign(new Error(`The installed synchronization format needs review: ${path}`), { code: 'E_UPGRADE', syncPath: path });
const earlierSync = Object.keys(legacyNames.scripts).find(folder => legacyNames.scripts[folder] === 'sync-agents');

// An unedited kit block of the hub ignore file also has to ignore the manifest under its current name.
export function ignoreCurrentManifest(content, blockHash) {
  const text = content.toString('utf8');
  const start = text.indexOf('# BEGIN AGENT IGNORE'), end = text.indexOf('# END AGENT IGNORE');
  if (start < 0 || end < start || !Buffer.from(text).equals(content)) return content;
  const block = text.slice(start, end + '# END AGENT IGNORE'.length);
  const [current, earlier] = [adapterManifestPath, legacyManifest.path].map(path => path.slice('.pbai4devs'.length));
  const lines = block.split(/(?<=\n)/), at = lines.findIndex(line => line.trimEnd() === earlier);
  if (!blockHash || hash(block) !== blockHash || at < 0 || lines.some(line => line.trimEnd() === current)) return content;
  lines.splice(at, 0, lines[at].replace(earlier, current));
  return Buffer.from(text.slice(0, start) + lines.join('') + text.slice(start + block.length));
}

export function prepareInstallationStage({
  target, stage, mode, versioned, active, selected, previous, previousBlocks, derived,
  initialStatePath, initialDerivedPath, initialStateBytes, initialDerivedBytes, stageDependencies,
  stagedHuman, preserveNative, recordPreserved, observeNative, outputBlocked, synchronizeStage,
}) {
  const { entries: derivedEntries, outputs: derivedOutputs, blocks: derivedBlocks, files: derivedFiles,
    catalogs: derivedCatalogs, config: derivedConfig, removedBlocks, removedFiles } = derived;
  const existing = copyResources(join(target, '.pbai4devs'), join(stage, '.pbai4devs'));
  if (versioned) for (const relative of existing) {
    const path = `.pbai4devs/${relative}`;
    stageDependencies.set(path, hash(read(stage, path)));
  }
  const bundled = mode === 'init' || mode === 'update' ? copyResources(join(packageRoot, '.pbai4devs'), join(stage, '.pbai4devs'), bundledResource) : [];
  if (mode === 'init' || mode === 'update') {
    const license = read(packageRoot, 'LICENSE');
    if (!license?.length) fail('E_LICENSE', 'The AgentDevKit package is missing its LICENSE.');
    write(stage, '.pbai4devs/LICENSE', license);
    bundled.push('LICENSE');
    // Older projects have a separate Claude policy. Deleting it can discard
    // protected metadata or leave an edited AGENT.md without any tool limits.
    // Refresh only recorded policies, including their pre-rename equivalents,
    // from the packaged profile. The normal overlay below restores team edits.
    for (const path of Object.keys(previous?.files ?? {})) {
      if (!/^\.pbai4devs\/agents\/[a-z0-9-]+\/claude\.yaml$/.test(path)) continue;
      const policy = currentHubPath(path.slice('.pbai4devs/'.length));
      const profile = policy.replace(/claude\.yaml$/, 'AGENT.md');
      if (!bundled.includes(profile) || bundled.includes(policy)) continue;
      const defaults = header(read(stage, '.pbai4devs/' + profile).toString('utf8'));
      write(stage, '.pbai4devs/' + policy, defaults);
      bundled.push(policy);
    }
  }
  const supplied = new Set(bundled);
  const internal = new Set(['catalog.json', 'skills.json', 'agents.json', 'rules.json',
    // legacy-name: the earlier state folder.
    ...[adapterManifestPath, legacyManifest.path].map(path => path.slice('.pbai4devs/'.length)), '.gitignore', 'state/README.md', 'estado/README.md']);
  // Resources the project edited move to their current names; see legacy-layout.mjs.
  const edited = path => {
    const current = read(target, path);
    return Boolean(current) && (previous?.files?.[path] !== hash(current) || stagedContains(target, stagedHuman, path));
  };
  const layout = bundled.length
    ? planLegacyMoves({ target, existing, supplied, edited, recorded: Object.keys(previous?.files ?? {}) })
    : { moves: [], occupied: [] };
  const moving = new Set(layout.moves.map(move => move.from));
  // A pathname, matching contents, or --force alone do not establish that a
  // project's hub source belongs to the kit. Restore human files *before*
  // deriving native pointers so that the staged catalogue describes the
  // source that will actually remain in the project.
  const preservedHub = new Set();
  for (const relative of existing) {
    const path = `.pbai4devs/${relative}`;
    if (internal.has(relative)) continue;
    const current = read(target, path);
    if (versioned && (!current || hash(current) !== stageDependencies.get(path))) fail('E_CHANGED', `Hub source changed while planning: ${path}`);
    if (!current || previous?.files?.[path] === hash(current) && !stagedContains(target, stagedHuman, path)) continue;
    if (moving.has(path)) continue;
    if (supplied.has(relative)) write(stage, path, current);
    preservedHub.add(path);
    if (!versioned || mode !== 'sync') {
      recordPreserved(path, stagedContains(target, stagedHuman, path) ? 'staged-content-differs' : previous?.files?.[path] ? 'edited-managed-file' : 'existing-file');
    }
  }
  if (!active.roots.length || active.skillRoots.length) {
    const earlierHub = isEarlierHub(path => Boolean(stat(safePath(stage, path))?.isFile()));
    const runtime = ['scripts/lib/adapters.mjs', `scripts/${earlierHub ? earlierSync : 'sync-agents'}/SCRIPT.mjs`];
    for (const relative of runtime) {
      const path = `.pbai4devs/${relative}`;
      const script = read(stage, path);
      if (!script?.toString('utf8').split(/\r?\n/).includes('// agentdevkit-manifest: selective-clients-v1')) {
        throw syncUpgrade(path);
      }
      if (!versioned && (!supplied.has(relative) || preservedHub.has(path))) stageDependencies.set(path, hash(script));
    }
    if (active.skillRoots.length) {
      const relative = 'templates/clients/ADAPTERS.json', path = `.pbai4devs/${relative}`;
      const policy = read(stage, path);
      const current = policy && JSON.parse(policy).adapters?.find(adapter => adapter.id === 'codex');
      if (!current || current.skillFallback !== '.agents' || !Array.isArray(current.requires) || current.requires.includes('antigravity')) {
        throw syncUpgrade(path);
      }
      if (!versioned && (!supplied.has(relative) || preservedHub.has(path))) stageDependencies.set(path, hash(policy));
    }
  }
  const retired = !bundled.length ? [] : Object.entries(previous?.files || {})
    .filter(([path]) => path.startsWith('.pbai4devs/') && !supplied.has(path.slice(11)) && !internal.has(path.slice(11)))
    .map(([path, digest]) => {
      const current = read(target, path);
      return { path, edited: Boolean(current && (digest !== hash(current) || stagedContains(target, stagedHuman, path))) };
    });
  // Earlier versions installed the kit's test suites, whose files import each
  // other: a suite goes only when all its files are untouched kit files.
  const suiteOf = path => /^\.pbai4devs\/scripts\/[^/]+\/tests\//.exec(path)?.[0];
  const untouched = new Set(retired.filter(item => !item.edited).map(item => item.path));
  const keptSuites = new Set(existing.map(relative => `.pbai4devs/${relative}`)
    .filter(path => !untouched.has(path)).map(suiteOf).filter(Boolean));
  for (const { path, edited } of retired) {
    if (moving.has(path)) continue;
    if (edited) {
      preservedHub.add(path);
      recordPreserved(path, stagedContains(target, stagedHuman, path) ? 'staged-content-differs' : 'edited-managed-file');
    } else if (!keptSuites.has(suiteOf(path))) rmSync(safePath(stage, path), { force: true });
  }
  for (const root of active.roots) {
    if (preserveNative(`${root}/.gitignore`)) continue;
    const content = read(target, `${root}/.gitignore`);
    if (content) write(stage, `${root}/.gitignore`, content);
  }
  const ownIgnore = read(target, '.pbai4devs/.gitignore');
  const ignoreBlock = derivedBlocks['.pbai4devs/.gitignore'] ?? previousBlocks['.pbai4devs/.gitignore'];
  if (ownIgnore) write(stage, '.pbai4devs/.gitignore', bundled.length && !versioned ? ignoreCurrentManifest(ownIgnore, ignoreBlock) : ownIgnore);
  const applied = bundled.length ? applyLegacyLayout({ target, stage, existing, supplied, moves: layout.moves, preservedHub })
    : { rewritten: [], originals: new Map() };
  writeAdapterManifest(stage, { clients: selected });
  // Supply the already-validated ownership records to the private stage so
  // the synchronizer can distinguish an owned ignore block from a user's.
  // These temporary records never replace or bypass checks on the target.
  const stagingState = '.pbai4devs/state/agentdevkit.json', stagingDerived = '.pbai4devs/state/derived.json';
  if (previous) write(stage, stagingState, JSON.stringify(previous));
  if (Object.keys(derivedEntries).length || Object.keys(derivedOutputs).length || Object.keys(derivedBlocks).length || Object.keys(derivedFiles).length || Object.keys(derivedCatalogs).length || derivedConfig || removedBlocks.length || Object.keys(removedFiles).length) {
    write(stage, stagingDerived, JSON.stringify({ schemaVersion: 1, entries: derivedEntries, outputs: derivedOutputs, blocks: derivedBlocks, files: derivedFiles, catalogs: derivedCatalogs, ...(derivedConfig ? { config: derivedConfig } : {}), removedBlocks, removedFiles: {} }));
  }
  // A read-only preview identifies catalogued destinations using exactly
  // the synchronizer's own selected layouts, including native exceptions.
  const candidates = Object.keys(derivedFiles).filter(path => {
    const old = previous?.files?.[path], later = derivedFiles[path];
    return active.roots.some(root => path.startsWith(root + '/')) && old && old !== later
      && !previousBlocks[path] && !derivedBlocks[path]
      && !Object.hasOwn(removedFiles, path) && !removedBlocks.includes(path);
  });
  if (previous && candidates.length) {
    const preview = synchronizeStage(true);
    const conflicts = new Set(preview.conflictPaths);
    const stagedState = { ...previous, files: { ...previous.files } };
    let changed = false;
    for (const path of candidates) {
      if (!conflicts.has(path) || stagedContains(target, stagedHuman, path) || outputBlocked(path).blocked) continue;
      const current = read(target, path);
      if (!current || hash(current) !== derivedFiles[path]) continue;
      observeNative(path, current);
      if (actualStatePath(target) !== initialStatePath
        || !sameBytes(read(target, initialStatePath), initialStateBytes)
        || !sameBytes(read(target, initialDerivedPath), initialDerivedBytes)) fail('E_CHANGED', 'Stage state changed while planning.');
      stageDependencies.set(initialStatePath, initialStateBytes ? hash(initialStateBytes) : null);
      stageDependencies.set(initialDerivedPath, initialDerivedBytes ? hash(initialDerivedBytes) : null);
      stageDependencies.set(path, hash(current));
      delete stagedState.files[path]; changed = true;
    }
    if (changed) write(stage, stagingState, JSON.stringify(stagedState));
  }
  const synchronized = synchronizeStage(false);
  rmSync(join(stage, stagingState), { force: true }); rmSync(join(stage, stagingDerived), { force: true });
  return { existing, bundled, supplied, internal, preservedHub, synchronized, legacyLayout: { ...layout, ...applied } };
}
