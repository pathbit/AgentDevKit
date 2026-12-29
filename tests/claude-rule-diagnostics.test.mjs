import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs, { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { main } from '../src/cli.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { resemblesClaudeReference } from '../.pbai4devs/scripts/lib/claude-retained.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { bin, legacy, pointer, put, read, linkDirectory, linkFile, git, fixture, cli, protectedGit, init, addOwnedLegacy } from './fixtures/claude-rule-cli.mjs';

test("selection reports a preserved rule symlink and keeps its target", t => {
  const root = fixture(t); init(root);
  const external = mkdtempSync(join(tmpdir(), 'adk-claude-external-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  const sentinel = join(external, 'sentinel.md'); writeFileSync(sentinel, '# External human content\n');
  const alt = '.claude/rules/human-link.md';
  if (!linkFile(t, sentinel, join(root, alt))) return;
  const before = protectedGit(root), identity = lstatSync(join(root, alt), { bigint: true });
  const selection = cli(root, 'agents', 'codex');
  assert.equal(selection.status, 0, JSON.stringify(selection.body));
  assert.ok(selection.body.retainedClaudeRules.includes(alt));
  assert.equal(readFileSync(sentinel, 'utf8'), '# External human content\n');
  assert.equal(lstatSync(join(root, alt), { bigint: true }).ino, identity.ino);
  assert.deepEqual(protectedGit(root), before);
  const diagnostic = cli(root, 'sync', '--check'); assert.equal(diagnostic.status, 1, JSON.stringify(diagnostic.body));
  assert.ok(diagnostic.body.retainedClaudeRules.includes(alt));
});

test("an unselected client with a symbolic link ancestor is reported as not verified", t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-external-root-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  assert.equal(cli(root, 'init', '--agents', 'codex').status, 0);
  writeFileSync(join(external, 'sentinel.md'), '# External\n');
  linkDirectory(external, join(root, '.claude'));
  const before = protectedGit(root), link = lstatSync(join(root, '.claude'), { bigint: true });
  const result = cli(root, 'sync', '--check');
  assert.equal(result.status, 1, JSON.stringify(result.body));
  assert.ok(result.body.retainedClaudeRules.includes('.claude'));
  const script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const direct = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.equal(readFileSync(join(external, 'sentinel.md'), 'utf8'), '# External\n');
  assert.equal(lstatSync(join(root, '.claude'), { bigint: true }).ino, link.ino);
  assert.deepEqual(protectedGit(root), before);
});

test("doctor keeps the legacy warning next to another issue and does not assume invalid state", t => {
  const root = fixture(t); init(root);
  const selected = cli(root, 'agents', 'codex');
  assert.equal(selected.status, 0, JSON.stringify(selected.body));
  assert.ok(selected.body.retainedClaudeRules.length > 0);
  const human = protectedGit(root);
  put(root, '.pbai4devs/INSTRUCTIONS.md', '# Synthetic human edit\n');
  const doctor = cli(root, 'doctor');
  assert.equal(doctor.status, 1, JSON.stringify(doctor.body));
  assert.ok(doctor.body.issues.some(issue => issue.path === '.pbai4devs/INSTRUCTIONS.md'));
  assert.ok(doctor.body.retainedClaudeRules.length > 0);
  assert.match(doctor.body.warnings.join(' '), /may still load globally/);
  assert.deepEqual(protectedGit(root), human);
  put(root, '.pbai4devs/state/agentdevkit.json', '{ invalid\n');
  const invalid = cli(root, 'doctor');
  assert.equal(invalid.status, 1, JSON.stringify(invalid.body));
  // An unreadable state records no language; the kit's AGENTS.md still names it.
  assert.equal(invalid.body.language, 'en');
  assert.match(invalid.body.warnings.join(' '), /Could not inspect Claude rules/);
  assert.deepEqual(protectedGit(root), human);
});

test("rules in ignored folders stay unverified after Claude is unselected", t => {
  const root = fixture(t); init(root);
  const selection = cli(root, 'agents', 'codex'); assert.equal(selection.status, 0, JSON.stringify(selection.body));
  for (const folder of ['node_modules', '.local', '.cache', 'opencode-loop']) put(root, `.claude/rules/${folder}/human.md`, '# Human rule\n');
  const before = protectedGit(root);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    for (const folder of ['node_modules', '.local', '.cache', 'opencode-loop']) assert.ok(result.body.retainedClaudeRules.includes(`.claude/rules/${folder}/human.md`));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("depth limit keeps the Claude scope unverified", t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  let folder = join(root, '.claude/rules');
  for (let i = 0; i < 66; i++) { folder = join(folder, 'd'); mkdirSync(folder, { recursive: true }); }
  const before = protectedGit(root);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.includes('.claude/rules'));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("an unreadable folder keeps the Claude scope unverified", t => {
  if (process.platform === 'win32' || process.getuid?.() === 0) return t.skip('Unix permissions do not apply');
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const blocked = join(root, '.claude/rules/unreadable'); mkdirSync(blocked, { recursive: true }); chmodSync(blocked, 0);
  try {
    const before = protectedGit(root);
    for (const args of [['doctor'], ['sync', '--check']]) {
      const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
      assert.ok(result.body.retainedClaudeRules?.includes('.claude/rules') || /Could not inspect Claude rules/.test((result.body.warnings || []).join(' ')), JSON.stringify(result.body));
      assert.deepEqual(protectedGit(root), before);
    }
  } finally { chmodSync(blocked, 0o700); }
});

test("entry limit keeps the Claude scope unverified", t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const directory = join(root, '.claude/rules/many'); mkdirSync(directory, { recursive: true });
  for (let i = 0; i < 10001; i++) writeFileSync(join(directory, `${i}.txt`), '');
  const before = protectedGit(root), result = cli(root, 'sync', '--check');
  assert.equal(result.status, 1, JSON.stringify(result.body));
  assert.ok(result.body.retainedClaudeRules.includes('.claude/rules'));
  assert.deepEqual(protectedGit(root), before);
});

test("direct sync --check detects Claude legacy after Claude is unselected and preserves Git", t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const before = protectedGit(root), script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const result = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /Claude scope not verified/); assert.deepEqual(protectedGit(root), before);
});

test("direct sync --check passes with no Claude legacy after installing only Codex", t => {
  const root = fixture(t); assert.equal(cli(root, 'init', '--agents', 'codex').status, 0);
  const before = protectedGit(root), script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const result = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.doesNotMatch(result.stdout, /Claude scope not verified/); assert.deepEqual(protectedGit(root), before);
});

test("init preserves a linked rules folder; checks report unknown scope and keep the target", t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-rule-boundary-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  const sentinel = join(external, 'sentinel.md'); writeFileSync(sentinel, '# External\n');
  mkdirSync(join(root, '.claude'), { recursive: true }); linkDirectory(external, join(root, '.claude/rules'));
  const before = protectedGit(root), link = lstatSync(join(root, '.claude/rules'), { bigint: true });
  const initial = cli(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
  assert.ok(initial.body.retainedClaudeRules.length); assert.ok(initial.body.scopeOmissions.every(x => x.status === 'activation-unverified'));
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.length); assert.match(result.body.warnings.join(' '), /globally/);
  }
  const script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const direct = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.equal(readFileSync(sentinel, 'utf8'), '# External\n'); assert.equal(lstatSync(join(root, '.claude/rules'), { bigint: true }).ino, link.ino);
  assert.deepEqual(protectedGit(root), before);
});

test("doctor and preview report a symbolic link as preserved without reading its destination", t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-symlink-reason-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  init(root);
  const sentinel = join(external, 'sentinel.md');
  writeFileSync(sentinel, 'external content\n');
  mkdirSync(dirname(join(root, legacy)), { recursive: true });
  if (!linkFile(t, sentinel, join(root, legacy))) return;
  const before = protectedGit(root), state = read(root, '.pbai4devs/state/agentdevkit.json');
  const link = lstatSync(join(root, legacy), { bigint: true });
  for (const args of [['doctor'], ['update', '--dry-run'], ['update', '--dry-run', '--force'], ['update'], ['update', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.preserved.some(item => item.path === legacy && item.reason === 'symbolic-link'), JSON.stringify(result.body.preserved));
    if (args[0] === 'doctor') assert.ok(result.body.issues.some(item => item.code === 'conflict' && item.path === legacy && item.preservationReason === 'symbolic-link'));
    if (args[0] === 'update') assert.ok(result.body.conflicts.includes(legacy), JSON.stringify(result.body.conflicts));
    assert.equal(readFileSync(sentinel, 'utf8'), 'external content\n');
    assert.equal(lstatSync(join(root, legacy), { bigint: true }).ino, link.ino);
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("update preserves a human file that blocks the Claude rule folder", t => {
  const root = fixture(t); init(root);
  const boundary = '.claude/rules/git', content = 'a human file, not a folder\n';
  put(root, boundary, content);
  const before = protectedGit(root), state = read(root, '.pbai4devs/state/agentdevkit.json');
  for (const args of [['doctor'], ['update', '--dry-run'], ['update', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.preserved.some(item => item.path === boundary && item.reason === 'non-directory'), JSON.stringify(result.body.preserved));
    if (args[0] === 'update') assert.ok(result.body.conflicts.includes(boundary), JSON.stringify(result.body.conflicts));
    assert.equal(read(root, boundary).toString(), content);
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("update reports a human folder with a Claude rule name and preserves its content", t => {
  const root = fixture(t); init(root);
  const directory = join(root, legacy), sentinel = join(directory, 'note.txt');
  mkdirSync(directory, { recursive: true }); writeFileSync(sentinel, 'human content\n');
  const before = protectedGit(root), state = read(root, '.pbai4devs/state/agentdevkit.json');
  for (const args of [['doctor'], ['update', '--dry-run'], ['update', '--force']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.preserved?.some(item => item.path === legacy && item.reason === 'existing-directory'), JSON.stringify(result.body));
    if (args[0] === 'update') assert.ok(result.body.conflicts.includes(legacy));
    assert.equal(readFileSync(sentinel, 'utf8'), 'human content\n');
    assert.deepEqual(read(root, '.pbai4devs/state/agentdevkit.json'), state);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("init preserves a human folder with a Claude rule name", t => {
  const root = fixture(t), directory = join(root, legacy), sentinel = join(directory, 'note.txt');
  mkdirSync(directory, { recursive: true }); writeFileSync(sentinel, 'human content\n');
  const before = protectedGit(root), result = cli(root, 'init', '--agents', 'claude');
  assert.equal(result.status, 0, JSON.stringify(result.body));
  assert.ok(result.body.preserved.some(item => item.path === legacy && item.reason === 'existing-directory'), JSON.stringify(result.body.preserved));
  assert.ok(result.body.scopeOmissions.every(item => item.status === 'activation-unverified'));
  assert.equal(readFileSync(sentinel, 'utf8'), 'human content\n');
  assert.deepEqual(protectedGit(root), before);
});

for (const record of ['files', 'blocks']) test(`a Claude rule with a ${record} record refuses a symbolic link without changing the destination`, { timeout: 180000 }, t => {
  const root = fixture(t), external = mkdtempSync(join(tmpdir(), 'adk-claude-claimed-link-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  init(root); addOwnedLegacy(root);
  const statePath = '.pbai4devs/state/agentdevkit.json', state = JSON.parse(read(root, statePath));
  if (record === 'blocks') { state.blocks[legacy] = state.files[legacy]; delete state.files[legacy]; }
  put(root, statePath, JSON.stringify(state, null, 2) + '\n');
  const sentinel = join(external, 'sentinel.md'), target = join(root, legacy);
  writeFileSync(sentinel, 'external content\n'); rmSync(target);
  if (!linkFile(t, sentinel, target)) return;
  const before = protectedGit(root), stateBefore = read(root, statePath), link = lstatSync(target, { bigint: true });
  for (const args of [['doctor'], ['update', '--dry-run']]) {
    const result = cli(root, ...args);
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.error?.code, 'E_SYMLINK', JSON.stringify(result.body));
    assert.equal(readFileSync(sentinel, 'utf8'), 'external content\n');
    assert.equal(lstatSync(target, { bigint: true }).ino, link.ino);
    assert.deepEqual(read(root, statePath), stateBefore);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("doctor keeps both error categories without exposing the fault content", async t => {
  const root = fixture(t); init(root); assert.equal(cli(root, 'agents', 'codex').status, 0);
  const before = protectedGit(root); put(root, '.pbai4devs/INSTRUCTIONS.md', '# Human change\n');
  const stagePrefix = join(fs.realpathSync(tmpdir()), 'agentdevkit-');
  const original = fs.writeFileSync; let output = '', code, injected = false;
  fs.writeFileSync = (file, ...args) => {
    if (typeof file === 'string' && file.startsWith(stagePrefix) && file.includes(`${sep}.pbai4devs${sep}`)) {
      injected = true;
      throw Object.assign(new Error('synthetic-secret-do-not-expose'), { code: 'EIO' });
    }
    return original(file, ...args);
  };
  syncBuiltinESMExports();
  try { code = await main(['doctor', '--target', root, '--json'], { stdout: { write: value => { output += value; } } }); }
  finally { fs.writeFileSync = original; syncBuiltinESMExports(); }
  assert.ok(injected, 'the copy to the private stage must fail in the fixture');
  const result = JSON.parse(output); assert.equal(code, 1, output);
  assert.ok(result.issues.some(issue => issue.path === '.pbai4devs/INSTRUCTIONS.md'));
  const issue = result.issues.find(issue => issue.code === 'claude-inspection-unverified');
  assert.equal(issue?.causeCode, 'EIO', output);
  assert.match(result.warnings.join(' '), /Could not inspect Claude rules/);
  assert.doesNotMatch(output, /synthetic-secret-do-not-expose/);
  assert.deepEqual(protectedGit(root), before);
});

test("direct sync with only a global rule reports cyclic, external, or dangling rule links", t => {
  for (const kind of ['cycle', 'external', 'dangling']) {
    const root = fixture(t), outside = mkdtempSync(join(tmpdir(), 'adk-claude-only-global-'));
    t.after(() => rmSync(outside, { recursive: true, force: true }));
    writeFileSync(join(outside, 'sentinel.md'), '# Outside\n');
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
    put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, '.pbai4devs/rules/demo/RULE.md', '---\ntrigger: always_on\ndescription: Rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    mkdirSync(join(root, '.claude'), { recursive: true });
    linkDirectory(kind === 'cycle' ? 'rules' : kind === 'external' ? outside : 'missing', join(root, '.claude/rules'));
    const before = protectedGit(root), link = lstatSync(join(root, '.claude/rules'), { bigint: true });
    let output = [];
    const applied = synchronize({ root, localIgnores: false, generateEntrypoints: false, output: line => output.push(line) });
    assert.equal(applied.exitCode, 0); assert.match(output.join('\n'), /Claude scope not verified/);
    output = [];
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => output.push(line) });
    assert.equal(check.exitCode, 1); assert.match(output.join('\n'), /Claude scope not verified/);
    assert.deepEqual(check.scopeOmissions, []);
    assert.equal(lstatSync(join(root, '.claude/rules'), { bigint: true }).ino, link.ino);
    assert.equal(readFileSync(join(outside, 'sentinel.md'), 'utf8'), '# Outside\n'); assert.deepEqual(protectedGit(root), before);
  }
});

test("only always_on or an explicit glob: init and checks detect an internal or root link", { timeout: 120000 }, t => {
  const bundle = mkdtempSync(join(tmpdir(), 'adk-claude-only-always-package-'));
  t.after(() => rmSync(bundle, { recursive: true, force: true }));
  for (const folder of ['.pbai4devs', 'src', 'bin']) fs.cpSync(resolve(folder), join(bundle, folder), {
    recursive: true, filter: source => !source.split(sep).some(part => ['.agent-tests', '.local', 'state', 'estado'].includes(part)),
  });
  fs.copyFileSync(resolve('package.json'), join(bundle, 'package.json'));
  fs.copyFileSync(resolve('LICENSE'), join(bundle, 'LICENSE'));

  const gitRule = join(bundle, '.pbai4devs/rules/git/RULE.md');
  const original = readFileSync(gitRule, 'utf8'); assert.match(original, /^trigger: model_decision$/m);
  writeFileSync(gitRule, original.replace(/^trigger: model_decision$/m, 'trigger: always_on'));
  const invoke = (root, ...args) => {
    const result = spawnSync(process.execPath, [join(bundle, 'bin/agentdevkit.mjs'), ...args, '--target', root, '--json'], { cwd: root, encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    assert.ok(!result.error, result.error?.message); return { status: result.status, body: JSON.parse(result.stdout) };
  };
  for (const kind of ['root-cycle', 'root-external', 'root-dangling', 'nested-global', 'nested-glob', 'root-file', 'nested-file']) {
    const root = fixture(t), outside = mkdtempSync(join(tmpdir(), 'adk-claude-always-external-'));
    t.after(() => rmSync(outside, { recursive: true, force: true })); writeFileSync(join(outside, 'sentinel.md'), '# External\n');
    mkdirSync(join(root, '.claude'), { recursive: true });
    const nested = kind.startsWith('nested-');
    if (nested) mkdirSync(join(root, '.claude/rules'), { recursive: true });
    if (kind === 'nested-glob') {
      const source = join(bundle, '.pbai4devs/rules/security/RULE.md'), content = readFileSync(source, 'utf8');
      writeFileSync(source, content.replace(/^trigger: always_on$/m, 'trigger: glob\nglobs: "src/**/*.js"'));
      writeFileSync(join(bundle, '.pbai4devs/rules/security/claude.yaml'), '---\npaths: ["src/**/*.js"]\n---\n');
    }
    const linkPath = nested ? '.claude/rules/security' : '.claude/rules';
    const target = kind === 'root-cycle' ? 'rules' : kind === 'root-dangling' ? 'missing' : outside;
    const fileBoundary = kind.endsWith('-file');
    if (fileBoundary) put(root, linkPath, '# Human file\n');
    else linkDirectory(target, join(root, linkPath));
    if (kind === 'root-file') git(root, 'add', '-f', '--', linkPath);
    const identity = lstatSync(join(root, linkPath), { bigint: true }), before = protectedGit(root);
    const initial = invoke(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
    assert.ok(initial.body.retainedClaudeRules.length, JSON.stringify(initial.body));
    assert.equal(initial.body.scopeOmissions?.length || 0, 0);
    for (const args of [['doctor'], ['sync', '--check']]) {
      const result = invoke(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
      assert.ok(result.body.retainedClaudeRules.length); assert.match(result.body.warnings.join(' '), /global/i);
    }
    const direct = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
    assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
    assert.equal(lstatSync(join(root, linkPath), { bigint: true }).ino, identity.ino);
    if (fileBoundary) assert.equal(read(root, linkPath).toString(), '# Human file\n');
    assert.equal(readFileSync(join(outside, 'sentinel.md'), 'utf8'), '# External\n'); assert.deepEqual(protectedGit(root), before);
  }
});

test('the full package detects an internal link of a global Claude rule in init and checks', t => {
  const root = fixture(t), outside = mkdtempSync(join(tmpdir(), 'adk-claude-stock-external-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const sentinel = join(outside, 'sentinel.md'); writeFileSync(sentinel, '# Outside\n');
  mkdirSync(join(root, '.claude/rules'), { recursive: true });
  const link = '.claude/rules/security'; linkDirectory(outside, join(root, link));
  const before = protectedGit(root), identity = lstatSync(join(root, link), { bigint: true });
  const initial = cli(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
  assert.ok(initial.body.retainedClaudeRules.includes(link));
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.includes(link)); assert.match(result.body.warnings.join(' '), /global/i);
  }
  const direct = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.equal(lstatSync(join(root, link), { bigint: true }).ino, identity.ino);
  assert.equal(readFileSync(sentinel, 'utf8'), '# Outside\n'); assert.deepEqual(protectedGit(root), before);
});

test("direct sync distinguishes irrelevant directory from obstructions in Claude destination", t => {
  for (const kind of ['empty-unrelated', 'empty-target', 'root-file', 'ancestor-file', 'staged-root-file']) {
    const root = fixture(t);
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
    put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, '.pbai4devs/rules/demo/RULE.md', '---\ntrigger: always_on\ndescription: Rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    if (kind === 'empty-unrelated') mkdirSync(join(root, '.claude/rules/empty'), { recursive: true });
    if (kind === 'empty-target') mkdirSync(join(root, '.claude/rules/demo/RULE.md'), { recursive: true });
    if (kind === 'root-file' || kind === 'staged-root-file') put(root, '.claude/rules', '# Human content\n');
    if (kind === 'ancestor-file') put(root, '.claude/rules/demo', '# Human content\n');
    if (kind === 'staged-root-file') git(root, 'add', '-f', '--', '.claude/rules');
    const before = protectedGit(root), human = kind.includes('root-file') ? read(root, '.claude/rules') : kind === 'ancestor-file' ? read(root, '.claude/rules/demo') : null;
    const applied = synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }); assert.equal(applied.exitCode, 0);
    let lines = [];
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => lines.push(line) });
    assert.equal(check.exitCode, kind === 'empty-unrelated' ? 0 : 1, `${kind}: ${lines.join('\n')}`);
    if (kind === 'empty-unrelated') assert.doesNotMatch(lines.join('\n'), /Claude scope not verified/);
    else assert.match(lines.join('\n'), /Claude scope not verified/);
    if (human) assert.deepEqual(read(root, kind.includes('root-file') ? '.claude/rules' : '.claude/rules/demo'), human);
    assert.deepEqual(protectedGit(root), before);
  }
});

test("the full package preserves a staged human file at the Claude rules root and warns", t => {
  const root = fixture(t), path = '.claude/rules'; put(root, path, '# Human\n'); git(root, 'add', '-f', '--', path);
  const before = protectedGit(root), bytes = read(root, path);
  const initial = cli(root, 'init', '--agents', 'claude'); assert.equal(initial.status, 0, JSON.stringify(initial.body));
  assert.ok(initial.body.retainedClaudeRules.length); assert.match(initial.body.warnings.join(' '), /global/i);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.ok(result.body.retainedClaudeRules.length); assert.match(result.body.warnings.join(' '), /global/i);
  }
  assert.deepEqual(read(root, path), bytes); assert.deepEqual(protectedGit(root), before);
});

test("legacy Claude files in ignored folders block sync without losing the record, even with force", t => {
  for (const folder of ['.local', '.cache', 'node_modules', 'opencode-loop']) {
    const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md';
    const custom = `.claude/rules/${folder}/legacy.md`, normal = '.claude/rules/demo/RULE.md';
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n');
    put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    const rule = trigger => `---\nname: Demo\ndescription: Synthetic\ntrigger: ${trigger}\n---\n\n# Demo\n`;
    put(root, source, rule('always_on'));
    put(root, '.pbai4devs/mirrors.conf', `agent|.claude|grouped\nnative|${custom}|${source}\n`);
    assert.equal(synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }).exitCode, 0);
    const prior = read(root, custom), identity = lstatSync(join(root, custom), { bigint: true });
    const statePath = '.pbai4devs/state/derived.json';
    assert.ok(Object.hasOwn(JSON.parse(read(root, statePath)).files, custom));
    rmSync(join(root, normal)); put(root, source, rule('manual')); put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    const derived = read(root, statePath), before = protectedGit(root);
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output() {} });
    assert.equal(check.exitCode, 1); assert.ok(check.scopeOmissions.some(item => item.status === 'activation-unverified'));
    for (const force of [false, true]) {
      assert.throws(() => synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} }), /preserved|conflict/i);
      assert.deepEqual(read(root, statePath), derived); assert.deepEqual(read(root, custom), prior);
      assert.equal(lstatSync(join(root, custom), { bigint: true }).ino, identity.ino); assert.deepEqual(protectedGit(root), before);
    }
  }
});

test('CLI and direct sync detect hidden legacy even when a human exclude ignores it', t => {
  const root = fixture(t); init(root);
  const source = '.pbai4devs/rules/demo/RULE.md', custom = '.claude/rules/.local/legacy.md', normal = '.claude/rules/demo/RULE.md';
  const rule = trigger => `---\nname: Demo\ndescription: Synthetic\ntrigger: ${trigger}\n---\n\n# Demo\n`;
  put(root, source, rule('always_on'));
  const configPath = '.pbai4devs/mirrors.conf', original = read(root, configPath).toString();
  put(root, configPath, `${original}native|${custom}|${source}\n`);
  assert.equal(synchronize({ root, localIgnores: false, generateEntrypoints: false, output() {} }).exitCode, 0);
  const prior = read(root, custom), identity = lstatSync(join(root, custom), { bigint: true });
  const statePath = '.pbai4devs/state/derived.json'; assert.ok(Object.hasOwn(JSON.parse(read(root, statePath)).files, custom));
  put(root, '.git/info/exclude', `${read(root, '.git/info/exclude').toString()}\n/.claude/rules/.local/\n`);
  rmSync(join(root, normal)); put(root, source, rule('manual')); put(root, configPath, original);
  const derived = read(root, statePath), before = protectedGit(root);
  for (const force of [false, true]) {
    assert.throws(() => synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} }), /preserved|conflict/i);
    assert.deepEqual(read(root, statePath), derived); assert.deepEqual(protectedGit(root), before);
  }
  const script = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const direct = spawnSync(process.execPath, [script, '--check'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const result = cli(root, ...args); assert.equal(result.status, 1, JSON.stringify(result.body));
    if (args[0] === 'doctor') { assert.ok(Array.isArray(result.body.issues), JSON.stringify(result.body)); assert.ok(result.body.issues.some(issue => issue.code === 'conflict' && issue.path === custom), JSON.stringify(result.body)); }
    else assert.ok(result.body.conflicts.includes(custom));
    assert.ok(result.body.scopeOmissions.some(item => item.source === source && item.status === 'activation-unverified'));
    assert.deepEqual(read(root, statePath), derived); assert.deepEqual(protectedGit(root), before);
  }
  assert.deepEqual(read(root, custom), prior); assert.equal(lstatSync(join(root, custom), { bigint: true }).ino, identity.ino);
});

test("legacy Claude state refuses invalid paths and ignored artifacts of other clients", t => {
  const root = fixture(t); init(root);
  const statePath = '.pbai4devs/state/derived.json', original = { schemaVersion: 1, entries: {} };
  const paths = ['.CLAUDE/rules/.local/legacy.md', '.claude/rules/.git/config.md', '.claude/rules/.local/../escape.md', '.codex/rules/.local/legacy.md', '.claude/rules/.local/README.md', '.claude/rules/.local/INSTRUCTIONS.md', '.claude/rules/README.md', '.claude/rules/INSTRUCTIONS.md'];
  for (const path of paths) {
    const forged = structuredClone(original); forged.files = { ...(forged.files || {}), [path]: 'a'.repeat(64) };
    put(root, statePath, JSON.stringify(forged, null, 2) + '\n');
    const before = protectedGit(root), result = cli(root, 'doctor');
    assert.equal(result.status, 1, JSON.stringify(result.body));
    assert.equal(result.body.error?.code, 'E_STATE', JSON.stringify(result.body));
    assert.deepEqual(protectedGit(root), before);
  }
});

test("a marker inside a fenced example neither adopts nor blocks a human document", t => {
  for (const folder of ['.local', '.cache', 'node_modules', 'opencode-loop']) {
    const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md', custom = `.claude/rules/${folder}/human.md`;
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n'); put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, source, '---\ntrigger: manual\ndescription: Human rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    const content = '# Human manual\n\n```md\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).\n```\n\n- ```md\n  <!-- gerado: sincronizar-agentes -->\n  Leia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).\n  ```\n';
    put(root, custom, content); const before = protectedGit(root);
    for (const force of [false, true]) {
      const result = synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} });
      assert.equal(result.exitCode, 0); assert.equal(read(root, custom).toString(), content); assert.deepEqual(protectedGit(root), before);
    }
    const lines = [];
    const check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => lines.push(line) });
    assert.equal(check.exitCode, 1); assert.match(lines.join('\n'), /Claude scope not verified/);
    const derived = JSON.parse(read(root, '.pbai4devs/state/derived.json'));
    assert.equal(Object.hasOwn(derived.files || {}, custom), false); assert.equal(Object.hasOwn(derived.blocks || {}, custom), false);
  }
});

test("real marker and pointer outside fence remain conflict without adoption", t => {
  const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md', custom = '.claude/rules/.local/legacy.md';
  put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
  put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n'); put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
  put(root, source, '---\ntrigger: manual\ndescription: Human rule.\n---\n\n# Rule\n');
  put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
  const content = '# Human note\n\n<!-- gerado: sincronizar-agentes -->\nLeia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md). Manual use.\n\nAdditional text.\n';
  put(root, custom, content); const before = protectedGit(root);
  for (const force of [false, true]) assert.throws(() => synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} }), /preserved|conflict/i);
  assert.equal(synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output() {} }).exitCode, 1);
  assert.equal(read(root, custom).toString(), content); assert.deepEqual(protectedGit(root), before);
  assert.equal(existsSync(join(root, '.pbai4devs/state/derived.json')), false);
});

test("pointer detection distinguishes common fences, lists, and an edited reference", () => {
  const target = '.claude/rules/.local/x.md', marker = '<!-- gerado: sincronizar-agentes -->';
  const pointer = 'Leia e siga [origem](../../../.pbai4devs/rules/demo/RULE.md).', body = marker + '\n' + pointer;
  const cases = [
    ['real', body, true], ['crlf', body.replaceAll('\n', '\r\n'), true],
    ['backticks', '```md\n' + body + '\n```', false], ['tildes', '~~~md\n' + body + '\n~~~', false],
    ['long opening', '````\n' + body + '\n```\n' + body, false], ['closed fence', '````\n' + body + '\n````\n' + body, true],
    ['unclosed tilde', '~~~~\n' + body + '\n~~~\n' + body, false], ['open', '~~~\n' + body, false],
    ['indented three', '   ```\n' + body + '\n   ```', false], ['indented four', '    ```\n    ' + marker + '\n    ' + pointer + '\n    ```', false],
    ['crlf fenced', ('```\n' + body + '\n```').replaceAll('\n', '\r\n'), false],
    ['list', '- ```md\n  ' + marker + '\n  ' + pointer + '\n  ```', false],
    ['ordered list', '1. ```md\n   ' + marker + '\n   ' + pointer + '\n   ```', false],
    ['tilde list', '- ~~~md\n  ' + marker + '\n  ' + pointer + '\n  ~~~', false],
    ['edited', marker + '\n' + pointer + ' Manual use.', true],
    ['nested list before the rule', '- List\n  - ```md\n    example\n    ```\n\n' + body, true],
    ['nested list with a fenced rule', '- List\n  - ```md\n    ' + marker + '\n    ' + pointer + '\n    ```', false],
    ['open fence', '```\nexample\n' + body, false],
    ['fenced marker', '```\n' + marker + '\n```\n' + pointer, false],
    ['fenced pointer', marker + '\n```\n' + pointer + '\n```', false],
  ];
  for (const [name, text, expected] of cases) assert.equal(resemblesClaudeReference(target, text), expected, name);
});

test("a YAML example and other Markdown forms are uncertain: no adoption and no sync block", t => {
  for (const kind of ['yaml', 'label', 'angle', 'reference']) {
    const root = fixture(t), source = '.pbai4devs/rules/demo/RULE.md', custom = '.claude/rules/.local/human.md';
    put(root, '.pbai4devs/templates/gitignore/agents.ignore', '# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n/cache/\n*.log\n');
    put(root, '.pbai4devs/templates/gitignore/clients.json', '{}\n'); put(root, '.pbai4devs/templates/gitignore/shared.ignore', '# Shared\n');
    put(root, source, '---\ntrigger: manual\ndescription: Human rule.\n---\n\n# Rule\n');
    put(root, '.pbai4devs/mirrors.conf', 'agent|.claude|grouped\n');
    const marker = '<!-- gerado: sincronizar-agentes -->', target = '../../../.pbai4devs/rules/demo/RULE.md';
    const body = kind === 'yaml' ? `---\ndescription: |\n  ${marker}\n  Leia e siga [origem](${target}).\n---\n\n# Human\n`
      : kind === 'label' ? `# Human\n${marker}\nLeia e siga [Origem](${target}).\n`
      : kind === 'angle' ? `# Human\n${marker}\nLeia e siga [origem](<${target}>).\n`
      : `# Human\n${marker}\nLeia e siga [origem][demo].\n\n[demo]: ${target}\n`;
    put(root, custom, body); const before = protectedGit(root);
    for (const force of [false, true]) {
      const result = synchronize({ root, force, localIgnores: false, generateEntrypoints: false, output() {} });
      assert.equal(result.exitCode, 0); assert.equal(read(root, custom).toString(), body); assert.deepEqual(protectedGit(root), before);
    }
    const lines = [], check = synchronize({ root, check: true, localIgnores: false, generateEntrypoints: false, output: line => lines.push(line) });
    assert.equal(check.exitCode, 1); assert.equal(check.conflicts, 0);
    const warning = lines.find(line => line.startsWith('Claude scope not verified'));
    assert.ok(warning); assert.doesNotMatch(warning, /conflicts/i);
    const derived = JSON.parse(read(root, '.pbai4devs/state/derived.json'));
    assert.equal(Object.hasOwn(derived.files || {}, custom), false); assert.equal(Object.hasOwn(derived.blocks || {}, custom), false);
  }
});
