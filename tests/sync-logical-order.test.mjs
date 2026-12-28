import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';

test("sync removes an obsolete reference before creating the new one and keeps human files", { timeout: 120000 }, t => {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'adk-sync-order-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  };
  const put = (path, content) => { const file = join(root, path); fs.mkdirSync(dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
  git('init', '-q');
  put('.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(`.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  put('.pbai4devs/skills/zeta/SKILL.md', '---\nname: zeta\ndescription: Old.\n---\n\n# Zeta\n');
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  const stale = join(root, '.claude/skills/zeta/SKILL.md'), created = join(root, '.claude/skills/alfa/SKILL.md');
  assert.ok(fs.existsSync(stale));
  put('.claude/skills/zeta/human-note.md', 'Own text.\n'); put('.gitignore', '# human rule\n');
  git('add', '-f', '--', '.claude/skills/zeta/human-note.md', '.gitignore');
  const index = fs.readFileSync(join(root, '.git/index')), ignore = fs.readFileSync(join(root, '.gitignore'));
  fs.rmSync(join(root, '.pbai4devs/skills/zeta'), { recursive: true });
  put('.pbai4devs/skills/alfa/SKILL.md', '---\nname: alfa\ndescription: New.\n---\n\n# Alfa\n');
  const originalRemove = fs.rmSync, originalOpen = fs.openSync, events = [];
  t.mock.method(fs, 'rmSync', (path, ...args) => { if (path === stale) events.push('remove'); return originalRemove(path, ...args); });
  t.mock.method(fs, 'openSync', (path, flags, ...args) => {
    const fd = originalOpen(path, flags, ...args);
    if (path === created && flags === 'wx') events.push('create');
    return fd;
  });
  syncBuiltinESMExports();
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  assert.deepEqual(events, ['remove', 'create']);
  assert.equal(fs.existsSync(stale), false); assert.equal(fs.existsSync(created), true);
  assert.equal(fs.readFileSync(join(root, '.claude/skills/zeta/human-note.md'), 'utf8'), 'Own text.\n');
  assert.deepEqual(fs.readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(fs.readFileSync(join(root, '.gitignore')), ignore);
});

test("sync creates shared parents only when needed and keeps the human directory", { timeout: 120000 }, t => {
  const root = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'adk-sync-parents-')));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); fs.rmSync(root, { recursive: true, force: true }); });
  const put = (path, content) => { const file = join(root, path); fs.mkdirSync(dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
  put('.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) {
    put(`.pbai4devs/templates/gitignore/${name}`, fs.readFileSync(new URL(`../.pbai4devs/templates/gitignore/${name}`, import.meta.url)));
  }
  for (const name of ['alfa', 'beta']) put(`.pbai4devs/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Test.\n---\n\n# ${name}\n`);
  put('.claude/human-note.md', 'Own content.\n');
  if (process.platform !== 'win32') fs.chmodSync(join(root, '.claude'), 0o700);
  const mode = fs.statSync(join(root, '.claude')).mode & 0o777;
  const originalMkdir = fs.mkdirSync, made = [];
  t.mock.method(fs, 'mkdirSync', (path, ...args) => {
    if (typeof path === 'string' && path.startsWith(join(root, '.claude') + sep)) made.push(path.slice(root.length + 1).split(sep).join('/'));
    return originalMkdir(path, ...args);
  });
  syncBuiltinESMExports();
  synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} });
  assert.deepEqual(made, ['.claude/skills', '.claude/skills/alfa', '.claude/skills/beta']);
  for (const name of ['alfa', 'beta']) assert.ok(fs.existsSync(join(root, `.claude/skills/${name}/SKILL.md`)));
  assert.equal(fs.readFileSync(join(root, '.claude/human-note.md'), 'utf8'), 'Own content.\n');
  assert.equal(fs.statSync(join(root, '.claude')).mode & 0o777, mode);
});
