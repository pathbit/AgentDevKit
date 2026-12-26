import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from 'node:fs';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { assertNoNestedGit } from '../../.pbai4devs/scripts/lib/git-environment.mjs';
import { openMcpConfig } from '../../.pbai4devs/scripts/lib/mcp-config-editor.mjs';
import {
  mcpManifestPath, mcpManifestMaxBytes, parseMcpManifest, parseMcpServerDefinition, validateMcpServer,
} from '../../.pbai4devs/scripts/lib/mcp-manifest.mjs';
import { text } from '../i18n.mjs';
import { nextCommand } from '../next.mjs';
import { applyPlan } from '../installation/apply.mjs';
import { fail, hash, nativeOutputBoundary, safePath, targetIdentity } from '../installation/filesystem.mjs';
import { stagedContains, stagedDivergences } from '../installation/git-index.mjs';

const emptyManifest = '{\n  "schemaVersion": 1,\n  "servers": {}\n}\n';
const sameFile = (left, right) => left.dev === right.dev && left.ino === right.ino
  && left.size === right.size && left.mtimeNs === right.mtimeNs && left.ctimeNs === right.ctimeNs;

function readConfiguration(file, { allowMissing = false } = {}) {
  let fd;
  try {
    const info = lstatSync(file, { bigint: true, throwIfNoEntry: false });
    if (!info && allowMissing) return null;
    if (!info?.isFile() || info.size > BigInt(mcpManifestMaxBytes)) {
      fail('E_MCP_CONFIG', 'Expected a regular MCP JSON file within the size limit.');
    }
    fd = openSync(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    const opened = fstatSync(fd, { bigint: true });
    if (!opened.isFile() || !sameFile(info, opened)) fail('E_CHANGED', 'The MCP JSON file changed while reading.');
    const bytes = Buffer.alloc(Number(opened.size) + 1);
    let received = 0;
    while (received < bytes.length) {
      const count = readSync(fd, bytes, received, bytes.length - received, null);
      if (!count) break;
      received += count;
    }
    if (received !== Number(opened.size) || !sameFile(opened, fstatSync(fd, { bigint: true }))) {
      fail('E_CHANGED', 'The MCP JSON file changed while reading.');
    }
    return bytes.subarray(0, received);
  } catch (error) {
    if (['E_MCP_CONFIG', 'E_CHANGED'].includes(error.code)) throw error;
    fail('E_MCP_CONFIG', 'Unable to read the MCP JSON file safely.');
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function inputServer(options, cwd) {
  if (options.mcpFrom !== undefined) return parseMcpServerDefinition(readConfiguration(resolve(cwd, options.mcpFrom)));
  if (options.mcpUrl !== undefined) return validateMcpServer({ type: 'http', url: options.mcpUrl });
  const [, command, ...args] = options.toolArgs;
  return validateMcpServer({ type: 'stdio', command, args });
}

function describeServers(servers) {
  return Object.entries(servers).map(([id, { type, clients }]) => ({ id, type, ...(clients ? { clients } : {}) }))
    .sort((left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
}

export function runMcpCommand(options, { target, language, projectLanguage, cwd, installed, versioned }) {
  const [action, id] = options.positionals;
  const targetSnapshot = targetIdentity(target);
  const routing = nativeOutputBoundary(target, mcpManifestPath, []);
  if (routing.blocked) fail(routing.reason === 'symbolic-link' ? 'E_SYMLINK' : 'E_PATH', `MCP manifest path is obstructed: ${routing.path}`);
  const before = readConfiguration(safePath(target, mcpManifestPath), { allowMissing: true });
  const { servers } = parseMcpManifest(before);
  const result = { mcpManifestPath, mcpAction: action, ...(id ? { mcpServerId: id } : {}) };
  const verification = {
    label: text(language, installed ? 'mcpReviewSync' : 'mcpReviewInit'),
    command: nextCommand(installed ? 'sync --dry-run' : 'init --dry-run', target, projectLanguage, process.platform, true),
    stage: 'revisao',
  };
  if (action === 'list') return {
    ...result, message: text(language, 'mcpList'), mcpServers: describeServers(servers),
    next: Object.keys(servers).length ? [verification] : [],
  };

  const original = Object.hasOwn(servers, id) ? servers[id] : null;
  const server = action === 'remove' ? null : inputServer(options, cwd);
  if (action === 'remove' && original === null) fail('E_MCP_MISSING', 'The MCP server ID was not found.');
  if (action === 'add' && original !== null && !isDeepStrictEqual(original, server)) {
    fail('E_MCP_EXISTS', 'The MCP server ID exists. Use mcp set to replace its definition explicitly.');
  }
  if (isDeepStrictEqual(original, server)) return {
    ...result, message: text(language, 'unchanged'), changed: false, plan: [], next: [verification],
  };
  const editor = openMcpConfig(before?.toString('utf8') ?? emptyManifest, 'json', ['servers']);
  const content = Buffer.from(editor.update(new Map([[id, server]])));
  parseMcpManifest(content);
  assertNoNestedGit(target, [mcpManifestPath]);
  const staged = stagedDivergences(target);
  if (stagedContains(target, staged, mcpManifestPath) || stagedContains(target, staged.gitlinks || new Set(), mcpManifestPath)) {
    fail('E_STAGED', 'The staged MCP manifest differs from the worktree.');
  }
  const change = {
    path: mcpManifestPath, action: before === null ? 'create' : 'update',
    beforeHash: before === null ? null : hash(before), content,
  };
  const plan = {
    target, targetSnapshot, language, versioned, mode: 'mcp',
    canApply: true, changes: [change], localIgnore: null,
    fallbackChecks: [[mcpManifestPath, routing]], fallbackOwnedPaths: [],
  };
  const summary = { ...result, plan: [{ path: change.path, action: change.action, conflict: false }], next: [verification] };
  if (options.dryRun) return { ...summary, message: text(language, 'mcpPreview'), changed: false };
  const { changed, backup } = applyPlan(plan);
  return {
    ...summary, message: text(language, 'mcpSaved'), changed, ...(backup ? { backup } : {}),
  };
}
