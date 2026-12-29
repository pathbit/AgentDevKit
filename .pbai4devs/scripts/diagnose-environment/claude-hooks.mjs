import { closeSync, constants, fstatSync, lstatSync, openSync, opendirSync, readSync } from 'node:fs';
import { join } from 'node:path';

// Only these public event names can enter the report. Unknown keys may contain secrets.
// https://code.claude.com/docs/en/hooks
const events = new Set([
  'SessionStart', 'Setup', 'InstructionsLoaded', 'UserPromptSubmit', 'UserPromptExpansion',
  'PreSkillShellCommand', 'MessageDisplay', 'PreToolUse', 'PermissionRequest', 'PostToolUse',
  'PostToolUseFailure', 'PostToolBatch', 'PermissionDenied', 'Notification', 'SubagentStart',
  'SubagentStop', 'TaskCreated', 'TaskCompleted', 'Stop', 'StopFailure', 'Interrupt',
  'TeammateIdle', 'ConfigChange', 'CwdChanged', 'DirectoryAdded', 'FileChanged', 'WorktreeCreate',
  'WorktreeRemove', 'PreCompact', 'PostCompact', 'PreModelSwitch', 'PostModelSwitch', 'SessionEnd',
  'Elicitation', 'ElicitationResult',
]);
const requiredFields = new Map([
  ['command', ['command']], ['http', ['url']], ['prompt', ['prompt']], ['agent', ['prompt']],
  ['mcp_tool', ['server', 'tool']],
]);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const unverified = reason => ({ status: 'unverified', reason });

function inspectSettings(text) {
  let settings;
  try { settings = JSON.parse(text); } catch { return unverified('invalid-json'); }
  if (!record(settings) || ('hooks' in settings && !record(settings.hooks))
    || ('disableAllHooks' in settings && typeof settings.disableAllHooks !== 'boolean')) return unverified('invalid-settings');
  const counts = {};
  let handlers = 0, incomplete = false;
  for (const [event, groups] of Object.entries(settings.hooks || {})) {
    if (!events.has(event) || !Array.isArray(groups)) { incomplete = true; continue; }
    counts[event] = 0;
    for (const group of groups) {
      if (!record(group) || !Array.isArray(group.hooks) || ('matcher' in group && typeof group.matcher !== 'string')) {
        incomplete = true; continue;
      }
      for (const hook of group.hooks) {
        const fields = record(hook) && requiredFields.get(hook.type);
        if (!fields || !fields.every(key => typeof hook[key] === 'string' && hook[key].trim())) {
          incomplete = true; continue;
        }
        counts[event]++;
        handlers++;
      }
    }
  }
  const status = settings.disableAllHooks ? 'disabled' : handlers ? 'configured' : 'none';
  return { ...(incomplete ? unverified('unsupported-hook') : { status }),
    disableAllHooks: settings.disableAllHooks ?? null, handlers, events: counts };
}

const stat = path => lstatSync(path, { bigint: true, throwIfNoEntry: false });
const same = (a, b) => b && ['dev', 'ino', 'mode', 'nlink', 'size', 'mtimeNs', 'ctimeNs'].every(key => a[key] === b[key]);

// Check each parent before descending. Rechecks detect changes but are not an atomic traversal.
function inspectPath(parent, name, inspect) {
  try {
    if (!parent.stable()) return unverified('unsafe-path');
    const path = join(parent.path, name);
    const before = stat(path);
    if (!before) return { status: 'absent' };
    const stable = () => parent.stable() && same(before, stat(path));
    const result = inspect({ path, before, stable });
    return stable() ? result : unverified('changed');
  } catch { return unverified('read-error'); }
}

function inspectFile(parent, name, inspect) {
  return inspectPath(parent, name, ({ path, before, stable }) => {
    if (!before.isFile() || before.nlink !== 1n || !stable()) return unverified('unsafe-path');
    if (before.size > 65536n) return unverified('limit');
    const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0));
    try {
      const unchanged = () => stable() && same(before, fstatSync(fd, { bigint: true }));
      if (!unchanged()) return unverified('changed');
      const bytes = Buffer.alloc(Number(before.size));
      if (readSync(fd, bytes, 0, bytes.length, 0) !== bytes.length || !unchanged()) return unverified('changed');
      return inspect(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } finally { closeSync(fd); }
  });
}

// This is a frontmatter marker check, not a YAML parser or a claim about activation.
function inspectAgent(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0].trimEnd() !== '---') return unverified('frontmatter');
  const end = lines.findIndex((line, index) => index > 0 && line.trimEnd() === '---');
  if (end < 0) return unverified('frontmatter');
  return { marker: lines.slice(1, end).some(line => /^(?:hooks|"hooks"|'hooks')[ \t]*:/.test(line)) };
}

function inspectAgents(folder) {
  if (!folder.before.isDirectory() || !folder.stable()) return unverified('unsafe-path');
  const directory = opendirSync(folder.path);
  const result = { status: 'scanned', files: 0, markers: 0 };
  try {
    for (let index = 0; ; index++) {
      const entry = directory.readSync();
      if (!entry) return result;
      if (index >= 64) return { ...result, ...unverified('limit') };
      if (!/\.md$/i.test(entry.name)) continue;
      const item = inspectFile(folder, entry.name, inspectAgent);
      if (item.marker === undefined) Object.assign(result, unverified(item.reason || 'changed'));
      else { result.files++; if (item.marker) result.markers++; }
    }
  } finally { directory.closeSync(); }
}

export function inspectClaudeHooks(root) {
  const parent = { path: root, stable: () => stat(root)?.isDirectory() };
  const result = inspectPath(parent, '.claude', folder => {
    if (!folder.before.isDirectory()) return unverified('unsafe-path');
    return {
      project: inspectFile(folder, 'settings.json', inspectSettings),
      local: inspectFile(folder, 'settings.local.json', inspectSettings),
      agents: inspectPath(folder, 'agents', inspectAgents),
    };
  });
  return result.status ? { project: result, local: result, agents: result } : result;
}
