import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(repository, 'bin/agentdevkit.mjs');
const source = '.pbai4devs/agents/inventory-docs/AGENT.md';
const sidecar = '.pbai4devs/agents/inventory-docs/claude.yaml';
const target = '.claude/agents/inventory-docs.md';

const windows = process.platform === 'win32';
test("CLI and direct sync converge after metadata is added to an agent of the project", { timeout: windows ? 600000 : 300000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-agent-sidecar-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, value) => { const file = join(root, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, value); };
  const run = (program, args, timeout = 180000) => {
    const result = spawnSync(program, args, { cwd: root, encoding: 'utf8', timeout, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.error, undefined, `${args.join(' ')} (${timeout} ms): ${result.error?.message}`);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout;
  };
  const git = (...args) => run('git', args);
  const command = (...args) => {
    // Applying a staged sidecar can take over three minutes on hosted Windows.
    // Keep the original limit for Git, sync --check and the other commands.
    const budget = windows && args.length === 1 && args[0] === 'sync' ? 300000 : undefined;
    return JSON.parse(run(process.execPath, [cli, ...args, '--target', root, '--json'], budget));
  };
  const direct = (...args) => run(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--root', root, ...args]);
  git('init', '--quiet');
  put('.gitignore', '# human ignore\n');
  put('human.txt', 'staged\n');
  git('add', '--', '.gitignore', 'human.txt');
  put('human.txt', 'staged\nunstaged\n');
  command('init', '--agents', 'claude', '--yes');
  put('.claude/agents/human.md', '# Human agent\n\nDo not replace.\n');
  put(source, '---\nname: inventory-docs\ndescription: Lists synthetic documents.\n---\n\n# Inventory docs\n');
  git('add', '-f', '--', '.claude/agents/human.md', source);
  direct();
  assert.ok(existsSync(join(root, target)));
  const first = readFileSync(join(root, target));
  assert.doesNotMatch(first.toString('utf8'), /^tools:/m);
  put(sidecar, '---\nname: inventory-docs\ndescription: Lists synthetic documents.\ntools: Read, Grep, Glob\n---\n');
  git('add', '-f', '--', sidecar);
  const protectedPaths = ['.git/index', '.git/config', '.git/info/exclude', '.gitignore', 'human.txt', '.claude/agents/human.md', source, sidecar];
  const before = new Map(protectedPaths.map(path => [path, readFileSync(join(root, path))]));
  const unchanged = () => { for (const [path, bytes] of before) assert.deepEqual(readFileSync(join(root, path)), bytes, path); };
  assert.equal(command('sync').ok, true); unchanged();
  const expected = readFileSync(join(root, target));
  assert.match(expected.toString('utf8'), /^tools: Read, Grep, Glob$/m);
  assert.notDeepEqual(expected, first);
  for (let i = 0; i < 2; i++) {
    assert.equal(command('sync', '--check').ok, true);
    direct('--check');
    direct();
    assert.deepEqual(readFileSync(join(root, target)), expected);
    unchanged();
  }
  assert.equal(command('update').ok, true);
  assert.deepEqual(readFileSync(join(root, target)), expected);
  unchanged();
});
