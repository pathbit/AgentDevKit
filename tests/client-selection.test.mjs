import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { main, parseArgs } from '../src/cli.mjs';
import { selectClientsFromMenu } from '../src/cli/client-menu.mjs';

import { fixture, read, state, statePath, put, cli } from './fixtures/client-selection-helpers.mjs';

test('the keyboard menu marks multiple clients and restores terminal input', async () => {
  const choices = [{ id: 'codex', name: 'Codex' }, { id: 'claude', name: 'Claude' }];
  const output = new PassThrough();
  let rendered = '';
  output.on('data', chunk => { rendered += chunk; });
  const openMenu = (language, initial = []) => {
    const input = new PassThrough();
    input.setRawMode = mode => { input.isRaw = mode; };
    return { input, result: selectClientsFromMenu({ input, output, choices, initial, language }) };
  };
  const first = openMenu('pt');
  first.input.write(' \x1b[B \r');
  assert.deepEqual(await first.result, ['codex', 'claude']);
  assert.equal(first.input.isRaw, false);
  assert.equal(first.input.readableFlowing, false);
  assert.match(rendered, /\[x\] Claude/);

  const all = openMenu('en', ['all']);
  all.input.write('\r');
  assert.deepEqual(await all.result, ['all']);
  const none = openMenu('en', ['codex']);
  none.input.write(' \r');
  assert.deepEqual(await none.result, ['none']);

  const second = openMenu('es', ['claude']);
  second.input.write('\x03');
  await assert.rejects(second.result, { code: 'E_CANCELLED', exitCode: 130 });
  assert.equal(second.input.isRaw, false);
  assert.match(rendered, /Elige los agentes de código/);
});

test('cancelling an onboarding question leaves the project alone', async t => {
  for (const [name, cancel] of [
    ['Ctrl-C', input => input.write('\x03')],
    ['Ctrl-D', input => input.write('\x04')],
    ['end of input', input => input.end()],
  ]) for (const [question, args, cancelled] of [
    // The language is a line question. Without --agents the agents question follows it, in the language just answered:
    // the keyboard menu, or another line question when the terminal cannot show it (TERM=dumb).
    ['language', ['--agents', 'codex'], /Selection cancelled\./],
    ['agents', [], /Selección cancelada\./],
  ]) await t.test(`${name} at the ${question} question`, { timeout: 5000 }, async subtest => {
    const root = fixture(subtest);
    const input = new PassThrough();
    input.isTTY = true;
    input.setRawMode = mode => { input.isRaw = mode; };
    const output = new PassThrough();
    output.isTTY = true;
    output.columns = 80;
    let rendered = '';
    let answerSent = false;
    let interrupted = false;
    output.on('data', chunk => {
      rendered += chunk;
      if (!answerSent && rendered.includes('Idioma / Language')) {
        answerSent = true;
        setImmediate(() => question === 'language' ? cancel(input) : input.write('es\r'));
      }
      if (!interrupted && /Elige los agentes de código|Agentes \(IDs separados por coma/.test(rendered)) {
        interrupted = true;
        setImmediate(() => cancel(input));
      }
    });
    const status = await main(['init', '--target', root, ...args], {
      stdin: input, stdout: output, stderr: { isTTY: false, write: assert.fail },
    });
    assert.equal(status, 130, rendered);
    assert.match(rendered, cancelled);
    assert.equal(input.isRaw, false);
    assert.deepEqual(readdirSync(root).filter(name => name !== '.git'), []);
  });
});

function ruleSnapshot(root) {
  const result = [];
  function visit(relative) {
    for (const entry of readdirSync(join(root, relative), { withFileTypes: true })) {
      const path = `${relative}/${entry.name}`, absolute = join(root, path);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) result.push([path, readFileSync(absolute).toString('base64'), statSync(absolute).mode & 0o777]);
      else assert.fail(`Unexpected type: ${path}`);
    }
  }
  visit('.claude/rules'); return result.sort((a, b) => a[0].localeCompare(b[0]));
}
function gitSnapshot(root) {
  return Object.fromEntries(['.git/index', '.git/info/exclude', '.git/config', '.git/HEAD', '.gitignore'].map(path => [path, existsSync(join(root, path)) ? readFileSync(join(root, path)) : null]));
}

const managedClaude = ['.claude/agents/reviewer.md', '.claude/commands/prepare-dev.md', '.claude/skills/create-skill/SKILL.md'];
const humanClaude = ['.claude/commands/user-note.md', '.claude/skills/user-custom/SKILL.md'];
function prepareClaudeRetirement(root) {
  for (const path of managedClaude) assert.ok(existsSync(join(root, path)), `Missing managed file: ${path}`);
  for (const path of humanClaude) put(root, path, `# Human: ${path}\n`);
}
function verifyClaudeRetirement(root) {
  for (const path of managedClaude) assert.equal(existsSync(join(root, path)), false, `Managed file not removed: ${path}`);
  for (const path of humanClaude) assert.equal(read(root, path), `# Human: ${path}\n`);
}

test("selection validates aliases and input before writing, and queries are read-only", t => {
  assert.deepEqual(parseArgs(['init', '--agents', 'CODEX,claude-code,codex']).clients, ['claude', 'codex']);
  assert.deepEqual(parseArgs(['clients', 'vscode']).clients, ['copilot']);
  for (const args of [['init', '--agents', ''], ['agents', 'unknown'], ['init', '--agents', 'all,codex'], ['doctor', '--agents', 'codex'], ['agents', '--dry-run']]) assert.throws(() => parseArgs(args), { code: 'E_ARGS' });
  const root = fixture(t);
  const result = cli(root, ['agents']);
  assert.deepEqual(result.clients, ['none']); assert.ok(result.availableClients.some(client => client.id === 'codex'));
  assert.equal(result.kitInstalled, false);
  assert.deepEqual(result.configuredClients, []);
  assert.deepEqual(result.clientRoots, []);
  cli(root, ['init', '--agents', 'unknown'], 2);
  cli(root, ['agents', 'claude'], 1);
  assert.deepEqual(readdirSync(root).filter(name => name !== '.git'), []);
});

test("new selections create only the successors of retired adapters", async t => {
  for (const [input, selected] of [['all', ['all']], ['antigravity-legacy,kimi-legacy', ['antigravity', 'kimi']]]) await t.test(input, t => {
    const root = fixture(t);
    cli(root, ['init', '--agents', input]);
    for (const path of ['.agents', '.kimi-code']) assert.ok(existsSync(join(root, path)), path);
    for (const path of ['.agent', '.kimi']) assert.equal(existsSync(join(root, path)), false, path);
    assert.doesNotMatch(read(root, '.pbai4devs/mirrors.conf'), /\|\.(?:agent|kimi)(?:[|/]|$)/m);
    assert.deepEqual(state(root).clients, selected);
  });
});

test("update retires old kit references and keeps human and staged content", async t => {
  for (const [saved, expected] of [[['all'], ['all']], [['antigravity-legacy', 'kimi-legacy'], ['antigravity', 'kimi']]]) await t.test(saved.join(','), t => {
    const root = fixture(t);
    cli(root, ['init', '--agents', saved[0] === 'all' ? 'all' : 'antigravity,kimi']);
    const owned = ['.agent/skills/project/intact/SKILL.md', '.kimi/skills/intact/SKILL.md'];
    const edited = '.agent/skills/project/edited/SKILL.md', staged = '.kimi/skills/staged/SKILL.md';
    const human = ['.agent/skills/project/intact/note.md', '.kimi/skills/human/SKILL.md'];
    const manifest = '.pbai4devs/mirrors.conf';
    const recorded = state(root);
    recorded.clients = saved;
    const original = '<!-- gerado: sincronizar-agentes -->\n';
    const digest = value => createHash('sha256').update(value).digest('hex');
    for (const path of [...owned, edited, staged]) {
      put(root, path, original);
      recorded.files[path] = digest(original);
    }
    put(root, edited, 'A pointer that now holds human text.\n');
    for (const path of human) put(root, path, `Human text in ${path}\n`);
    const stagedContents = 'Content kept in the index and different from the working copy.\n';
    put(root, staged, stagedContents);
    const git = (...args) => {
      const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout;
    };
    git('add', '-f', '--', staged);
    put(root, staged, original);
    const legacyManifest = read(root, manifest) + 'agente|.agent|agrupado\nagente|.kimi|agrupado\nformato|.kimi|skills|plano\n';
    put(root, manifest, legacyManifest);
    recorded.files[manifest] = digest(legacyManifest);
    const originalState = `${JSON.stringify(recorded, null, 2)}\n`;
    put(root, statePath, originalState);
    const beforeIndex = readFileSync(join(root, '.git/index'));
    const retained = new Map([edited, staged, ...human].map(path => [path, read(root, path)]));

    const dryRun = cli(root, ['update', '--dry-run']);
    for (const path of owned) assert.ok(dryRun.plan.some(item => item.path === path && item.action === 'remove'), path);
    for (const path of retained.keys()) assert.ok(!dryRun.plan.some(item => item.path === path), path);
    assert.equal(read(root, statePath), originalState);
    assert.equal(read(root, manifest), legacyManifest);
    for (const path of owned) assert.equal(read(root, path), original);

    cli(root, ['update']);
    const updated = state(root);
    assert.deepEqual(updated.clients, expected);
    assert.doesNotMatch(read(root, manifest), /\|\.(?:agent|kimi)(?:[|/]|$)/m);
    for (const path of owned) assert.equal(existsSync(join(root, path)), false, path);
    for (const [path, contents] of retained) assert.equal(read(root, path), contents, path);
    for (const path of [...owned, ...retained.keys()]) assert.ok(!updated.files[path] && !updated.blocks[path], path);
    assert.deepEqual(readFileSync(join(root, '.git/index')), beforeIndex);
    assert.equal(git('show', `:${staged}`), stagedContents);
    assert.equal(cli(root, ['update']).changed, false);
  });
});

test("Claude alone, Codex skills, and persistence do not create extra clients", t => {
  const root = fixture(t);
  cli(root, ['init', '--agents', 'claude']);
  assert.deepEqual(state(root).clients, ['claude']); assert.ok(existsSync(join(root, 'CLAUDE.md')));
  assert.match(read(root, 'CLAUDE.md'), /AGENTS\.md/);
  for (const path of ['.agents', '.agent', '.codex', '.github', '.vscode', 'GEMINI.md']) assert.equal(existsSync(join(root, path)), false, path);
  cli(root, ['agents', 'codex', '--dry-run']);
  assert.deepEqual(state(root).clients, ['claude']); assert.equal(existsSync(join(root, '.codex')), false);
  cli(root, ['agents', 'codex,claude']);
  assert.ok(existsSync(join(root, '.agents/skills/project/create-skill/SKILL.md')));
  for (const path of ['.agents/skills.json', '.agents/agents', '.agents/commands', '.agents/rules', '.codex/skills']) {
    assert.equal(existsSync(join(root, path)), false, path);
  }
  assert.equal(cli(root, ['agents', 'claude,codex']).changed, false);
  cli(root, ['update']); cli(root, ['sync']); cli(root, ['lang', 'es']);
  assert.deepEqual(state(root).clients, ['claude', 'codex']);
  prepareClaudeRetirement(root);
  const rulesBefore = ruleSnapshot(root), gitBefore = gitSnapshot(root);
  assert.ok(rulesBefore.length);
  const selected = cli(root, ['clients', 'codex']);
  assert.equal(existsSync(join(root, 'CLAUDE.md')), false);
  assert.deepEqual(ruleSnapshot(root), rulesBefore); assert.deepEqual(gitSnapshot(root), gitBefore);
  verifyClaudeRetirement(root);
  assert.deepEqual([...selected.retainedClaudeRules].sort(), rulesBefore.map(item => item[0]).sort());
  assert.match(selected.warnings.join(' '), /global/i);
  assert.equal(existsSync(join(root, 'GEMINI.md')), false);
  assert.deepEqual(cli(root, ['agents']).clients, ['codex']);
  for (const args of [['doctor'], ['sync', '--check']]) {
    const diagnostic = cli(root, args, 1);
    assert.deepEqual([...diagnostic.retainedClaudeRules].sort(), rulesBefore.map(item => item[0]).sort());
    assert.match(diagnostic.warnings.join(' '), /global/i);
  }
  const direct = spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check'], { cwd: root, encoding: 'utf8' });
  assert.equal(direct.status, 1, direct.stdout + direct.stderr); assert.match(direct.stdout, /Claude scope not verified/);
  assert.deepEqual(ruleSnapshot(root), rulesBefore); assert.deepEqual(gitSnapshot(root), gitBefore);
  assert.equal(existsSync(join(root, '.pbai4devs/tools/skills/.local')), false);
});

test("unchecking keeps files with human text and removes only intact derived files", t => {
  const root = fixture(t); cli(root, ['init', '--agents', 'claude,codex']);
  const path = '.claude/skills/configure-project/SKILL.md';
  const original = read(root, path), changed = `${original}\nUser edit.\n`;
  put(root, path, changed);
  put(root, '.claude/skills/unknown/SKILL.md', original);
  put(root, '.claude/skills/custom/SKILL.md', '# User owned\n');
  put(root, '.claude/.gitignore', '# User ignore\n');
  put(root, 'CLAUDE.md', `# User instructions\n${read(root, 'CLAUDE.md').replace('AGENTS.md', 'CHANGED.md')}`);
  mkdirSync(join(root, '.claude/skills/user-empty'), { recursive: true });
  const before = read(root, statePath);
  const instructions = read(root, 'CLAUDE.md');
  cli(root, ['agents', 'codex']);
  assert.notEqual(read(root, statePath), before);
  assert.equal(read(root, path), changed);
  assert.equal(read(root, 'CLAUDE.md'), instructions);
  assert.equal(cli(root, ['agents', 'codex', '--force']).changed, false);
  assert.equal(read(root, '.claude/skills/unknown/SKILL.md'), original);
  assert.equal(read(root, '.claude/skills/custom/SKILL.md'), '# User owned\n');
  assert.ok(existsSync(join(root, '.claude/skills/user-empty')));
  assert.equal(read(root, '.claude/.gitignore'), '# User ignore\n');
  assert.match(read(root, 'CLAUDE.md'), /^# User instructions/); assert.doesNotMatch(read(root, 'CLAUDE.md'), /BEGIN AGENTDEVKIT/);
  cli(root, ['sync']); assert.equal(read(root, '.claude/skills/unknown/SKILL.md'), original);
  assert.equal(read(root, path), changed);
});

test("legacy state means all clients, and queries do not write a migration", t => {
  const root = fixture(t); cli(root, ['init', '--yes', '--agents', 'all']);
  const previous = state(root); delete previous.clients; put(root, statePath, `${JSON.stringify(previous, null, 2)}\n`);
  const before = read(root, statePath);
  assert.deepEqual(cli(root, ['agents']).clients, ['all']);
  assert.equal(cli(root, ['doctor']).ok, true); assert.equal(cli(root, ['sync', '--check']).ok, true);
  assert.equal(read(root, statePath), before);
  cli(root, ['update']); assert.deepEqual(state(root).clients, ['all']);
  put(root, '.github/workflows/custom.yml', 'name: user workflow\n');
  prepareClaudeRetirement(root);
  const rulesBefore = ruleSnapshot(root), gitBefore = gitSnapshot(root);
  assert.ok(rulesBefore.length);
  const selected = cli(root, ['agents', 'codex']);
  assert.deepEqual(ruleSnapshot(root), rulesBefore); assert.deepEqual(gitSnapshot(root), gitBefore);
  verifyClaudeRetirement(root);
  assert.deepEqual([...selected.retainedClaudeRules].sort(), rulesBefore.map(item => item[0]).sort());
  assert.match(selected.warnings.join(' '), /global/i);
  for (const path of ['.opencode', '.cursor', '.gemini', '.agent']) assert.equal(existsSync(join(root, path)), false, path);
  assert.equal(read(root, '.github/workflows/custom.yml'), 'name: user workflow\n');
  for (const args of [['doctor'], ['sync', '--check']]) {
    const diagnostic = cli(root, args, 1);
    assert.deepEqual([...diagnostic.retainedClaudeRules].sort(), rulesBefore.map(item => item[0]).sort());
    assert.match(diagnostic.warnings.join(' '), /global/i);
  }
  assert.deepEqual(ruleSnapshot(root), rulesBefore); assert.deepEqual(gitSnapshot(root), gitBefore);
});

test('TTY setup asks for language and clients, never for a purpose, and skips prompts for scripted runs', async t => {
  const root = fixture(t), questions = [], answers = ['es', 'claude']; let output = '';
  put(root, 'docs/existing.md', '# Existing document\n');
  const status = await main(['init', '--target', root], { stdin: { isTTY: true }, stdout: { isTTY: true, write: value => { output += value; } }, ask: async question => { questions.push(question); return answers.shift(); } });
  assert.equal(status, 0, output);
  assert.equal(questions.length, 2);
  assert.match(questions[0], /Idioma/);
  assert.match(questions[1], /Agentes/);
  // Without --purpose the next steps are those of any init: the check and the project's next stage.
  assert.match(output, /\bdoctor\b/); assert.match(output, /inspect-project[\\/]SCRIPT\.mjs/);
  assert.doesNotMatch(output, /\bnext --intent\b/);
  assert.equal(state(root).language, 'es'); assert.deepEqual(state(root).clients, ['claude']);
  assert.deepEqual(readdirSync(join(root, 'docs')), ['existing.md']);
  assert.equal(read(root, 'docs/existing.md'), '# Existing document\n');
  for (const args of [[], ['--yes'], ['--json'], ['--dry-run'], ['--lang', 'en', '--agents', 'codex']]) await t.test(args.join(' ') || 'no TTY', async subtest => {
    const target = fixture(subtest); const tty = args.length > 0; let text = '';
    const code = await main(['init', '--target', target, ...args], { stdin: { isTTY: tty }, stdout: { isTTY: tty, write: value => { text += value; } }, ask: () => { throw new Error('Unexpected prompt'); } });
    assert.equal(code, 0, text);
    if (args.includes('--dry-run')) assert.deepEqual(readdirSync(target).filter(name => name !== '.git'), []);
    else if (args.includes('--agents')) {
      assert.deepEqual(state(target).clients, ['codex']);
      assert.equal(state(target).language, 'en');
    } else assert.deepEqual(state(target).clients, ['none']);
  });
});

test("the first hub, a later addition, and sync respect the chosen clients", { timeout: 120000 }, t => {
  const root = fixture(t);
  const direct = () => spawnSync(process.execPath, [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs')], { cwd: root, encoding: 'utf8' });
  const clientInfo = () => cli(root, ['agents']);
  cli(root, ['init', '--yes']);
  assert.deepEqual(clientInfo().configuredClients, []);
  assert.equal(clientInfo().statePath, statePath);
  assert.ok(existsSync(join(root, 'AGENTS.md')));
  for (const path of ['.codex', '.agents', '.claude', '.gemini', 'GEMINI.md']) assert.equal(existsSync(join(root, path)), false, path);
  cli(root, ['doctor']);
  cli(root, ['sync', '--check']);
  const hubSync = direct();
  assert.equal(hubSync.status, 0, hubSync.stderr || hubSync.stdout);
  const preview = cli(root, ['agents', 'add', 'codex', '--dry-run']);
  assert.deepEqual(preview.clients, ['codex']);
  assert.match(preview.next[0].command, /\bagents add codex\b/);
  assert.deepEqual(state(root).clients, ['none']);
  assert.equal(existsSync(join(root, '.codex')), false);
  cli(root, ['agents', 'add', 'codex']);
  assert.deepEqual(clientInfo().configuredClients, ['codex']);
  assert.deepEqual(clientInfo().clientRoots, ['.agents', '.codex']);
  const source = 'skills/project/team-skill/SKILL.md';
  const mirror = `.agents/${source}`;
  put(root, `.pbai4devs/${source}`, '---\nname: team-skill\ndescription: Project skill.\n---\n\n# Team skill\n');
  cli(root, ['sync']);
  assert.match(read(root, mirror), /\.pbai4devs\/skills\/project\/team-skill\/SKILL\.md/);
  assert.equal(existsSync(join(root, '.claude')), false);
  cli(root, ['agents', 'add', 'antigravity']);
  assert.deepEqual(clientInfo().configuredClients, ['antigravity', 'codex']);
  assert.ok(existsSync(join(root, '.agents/skills.json')));
  const human = '.agents/agents/team-agent.md';
  put(root, human, '# Human agent\n');
  cli(root, ['agents', 'remove', 'antigravity']);
  assert.deepEqual(clientInfo().configuredClients, ['codex']);
  assert.equal(existsSync(join(root, '.agents/skills.json')), false);
  assert.ok(existsSync(join(root, mirror)));
  assert.equal(read(root, human), '# Human agent\n');
  cli(root, ['agents', 'remove', 'codex']);
  assert.deepEqual(state(root).clients, ['none']);
  assert.equal(existsSync(join(root, mirror)), false);
  assert.equal(read(root, human), '# Human agent\n');
  cli(root, ['sync', '--check']);
});

test("a selective manifest needs a compatible runtime and keeps an old edited script", { timeout: 120000 }, t => {
  const root = fixture(t);
  const relative = '.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
  const manifest = '.pbai4devs/mirrors.conf';
  cli(root, ['init', '--agents', 'cursor']);
  const original = read(root, relative);
  const older = original.replace('// agentdevkit-manifest: selective-clients-v1\n', '');
  assert.notEqual(older, original);
  put(root, relative, older);
  const recorded = state(root);
  recorded.files[relative] = createHash('sha256').update(older).digest('hex');
  const saved = JSON.stringify(recorded);
  put(root, statePath, saved);
  const previousManifest = read(root, manifest);
  for (const args of [['agents', 'add', 'codex'], ['sync', '--agents', 'none']]) {
    const result = cli(root, args, 1);
    assert.equal(result.error.code, 'E_UPGRADE');
    assert.equal(result.error.path, relative);
    assert.match(result.next[0].command, /update --dry-run/);
    assert.equal(read(root, statePath), saved);
    assert.equal(read(root, manifest), previousManifest);
  }
  const edited = older + '\n// Team note.\n';
  put(root, relative, edited);
  const blocked = cli(root, ['update', '--agents', 'codex'], 1);
  assert.equal(blocked.error.path, relative);
  assert.equal(blocked.next[0].command, undefined);
  assert.equal(read(root, relative), edited);
  assert.equal(read(root, statePath), saved);
  put(root, relative, older);
  cli(root, ['update', '--agents', 'codex']);
  cli(root, ['sync', '--check']);
  assert.equal(read(root, relative), original);
  assert.deepEqual(state(root).clients, ['codex']);
});

test('explicit purpose keeps the language and client prompts and guides the chosen route', async t => {
  const root = fixture(t), questions = [], answers = ['en', 'codex']; let output = '';
  const code = await main(['init', '--target', root, '--purpose', 'run'], {
    stdin: { isTTY: true },
    stdout: { isTTY: true, write: value => { output += value; } },
    ask: async question => { questions.push(question); return answers.shift(); },
  });
  assert.equal(code, 0, output);
  assert.equal(questions.length, 2);
  assert.match(questions[0], /Idioma/);
  assert.match(questions[1], /Agents/i);
  assert.equal(state(root).language, 'en');
  assert.deepEqual(state(root).clients, ['codex']);
  assert.match(output, /\bnext --intent run\b/);
  assert.equal(existsSync(join(root, 'docs')), false);
});

test("unselected clients with their own links are not visited", t => {
  const root = fixture(t), outside = fixture(t);
  try { symlinkSync(outside, join(root, '.opencode'), 'dir'); } catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) { t.skip('No symlink privilege'); return; } throw error; }
  cli(root, ['init', '--agents', 'codex']);
  assert.deepEqual(readdirSync(outside).filter(name => name !== '.git'), []); assert.equal(cli(root, ['doctor']).ok, true);
  const digest = createHash('sha256').update(read(root, statePath)).digest('hex');
  cli(root, ['sync', '--check']);
  assert.equal(createHash('sha256').update(read(root, statePath)).digest('hex'), digest);
});
