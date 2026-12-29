import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { applyPlan, inspect, planInstallation } from '../src/install.mjs';
import { fixture, read, state, statePath, put, cli } from './fixtures/client-selection-helpers.mjs';

test("Codex uses a single skill route and migrates only intact kit pointers", async t => {
  for (const selection of ['codex', 'all']) await t.test(selection, t => {
    const root = fixture(t);
    const git = (...args) => {
      const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    };
    put(root, '.gitignore', '# human ignore\nnode_modules/\n');
    cli(root, ['init', '--agents', selection]);
    const source = '.agents/skills/project/create-skill/SKILL.md';
    const managed = '.codex/skills/project/create-skill/SKILL.md';
    const modified = '.codex/skills/project/create-agent/SKILL.md';
    const staged = '.codex/skills/project/create-rule/SKILL.md';
    const custom = '.codex/skills/custom/SKILL.md';
    const original = read(root, source);
    const recorded = state(root);
    for (const path of [managed, modified, staged]) {
      put(root, path, original);
      recorded.files[path] = createHash('sha256').update(original).digest('hex');
    }
    put(root, modified, `${original}\nHuman edit.\n`);
    git('add', '-f', '--', staged);
    put(root, staged, `${original}\nHuman staged-worktree difference.\n`);
    put(root, custom, '---\nname: custom\ndescription: Own skill.\n---\n\n# Custom\n');
    put(root, statePath, `${JSON.stringify(recorded, null, 2)}\n`);
    const beforeIndex = readFileSync(join(root, '.git/index'));
    const beforeIgnore = read(root, '.gitignore');
    const beforeModified = read(root, modified), beforeStaged = read(root, staged), beforeCustom = read(root, custom);
    const plan = cli(root, ['update', '--dry-run']);
    assert.ok(plan.plan.some(item => item.action === 'remove' && item.path === managed));
    assert.ok(!plan.plan.some(item => [modified, staged, custom].includes(item.path)));
    cli(root, ['update']);
    assert.equal(existsSync(join(root, managed)), false);
    assert.equal(read(root, modified), beforeModified);
    assert.equal(read(root, staged), beforeStaged);
    assert.equal(read(root, custom), beforeCustom);
    assert.equal(read(root, '.gitignore'), beforeIgnore);
    assert.deepEqual(readFileSync(join(root, '.git/index')), beforeIndex);
    assert.equal(read(root, source), original);
    cli(root, ['sync']);
    assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
    assert.equal(cli(root, ['doctor']).ok, true);
    assert.equal(cli(root, ['sync', '--check']).ok, true);
    assert.equal(existsSync(join(root, managed)), false);
    assert.equal(read(root, modified), beforeModified);
    assert.equal(read(root, staged), beforeStaged);
    assert.equal(read(root, custom), beforeCustom);
  });
});


test("Codex fails without changing the project when both routes are blocked", t => {
  const root = fixture(t);
  put(root, '.gitignore', '# project\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, '.agents/skills/quality', 'primary human\n');
  put(root, '.codex/skills/quality', 'fallback human\n');
  const beforeIndex = readFileSync(join(root, '.git/index'));
  const result = cli(root, ['init', '--agents', 'codex'], 1);
  assert.match(result.error.detail, /Skill unavailable/);
  assert.equal(read(root, '.agents/skills/quality'), 'primary human\n');
  assert.equal(read(root, '.codex/skills/quality'), 'fallback human\n');
  assert.equal(read(root, '.gitignore'), '# project\n');
  assert.deepEqual(readFileSync(join(root, '.git/index')), beforeIndex);
  assert.equal(existsSync(join(root, '.pbai4devs')), false);
});

test('init followed by agents none restores CLAUDE.md byte for byte', t => {
  for (const original of ['# Guidance\n\nTeam rule.\n', '# Guidance\r\n\r\nTeam rule.\r\n']) {
    const root = fixture(t);
    put(root, 'AGENTS.md', '# Team\n');
    put(root, 'CLAUDE.md', original);
    cli(root, ['init', '--agents', 'claude']);
    assert.match(read(root, 'CLAUDE.md'), /<!-- BEGIN AGENTDEVKIT -->/);
    cli(root, ['agents', 'none']);
    assert.deepEqual(readFileSync(join(root, 'CLAUDE.md')), Buffer.from(original));
  }
});

test('a staged file that ends with a blank line receives and loses the block', t => {
  const root = fixture(t), original = '# Guidance\n\nTeam rule.\n\n';
  put(root, 'AGENTS.md', '# Team\n'); put(root, 'CLAUDE.md', '# Staged version\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', 'AGENTS.md', 'CLAUDE.md']).status, 0);
  put(root, 'CLAUDE.md', original);
  cli(root, ['init', '--agents', 'claude']);
  assert.ok(read(root, 'CLAUDE.md').startsWith(original));
  assert.match(read(root, 'CLAUDE.md'), /<!-- BEGIN AGENTDEVKIT -->/);
  cli(root, ['agents', 'none']);
  // The installed text is the same for one and for two final line breaks, so removal leaves one.
  assert.equal(read(root, 'CLAUDE.md'), original.slice(0, -1));
});

test("Codex keeps a human skill on the native route and switches the selection with the fallback", t => {
  const root = fixture(t), primary = '.agents/skills/quality/plan-qa/SKILL.md';
  const human = '---\nname: plan-qa\ndescription: Human plan.\n---\n\n# Human QA\n\nPreserve my work.\n';
  put(root, '.gitignore', '# project\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, primary, human);
  const index = readFileSync(join(root, '.git/index'));
  cli(root, ['init', '--agents', 'codex']);
  assert.ok(read(root, primary).startsWith(human));
  assert.match(read(root, primary), /\.pbai4devs\/skills\/quality\/plan-qa\/SKILL\.md/);
  assert.equal(existsSync(join(root, '.codex/skills/quality/plan-qa/SKILL.md')), false);
  assert.equal(cli(root, ['doctor']).ok, true);
  cli(root, ['agents', 'claude']);
  assert.equal(read(root, primary), human);
  cli(root, ['agents', 'codex']);
  assert.ok(read(root, primary).startsWith(human));
  assert.equal(existsSync(join(root, '.codex/skills/quality/plan-qa/SKILL.md')), false);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, '.gitignore'), '# project\n');
});

test("a concurrent change of the obstruction stops the plan before writing", async t => {
  for (const scenario of ['appears', 'removed', 'replaced']) await t.test(scenario, t => {
    const root = fixture(t), obstacle = '.agents/skills/quality';
    put(root, '.gitignore', '# project\n');
    assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
    if (scenario !== 'appears') put(root, obstacle, 'human obstacle\n');
    const plan = planInstallation({ target: root, clients: ['codex'] });
    const beforeIndex = readFileSync(join(root, '.git/index'));
    if (scenario === 'appears') put(root, obstacle, 'new human obstacle\n');
    else if (scenario === 'removed') rmSync(join(root, obstacle));
    else { rmSync(join(root, obstacle)); put(root, obstacle, 'replacement obstacle\n'); }
    assert.throws(() => applyPlan(plan), { code: 'E_CHANGED' });
    assert.equal(existsSync(join(root, '.pbai4devs')), false);
    assert.equal(read(root, '.gitignore'), '# project\n');
    assert.deepEqual(readFileSync(join(root, '.git/index')), beforeIndex);
    if (scenario !== 'removed') assert.match(read(root, obstacle), /obstacle/);
  });
});

test("a derived tombstone does not hide a different hash or a recreated human file", t => {
  const root = fixture(t), obstacle = '.agents/skills/quality';
  const fallback = '.codex/skills/quality/plan-qa/SKILL.md';
  put(root, obstacle, 'human obstacle\n');
  cli(root, ['init', '--agents', 'codex']);
  const original = read(root, fallback), digest = createHash('sha256').update(original).digest('hex');
  const derived = '.pbai4devs/state/derived.json';
  rmSync(join(root, fallback));
  const setDerived = removedFiles => put(root, derived, JSON.stringify({ schemaVersion: 1, entries: {}, removedFiles }));
  setDerived({ [fallback]: digest });
  assert.ok(!inspect(root).issues.some(issue => issue.path === fallback));
  put(root, fallback, '---\nname: human\ndescription: Recreated.\n---\n\n# Human\n');
  const human = read(root, fallback);
  assert.ok(inspect(root).issues.some(issue => issue.path === fallback && issue.code === 'modified'));
  assert.equal(read(root, fallback), human);
  rmSync(join(root, fallback));
  setDerived({ [fallback]: 'f'.repeat(64) });
  assert.throws(() => inspect(root), { code: 'E_STATE' });
  setDerived({ [fallback]: 'not-a-hash' });
  assert.throws(() => inspect(root), { code: 'E_STATE' });
  setDerived({ '.pbai4devs/skills/project/create-skill/SKILL.md': digest });
  assert.throws(() => inspect(root), { code: 'E_STATE' });
});

test("standalone sync does not remove a fallback with a different staged human change", t => {
  const root = fixture(t), obstacle = '.agents/skills/quality';
  const fallback = '.codex/skills/quality/plan-qa/SKILL.md';
  put(root, '.gitignore', '# human\n');
  put(root, obstacle, 'human obstacle\n');
  cli(root, ['init', '--agents', 'codex']);
  const original = read(root, fallback);
  assert.equal(spawnSync('git', ['-C', root, 'add', '-f', '--', fallback]).status, 0);
  const human = `${original}\nHuman worktree change.\n`;
  put(root, fallback, human);
  const index = readFileSync(join(root, '.git/index')), ignore = read(root, '.gitignore');
  rmSync(join(root, obstacle));
  const sync = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs')], { cwd: root, encoding: 'utf8', timeout: 180000 });
  assert.equal(sync.status, 0, sync.stderr || sync.stdout);
  assert.equal(read(root, fallback), human);
  assert.ok(existsSync(join(root, '.agents/skills/quality/plan-qa/SKILL.md')));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, '.gitignore'), ignore);
  assert.ok(inspect(root).issues.some(issue => issue.path === fallback && issue.code === 'modified'));
});

test("an obstruction on an already managed route fails without discarding human content", t => {
  const root = fixture(t), path = '.agents/skills/quality';
  put(root, '.gitignore', '# human\n');
  cli(root, ['init', '--agents', 'codex']);
  renameSync(join(root, path), join(root, 'preserved-test-owned-skills'));
  put(root, path, 'human replacement\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  const index = readFileSync(join(root, '.git/index'));
  const sync = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs')], { cwd: root, encoding: 'utf8', timeout: 180000 });
  assert.notEqual(sync.status, 0);
  const doctor = cli(root, ['doctor'], 1);
  assert.equal(doctor.ok, false);
  assert.equal(read(root, path), 'human replacement\n');
  assert.ok(existsSync(join(root, 'preserved-test-owned-skills/plan-qa/SKILL.md')));
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, '.gitignore'), '# human\n');
  rmSync(join(root, path));
  renameSync(join(root, 'preserved-test-owned-skills'), join(root, path));
  assert.equal(cli(root, ['doctor']).ok, true);
});

test("CLI sync restores the native route after the obstruction is removed", t => {
  const root = fixture(t), obstacle = '.agents/skills/quality';
  const primary = '.agents/skills/quality/plan-qa/SKILL.md';
  const fallback = '.codex/skills/quality/plan-qa/SKILL.md';
  put(root, '.gitignore', '# human\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, obstacle, 'human obstacle\n');
  cli(root, ['init', '--agents', 'codex']);
  assert.ok(existsSync(join(root, fallback)));
  const index = readFileSync(join(root, '.git/index'));
  rmSync(join(root, obstacle)); // The obstruction belongs to the fixture.
  assert.equal(cli(root, ['sync']).ok, true);
  assert.ok(existsSync(join(root, primary)));
  assert.equal(existsSync(join(root, fallback)), false);
  assert.equal(cli(root, ['doctor']).ok, true);
  assert.equal(cli(root, ['sync', '--check']).ok, true);
  assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, '.gitignore'), '# human\n');
});

test('update consolidates the tombstone without rewriting a recreated human skill or unknown fields', t => {
  const root = fixture(t), obstacle = '.agents/skills/quality';
  const fallback = '.codex/skills/quality/plan-qa/SKILL.md';
  const derivedPath = '.pbai4devs/state/derived.json';
  put(root, '.gitignore', '# human\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, obstacle, 'human obstacle\n');
  cli(root, ['init', '--agents', 'codex']);
  rmSync(join(root, obstacle));
  const syncScript = join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
  const sync = (...args) => spawnSync(process.execPath, [syncScript, ...args], { cwd: root, encoding: 'utf8', timeout: 180000 });
  assert.equal(sync().status, 0);
  assert.equal(sync('--check').status, 0);
  assert.equal(cli(root, ['doctor']).ok, true);
  const record = JSON.parse(read(root, derivedPath));
  assert.ok(record.removedFiles[fallback]);
  const raw = read(root, derivedPath).replace(/\n}\n$/, ',\n  "humanNote" : { "escaped" : "a\\u0062", "list": [1, {"x":"y"}] }\n}\n');
  put(root, derivedPath, raw);
  const human = '---\nname: human-recreated\ndescription: Human skill.\n---\n\n# My skill\n';
  put(root, fallback, human);
  assert.equal(cli(root, ['doctor'], 1).ok, false);
  assert.equal(spawnSync('git', ['-C', root, 'add', '-f', '--', derivedPath]).status, 0);
  put(root, derivedPath, raw.replace('"list": [1', '"list": [2'));
  const index = readFileSync(join(root, '.git/index')), dirty = read(root, derivedPath);
  const refused = cli(root, ['update'], 1);
  assert.equal(refused.error.code, 'E_STAGED');
  assert.equal(read(root, derivedPath), dirty);
  assert.equal(read(root, fallback), human);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  put(root, derivedPath, raw); // Restore only this test-owned staged fixture.
  cli(root, ['update']);
  assert.equal(read(root, fallback), human);
  const updated = read(root, derivedPath);
  assert.ok(updated.includes('"humanNote" : { "escaped" : "a\\u0062", "list": [1, {"x":"y"}] }'));
  assert.equal(Object.hasOwn(JSON.parse(updated), 'removedFiles'), false);
  assert.equal(cli(root, ['doctor']).ok, true);
  const check = sync('--check');
  assert.equal(check.status, 0, check.stderr || check.stdout);
  const verifier = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/check-resources/SCRIPT.mjs')], { cwd: root, encoding: 'utf8', timeout: 180000 });
  assert.equal(verifier.status, 0, verifier.stderr || verifier.stdout);
  assert.equal(cli(root, ['update', '--dry-run']).plan.length, 0);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, '.gitignore'), '# human\n');
});

test('sync preserves human metadata bytes when it adds and removes tombstones', t => {
  const root = fixture(t), derived = '.pbai4devs/state/derived.json';
  const primary = '.agents/skills/quality/plan-qa/SKILL.md';
  const fallback = '.codex/skills/quality/plan-qa/SKILL.md';
  put(root, '.gitignore', '# human\n');
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore']).status, 0);
  put(root, '.agents/skills/quality', 'human obstacle\n');
  cli(root, ['init', '--agents', 'codex']);
  const sync = (...args) => spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), ...args], { cwd: root, encoding: 'utf8', timeout: 180000 });
  const raw = '{\n  "schemaVersion": 1,\n  "entries": {},\n  "humanNote" : { "escaped" : "a\\u0062", "list": [1, {"x":"y"}] }\n}\n';
  put(root, derived, raw);
  const humanNote = '"humanNote" : { "escaped" : "a\\u0062", "list": [1, {"x":"y"}] }';
  const index = readFileSync(join(root, '.git/index'));
  assert.ok(existsSync(join(root, fallback)));
  assert.equal(read(root, '.agents/skills/quality'), 'human obstacle\n');
  rmSync(join(root, '.agents/skills/quality'));
  const recovered = sync();
  assert.equal(recovered.status, 0, recovered.stderr || recovered.stdout);
  assert.equal(existsSync(join(root, fallback)), false);
  assert.ok(existsSync(join(root, primary)));
  assert.ok(read(root, derived).includes(humanNote));
  assert.ok(JSON.parse(read(root, derived)).removedFiles[fallback]);
  const check = sync('--check');
  assert.equal(check.status, 0, check.stderr || check.stdout);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.equal(read(root, '.gitignore'), '# human\n');
});
