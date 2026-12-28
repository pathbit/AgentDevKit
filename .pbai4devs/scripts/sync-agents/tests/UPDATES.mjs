import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { adapterManifest } from '../../lib/adapters.mjs';
import { skill, source, read, write, run, snapshot, fixture, rejected, assertCheckReadonly } from './fixtures.mjs';

test('edited human metadata blocks sync; sources without conflicts still update', t => {
  const root = fixture(t);
  run(root);
  const editedPath = '.codex/commands/check.md';
  const human = read(root, editedPath).replace('description: Command.', 'description: Obsolete.\nlocal-only: true');
  write(root, editedPath, human);
  write(root, '.pbai4devs/commands/check/COMMAND.md', '---\nname: check-new\ndescription: Updated command.\n---\n\n# Command\n');
  write(root, '.pbai4devs/rules/example/RULE.md', '---\ntrigger: glob\nglobs: "**/*.ts"\ndescription: Updated rule.\n---\n\n# Rule\n');
  write(root, '.pbai4devs/agents/reviewer/AGENT.md', '---\nname: reviewer\ndescription: Updated profile.\n---\n\n# Reviewer\n');
  for (const force of [false, true]) {
    const before = snapshot(root), check = run(root, { check: true, force });
    assert.notEqual(check.exitCode, 0);
    assert.ok(check.conflictPaths.includes(editedPath));
    assert.deepEqual(snapshot(root), before);
    rejected(root, { force }, /User content preserved/);
    assert.equal(read(root, editedPath), human);
  }

  const clean = fixture(t);
  run(clean);
  write(clean, '.pbai4devs/commands/check/COMMAND.md', '---\nname: check-new\ndescription: Updated command.\n---\n\n# Command\n');
  write(clean, '.pbai4devs/rules/example/RULE.md', '---\ntrigger: glob\nglobs: "**/*.ts"\ndescription: Updated rule.\n---\n\n# Rule\n');
  write(clean, '.pbai4devs/agents/reviewer/AGENT.md', '---\nname: reviewer\ndescription: Updated profile.\n---\n\n# Reviewer\n');
  // The fixture removes the generated rule after a conservative refusal.
  const beforeCleanCheck = snapshot(clean), cleanCheck = run(clean, { check: true });
  assert.notEqual(cleanCheck.exitCode, 0);
  assert.deepEqual(cleanCheck.conflictPaths, ['.claude/rules/example/RULE.md']);
  assert.deepEqual(snapshot(clean), beforeCleanCheck);
  rejected(clean, {}, /User content preserved/);
  rmSync(join(clean, '.claude/rules/example/RULE.md'));
  run(clean);
  assert.match(read(clean, '.codex/commands/check.md'), /Updated command\./);
  assert.match(read(clean, '.codex/rules/example.md'), /trigger: glob\nglobs: "\*\*\/\*\.ts"/);
  assert.match(read(clean, '.codex/agents/reviewer.md'), /Updated profile\./);
  assert.match(read(clean, '.opencode/agents/reviewer/AGENT.md'), /edit: deny/);
  assert.match(read(clean, '.kimi-code/agents/reviewer.md'), /tools: \[Read, Grep, Glob\]/);
  assert.match(read(clean, '.github/instructions/demo.instructions.md'), /applyTo: '\*\*'/);
  assertCheckReadonly(clean, {}, 0);
});

test('updates sources, adds clients, removes resources and migrates from grouped to flat', t => {
  const root = fixture(t);
  run(root);
  write(root, source, skill.replace('Example.', 'Updated.'));
  write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf') + 'agent|.extra|flat\n');
  assertCheckReadonly(root);
  run(root);
  assert.match(read(root, '.extra/skills/demo/SKILL.md'), /Updated/);
  rmSync(join(root, '.pbai4devs/rules/example/RULE.md'));
  write(root, '.pbai4devs/mirrors.conf', read(root, '.pbai4devs/mirrors.conf').replace('agent|.claude\n', 'agent|.claude|flat\n'));
  assertCheckReadonly(root);
  rejected(root, { force: true }, /User content preserved/);
  // Removing the file simulates a manual decision; a hash match would not allow it.
  rmSync(join(root, '.claude/rules/example/RULE.md'));
  run(root);
  assert.equal(existsSync(join(root, '.claude/skills/project/demo/SKILL.md')), false);
  assert.ok(existsSync(join(root, '.claude/skills/project')));
  assert.ok(existsSync(join(root, '.claude/skills/demo/SKILL.md')));
  assert.equal(existsSync(join(root, '.codex/rules/example.md')), false);
  assert.deepEqual(JSON.parse(read(root, '.pbai4devs/rules.json')).entries, []);
  assertCheckReadonly(root, {}, 0);
});

test('without state or a manifest, only shared entry points are generated and only owned ones updated', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  rmSync(join(root, '.pbai4devs/mirrors.conf'));
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) write(root, `.pbai4devs/templates/entrypoints/${name}`, `---\ndescription: Entry point.\n---\n\n# ${name}\n`);
  write(root, 'CLAUDE.md', '# Human instructions\n');
  assertCheckReadonly(root, { generateEntrypoints: true });
  const first = run(root, { generateEntrypoints: true });
  assert.ok(first.ownedOutputs.includes('AGENTS.md'));
  assert.equal(first.ownedOutputs.includes('CLAUDE.md'), false);
  assert.equal(read(root, 'CLAUDE.md'), '# Human instructions\n');
  for (const path of ['.agents', '.claude', '.codex', '.gemini', 'GEMINI.md']) {
    assert.equal(existsSync(join(root, path)), false, path);
  }
  assertCheckReadonly(root, { generateEntrypoints: true }, 0);
  write(root, '.pbai4devs/templates/entrypoints/AGENTS.md', '---\ndescription: Entry point.\n---\n\n# Updated\n');
  run(root, { generateEntrypoints: true });
  assert.match(read(root, 'AGENTS.md'), /# Updated/);
  write(root, 'AGENTS.md', read(root, 'AGENTS.md') + '\nHuman text.\n');
  const second = run(root, { generateEntrypoints: true });
  assert.equal(second.ownedOutputs.includes('AGENTS.md'), false);
  assert.match(read(root, 'AGENTS.md'), /Human text/);
});

test('without state, a Codex manifest activates shared skills without an Antigravity entry point', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  for (const name of ['AGENTS.md', 'GEMINI.md']) write(root, `.pbai4devs/templates/entrypoints/${name}`, `---\ndescription: Entry point.\n---\n\n# ${name}\n`);
  write(root, '.pbai4devs/mirrors.conf', adapterManifest(root, { clients: ['codex'] }));
  const result = run(root, { generateEntrypoints: true });
  assert.ok(result.ownedOutputs.includes('AGENTS.md'));
  assert.ok(result.ownedOutputs.includes('.agents/skills/project/demo/SKILL.md'));
  assert.equal(existsSync(join(root, 'GEMINI.md')), false);
  assertCheckReadonly(root, { generateEntrypoints: true }, 0);
});

test('switching from Antigravity to Codex removes only intact derived projections', t => {
  const root = fixture(t, true);
  const config = '.pbai4devs/mirrors.conf';
  const edited = '.agents/agents.json';
  const retired = ['GEMINI.md', '.agents/skills.json', '.agents/rules.json'];
  write(root, source, skill);
  for (const name of ['AGENTS.md', 'GEMINI.md']) write(root, `.pbai4devs/templates/entrypoints/${name}`, `---\ndescription: Entry point.\n---\n\n# ${name}\n`);
  write(root, config, adapterManifest(root, { clients: ['antigravity'] }));
  run(root, { generateEntrypoints: true });
  for (const path of [...retired, edited]) assert.ok(existsSync(join(root, path)), path);
  const human = '{"entries":[],"note":"Kept by the team"}\n';
  write(root, edited, human);
  write(root, config, adapterManifest(root, { clients: ['codex'] }));
  assertCheckReadonly(root, { generateEntrypoints: true }, 1);
  const changed = run(root, { generateEntrypoints: true });
  for (const path of retired) assert.equal(existsSync(join(root, path)), false, path);
  assert.equal(read(root, edited), human);
  assert.ok(changed.preserved.some(item => item.path === edited));
  assert.ok(existsSync(join(root, '.agents/skills/project/demo/SKILL.md')));
  assertCheckReadonly(root, { generateEntrypoints: true }, 0);
});

test('Antigravity manifests follow grouped skills, rules and agents', t => {
  const root = fixture(t, true);
  write(root, source, skill);
  write(root, '.pbai4devs/rules/project/style/RULE.md', '---\ntrigger: always_on\ndescription: Style.\n---\n\n# Style\n');
  write(root, '.pbai4devs/agents/review/security/AGENT.md', '---\nname: security\ndescription: Profile.\n---\n\n# Profile\n');
  write(root, '.pbai4devs/mirrors.conf', 'agent|.agents|grouped\ndiscovery|.agents|antigravity\n');
  const before = snapshot(root);
  assert.equal(run(root, { check: true, generateEntrypoints: true }).exitCode, 1);
  assert.deepEqual(snapshot(root), before);
  run(root, { generateEntrypoints: true });
  assert.deepEqual(JSON.parse(read(root, '.agents/skills.json')).entries, [{ path: '.agents/skills/project/demo' }]);
  assert.deepEqual(JSON.parse(read(root, '.agents/rules.json')).entries, [{ path: '.agents/rules/project/style/RULE.md' }]);
  assert.deepEqual(JSON.parse(read(root, '.agents/agents.json')).entries, [{ path: '.agents/agents/review/security/AGENT.md' }]);
  write(root, '.pbai4devs/skills/project/new-skill/SKILL.md', skill.replace('name: demo', 'name: new-skill'));
  run(root, { generateEntrypoints: true });
  assert.equal(JSON.parse(read(root, '.agents/skills.json')).entries.length, 2);
  rmSync(join(root, '.pbai4devs/skills/project/demo'), { recursive: true });
  run(root, { generateEntrypoints: true });
  assert.deepEqual(JSON.parse(read(root, '.agents/skills.json')).entries, [{ path: '.agents/skills/project/new-skill' }]);
  assert.equal(existsSync(join(root, '.agents/skills/project/demo/SKILL.md')), false);
  assert.ok(existsSync(join(root, '.agents/skills/project/demo')));
  assertCheckReadonly(root, { generateEntrypoints: true }, 0);
});
