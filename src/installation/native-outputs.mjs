import { posix } from 'node:path';
import { canMigrateClaudeReference, isLegacyExact } from '../../.pbai4devs/scripts/lib/claude-legacy-exact.mjs';
import { legacyMarkers, legacyReference } from '../../.pbai4devs/scripts/lib/legacy-names.mjs';
import { divergentClaudeAgent, earlierWording, followedTarget, marker as generatedMarker } from '../../.pbai4devs/scripts/sync-agents/references.mjs';
import { canonicalEntrypoint, localizeReference, mergeManagedContent, nativeZcodeAgent } from '../../.pbai4devs/scripts/lib/managed-content.mjs';
import { hash, fail, read, sameBytes } from './filesystem.mjs';
import { stagedContains } from './git-index.mjs';
import { nativeMarkdown, blockDigest } from './ownership.mjs';

// A pointer written by an earlier version says the same thing with its own words.
const followedReference = new RegExp(`(?:^|\\n)(?:Read and follow \\[source\\]|${legacyReference.follow} \\[${legacyReference.label}\\])\\(([^)\\r\\n]+)\\)\\.\\n?$`);

export function reconcileNativeOutputs({
  target, stage, desired, previous, installedState, versioned, derived, unknownRemovedFiles,
  synchronized, initialStatePath, initialStateBytes, initialDerivedPath, initialDerivedBytes,
  stageDependencies, preservedHub, preserved, observeNative, recordPreserved,
  blockHash, stagedHuman, satisfiedReferences, mixedPaths, language, keptRecords, originals,
}) {
  const { entries: derivedEntries, outputs: derivedOutputs, blocks: derivedBlocks, files: derivedFiles,
    catalogs: derivedCatalogs, removedBlocks, removedFiles } = derived;
  const protectedClaude = new Set(), protectedUnknownRemoved = new Set(), protectedDivergedDerived = new Set(), legacyClaudeUnverified = new Set();
  const protectedClaudeAgents = new Set();
  const copilotCommandSkills = new Set(synchronized.commandSkillTargets ?? []);
  const protectedCopilotCommands = new Set([...copilotCommandSkills].filter(path => !desired.has(path)));
  const canMigrateClaude = (path, current, replacement) => canMigrateClaudeReference({
    target: path, current, replacement, recordedHash: derivedFiles[path] ?? previous?.files[path],
    blocked: installedState?.blocks?.[path] || derivedBlocks[path] || removedBlocks.includes(path) || Object.hasOwn(removedFiles, path),
  });
  function observeClaudeMigration(path) {
    const inputs = synchronized.claudeRuleInputs.get(path);
    if (!inputs?.length) fail('E_CHANGED', `Missing rule inputs for: ${path}`);
    stageDependencies.set(initialStatePath, initialStateBytes ? hash(initialStateBytes) : null);
    stageDependencies.set(initialDerivedPath, initialDerivedBytes ? hash(initialDerivedBytes) : null);
    for (const [input, usedBytes] of inputs) {
      const current = read(target, input);
      if (!usedBytes || preservedHub.has(input) && !sameBytes(current, originals.get(input) ?? usedBytes)) fail('E_CHANGED', `Rule input changed while planning: ${input}`);
      const digest = current ? hash(current) : null;
      if (stageDependencies.has(input) && stageDependencies.get(input) !== digest) fail('E_CHANGED', `Rule input changed while planning: ${input}`);
      stageDependencies.set(input, digest);
    }
  }
  for (const path of unknownRemovedFiles) {
    if (desired.has(path)) protectedUnknownRemoved.add(path);
  }
  for (const [path, content] of desired) {
    if (!nativeMarkdown(path) || canonicalEntrypoint(path)) continue;
    const current = read(target, path);
    observeNative(path, current);
    if (!current) continue;
    // A divergent earlier direct-sync record cannot authorise extending a
    // native agent or its YAML. Preserve bytes until a person can review.
    let confirmedBlock = false;
    if (blockHash(path)) {
      try { confirmedBlock = blockDigest(path, current) === blockHash(path); } catch { /* Preserve ambiguous content. */ }
    }
    if (derivedFiles[path] && hash(current) !== derivedFiles[path]
      && !confirmedBlock) {
      observeNative(path, current);
      protectedDivergedDerived.add(path); recordPreserved(path, 'derived-file-diverged');
      desired.delete(path); continue;
    }
    const legacyMatch = path.match(/^\.claude\/rules\/([a-z0-9-]+)\/RULE\.md$/);
    const sourcePath = legacyMatch ? `.pbai4devs/rules/${legacyMatch[1]}/RULE.md` : null;
    const actualSource = sourcePath && read(target, sourcePath), stagedSource = sourcePath && read(stage, sourcePath);
    if (legacyMatch && actualSource && stagedSource?.equals(actualSource)
      && isLegacyExact(actualSource, current, content, legacyMatch[1])
      && !stagedContains(target, stagedHuman, path) && !stagedContains(target, stagedHuman, sourcePath)
      && !previous?.files?.[path] && !previous?.blocks?.[path] && !derivedFiles[path] && !derivedBlocks[path]
      && !derivedEntries[path] && !derivedOutputs[path] && !derivedCatalogs[path]
      && !removedBlocks.includes(path) && !Object.hasOwn(removedFiles, path)) {
      observeNative(sourcePath, actualSource); stageDependencies.set(sourcePath, hash(actualSource)); stageDependencies.set(path, hash(current));
      recordPreserved(path, 'legacy-claude-scope-unverified'); satisfiedReferences.add(path); legacyClaudeUnverified.add(path); desired.delete(path); continue;
    }
    const known = [previous?.files[path], derivedFiles[path]].some(digest => digest && digest === hash(current));
    if (known) {
      if (path.startsWith('.claude/rules/') && !current.equals(content)) {
        if (canMigrateClaude(path, current, content)) observeClaudeMigration(path);
        else {
          protectedClaude.add(path); recordPreserved(path, 'claude-metadata-unverified'); desired.delete(path);
        }
      }
      continue;
    }
    if (path.startsWith('.claude/rules/')) {
      protectedClaude.add(path); recordPreserved(path, 'claude-scope-preserved');
      desired.delete(path);
      continue;
    }
    // A reference whose only difference is CRLF already satisfies the new
    // output. Preserve its bytes and avoid appending a duplicate block; this
    // comparison neither adopts the file nor permits its replacement.
    if (!installedState?.blocks?.[path]
      && !derivedFiles[path] && !derivedBlocks[path] && !derivedEntries[path] && !derivedOutputs[path] && !derivedCatalogs[path]
      && !removedBlocks.includes(path) && !Object.hasOwn(removedFiles, path)) {
      const text = current.toString('utf8'), normalized = Buffer.from(text.replaceAll('\r\n', '\n'));
      const record = installedState?.files?.[path], recorded = Boolean(record) && hash(normalized) === record;
      const leads = followedTarget(normalized.toString('utf8'));
      // The recorded pointer with converted line endings also stays when only its words are from an
      // earlier version: it leads to the same source.
      const same = normalized.equals(content);
      const equivalent = same ? !record || recorded : !path.startsWith('.claude/agents/') && recorded && leads !== null && leads === followedTarget(content.toString('utf8'));
      if (text.includes('\r\n') && Buffer.from(text).equals(current) && equivalent) {
        const match = normalized.toString('utf8').match(followedReference);
        let sourcePath;
        try { if (match) sourcePath = posix.normalize(posix.join(posix.dirname(path), decodeURIComponent(match[1]))); } catch { /* Ambiguous references remain on the normal preservation path. */ }
        if (sourcePath && /^\.pbai4devs\/(?:skills|agents|commands|rules)\/.+\/(?:SKILL|AGENT|COMMAND|RULE)\.md$/.test(sourcePath)) {
          const sourceBytes = read(target, sourcePath);
          if (preservedHub.has(sourcePath) && !sameBytes(sourceBytes, originals.get(sourcePath) ?? read(stage, sourcePath))) fail('E_CHANGED', `Source changed while planning: ${sourcePath}`);
          stageDependencies.set(path, hash(current));
          stageDependencies.set(sourcePath, sourceBytes ? hash(sourceBytes) : null);
          recordPreserved(path, 'existing-reference-satisfied');
          // The record stays while the words differ, so a later sync still recognizes the pointer.
          if (!same) keptRecords.set(path, record);
          satisfiedReferences.add(path); desired.delete(path); continue;
        }
      }
    }
    // Exact bytes satisfy discovery without transferring ownership.
    if (!installedState?.files?.[path] && !installedState?.blocks?.[path]
      && !derivedFiles[path] && !derivedBlocks[path] && !derivedEntries[path] && !derivedOutputs[path] && !derivedCatalogs[path] && !removedBlocks.includes(path)
      && !Object.hasOwn(removedFiles, path) && (current.equals(content) || current.equals(Buffer.from(earlierWording(content.toString('utf8')))))) {
      recordPreserved(path, 'existing-reference-satisfied');
      satisfiedReferences.add(path); desired.delete(path); continue;
    }
    if (!blockHash(path) && divergentClaudeAgent(path, current, installedState?.files?.[path])) {
      protectedClaudeAgents.add(path);
      recordPreserved(path, 'claude-agent-diverged'); desired.delete(path); continue;
    }
    if (nativeZcodeAgent(path)) {
      recordPreserved(path, 'zcode-agent-preserved'); desired.delete(path); continue;
    }
    if (copilotCommandSkills.has(path)) {
      protectedCopilotCommands.add(path);
      recordPreserved(path, 'copilot-command-skill-preserved'); desired.delete(path); continue;
    }
    if (versioned && !confirmedBlock) {
      recordPreserved(path, 'existing-file'); desired.delete(path); continue;
    }
    const source = content.toString('utf8');
    const marker = [generatedMarker, legacyMarkers.markdown].find(value => source.includes(value));
    if (!marker) fail('E_TEMPLATE', `Missing reference marker: ${path}`);
    const index = source.indexOf(marker);
    const body = localizeReference(source.slice(index + marker.length).trim(), language);
    const merged = mergeManagedContent(current, body, { expectedHash: blockHash(path) });
    desired.set(path, Buffer.from(merged.text)); mixedPaths.add(path); recordPreserved(path, 'existing-file-extended');
  }
  // Native discovery manifests must not advertise resources omitted at a human boundary.
  const overlapsPreserved = path => [...preserved.keys()].some(kept => !mixedPaths.has(kept) && !satisfiedReferences.has(kept) && (path === kept || path.startsWith(`${kept}/`) || kept.startsWith(`${path}/`)));
  for (const [path, content] of desired) if (/^\.agents\/(skills|rules|agents)\.json$/.test(path)) {
    const discovery = JSON.parse(content);
    discovery.entries = discovery.entries.filter(entry => !overlapsPreserved(entry.path));
    desired.set(path, Buffer.from(`${JSON.stringify(discovery, null, 2)}\n`));
  }
  const projectionConflicts = [...protectedClaude, ...protectedClaudeAgents, ...protectedUnknownRemoved, ...protectedDivergedDerived, ...protectedCopilotCommands];
  return { projectionConflicts, legacyClaudeUnverified, canMigrateClaude, observeClaudeMigration, overlapsPreserved };
}
