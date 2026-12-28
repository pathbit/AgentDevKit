import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { syncBuiltinESMExports } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { applyPlan, planInstallation } from '../src/install.mjs';
import { synchronize } from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { classifyXattr, inspectLinuxXattr } from '../.pbai4devs/scripts/lib/xattr-probe.mjs';

const linuxOnly = process.platform !== 'linux' && 'The query requires the native Linux tools and extended attributes.';
const linuxCliOnly = linuxOnly || Number(process.versions.node.split('.')[0]) < 24 && 'The CLI and the synchronizer require Node.js 24 or later.';

function skipUnavailable(t, reason) {
  if (process.env.ADK_REQUIRE_LINUX_XATTR === '1') assert.fail(reason);
  t.skip(reason);
}

test("classification refuses errors and distinguishes empty and not empty output", () => {
  const result = { status: 0, stdout: Buffer.alloc(0), stderr: Buffer.alloc(0) };
  assert.equal(classifyXattr(result), 'empty');
  assert.equal(classifyXattr({ ...result, stdout: Buffer.from('attribute') }), 'present');
  for (const invalid of [{ ...result, status: 1 }, { ...result, stderr: Buffer.from('error') }, { ...result, signal: 'SIGTERM' }, { ...result, error: new Error('failure') }, null]) assert.equal(classifyXattr(invalid), 'unknown');
});

test('the Linux query identifies an attribute and fails closed without exposing its value', { skip: linuxOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-xattr-probe-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'file');
  writeFileSync(file, 'fixture');
  assert.equal(inspectLinuxXattr(file), 'unknown', 'an empty listing does not prove that no inaccessible attributes exist');
  const set = spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-fixture', '-v', 'synthetic-value', '--', file]);
  if (set.status !== 0) { skipUnavailable(t, 'The filesystem does not allow a test attribute.'); return; }
  assert.equal(inspectLinuxXattr(file), 'present');
  assert.equal(inspectLinuxXattr(join(root, 'missing')), 'unknown');
});

test("Linux query identifies ACL POSIX listable", { skip: linuxOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfacl', ['--version']).error) { skipUnavailable(t, 'The attr or acl tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-acl-probe-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'file');
  writeFileSync(file, 'fixture');
  assert.equal(inspectLinuxXattr(file), 'unknown');
  if (spawnSync('/usr/bin/setfacl', ['-m', 'u:12345:r--', '--', file]).status !== 0) { skipUnavailable(t, 'The filesystem does not allow a test ACL.'); return; }
  assert.equal(inspectLinuxXattr(file), 'present');
});

test("installer updates bytes and preserves preexisting Linux attribute", { skip: linuxCliOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-install-xattr-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'managed.txt'), original = Buffer.from('original\n');
  writeFileSync(file, original);
  if (spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-fixture', '-v', 'synthetic-value', '--', file]).status !== 0) { skipUnavailable(t, 'The filesystem does not allow a test attribute.'); return; }
  const plan = { target: root, canApply: true, language: 'en', changes: [{ path: 'managed.txt', action: 'update', content: Buffer.from('new\n'), beforeHash: createHash('sha256').update(original).digest('hex') }], localIgnore: { edits: [] }, retiredRoots: [] };
  assert.equal(applyPlan(plan).changed, true);
  assert.deepEqual(readFileSync(file), plan.changes[0].content);
  const attribute = spawnSync('/usr/bin/getfattr', ['--only-values', '-n', 'user.pathbit-fixture', '--', file], { encoding: 'utf8' });
  assert.equal(attribute.status, 0, attribute.stderr);
  assert.equal(attribute.stdout, 'synthetic-value');
});

test("installer refuses Linux attribute added before posting", { skip: linuxCliOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-xattr-publication-'));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  const file = join(root, 'managed.txt'), original = Buffer.from('original\n');
  writeFileSync(file, original);
  const plan = { target: root, canApply: true, language: 'en', changes: [{ path: 'managed.txt', action: 'update', content: Buffer.from('new\n'), beforeHash: createHash('sha256').update(original).digest('hex') }], localIgnore: { edits: [] }, retiredRoots: [] };
  const originalWrite = fs.writeFileSync;
  let injected = false;
  t.mock.method(fs, 'writeFileSync', (name, ...args) => {
    const result = originalWrite(name, ...args);
    if (!injected && String(name).includes(`${sep}stage${sep}${relative(root, file)}.agentdevkit-`)) {
      const set = spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-race', '-v', 'fixture', '--', file]);
      assert.equal(set.status, 0, 'the fixture must add the attribute');
      injected = true;
    }
    return result;
  });
  syncBuiltinESMExports();
  assert.throws(() => applyPlan(plan), error => error.code === 'E_PROTECTED_METADATA');
  assert.equal(injected, true);
  assert.deepEqual(readFileSync(file), original);
  assert.equal(inspectLinuxXattr(file), 'present');
  const attribute = spawnSync('/usr/bin/getfattr', ['--only-values', '-n', 'user.pathbit-race', '--', file], { encoding: 'utf8' });
  assert.equal(attribute.status, 0);
  assert.equal(attribute.stdout, 'fixture');
});

test("sync refuses added Linux attribute before posting", { skip: linuxCliOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-sync-xattr-publication-'));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const put = (name, content) => { const file = join(root, name); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); };
  assert.equal(spawnSync('git', ['init', '-q', '--template=', root]).status, 0);
  put('.gitignore', '# fixture\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put('.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(`.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  const source = '.pbai4devs/skills/demo/SKILL.md', pointer = '.claude/skills/demo/SKILL.md';
  put(source, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  assert.equal(synchronize(options).exitCode, 0);
  const file = join(root, pointer), original = readFileSync(file), index = readFileSync(join(root, '.git/index'));
  put(source, '---\nname: demo\ndescription: Changed.\n---\n\n# Demo\n');
  const originalWrite = fs.writeFileSync;
  let injected = false;
  t.mock.method(fs, 'writeFileSync', (name, ...args) => {
    const result = originalWrite(name, ...args);
    if (!injected && String(name).includes(`${sep}stage${sep}${relative(root, file)}.sync.`)) {
      const set = spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-race', '-v', 'fixture', '--', file]);
      assert.equal(set.status, 0, 'the fixture must add the attribute');
      injected = true;
    }
    return result;
  });
  syncBuiltinESMExports();
  assert.throws(() => synchronize({ ...options, force: true }), error => error.code === 'E_PROTECTED_METADATA');
  assert.equal(injected, true);
  assert.deepEqual(readFileSync(file), original);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(inspectLinuxXattr(file), 'present');
  const attribute = spawnSync('/usr/bin/getfattr', ['--only-values', '-n', 'user.pathbit-race', '--', file], { encoding: 'utf8' });
  assert.equal(attribute.status, 0);
  assert.equal(attribute.stdout, 'fixture');
});

test("installer preserves Linux attribute added before removal", { skip: linuxCliOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-xattr-remove-'));
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); rmSync(root, { recursive: true, force: true }); });
  const file = join(root, 'managed.txt'), original = Buffer.from('original\n');
  writeFileSync(file, original);
  const plan = { target: root, canApply: true, language: 'en', changes: [{ path: 'managed.txt', action: 'remove', content: null, beforeHash: createHash('sha256').update(original).digest('hex') }], localIgnore: { edits: [] }, retiredRoots: [] };
  const originalWrite = fs.writeFileSync;
  let injected = false;
  t.mock.method(fs, 'writeFileSync', (name, ...args) => {
    const result = originalWrite(name, ...args);
    if (!injected && String(name).includes('/.pbai4devs/.local/agentdevkit/backups/')) {
      const set = spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-remove', '-v', 'fixture', '--', file]);
      assert.equal(set.status, 0);
      injected = true;
    }
    return result;
  });
  syncBuiltinESMExports();
  assert.throws(() => applyPlan(plan), error => error.code === 'E_PROTECTED_METADATA');
  assert.equal(injected, true);
  assert.deepEqual(readFileSync(file), original);
  assert.equal(inspectLinuxXattr(file), 'present');
  const attribute = spawnSync('/usr/bin/getfattr', ['--only-values', '-n', 'user.pathbit-remove', '--', file], { encoding: 'utf8' });
  assert.equal(attribute.status, 0);
  assert.equal(attribute.stdout, 'fixture');
});

test("sync preserves added Linux attribute before removal", { skip: linuxCliOnly }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-sync-xattr-remove-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const put = (name, content) => { const file = join(root, name); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, content); };
  assert.equal(spawnSync('git', ['init', '-q', '--template=', root]).status, 0);
  put('.gitignore', '# fixture\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put('.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['agents.ignore', 'shared.ignore', 'local.ignore', 'clients.json']) put(`.pbai4devs/templates/gitignore/${name}`, readFileSync(join(repo, '.pbai4devs/templates/gitignore', name)));
  const source = '.pbai4devs/skills/demo/SKILL.md', pointer = '.claude/skills/demo/SKILL.md';
  put(source, '---\nname: demo\ndescription: Original.\n---\n\n# Demo\n');
  const options = { root, localIgnores: false, generateEntrypoints: false, output() {} };
  assert.equal(synchronize(options).exitCode, 0);
  const file = join(root, pointer), original = readFileSync(file), index = readFileSync(join(root, '.git/index'));
  rmSync(join(root, source));
  let injected = false;
  const output = message => {
    if (!injected && message.includes('Linux file extended attributes were not fully verified')) {
      const set = spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-remove', '-v', 'fixture', '--', file]);
      assert.equal(set.status, 0);
      injected = true;
    }
  };
  assert.throws(() => synchronize({ ...options, force: true, output }), error => error.code === 'E_PROTECTED_METADATA');
  assert.equal(injected, true);
  assert.deepEqual(readFileSync(file), original);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(inspectLinuxXattr(file), 'present');
  const attribute = spawnSync('/usr/bin/getfattr', ['--only-values', '-n', 'user.pathbit-remove', '--', file], { encoding: 'utf8' });
  assert.equal(attribute.status, 0);
  assert.equal(attribute.stdout, 'fixture');
});

test('a new Linux plan preserves the detected attribute and refuses the earlier plan', { skip: linuxCliOnly, timeout: 120000 }, t => {
  if (spawnSync('/usr/bin/getfattr', ['--version']).error || spawnSync('/usr/bin/setfattr', ['--version']).error) { skipUnavailable(t, 'The attr tools are unavailable.'); return; }
  const root = mkdtempSync(join(tmpdir(), 'adk-plan-xattr-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..'), cli = join(repo, 'bin/agentdevkit.mjs');
  const init = spawnSync(process.execPath, [cli, 'init', '--target', root, '--agents', 'claude', '--yes', '--json'], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(init.status, 0, init.stderr);
  const pointer = '.claude/skills/create-skill/SKILL.md', source = join(root, '.pbai4devs/skills/project/create-skill/SKILL.md'), file = join(root, pointer);
  const original = readFileSync(file), beforeSource = readFileSync(source, 'utf8');
  writeFileSync(source, beforeSource.replace(/^description: .+$/m, 'description: Changed synthetic description.'));
  const planBefore = planInstallation({ target: root, mode: 'sync', language: 'en' });
  assert.equal(planBefore.canApply, true);
  assert.ok(planBefore.xattrUnverified.includes(pointer));
  if (spawnSync('/usr/bin/setfattr', ['-n', 'user.pathbit-fixture', '-v', 'synthetic-value', '--', file]).status !== 0) { skipUnavailable(t, 'The filesystem does not allow a test attribute.'); return; }
  assert.throws(() => applyPlan(planBefore), error => error.code === 'E_PROTECTED_METADATA' && error.path === pointer);
  assert.deepEqual(readFileSync(file), original);
  const plan = planInstallation({ target: root, mode: 'sync', language: 'en' });
  assert.equal(plan.canApply, true);
  assert.ok(!plan.xattrBlockers.some(item => item.path === pointer));
  for (const args of [['sync', '--check'], ['sync']]) {
    const result = spawnSync(process.execPath, [cli, ...args, '--target', root, '--json'], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    assert.equal(result.status, args.includes('--check') ? 1 : 0, result.stderr);
    for (const value of ['user.pathbit-fixture', 'synthetic-value']) {
      assert.ok(!result.stdout.includes(value) && !result.stderr.includes(value), 'the diagnostic must not disclose the attribute name or value');
    }
    const data = JSON.parse(result.stdout);
    if (args.includes('--check')) assert.deepEqual(readFileSync(file), original);
    else assert.equal(data.changed, true);
  }
  assert.notDeepEqual(readFileSync(file), original);
  const attribute = spawnSync('/usr/bin/getfattr', ['--only-values', '-n', 'user.pathbit-fixture', '--', file], { encoding: 'utf8' });
  assert.equal(attribute.status, 0, attribute.stderr);
  assert.equal(attribute.stdout, 'synthetic-value');
});

test("CLI informs unchecked metadata when getfattr is missing", { skip: linuxCliOnly, timeout: 120000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'adk-no-getfattr-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..'), cli = join(repo, 'bin/agentdevkit.mjs');
  const hook = join(root, 'without-getfattr.mjs');
  writeFileSync(hook, `
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const exists = fs.existsSync;
fs.existsSync = path => path !== '/usr/bin/getfattr' && exists(path);
syncBuiltinESMExports();
`);
  const run = args => spawnSync(process.execPath, ['--import', pathToFileURL(hook).href, cli, ...args, '--target', root, '--json'], {
    encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(run(['init', '--agents', 'claude', '--yes']).status, 0);
  const pointer = '.claude/skills/create-skill/SKILL.md', file = join(root, pointer), source = join(root, '.pbai4devs/skills/project/create-skill/SKILL.md');
  const original = readFileSync(file), currentSource = readFileSync(source, 'utf8');
  writeFileSync(source, currentSource.replace(/^description: .+$/m, 'description: Changed synthetic description.'));
  const result = run(['sync', '--check']);
  assert.equal(result.status, 1);
  const data = JSON.parse(result.stdout);
  assert.ok(data.xattrUnverified.includes(pointer));
  assert.ok(data.warnings.some(message => /were not fully verified/.test(message)));
  assert.deepEqual(readFileSync(file), original);
  for (const [language, phrase] of [['pt', 'não foram totalmente verificados'], ['en', 'were not fully verified'], ['es', 'No se verificaron completamente']]) {
    const localized = run(['sync', '--check', '--lang', language]);
    assert.equal(localized.status, 1);
    const localizedData = JSON.parse(localized.stdout);
    assert.ok(localizedData.xattrUnverified.includes(pointer));
    assert.ok(localizedData.warnings.some(message => message.includes(phrase)));
    assert.deepEqual(readFileSync(file), original);
  }
  const applied = run(['sync']);
  assert.equal(applied.status, 0);
  const appliedData = JSON.parse(applied.stdout);
  assert.ok(appliedData.xattrUnverified.includes(pointer));
  assert.ok(appliedData.warnings.some(message => /were not fully verified/.test(message)));
});
