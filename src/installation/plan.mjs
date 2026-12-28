import { types as utilTypes } from 'node:util';
import { assertUnredirectedGitEnvironment, assertNoNestedGit, gitPathsOverlap } from '../../.pbai4devs/scripts/lib/git-environment.mjs';
import { adapterManifestPath, isEarlierHub } from '../../.pbai4devs/scripts/lib/adapter-manifest.mjs';
import { legacyManifest, legacyMarkers, legacyNames } from '../../.pbai4devs/scripts/lib/legacy-names.mjs';
import { marker as generatedMarker, tomlMarker } from '../../.pbai4devs/scripts/sync-agents/references.mjs';
import { inspectLinuxXattr, inspectMacAcl, inspectMacXattrBlocker } from '../../.pbai4devs/scripts/lib/xattr-probe.mjs';
import { fileOwnerIssue } from '../../.pbai4devs/scripts/lib/file-owner.mjs';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createPrivateSyncStage, synchronizePrivateStage, isReference } from '../../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { assertCatalogReference, hasCatalogReference } from '../../.pbai4devs/scripts/lib/catalog.mjs';
import { legacyClaudeGitSource, legacyClaudeGitTarget } from '../../.pbai4devs/scripts/lib/claude-legacy-exact.mjs';
import { planLocalIgnore, checkLocalIgnore, planUntrack, mergeGitignore, ignoreBegin, ignoreEnd } from '../../.pbai4devs/scripts/lib/gitignore.mjs';
import { nativePathBoundary } from '../../.pbai4devs/scripts/lib/native-paths.mjs';
import { inspectMacWriteProtection, nativeMetadataCopySupported } from '../../.pbai4devs/scripts/lib/native-metadata.mjs';
import { parseProjectConfig, projectConfigPath, readProjectConfigBytes } from '../../.pbai4devs/scripts/lib/project-config.mjs';
import { installationBackupPath } from '../../.pbai4devs/scripts/lib/project-recovery.mjs';
import { mayReferenceClaudeRule, resemblesClaudeReference, scanRetainedClaude } from '../../.pbai4devs/scripts/lib/claude-retained.mjs';
import { canonicalEntrypoint, resolveEntrypoint, entrypointReference, renderEntrypointImports, renderProjectEntrypoint, extractManagedBlock, mergeManagedContent, stripManagedContent } from '../../.pbai4devs/scripts/lib/managed-content.mjs';
import { extractTomlManagedBlock, stripTomlContent } from '../../.pbai4devs/scripts/lib/managed-toml.mjs';
import { mcpManifestPath } from '../../.pbai4devs/scripts/lib/mcp-manifest.mjs';
import { planMcpSync } from '../../.pbai4devs/scripts/lib/mcp-sync.mjs';
import { adapterRoots, normalizeClients, resolveAdapters, changeClientSelection } from '../adapters/index.mjs';
import { packageRoot, packageInfo, statePath, legacyStatePath, entryNames, begin, end } from '../config.mjs';
import { text } from '../i18n.mjs';
import { hash, fail, stat, ignored, safePath, nativeOutputBoundary, walk, write, read, sameBytes, targetIdentity, assertTargetUnchanged } from './filesystem.mjs';
import { stagedDivergences, stagedContains, trackedPath } from './git-index.mjs';
import { nativeToml, nativeManagedText, allowsStagedBlock, extractBlock, blockDigest, replacedIgnoreBlocks, entryContent, isEarlierEntrypoint, diagnosePreservedDerivedToml } from './ownership.mjs';
import { loadState, actualStatePath, readDerivedState } from './state.mjs';
import { legacyStateMigration } from './legacy-state.mjs';
import { hasEarlierHub } from './earlier-hub.mjs';
import { installedLanguage } from '../installed-language.mjs';
import { ignoreCurrentManifest, prepareInstallationStage } from './prepare-stage.mjs';
import { planStateRecords } from './plan-state.mjs';
import { cleanupInstallationStage } from './stage-cleanup.mjs';
import { legacyCopilotPrompt } from '../../.pbai4devs/scripts/sync-agents/references.mjs';
import { reconcileNativeOutputs } from './native-outputs.mjs';
import { earlierMirrors, hasEarlierSync, isMirrorPath, sameGeneratedBytes } from './earlier-mirrors.mjs';
import { isHubSource, mergeSourceOwnership, parseSourceLock, sourceLockPath, updatedSourceLock } from './source-lock.mjs';

const hubIgnore = '.pbai4devs/.gitignore';
const earlierSync = Object.keys(legacyNames.scripts).find(folder => legacyNames.scripts[folder] === 'sync-agents');

// The ignore block the installed hub's own template produces, to tell it from an edited one.
function earlierKitIgnoreBlock(target, current) {
  const template = read(target, '.pbai4devs/templates/gitignore/shared.ignore');
  if (!template) return null;
  try {
    const block = extractBlock(mergeGitignore('', template.toString('utf8')).text, ignoreBegin, ignoreEnd);
    return hash(current.includes('\r\n') ? block.replaceAll('\n', '\r\n') : block);
  } catch { return null; }
}

function keepHubLocal(stage) {
  const bytes = read(stage, hubIgnore);
  const source = bytes?.toString('utf8') ?? '';
  if (bytes && !Buffer.from(source).equals(bytes)) fail('E_BLOCK', 'The hub ignore file is not UTF-8.');
  const block = extractBlock(source, ignoreBegin, ignoreEnd);
  const patterns = block
    ? block.slice(ignoreBegin.length, -ignoreEnd.length).replace(/^\r?\n/, '').trimEnd()
    : read(stage, '.pbai4devs/templates/gitignore/shared.ignore').toString('utf8').trimEnd();
  const alreadyLocal = patterns.endsWith('\n*');
  const start = block ? source.indexOf(block) : source.length;
  const after = block ? source.slice(start + block.length) : '';
  if (alreadyLocal && /^\r?\n?$/.test(after)) return;
  // Git gives the last matching rule precedence. Keep every user rule and
  // put the managed local rule last so an existing exception cannot undo it.
  const custom = source.slice(0, start) + after.replace(/^\r?\n/, '');
  const ignore = mergeGitignore(custom, alreadyLocal ? patterns : `${patterns}\n*`);
  write(stage, hubIgnore, ignore.text);
}

export function planInstallation({ target, language, mode = 'init', force = false, clients, clientChange, local }) {
  assertUnredirectedGitEnvironment();
  const targetSnapshot = targetIdentity(target);
  const initialStatePath = actualStatePath(target);
  const initialDerivedPath = initialStatePath.replace(/agentdevkit\.json$/, 'derived.json');
  const initialStateBytes = read(target, initialStatePath), initialDerivedBytes = read(target, initialDerivedPath);
  const stageDependencies = new Map();
  const projectCatalogReferences = new Set();
  const checkProjectReference = path => {
    assertCatalogReference(target, path);
    projectCatalogReferences.add(path);
  };
  const projectBytes = readProjectConfigBytes(target);
  const project = parseProjectConfig(projectBytes);
  const versioned = project !== null;
  language ||= installedLanguage(target);
  const lockBytes = versioned ? read(target, sourceLockPath) : null;
  const sourceLock = parseSourceLock(lockBytes);
  if (versioned) {
    if (mode === 'agents' || mode === 'lang' || local || clientChange
      || clients !== undefined && JSON.stringify(normalizeClients(clients)) !== JSON.stringify(project.clients)) {
      fail('E_PROJECT_CONFIG', `Edit ${projectConfigPath} and run sync.`);
    }
    // init reuses an installed hub; without its scripts it has to install them.
    if (mode === 'init') mode = ['sync-agents', earlierSync].some(folder => read(target, `.pbai4devs/scripts/${folder}/SCRIPT.mjs`)) ? 'sync' : 'update';
    language = project.language;
    stageDependencies.set(projectConfigPath, hash(projectBytes));
    stageDependencies.set(sourceLockPath, lockBytes ? hash(lockBytes) : null);
  }
  // Reconcile the recorded IDs against the canonical selection for this plan.
  let previous = loadState(target, { rawClients: true });
  const installedState = previous;
  if (sourceLock) previous = {
    schemaVersion: 1, version: sourceLock.version, language, blocks: {}, ...previous,
    files: mergeSourceOwnership(target, previous?.files, sourceLock.files),
  };
  const localHub = !versioned && (local === true || installedState?.local === true);
  const migration = legacyStateMigration(target);
  // A migration must update the installed scripts and pointers in the same
  // transaction; a plain sync/agents/lang would leave old hard-coded paths.
  if (migration && !['init', 'update'].includes(mode)) fail('E_UPGRADE', 'Run AgentDevKit update before migrating the legacy state directory.');
  // A clone lacks the state file, which Git ignores. Without it nothing proves which files belong to an
  // earlier hub, and the current names would be written beside the earlier ones.
  if (!previous && !(versioned && mode === 'sync') && hasEarlierHub(target)) {
    throw Object.assign(new Error('The hub of an earlier AgentDevKit version has no state file.'), { code: 'E_EARLIER_STATE', statePath: initialStatePath });
  }
  if (mode !== 'init' && !versioned && !previous) fail('E_MISSING', text(language, 'missing'));
  const registered = project?.clients ?? (previous ? normalizeClients(previous.clients, { stored: true }) : ['none']);
  if (clientChange && !registered.length) fail('E_CLIENTS_RETIRED', 'Choose a selection explicitly with update --agents.');
  const requested = clients === undefined ? registered : normalizeClients(clients);
  const selected = clientChange ? changeClientSelection(registered, clientChange, requested) : requested;
  if (clientChange) {
    if (actualStatePath(target) !== initialStatePath || !sameBytes(read(target, initialStatePath), initialStateBytes)) {
      fail('E_CHANGED', 'The saved client selection changed while planning.');
    }
    stageDependencies.set(initialStatePath, initialStateBytes ? hash(initialStateBytes) : null);
  }
  if (!selected.length) fail('E_CLIENTS_RETIRED', 'Choose a supported client with update --agents after reviewing the plan.');
  const active = resolveAdapters(selected);
  // Rules kept while Claude was not selected count as installed again, unless a
  // link, file or folder now stands there: that is left to the project.
  if (previous?.retained && active.roots.includes('.claude')) {
    const kept = Object.entries(previous.retained)
      .filter(([path]) => !nativePathBoundary(target, path) && !stat(safePath(target, path))?.isDirectory());
    previous = { ...previous, files: { ...Object.fromEntries(kept), ...previous.files } };
  }
  const changingClients = clients !== undefined || mode === 'agents' || versioned && JSON.stringify(installedState?.clients) !== JSON.stringify(selected);
  const ownedEntrypoints = new Set(), mixedPaths = new Set(), satisfiedReferences = new Set(), nativeInputs = new Map(), keptRecords = new Map();
  const observeNative = (path, content) => {
    if (nativeInputs.has(path)) {
      const original = nativeInputs.get(path);
      if (original === null ? content !== null : !content?.equals(original)) fail('E_CHANGED', `File changed while planning: ${path}`);
    } else nativeInputs.set(path, content);
  };
  const derived = readDerivedState(target);
  const { entries: derivedEntries, outputs: derivedOutputs, blocks: derivedBlocks, files: derivedFiles, catalogs: derivedCatalogs, config: derivedConfig, removedBlocks, removedFiles } = derived;
  const removalDiagnostics = Object.keys(removedFiles).filter(path => !Object.hasOwn(installedState?.files ?? {}, path))
    .sort().map(path => ({ code: 'removed-file-unverified', path }));
  const unknownRemovedFiles = new Set(removalDiagnostics.map(item => item.path));
  // The manifest a direct sync recorded may still have its earlier name.
  const manifestPaths = [adapterManifestPath, legacyManifest.path];
  const derivedConfigFiles = derivedConfig ? { [manifestPaths.find(path => {
    const bytes = read(target, path);
    return bytes && hash(bytes) === derivedConfig;
  }) ?? adapterManifestPath]: derivedConfig } : {};
  if (previous) previous = { ...previous, files: Object.fromEntries(Object.entries(previous.files).filter(([path, digest]) => removedFiles[path] !== digest)) };
  const previousBlocks = Object.fromEntries(Object.entries(previous?.blocks || {}).filter(([path]) => !removedBlocks.includes(path)));
  const knownBlocks = { ...previousBlocks, ...derivedBlocks };
  const ownedPaths = [...Object.keys(previous?.files || {}), ...Object.keys(previousBlocks), ...Object.keys(derivedEntries), ...Object.keys(derivedOutputs), ...Object.keys(derivedBlocks), ...Object.keys(derivedFiles), ...Object.keys(derivedCatalogs), ...Object.keys(derivedConfigFiles)];
  const entryPaths = new Map(entryNames.map(name => [name, resolveEntrypoint(target, name)]));
  const blockHash = path => knownBlocks[path]
    ?? (canonicalEntrypoint(path) ? Object.entries(knownBlocks).find(([candidate]) => canonicalEntrypoint(candidate) === canonicalEntrypoint(path))?.[1] : undefined);
  const preserved = new Map();
  const recordPreserved = (path, reason) => { preserved.set(path, { path, reason }); return true; };
  const fallbackChecks = new Map();
  let outputBoundaryFailure, outputBoundaryMayHaveStageEffects = true;
  const outputBlocked = (path, context) => {
    try {
    const result = nativeOutputBoundary(target, path, ownedPaths);
    if (fallbackChecks.has(path) && JSON.stringify(fallbackChecks.get(path)) !== JSON.stringify(result)) fail('E_CHANGED', `Skill route changed while planning: ${path}`);
    fallbackChecks.set(path, result);
    if (result.blocked) recordPreserved(result.path, result.reason);
    return result;
    } catch (cause) {
      // Preserve the cause, but never expose arbitrary messages or paths.
      let truncated = false;
      const data = (object, key) => {
        try {
          if ((typeof object !== 'object' || object === null) && typeof object !== 'function') return undefined;
          if (utilTypes.isProxy(object)) { truncated = true; return undefined; }
          const d = Object.getOwnPropertyDescriptor(object, key);
          if (!d) return undefined;
          if (!Object.hasOwn(d, 'value')) { truncated = true; return undefined; }
          return d.value;
        } catch { truncated = true; return undefined; }
      };
      // A callback may throw an arbitrary object, including one with a Proxy
      // prototype. Inspect only its own code; never traverse its prototype or
      // infer a primary cause from an untrusted errors property.
      const allowed = new Set(['EACCES', 'EPERM', 'EIO', 'ENOENT', 'ENOTDIR', 'ELOOP', 'EEXIST', 'EISDIR', 'EMFILE', 'ENFILE', 'ENAMETOOLONG', 'ESTALE', 'ETIMEDOUT', 'E_CHANGED', 'E_PATH', 'E_SYMLINK', 'E_GIT', 'E_NESTED_GIT', 'E_PROTECTED_METADATA', 'E_METADATA_UNSUPPORTED']);
      const candidate = data(cause, 'code');
      const code = typeof candidate === 'string' && allowed.has(candidate) ? candidate : undefined;
      if (!code) truncated = true;
      const reported = new Error('Unable to inspect project output; review the project path.', { cause });
      if (code) reported.code = code;
      if (truncated) reported.diagnosticsTruncated = true;
      outputBoundaryMayHaveStageEffects = context?.stageMayHaveEffects !== false;
      outputBoundaryFailure = reported;
      throw reported;
    }
  };
  const stagedHuman = stagedDivergences(target, { collectTracked: versioned });
  const protectedTracked = path => versioned && !(mode === 'update' && (isHubSource(path) || path === sourceLockPath))
    && trackedPath(target, stagedHuman, path);
  const preserveTracked = path => protectedTracked(path) && recordPreserved(path, 'tracked-project-file');
  if (versioned && [statePath, initialStatePath, initialDerivedPath].some(path => trackedPath(target, stagedHuman, path))) {
    fail('E_PROJECT_CONFIG', 'AgentDevKit state and derived cache must be untracked. Review the Git index.');
  }
  const native = path => canonicalEntrypoint(path) || path === 'README.md' || adapterRoots.some(root => path === root || path.startsWith(`${root}/`));
  const boundary = path => {
    if (!native(path)) return false;
    const found = nativePathBoundary(target, path, ownedPaths, { preserveRootAliases: path === 'README.md' });
    return found ? recordPreserved(found.path, found.reason) : false;
  };
  const owned = path => ownedPaths.includes(path);
  const generatedReference = content => Boolean(content && isReference(content.toString('utf8'))
    && (content.toString('utf8').split(/\r?\n/).some(line => [generatedMarker, legacyMarkers.markdown].includes(line))
      || [tomlMarker, legacyMarkers.toml].some(value => content.toString('utf8').startsWith(`${value}\n`))));
  const preserveNative = path => {
    if (!native(path)) return false;
    if (preserveTracked(path)) return true;
    if (boundary(path)) return true;
    const item = stat(safePath(target, path));
    if (!item) { observeNative(path, null); return false; }
    const current = item.isFile() ? read(target, path) : null;
    if (item.isFile()) observeNative(path, current);
    if (owned(path)) return false;
    if (!item.isFile() && ownedPaths.some(value => value.startsWith(`${path}/`))) fail('E_PATH', `Managed subtree occupies a file destination: ${path}`);
    if (item.isFile()) {
      if (nativeManagedText(path)) return false;
      if (generatedReference(current)) return false;
      if (path.endsWith('/.gitignore') && current.toString('utf8').split(/\r?\n/).some(line => ['# BEGIN AGENT IGNORE', '# END AGENT IGNORE'].includes(line))) return false;
    }
    return recordPreserved(path, item.isFile() ? 'existing-file' : 'existing-directory');
  };
  const stageHandle = createPrivateSyncStage();
  const stage = stageHandle.path;
  let stageSyncError, stageFailure, stageSyncFailed = false, stageFailed = false;
  try {
    const synchronizeStage = check => {
      try {
        return synchronizePrivateStage({
          root: stage, ...(check ? { check } : {}), force: true, localIgnores: false,
          generateEntrypoints: false, recordDerivedState: false, outputBlocked, output() {},
        }, stageHandle, checkProjectReference);
      } catch (error) { stageSyncError = error; stageSyncFailed = true; throw error; }
    };
    const { existing, bundled, supplied, internal, preservedHub, synchronized, legacyLayout } = prepareInstallationStage({
      target, stage, mode, versioned, active, selected, previous, previousBlocks, derived,
      initialStatePath, initialDerivedPath, initialStateBytes, initialDerivedBytes, stageDependencies,
      stagedHuman, preserveNative, recordPreserved, observeNative, outputBlocked, synchronizeStage,
    });
    if (localHub) keepHubLocal(stage);
    for (const canonical of active.entrypoints) {
      const name = entryPaths.get(canonical);
      if (preserveNative(name)) continue;
      const current = read(target, name);
      if (versioned && current && ![previous?.files[name], derivedEntries[name]].includes(hash(current))
        && (!blockHash(name) || blockDigest(name, current) !== blockHash(name))) {
        recordPreserved(name, 'existing-file');
        continue;
      }
      const template = read(versioned ? stage : packageRoot, `.pbai4devs/templates/entrypoints/${canonical}`);
      if (!template) fail('E_TEMPLATE', `Missing entrypoint template: ${canonical}`);
      observeNative(name, current);
      const legacy = entryContent(null, template.toString('utf8'), language, canonical);
      const content = versioned ? renderProjectEntrypoint(target, canonical, template.toString('utf8'), language)
        : renderEntrypointImports(target, legacy.replace(`${begin}\n`, '').replace(`\n${end}`, ''));
      const knownFile = current && (previous?.files[name] === hash(current) || derivedEntries[name] === hash(current));
      const knownLegacy = current && previous?.blocks[name] && (current.toString('utf8') === entryContent(null, template.toString('utf8'), previous.language, canonical)
        || isEarlierEntrypoint(current, blockHash(name), canonical));
      if (!current || knownFile || knownLegacy) { write(stage, name, content); ownedEntrypoints.add(name); }
      else {
        const body = entrypointReference(target, canonical, language);
        const merged = mergeManagedContent(current, body, { expectedHash: blockHash(name) });
        write(stage, name, merged.text); mixedPaths.add(name); recordPreserved(name, 'existing-file-extended');
      }
    }
    if (!versioned && !preserveNative('README.md') && !read(target, 'README.md')) {
      const description = text(language, 'readme');
      const readme = [
        '---', `description: ${JSON.stringify(description)}`, `language: ${language}`, '---', '',
        `# ${text(language, 'project')}`, '', description, '',
        `## ${text(language, 'readmePrerequisites')}`, '', text(language, 'readmeTools'), '',
      ].join('\n');
      write(stage, 'README.md', readme);
    }
    if (!versioned && !existsSync(join(stage, '.pbai4devs/state/README.md'))) write(stage, '.pbai4devs/state/README.md', `---\ndescription: AgentDevKit state.\n---\n\n# AgentDevKit\n\n${text(language, 'state')}\n`);
    const unknown = new Set(existing.filter(path => !supplied.has(path) && !previous?.files[`.pbai4devs/${path}`] && !internal.has(path)));
    const paths = walk(stage, '', path => !path.split('/').includes('.agent-tests')).filter(path => !path.startsWith('.pbai4devs/') || !unknown.has(path.slice(11)));
    const desired = new Map(paths.filter(path => {
      // A versioned project owns its hub ignore file; only a missing one is created.
      if (versioned && path === hubIgnore && read(target, path)) return false;
      if (!isHubSource(path) && preserveTracked(path)) return false;
      if (preserveNative(path)) return false;
      if (path.endsWith('/.gitignore') && !(localHub && path === hubIgnore) && read(target, path) && !previous?.files[path] && !previous?.blocks[path] && !derivedBlocks[path]) {
        recordPreserved(path, 'existing-ignore'); return false;
      }
      return true;
    }).map(path => [path, readFileSync(join(stage, path))]));
    const migratedHuman = new Set();
    for (const item of migration?.files || []) {
      if (item.path === legacyStatePath) continue;
      // legacy-name: the README of the earlier state folder.
      if (item.path === '.pbai4devs/estado/README.md') {
        const managed = previous?.files?.[item.path] === hash(item.content);
        const matchesTemplate = desired.get(item.target)?.equals(item.content);
        desired.set(item.target, item.content);
        if (!managed || !matchesTemplate) { recordPreserved(item.target, 'existing-file'); migratedHuman.add(item.target); }
        continue;
      }
      if (desired.has(item.target)) fail('E_STATE', `State migration collides with a managed file: ${item.target}`);
      desired.set(item.target, item.content);
      migratedHuman.add(item.target);
    }
    // Preserve human README content; verified managed files may be updated.
    const stateReadme = '.pbai4devs/state/README.md';
    const currentStateReadme = read(target, stateReadme);
    if (currentStateReadme && previous?.files?.[stateReadme] !== hash(currentStateReadme)) {
      desired.set(stateReadme, currentStateReadme);
      migratedHuman.add(stateReadme);
      recordPreserved(stateReadme, 'existing-file');
    }
    const { projectionConflicts, legacyClaudeUnverified, canMigrateClaude, observeClaudeMigration, overlapsPreserved } = reconcileNativeOutputs({
      target, stage, desired, previous, installedState, versioned, derived, unknownRemovedFiles,
      synchronized, initialStatePath, initialStateBytes, initialDerivedPath, initialDerivedBytes,
      stageDependencies, preservedHub, preserved, observeNative, recordPreserved,
      blockHash, stagedHuman, satisfiedReferences, mixedPaths, language, keptRecords, originals: legacyLayout.originals,
    });
    // Files moved to their current names and links rewritten in the project's files are planned
    // one by one; neither becomes a kit record.
    const { moves, occupied, rewritten } = legacyLayout;
    const handled = new Set([...moves.flatMap(({ from, to }) => [from, to]), ...rewritten]);
    const staged = path => Boolean(stat(safePath(stage, path)));
    // The manifest an earlier version wrote leaves once the current one stands.
    const staleManifest = !isEarlierHub(staged) && desired.has(adapterManifestPath) && stat(safePath(target, legacyManifest.path))?.isFile()
      ? read(target, legacyManifest.path) : null;
    if (staleManifest) handled.add(legacyManifest.path);
    for (const path of handled) desired.delete(path);
    // Claude pointers of renamed rules, still byte for byte as recorded, leave with their sources.
    const retiredClaude = new Set(Object.keys({ ...previous?.retained, ...previous?.files, ...derivedFiles, ...derivedEntries }).filter(path => {
      const name = /^\.claude\/rules\/([a-z0-9-]+)\/RULE\.md$/.exec(path)?.[1];
      if (!name || !Object.hasOwn(legacyNames.rules, name) || desired.has(path) || knownBlocks[path]
        || staged(`.pbai4devs/rules/${name}/RULE.md`) || !staged(`.pbai4devs/rules/${legacyNames.rules[name]}/RULE.md`)
        || boundary(path) || !stat(safePath(target, path))?.isFile() || preserveTracked(path) || stagedContains(target, stagedHuman, path)) return false;
      const digest = hash(read(target, path));
      return [previous?.retained?.[path], previous?.files?.[path], derivedFiles[path], derivedEntries[path]].includes(digest);
    }));
    // Client files under earlier names leave when the bytes are proven to be the kit's, even if the
    // project tracks them; the rest stay where they are and are listed for the user.
    const retiredMirrors = new Set(), keptMirrors = [];
    if (['init', 'update'].includes(mode) && hasEarlierSync(target)) {
      const generated = earlierMirrors(target, { language, clients: selected });
      const records = [previous?.files, previous?.retained, derivedFiles, derivedEntries].map(record => record ?? {});
      const produced = new Set([...paths, ...synchronized.ownedOutputs]);
      const recorded = [...records, previousBlocks].flatMap(record => Object.keys(record)).filter(isMirrorPath);
      for (const path of [...new Set([...generated.keys(), ...recorded])].sort()) {
        // The old Git rule has its own stricter retirement below: apply refuses to remove a tracked one.
        if (path === legacyClaudeGitTarget || produced.has(path) || handled.has(path) || retiredClaude.has(path) || boundary(path)) continue;
        if (!stat(safePath(target, path))?.isFile()) continue;
        const current = read(target, path), digest = hash(current);
        const proven = !knownBlocks[path] && (records.some(record => record[path] === digest)
          || sameGeneratedBytes(current, generated.get(path)));
        if (!proven || stagedContains(target, stagedHuman, path) || hasCatalogReference(target, projectCatalogReferences, path)) {
          keptMirrors.push(path);
          continue;
        }
        retiredMirrors.add(path); handled.add(path); preserved.delete(path);
        if (path.startsWith('.claude/rules/')) retiredClaude.add(path);
      }
    }
    const { manifest, derivedPath, derivedBytes } = planStateRecords({
      target, desired, mode, language, bundled, previous, installedState, clients, local: localHub,
      versioned, sourceVersion: sourceLock?.version ?? previous?.version ?? packageInfo.version,
      selected, claudeSelected: active.roots.includes('.claude'), migration, changingClients, derived, derivedConfigFiles, unknownRemovedFiles,
      migratedHuman, preservedHub, mixedPaths, preserved, synchronized, stagedHuman, observeNative, retiredClaude, keptRecords,
    });
    if (versioned && mode === 'update') {
      const nextLock = updatedSourceLock(sourceLock, desired, bundled, new Set([...preservedHub, ...migratedHuman]));
      if (nextLock) desired.set(sourceLockPath, nextLock);
    }
    const changes = [], conflicts = projectionConflicts;
    const removal = (path, current) => ({ path, action: 'remove', content: null, beforeHash: hash(current) });
    // An update may change these although the project tracks them: apply refuses any other such change.
    const upgradesTracked = versioned && mode === 'update' ? { approvedTracked: true } : {};
    for (const path of occupied) { conflicts.push(path); recordPreserved(path, 'earlier-name-occupied'); }
    for (const { from, to } of moves) {
      recordPreserved(to, 'moved-from-earlier-name');
      changes.push(removal(from, read(target, from)),
        { path: to, action: 'create', content: read(stage, to), beforeHash: null, mode: stat(safePath(target, from)).mode & 0o777 });
    }
    for (const path of rewritten) {
      if (preserveTracked(path)) continue;
      const current = read(target, path);
      changes.push({ path, action: 'update', content: read(stage, path), beforeHash: hash(current) });
    }
    for (const path of new Set([...retiredClaude, ...retiredMirrors])) changes.push({ ...removal(path, read(target, path)), ...(retiredMirrors.has(path) ? upgradesTracked : {}) });
    if (staleManifest) {
      const path = legacyManifest.path;
      const generated = [previous?.files?.[path], derivedConfig].includes(hash(staleManifest));
      if (stagedContains(target, stagedHuman, path)) recordPreserved(path, 'staged-content-differs');
      else if (!generated) {
        // A versioned project builds its manifest from project.json, so an earlier one left behind blocks nothing.
        if (!versioned) conflicts.push(path);
        recordPreserved(path, 'edited-managed-file');
      } else if (versioned && mode === 'update' || !preserveTracked(path)) changes.push({ ...removal(path, staleManifest), ...upgradesTracked });
    }
    if (versioned && mode === 'update') {
      // The project owns its hub ignore file: only an untouched kit block gains the current manifest name.
      const current = read(target, hubIgnore);
      const next = current && ignoreCurrentManifest(current, earlierKitIgnoreBlock(target, current));
      if (next && !next.equals(current) && !stagedContains(target, stagedHuman, hubIgnore)) {
        changes.push({ path: hubIgnore, action: 'update', content: next, beforeHash: hash(current), ...upgradesTracked });
      }
    }
    const mcp = planMcpSync({
      read: path => {
        const boundary = outputBlocked(path);
        if (boundary.blocked) fail('E_MCP_CONFIG', `MCP configuration path requires review: ${path}`);
        return read(target, path);
      },
      clients: active.adapters.map(adapter => adapter.id),
    });
    for (const [path, bytes] of mcp.inputs) stageDependencies.set(path, bytes === null ? null : hash(bytes));
    for (const path of mcp.conflicts) conflicts.push(path);
    if (['init', 'update'].includes(mode) && mcp.inputs.get(mcpManifestPath) === null) {
      const template = read(stage, '.pbai4devs/templates/mcp/servers.json');
      if (template) mcp.writes.set(mcpManifestPath, template);
    }
    for (const [path, content] of mcp.writes) {
      const current = mcp.inputs.get(path);
      if (preserveTracked(path) || stagedContains(target, stagedHuman, path)) conflicts.push(path);
      changes.push({ path, action: current ? 'update' : 'create', content, beforeHash: current ? hash(current) : null });
    }
    const aliasedEntrypoint = path => canonicalEntrypoint(path) && entryPaths.get(canonicalEntrypoint(path)) !== path;
    const generatedInternal = new Set(['.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/agents.json', '.pbai4devs/rules.json', ...manifestPaths]);
    for (const [path, content] of desired) {
      const current = read(target, path);
      if (nativeInputs.has(path) && (nativeInputs.get(path) === null ? current !== null : !current?.equals(nativeInputs.get(path)))) fail('E_CHANGED', `File changed while planning: ${path}`);
      const wholeFileOwned = current && [previous?.files[path], derivedOutputs[path], derivedEntries[path], derivedFiles[path], derivedCatalogs[path], derivedConfigFiles[path]].some(digest => digest && digest === hash(current));
      const existingBlock = current && (nativeManagedText(path) || canonicalEntrypoint(path) || path.endsWith('/.gitignore')) ? blockDigest(path, current) : null;
      if (existingBlock && !wholeFileOwned && knownBlocks[path] !== existingBlock) conflicts.push(path);
      if (current?.equals(content)) {
        // Identical bytes do not prove ownership of a pre-existing catalogue.
        // Refuse adoption: a later sync could otherwise overwrite user data.
        if (!wholeFileOwned && (generatedInternal.has(path) || native(path) && !existingBlock && !mixedPaths.has(path) && !preserved.has(path))) conflicts.push(path);
        continue;
      }
      const managed = path === sourceLockPath && sameBytes(current, lockBytes)
        || path === derivedPath && derivedBytes && current?.equals(derivedBytes)
        || [previous?.files[path], derivedOutputs[path], derivedEntries[path], derivedFiles[path], derivedCatalogs[path], derivedConfigFiles[path]].some(digest => digest && hash(current || '') === digest)
        || knownBlocks[path] && blockDigest(path, current || Buffer.alloc(0)) === knownBlocks[path];
      const appendBlock = mixedPaths.has(path) || canonicalEntrypoint(path) || path === '.gitignore' || path.endsWith('/.gitignore');
      const conflict = current && path !== statePath && !managed && !appendBlock;
      const changedBlock = current && knownBlocks[path] && !managed;
      if (conflict || changedBlock) conflicts.push(path);
      const migrated = migration?.files.find(item => item.target === path);
      changes.push({ path, action: current ? 'update' : 'create', content, beforeHash: current ? hash(current) : null, ...(migrated ? { mode: migrated.mode } : {}) });
    }
    const wholeRecords = [previous?.files || {}, derivedEntries, derivedFiles];
    for (const path of new Set(wholeRecords.flatMap(record => Object.keys(record)))) if (!desired.has(path)) {
      if (handled.has(path) || retiredClaude.has(path)) continue;
      if (preserveTracked(path) || versioned && mode === 'sync' && path.startsWith('.pbai4devs/')) continue;
      if (preserved.get(path)?.reason === 'zcode-agent-preserved') continue;
      if (path === '.gitignore' || path.endsWith('/.gitignore')) { if (read(target, path)) recordPreserved(path, 'existing-ignore'); continue; }
      // legacy-name: the migration handles the earlier folder.
      if (migration && path.startsWith('.pbai4devs/estado/')) continue;
      if (path === '.gitignore') { recordPreserved(path, 'project-owned'); continue; }
      if (aliasedEntrypoint(path)) continue;
      if (path.startsWith('.claude/rules/')) {
        if (synchronized.claudeRetiredTargets?.some(item => item.target === path)) continue;
        if (boundary(path) || read(target, path)) { if (active.roots.includes('.claude')) conflicts.push(path); recordPreserved(path, 'claude-metadata-unverified'); }
        continue;
      }
      const current = read(target, path); if (!current) continue;
      const known = wholeRecords.some(record => record[path] === hash(current));
      if (stagedContains(target, stagedHuman, path)) { recordPreserved(path, 'staged-content-differs'); continue; }
      if (!known) { recordPreserved(path, 'edited-managed-file'); continue; }
      changes.push({ path, action: 'remove', content: null, beforeHash: hash(current) });
    }
    for (const [recordedPath, digest] of Object.entries(knownBlocks)) {
      // legacy-name: the migration handles the earlier folder.
      if (migration && recordedPath.startsWith('.pbai4devs/estado/')) continue;
      const path = canonicalEntrypoint(recordedPath) ? entryPaths.get(canonicalEntrypoint(recordedPath)) : recordedPath;
      if (preserveTracked(path)) continue;
      if (desired.has(path) || handled.has(path)) continue;
      if (changes.some(change => change.path === path)) continue;
      if (preserved.get(path)?.reason === 'zcode-agent-preserved') continue;
      if (legacyCopilotPrompt(path)) {
        if (!boundary(path) && read(target, path)) recordPreserved(path, 'existing-file');
        continue;
      }
      if (unknownRemovedFiles.has(path)) { recordPreserved(path, 'removed-file-unverified'); continue; }
      if (path === '.gitignore' || path.endsWith('/.gitignore')) { if (read(target, path)) recordPreserved(path, 'existing-ignore'); continue; }
      if (path.startsWith('.claude/rules/')) {
        if (boundary(path) || read(target, path)) { if (active.roots.includes('.claude')) conflicts.push(path); recordPreserved(path, 'claude-metadata-unverified'); }
        continue;
      }
      const current = read(target, path); if (!current) continue;
      const source = current.toString('utf8');
      const block = path.endsWith('/.gitignore') ? extractBlock(source, '# BEGIN AGENT IGNORE', '# END AGENT IGNORE') : nativeToml(path) ? extractTomlManagedBlock(current) : extractManagedBlock(current);
      if (!block || blockDigest(path, current) !== digest) conflicts.push(path);
      if (!block) continue;
      let content = path.endsWith('/.gitignore') ? source.replace(block, '') : (nativeToml(path) ? stripTomlContent : stripManagedContent)(current, digest);
      let removable = path.endsWith('/.gitignore') && !content.trim();
      if (canonicalEntrypoint(path)) {
        const template = readFileSync(join(packageRoot, '.pbai4devs/templates/entrypoints', canonicalEntrypoint(path)), 'utf8');
        if (source === entryContent(null, template, previous?.language || language, canonicalEntrypoint(path))
          || isEarlierEntrypoint(current, digest, canonicalEntrypoint(path))) { content = ''; removable = true; }
      }
      changes.push({ path, action: removable ? 'remove' : 'update', content: removable ? null : Buffer.from(content), beforeHash: hash(current) });
    }
    const claudeScopeBoundaries = new Set();
    for (const omission of synchronized.claudeRetiredTargets || []) {
      const path = omission.target;
      if (retiredMirrors.has(path)) continue;
      if (preserveTracked(path)) { claudeScopeBoundaries.add(path); continue; }
      if (boundary(path)) { claudeScopeBoundaries.add(path); continue; }
      const item = stat(safePath(target, path));
      if (item && !item.isFile()) {
        recordPreserved(path, item.isDirectory() ? 'existing-directory' : 'non-file');
        if (active.roots.includes('.claude') && ['update', 'sync'].includes(mode)) conflicts.push(path);
        claudeScopeBoundaries.add(path);
        continue;
      }
      const current = read(target, path);
      if (!current) continue;
      if (omission.source === legacyClaudeGitSource && omission.trigger === 'model_decision'
        && canMigrateClaude(path, current, null)) {
        const index = planUntrack(target, { [path]: hash(current) });
        if (!index.paths.length && !index.conflicts.length) {
          observeNative(path, current);
          observeClaudeMigration(path);
          retiredClaude.add(path);
          changes.push({ path, action: 'remove', content: null, beforeHash: hash(current) });
          continue;
        }
      }
      conflicts.push(path); recordPreserved(path, 'claude-scope-preserved');
    }
    function nativeFiles(root) {
      if (boundary(root)) return [];
      const directory = stat(safePath(target, root));
      if (!directory?.isDirectory()) return [];
      const files = [];
      const visit = folder => {
        for (const name of readdirSync(safePath(target, folder)).sort()) {
          const path = `${folder}/${name}`;
          if (boundary(path)) continue;
          const info = stat(safePath(target, path));
          if (path.split('/').some(part => ignored.has(part))) continue;
          if (info?.isDirectory()) visit(path);
          else if (info?.isFile()) files.push(path);
        }
      };
      visit(root); return files;
    }
    // Unmarked customer rules are preserved without proving ownership.
    // As long as they exist, the active configuration is unknown and check/doctor
    // should continue to signal the risk, including after changing the selection.
    const retainedClaude = active.roots.includes('.claude') ? [] : scanRetainedClaude(target).filter(item => !retiredClaude.has(item.path));
    const retainedClaudeRules = retainedClaude.map(item => item.path);
    if (active.roots.includes('.claude')) {
      for (const path of [...claudeScopeBoundaries, ...legacyClaudeUnverified]) retainedClaudeRules.push(path);
      for (const [path, item] of preserved) {
        if ((path === '.claude' || path === '.claude/rules' || path.startsWith('.claude/rules/'))
          && ['symbolic-link', 'non-directory', 'non-file', 'existing-directory'].includes(item.reason)
        ) {
          if (!retainedClaudeRules.includes(path)) retainedClaudeRules.push(path);
          // Initial setup can preserve a pre-existing client boundary, but an
          // update must not report the rule scope as fully verified through it.
          if (path.startsWith('.claude/rules/') && ['update', 'sync'].includes(mode)) conflicts.push(path);
        }
      }
    }
    for (const item of retainedClaude) recordPreserved(item.path, item.reason);
    retainedClaudeRules.sort();
    if (active.roots.includes('.claude')) for (const item of scanRetainedClaude(target)) {
      const full = item.path;
      if (retiredClaude.has(full) || preserveTracked(full)) continue;
      if (item.reason === 'claude-scan-incomplete') {
        conflicts.push(full); recordPreserved(full, item.reason); continue;
      }
      if (item.reason !== 'claude-activation-unverified') {
        if (!retainedClaudeRules.includes(full)) retainedClaudeRules.push(full);
        recordPreserved(full, item.reason); continue;
      }
      if (desired.has(full) || legacyClaudeUnverified.has(full) || retiredClaude.has(full)) continue;
      const known = [previous?.files[full], derivedFiles[full], knownBlocks[full]].some(Boolean);
      if (!known) {
        const info = stat(safePath(target, full));
        if (!info?.isFile() || info.size > 1024 * 1024) {
          if (!retainedClaudeRules.includes(full)) retainedClaudeRules.push(full);
          recordPreserved(full, 'claude-scan-incomplete'); continue;
        }
        const current = read(target, full), text = current?.toString('utf8');
        if (!current) continue;
        if (!resemblesClaudeReference(full, text)) {
          if (mayReferenceClaudeRule(full, text)) {
            if (!retainedClaudeRules.includes(full)) retainedClaudeRules.push(full);
            recordPreserved(full, 'claude-scope-unverified');
          }
          continue;
        }
      }
      conflicts.push(full); recordPreserved(full, 'claude-metadata-unverified');
    }
    retainedClaudeRules.sort();
    for (const root of changingClients ? [] : active.roots) for (const full of nativeFiles(root)) {
      const path = full.slice(root.length + 1);
      if (!['skills', 'agents', 'commands', 'rules', 'instructions', 'prompts'].includes(path.split('/')[0])) continue;
      if (desired.has(full) || changes.some(change => change.path === full)) continue;
      if (preserveTracked(full)) continue;
      const current = read(target, full);
      const known = [previous?.files[full], derivedFiles[full]].some(digest => digest && digest === hash(current));
      if (preserved.has(full)) continue;
      if (!known || !generatedReference(current)) { recordPreserved(full, 'existing-file'); continue; }
      changes.push({ path: full, action: 'remove', content: null, beforeHash: hash(current) });
    }
    const removedPrompts = new Set(changes.filter(change => change.action === 'remove').map(change => change.path));
    const retainedCopilotPrompts = nativeFiles('.github/prompts').filter(path => legacyCopilotPrompt(path) && !removedPrompts.has(path));
    for (const path of retainedCopilotPrompts) {
      if (!preserved.has(path)) recordPreserved(path, 'legacy-copilot-prompt-preserved');
    }
    const legacy = '.pbai4devs/adapters/README.md', legacyRoot = '.pbai4devs/adapters';
    const legacyRootInfo = stat(join(target, legacyRoot));
    const legacyInfo = legacyRootInfo?.isDirectory() ? stat(join(target, legacy)) : null;
    if (legacyRootInfo && !legacyRootInfo.isDirectory()) recordPreserved(legacyRoot, legacyRootInfo.isSymbolicLink() ? 'symbolic-link' : 'existing-file');
    if (legacyInfo && !legacyInfo.isFile()) recordPreserved(legacy, legacyInfo.isSymbolicLink() ? 'symbolic-link' : 'existing-directory');
    const legacyContent = legacyInfo?.isFile() ? read(target, legacy) : null;
    if (legacyContent && (!versioned || mode === 'update') && !preserveTracked(legacy) && !changes.some(change => change.path === legacy)) {
      if (!stagedContains(target, stagedHuman, legacy) && previous?.files?.[legacy] === hash(legacyContent)) changes.push({ path: legacy, action: 'remove', content: null, beforeHash: hash(legacyContent) });
      else recordPreserved(legacy, stagedContains(target, stagedHuman, legacy) ? 'staged-content-differs' : 'existing-file');
    }
    for (const item of migration?.files || []) {
      if (protectedTracked(item.path) || protectedTracked(item.target)) fail('E_STAGED', 'Tracked legacy state files need manual migration.');
      changes.push({ path: item.path, action: 'remove', content: null, beforeHash: hash(item.content) });
    }
    // The generated catalogues must agree with the installed sources. A staged
    // deletion has no indexed bytes to overwrite; allow their regeneration only
    // when the current file exactly matches the previously owned digest.
    const generatedCatalogues = new Set(['.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/agents.json', '.pbai4devs/rules.json']);
    for (const change of changes) if (change.action === 'update' && generatedCatalogues.has(change.path)
      && stagedContains(target, stagedHuman.deleted || new Set(), change.path)
      && change.beforeHash && previous?.files?.[change.path] === change.beforeHash) change.stagedDeletionAllowed = true;
    for (const change of changes) {
      if (!stagedContains(target, stagedHuman, change.path)) continue;
      const current = read(target, change.path);
      if (change.action === 'update' && allowsStagedBlock(change.path, current, change.content, knownBlocks[change.path])) change.stagedBlockAllowed = true;
      if (change.action === 'remove' && migration) {
        const item = migration.files.find(file => file.path === change.path);
        const copy = item && changes.find(candidate => candidate.path === item.target && candidate.action === 'create');
        if (item && current?.equals(item.content) && copy?.content?.equals(item.content)
          && changes.indexOf(copy) < changes.indexOf(change)) change.stagedMigrationTarget = item.target;
      }
    }
    const backupNeeded = changes.some(change => change.beforeHash !== null);
    for (const path of unknownRemovedFiles) {
      if (changes.some(change => gitPathsOverlap(change.path, path, { root: target, allowMissingTarget: true }))) {
        conflicts.push(path); if (!preserved.has(path)) recordPreserved(path, 'removed-file-unverified');
      }
    }
    const protectedGitlinks = changes.filter(change => stagedContains(target, stagedHuman.gitlinks || new Set(), change.path));
    if (backupNeeded && stagedContains(target, stagedHuman.gitlinks || new Set(), installationBackupPath)) fail('E_STAGED', 'Backup would be inside a Git submodule; contents are preserved.');
    if (protectedGitlinks.length) fail('E_STAGED', 'A planned change is inside a Git submodule; its contents are preserved.');
    const stagedChanges = changes.filter(change => stagedContains(target, stagedHuman, change.path) && !change.stagedDeletionAllowed && !change.stagedBlockAllowed && !change.stagedMigrationTarget);
    if (stagedChanges.length) fail('E_STAGED', `Staged content differs from the working tree for planned changes: ${stagedChanges.map(change => `${change.action} ${change.path}`).join(', ')}. Preserve and review these paths before updating.`);
    // legacy-name: an earlier state folder moves to state/.
    assertNoNestedGit(target, [...changes.map(change => change.path), ...(migration?.directories || []).flatMap(item => [item.path, item.path.replace(/^\.pbai4devs\/estado/, '.pbai4devs/state')])]);
    if (backupNeeded) assertNoNestedGit(target, [installationBackupPath]);
    const retiredRoots = adapterRoots.filter(root => !active.roots.includes(root) && changes.some(change => change.action === 'remove' && change.path.startsWith(`${root}/`) && (previous?.files[change.path] || previous?.blocks[change.path])));
    const ownedOutputs = [...new Set([...synchronized.ownedOutputs, ...ownedEntrypoints, statePath])].filter(path => !mixedPaths.has(path) && !legacyClaudeUnverified.has(path) && !overlapsPreserved(path));
    // Ignore rules affect only untracked files. Never remove existing index
    // entries on behalf of the project; staged bytes are checked separately.
    const localIgnore = planLocalIgnore(target, { outputs: ownedOutputs, templateRoot: stage });
    const localIgnoreCheck = checkLocalIgnore(localIgnore, { replacedBlocks: replacedIgnoreBlocks(target, changes, previous) });
    const derivedFileDiagnostics = diagnosePreservedDerivedToml(derivedFiles, preserved, knownBlocks, path => read(target, path));
    const referencedRemoval = changes.find(({ path, action }) =>
      action === 'remove' && hasCatalogReference(target, projectCatalogReferences, path));
    if (referencedRemoval) fail('E_CONFLICT', `A project command still links to ${referencedRemoval.path}, which the update would remove. Update the command link before retrying.`);
    const hardlinkBlockers = changes.flatMap(change => {
      const info = stat(safePath(target, change.path));
      if (!info?.isFile()) return [];
      if (!Number.isSafeInteger(info.nlink) || info.nlink < 1) return [{ path: change.path, code: 'hardlink-unverified' }];
      return info.nlink > 1 ? [{ path: change.path, code: 'hardlink-shared' }] : [];
    });
    const ownerBlockers = changes.flatMap(change => {
      const issue = fileOwnerIssue(stat(safePath(target, change.path)));
      return issue ? [{ path: change.path, code: issue }] : [];
    });
    const aclBlockers = process.platform === 'darwin' ? changes.flatMap(change => {
      const file = safePath(target, change.path), info = stat(file);
      if (!info?.isFile()) return [];
      const acl = inspectMacAcl(file);
      const safeUpdate = change.action === 'update' && nativeMetadataCopySupported
        && acl === 'present' && inspectMacWriteProtection(file) === 'clear';
      return acl === 'empty' || safeUpdate ? [] : [{ path: change.path, code: acl === 'present' ? 'acl-present' : 'acl-unverified' }];
    }) : [];
    const linuxXattrChecks = process.platform === 'linux' ? changes.flatMap(change => {
      const file = safePath(target, change.path), info = stat(file);
      return info?.isFile() ? [{ path: change.path, action: change.action, status: inspectLinuxXattr(file) }] : [];
    }) : [];
    const xattrBlockers = linuxXattrChecks.filter(item => item.status === 'present'
      && !(item.action === 'update' && nativeMetadataCopySupported)).map(item => ({ path: item.path, code: 'xattr-present' }));
    if (process.platform === 'darwin') for (const { path, action } of changes) {
      const file = safePath(target, path);
      if (!stat(file)?.isFile()) continue;
      const code = inspectMacXattrBlocker(file, action === 'update' && nativeMetadataCopySupported, {
        allowSystemProvenance: action === 'remove' && legacyCopilotPrompt(path),
      });
      if (code) xattrBlockers.push({ path, code });
    }
    const xattrUnverified = linuxXattrChecks.filter(item => item.status !== 'present').map(item => item.path);
    assertTargetUnchanged(target, targetSnapshot);
    for (const [path, expected] of mcp.inputs) {
      const current = read(target, path);
      if (!sameBytes(expected, current)) fail('E_CHANGED', `MCP input changed after planning: ${path}`);
    }
    const removedPaths = new Set(changes.filter(change => change.action === 'remove').map(change => change.path));
    // A kit script the project edited keeps its earlier code, while the libraries it imports are the current ones.
    const keptScripts = !['init', 'update'].includes(mode) || !hasEarlierSync(target) ? []
      : [...preservedHub, ...moves.map(move => move.to)].filter(path => {
        if (!/^\.pbai4devs\/scripts\/(?!.*\/tests\/).*\.[cm]?js$/.test(path) || !supplied.has(path.slice(11))) return false;
        return !sameBytes(read(stage, path), read(packageRoot, path));
      }).sort();
    // A conflict means ownership or the managed bytes could not be proven.
    // Backups do not authorize replacing user content, even with --force.
    return { target, targetSnapshot, language, mode, versioned, clients: selected, changes, mcpDiagnostics: mcp.issues, mcpInputPaths: [...mcp.inputs.keys()], mcpRegistrations: mcp.registrations,
      projectCatalogReferences: [...projectCatalogReferences],
      keptMirrors: keptMirrors.filter(path => !removedPaths.has(path)), keptScripts,
      earlierNames: ['init', 'update'].includes(mode) && hasEarlierSync(target),
      stageDependencies: [...stageDependencies].map(([path, expectedHash]) => ({ path, expectedHash })), conflicts: [...new Set(conflicts)].sort(), canApply: !conflicts.length && !hardlinkBlockers.length && !ownerBlockers.length && !aclBlockers.length && !xattrBlockers.length, hardlinkBlockers, ownerBlockers, aclBlockers, xattrBlockers, xattrUnverified, manifest, retiredRoots, ownedOutputs, localIgnore, localIgnoreCheck, migration, fallbackChecks: [...fallbackChecks], fallbackOwnedPaths: ownedPaths, retainedClaudeRules, retainedCopilotPrompts, derivedFileDiagnostics, removalDiagnostics, scopeOmissions: (synchronized.scopeOmissions || []).map(item => (retainedClaudeRules.length || conflicts.some(path => path.startsWith('.claude/rules/'))) ? { ...item, status: 'activation-unverified' } : item), preserved: [...preserved.values()].sort((a, b) => a.path.localeCompare(b.path)) };
  } catch (error) { stageFailure = error; stageFailed = true; throw error; }
  finally {
    cleanupInstallationStage({
      stage, stageFailure, stageFailed, stageSyncError, stageSyncFailed,
      outputBoundaryFailure, outputBoundaryMayHaveStageEffects,
    });
  }
}
