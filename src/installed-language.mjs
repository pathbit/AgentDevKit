import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const records = ['.pbai4devs/project.json', '.pbai4devs/state/agentdevkit.json', '.pbai4devs/estado/agentdevkit.json'];
const entry = path => { try { return lstatSync(path); } catch { return null; } };

// The language of a command without --lang: the one the project records; Portuguese for an installation
// that records none, because earlier versions started in Portuguese; English where nothing is installed yet.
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
  return installed ? 'pt' : 'en';
}
