// The language of a command without --lang, when no record of the installation names one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installedLanguage } from '../src/installed-language.mjs';
import { agentLanguageInstruction } from '../.pbai4devs/scripts/lib/managed-content.mjs';

const bin = fileURLToPath(new URL('../bin/agentdevkit.mjs', import.meta.url));
const put = (root, path, content) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), content); };
const statePath = '.pbai4devs/state/agentdevkit.json';

test('an installation whose state cannot be read still answers in its own language', t => {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'adk-language-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  put(root, '.pbai4devs/INSTRUCTIONS.md', '# Instructions\n');
  put(root, statePath, '{not json');
  assert.equal(installedLanguage(root), 'pt');
  for (const [language, line] of Object.entries(agentLanguageInstruction)) {
    put(root, 'AGENTS.md', `# Team\r\n\r\n<!-- BEGIN AGENTDEVKIT -->\r\n${line}\r\n<!-- END AGENTDEVKIT -->\r\n`);
    assert.equal(installedLanguage(root), language);
  }
  put(root, 'AGENTS.md', `# Team\n\n<!-- BEGIN AGENTDEVKIT -->\n${agentLanguageInstruction.en}\n<!-- END AGENTDEVKIT -->\n`);
  const result = spawnSync(process.execPath, [bin, 'doctor', '--target', root, '--json'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(JSON.parse(result.stdout).language, 'en', result.stdout);
  // A sentence the team wrote outside the kit's block says nothing about the installation.
  put(root, 'AGENTS.md', `# Team\n\n${agentLanguageInstruction.en}\n\n<!-- BEGIN AGENTDEVKIT -->\n${agentLanguageInstruction.pt}\n<!-- END AGENTDEVKIT -->\n`);
  assert.equal(installedLanguage(root), 'pt');
  // The file the kit wrote whole has no block.
  put(root, 'AGENTS.md', `# Agent instructions\n\n${agentLanguageInstruction.es}\n`);
  assert.equal(installedLanguage(root), 'es');
});
