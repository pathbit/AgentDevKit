import { posix } from 'node:path';
import { fail, normalize } from './shared.mjs';
import { legacyMarkers, legacyReference } from '../lib/legacy-names.mjs';

export const marker = '<!-- generated: sync-agents -->';
export const tomlMarker = '# generated: sync-agents';
// Files written by earlier versions carry their own marker and reference line.
const markers = [marker, legacyMarkers.markdown], tomlMarkers = [tomlMarker, legacyMarkers.toml];
const referenceLine = new RegExp(`^(?:(?:Read and follow|Read|${legacyReference.follow}|${legacyReference.read}) \\[[^\\]]+\\]\\([^)]*\\))`
  + `(?: (?:when performing Git operations|${legacyReference.gitOperations}))?\\.$`);
// Where a generated pointer leads, in the words of this version or of an earlier one.
const followedLine = new RegExp(`(?:^|\\n)(?:(?:Read and follow \\[source\\]|${legacyReference.follow} \\[${legacyReference.label}\\])`
  + `\\(([^)\\r\\n]+)\\)\\.|@\\[(?:source|${legacyReference.label})\\]\\(([^)\\r\\n]+)\\))\\n?$`);
export const followedTarget = text => { const match = followedLine.exec(text); return match ? match[1] ?? match[2] : null; };
// A generated pointer as an earlier version wrote it: the same content with that version's words.
export const earlierWording = text => text.replace(marker, legacyMarkers.markdown)
  .replace('Read and follow [source]', `${legacyReference.follow} [${legacyReference.label}]`)
  .replace('@[source]', `@[${legacyReference.label}]`);
export const hasGeneratedMarker = text => text.split('\n').some(line => markers.includes(line))
  || tomlMarkers.some(candidate => text.startsWith(candidate + '\n'));
export const legacyCopilotPrompt = path => /^\.github\/prompts\/.+\.prompt\.md$/i.test(path);

// Call only after checking exact ownership and equivalent projections. A
// marker can prevent a duplicate pointer, never authorize a replacement.
export function divergentClaudeAgent(path, current, recorded) {
  return /^\.claude\/agents\/[^/]+\.md$/.test(path)
    && (Boolean(recorded) || hasGeneratedMarker(normalize(current.toString('utf8'))));
}

export function header(text) {
  const lines = normalize(text).split('\n');
  if (lines[0] !== '---') fail('Missing YAML front matter.');
  const end = lines.indexOf('---', 1);
  if (end < 0) fail('Unclosed YAML front matter.');
  return lines.slice(0, end + 1).join('\n') + '\n';
}

// The first plain paragraph stands on its own in Claude's system prompt.
// Keep Markdown links, code and longer procedures relative to AGENT.md.
const plainRole = /^[\p{L}\p{N}][\p{L}\p{N} ,.'’!?():;-]{0,499}$/u;
export function agentRole(sourceText) {
  const body = sourceText.slice(header(sourceText).length).trimStart();
  const paragraph = /^# [^\n]+\n\n([^\n]+(?:\n[^\n]+)*)/.exec(body)?.[1];
  const role = paragraph?.replaceAll('\n', ' ').trim();
  return role && plainRole.test(role) ? role : '';
}

// A matching format never grants ownership. Callers also verify recorded bytes.
function agentReference(body) {
  const lines = body.trim().split('\n');
  return lines.length === 6 && /^# .+/.test(lines[0]) && !lines[1] && plainRole.test(lines[2])
    && !lines[3] && markers.includes(lines[4]) && referenceLine.test(lines[5])
    && /\(\.\.\/\.\.\/\.pbai4devs\/agents\/[^()\s]+\/AGENT\.md\)\.$/.test(lines[5]);
}

// Accept only unambiguous quoted scalars for applyTo and optional description.
export function copilotApplyTo(text) {
  let front;
  try { front = header(text); } catch { return null; }
  const lines = front.trimEnd().split('\n').slice(1, -1);
  const fields = {};
  for (const line of lines) {
    const match = line.match(/^(applyTo|description):\s*(.*?)\s*$/);
    if (!match || Object.hasOwn(fields, match[1])) return null;
    const value = match[2]; let parsed;
    if (/^"(?:[^"\\]|\\.)*"$/.test(value)) {
      try { parsed = JSON.parse(value); } catch { return null; }
    } else if (/^'(?:[^']|'')*'$/.test(value)) parsed = value.slice(1, -1).replace(/''/g, "'");
    else return null;
    if (typeof parsed !== 'string' || !parsed.trim()) return null;
    fields[match[1]] = parsed;
  }
  return fields.applyTo || null;
}

export function isReference(text) {
  let body = normalize(text);
  // Recognize retired Gemini CLI output for ownership checks during migration.
  if (tomlMarkers.some(candidate => body.startsWith(candidate + '\n'))) {
    const lines = body.trimEnd().split('\n');
    if (lines.length !== 3 || !lines[1].startsWith('description = ') || !lines[2].startsWith('prompt = ')) return false;
    try {
      const description = JSON.parse(lines[1].slice('description = '.length));
      const prompt = JSON.parse(lines[2].slice('prompt = '.length));
      const match = typeof prompt === 'string' && prompt.match(/^@\{(\.pbai4devs\/commands\/[^{}\r\n]+\/COMMAND\.md)\}\n\n\{\{args\}\}$/);
      return typeof description === 'string' && Boolean(description.trim()) && Boolean(match) && !match[1].split('/').some(part => part === '..' || part === '.');
    } catch { return false; }
  }
  if (body.startsWith('---\n')) {
    try { body = body.slice(header(body).length); } catch { return false; }
    if (agentReference(body)) return true;
  }
  let title = false;
  const action = [];
  for (const line of body.split('\n')) {
    if (!line.trim() || markers.includes(line)) continue;
    if (!title && line.startsWith('# ')) { title = true; continue; }
    action.push(line);
  }
  const instruction = action.join(' ').replace(/\s+/g, ' ').replace(/\) \.$/, ').');
  return title && (referenceLine.test(instruction) || /^@\[[^\]\r\n]+\](?:\([^)]*\))?$/.test(instruction));
}

export function link(target, source) {
  return posix.relative(posix.dirname(target), source).split('/').map(part => encodeURIComponent(part).replace(/[!'()*]/g, character => '%' + character.charCodeAt(0).toString(16).toUpperCase())).join('/');
}
