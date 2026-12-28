// Releases before 0.0.5 wrote whole entry files (a title and the managed block) and recorded only the block.
import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/agentdevkit.mjs', import.meta.url));
const block = '<!-- BEGIN AGENTDEVKIT -->\n@AGENTS.md\n<!-- END AGENTDEVKIT -->';
// CLAUDE.md as release 0.0.2 wrote it.
const earlier = `---\ndescription: "Instruções do projeto para Claude."\n---\n\n# Instruções para Claude\n\n${block}\n`;

function earlierInstallation(t, content = earlier) {
  const target = realpathSync.native(mkdtempSync(join(tmpdir(), 'adk-early-')));
  t.after(() => rmSync(target, { recursive: true, force: true }));
  run(target, 'init', '--agents', 'claude', '--lang', 'pt');
  const current = readFileSync(join(target, 'CLAUDE.md'), 'utf8');
  const path = join(target, '.pbai4devs/state/agentdevkit.json');
  const state = JSON.parse(readFileSync(path, 'utf8'));
  delete state.files['CLAUDE.md'];
  state.blocks['CLAUDE.md'] = createHash('sha256').update(block).digest('hex');
  writeFileSync(path, `${JSON.stringify(state, null, 2)}\n`);
  writeFileSync(join(target, 'CLAUDE.md'), content);
  return { target, current };
}
function run(target, ...args) {
  const result = spawnSync(process.execPath, [bin, ...args, '--yes', '--json', '--target', target], { encoding: 'utf8', timeout: 300000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return JSON.parse(result.stdout);
}

test('an update replaces an unchanged whole entry file from before 0.0.5', t => {
  const { target, current } = earlierInstallation(t);
  run(target, 'update');
  assert.equal(readFileSync(join(target, 'CLAUDE.md'), 'utf8'), current);
});

test('removing the client removes its unchanged whole entry file from before 0.0.5', t => {
  const { target } = earlierInstallation(t);
  run(target, 'agents', 'remove', 'claude');
  assert.equal(existsSync(join(target, 'CLAUDE.md')), false);
});

test('an entry file with team text outside the block keeps it', t => {
  const changed = `${earlier}\nTeam rule: keep this.\n`;
  const updated = earlierInstallation(t, changed);
  run(updated.target, 'update');
  const content = readFileSync(join(updated.target, 'CLAUDE.md'), 'utf8');
  assert.ok(content.startsWith(earlier.slice(0, earlier.indexOf(block))), content);
  assert.ok(content.includes('Team rule: keep this.'), content);
  const removed = earlierInstallation(t, changed);
  run(removed.target, 'agents', 'remove', 'claude');
  assert.ok(readFileSync(join(removed.target, 'CLAUDE.md'), 'utf8').includes('Team rule: keep this.'));
});
