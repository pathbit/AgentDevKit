import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { agentLanguageInstruction, extractManagedBlock, resolveEntrypoint } from '../.pbai4devs/scripts/lib/managed-content.mjs';

// legacy-name: an installation of an earlier version keeps its record.
const records = ['.pbai4devs/project.json', '.pbai4devs/state/agentdevkit.json', '.pbai4devs/estado/agentdevkit.json'];
const entry = path => { try { return lstatSync(path); } catch { return null; } };

// AGENTS.md says in which language agents answer: in the kit's block when the project had the file, or in
// the whole file when the kit wrote it.
function entryLanguage(target) {
  try {
    const path = join(target, resolveEntrypoint(target, 'AGENTS.md')), info = entry(path);
    if (!info?.isFile() || info.size > 16 * 1024 * 1024) return null;
    const content = readFileSync(path);
    const lines = (extractManagedBlock(content) ?? content.toString('utf8')).split(/\r\n|\r|\n/);
    return Object.keys(agentLanguageInstruction).find(language => lines.includes(agentLanguageInstruction[language])) ?? null;
  } catch { return null; }
}

// The language of a command without --lang: the one the project records, else the one of its AGENTS.md
// block; Portuguese for an installation that shows none, because earlier versions started in Portuguese;
// English where nothing is installed yet.
// A .pbai4devs/ folder made by hand is not an installation: every release installed INSTRUCTIONS.md.
export function installedLanguage(target) {
  let installed = entry(join(target, '.pbai4devs/INSTRUCTIONS.md'))?.isFile() ?? false;
  for (const record of records) {
    const info = entry(join(target, record));
    if (!info?.isFile()) continue;
    installed ||= record !== '.pbai4devs/project.json';
    if (info.size > 16 * 1024 * 1024) continue;
    try {
      const value = String(JSON.parse(readFileSync(join(target, record), 'utf8')).language).toLowerCase();
      if (value === 'pt' || value === 'pt-br') return 'pt';
      if (value === 'en' || value === 'es') return value;
    } catch { /* An unreadable record does not name a language. */ }
  }
  return installed ? entryLanguage(target) ?? 'pt' : 'en';
}
