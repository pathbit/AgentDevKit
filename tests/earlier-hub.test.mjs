// A clone of a hub installed with the earlier names has no state file: Git ignores it.
import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import { migrationProtection } from './fixtures/migration-provenance.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lastEarlierRelease } from '../.pbai4devs/scripts/lib/legacy-names.mjs';
import { hasEarlierHub } from '../src/installation/earlier-hub.mjs';
import { installedLanguage } from '../src/installed-language.mjs';

const bin = fileURLToPath(new URL('../bin/agentdevkit.mjs', import.meta.url));
const put = (root, path, content) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), content); };
function folder(t) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'adk-earlier-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}
function snapshot(root) {
  return readdirSync(root, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name)).sort()
    .map(path => [path.slice(root.length), createHash('sha256').update(readFileSync(path)).digest('hex')]);
}
function run(target, ...args) {
  const result = spawnSync(process.execPath, [bin, ...args, '--target', target], { cwd: target, encoding: 'utf8', timeout: 300000 });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}
function json(target, ...args) {
  const result = run(target, ...args, '--json');
  return { status: result.status, output: JSON.parse(result.stdout) };
}
// What a clone of an earlier hub holds: the committed hub, without its ignored state file.
function earlierHub(t) {
  const target = folder(t);
  put(target, '.pbai4devs/INSTRUCTIONS.md', '# Instructions\n');
  put(target, '.pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs', '// earlier synchronization script\n');
  put(target, '.pbai4devs/skills/qualidade/revisar-codigo/SKILL.md', '# Team copy\n');
  put(target, 'README.md', '# Team project\n');
  return target;
}

test('init, update and sync refuse a clone of an earlier hub and change nothing', t => {
  const target = earlierHub(t);
  const before = snapshot(target);
  for (const args of [['init'], ['init', '--dry-run'], ['update'], ['update', '--dry-run'], ['sync'], ['sync', '--check'], ['agents', 'add', 'claude']]) {
    const { status, output } = json(target, ...args, '--yes');
    assert.equal(status, 1, args.join(' '));
    assert.equal(output.ok, false, args.join(' '));
    assert.equal(output.error.code, 'E_EARLIER_STATE', `${args.join(' ')}: ${output.message}`);
    assert.equal('clients' in output, false);
    assert.deepEqual(snapshot(target), before, args.join(' '));
  }
});

test('the message names the missing file and both ways to get it back, in the three languages', t => {
  const target = earlierHub(t);
  for (const [language, start, copy, recreate] of [
    ['pt', /^Este projeto tem um hub de uma versão anterior/, 'Copie o arquivo de estado', 'Sem cópia?'],
    ['en', /^This project has a hub from an earlier AgentDevKit version/, 'Copy the state file', 'No copy left?'],
    ['es', /^Este proyecto tiene un hub de una versión anterior/, 'Copie el archivo de estado', '¿No queda ninguna copia?'],
  ]) {
    const { output } = json(target, 'update', '--lang', language);
    assert.match(output.message, start);
    assert.ok(output.message.includes('.pbai4devs/state/agentdevkit.json'));
    assert.equal(output.next.length, 2);
    assert.ok(output.next[0].label.startsWith(copy), output.next[0].label);
    assert.ok(output.next[0].command.includes('agentdevkit update --dry-run'), output.next[0].command);
    assert.ok(output.next[1].label.startsWith(recreate), output.next[1].label);
    assert.ok(output.next[1].command.includes(`@${lastEarlierRelease} agentdevkit init --yes --agents`), output.next[1].command);
  }
  // Earlier versions started in Portuguese, so a hub with no recorded language stays in it.
  assert.equal(json(target, 'update').output.language, 'pt');
  const text = run(target, 'update', '--lang', 'en');
  assert.equal(text.status, 1);
  assert.match(text.stdout, /state file is missing: \.pbai4devs\/state\/agentdevkit\.json/);
  assert.match(text.stdout, /> .*agentdevkit update --dry-run/);
});

test('the earlier state folder is named for missing state or protected metadata', t => {
  const target = earlierHub(t);
  put(target, '.pbai4devs/estado/README.md', '# State\n');
  const protectedFolder = migrationProtection(target, ['.pbai4devs/estado']);
  const { status, output } = json(target, 'update', '--lang', 'en');
  if (protectedFolder) {
    protectedFolder(t, status, output);
    assert.equal(output.error.metadataReason, 'xattr-directory-present');
    return;
  }
  assert.equal(output.error.code, 'E_EARLIER_STATE');
  assert.ok(output.message.includes('.pbai4devs/estado/agentdevkit.json'), output.message);
});

test('earlier resource names alone identify the hub only when several of them are there', t => {
  const target = folder(t);
  put(target, '.pbai4devs/INSTRUCTIONS.md', '# Instructions\n');
  put(target, '.pbai4devs/agents/revisor/AGENT.md', '# Own agent\n');
  put(target, '.pbai4devs/rules/qualidade/RULE.md', '# Own rule\n');
  assert.equal(hasEarlierHub(target), false);
  put(target, '.pbai4devs/skills/qualidade/revisar-codigo/SKILL.md', '# Skill\n');
  assert.equal(hasEarlierHub(target), true);
  // A resource that also exists under its current name does not count.
  put(target, '.pbai4devs/rules/quality/RULE.md', '# Rule\n');
  assert.equal(hasEarlierHub(target), false);
});

test('a clone of a current hub is not taken for an earlier one', t => {
  const origin = folder(t), clone = join(folder(t), 'clone');
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: origin }).status, 0, args.join(' '));
  git('init', '--quiet', '--template=');
  // Background maintenance can remove objects while the clone copies them.
  git('config', 'maintenance.auto', 'false');
  git('config', 'gc.auto', '0');
  assert.equal(json(origin, 'init', '--yes').status, 0);
  git('add', '-A');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'Hub');
  git('clone', '--quiet', '--template=', origin, clone);
  assert.equal(hasEarlierHub(clone), false);
  assert.equal(json(clone, 'update', '--yes').output.error.code, 'E_MISSING');
  assert.equal(json(clone, 'init', '--yes').status, 0);
});

test('a new installation is in English and an installed one keeps its language', t => {
  const target = folder(t);
  assert.equal(installedLanguage(target), 'en');
  const first = json(target, 'init', '--yes');
  assert.equal(first.status, 0);
  assert.equal(first.output.language, 'en');
  assert.equal(installedLanguage(target), 'en');
  const spanish = folder(t);
  assert.equal(json(spanish, 'init', '--yes', '--lang', 'es').status, 0);
  assert.equal(json(spanish, 'doctor').output.language, 'es');
  // A record without a language, as the first versions wrote, stays Portuguese.
  const unnamed = folder(t);
  put(unnamed, '.pbai4devs/state/agentdevkit.json', '{"schemaVersion":1,"files":{},"blocks":{}}\n');
  assert.equal(installedLanguage(unnamed), 'pt');
  assert.equal(json(unnamed, 'doctor').output.language, 'pt');
  // Files a team writes before installing do not make an installation.
  const own = folder(t);
  put(own, '.pbai4devs/.gitignore', '*.log\n');
  put(own, '.pbai4devs/skills/team/SKILL.md', '# Team\n');
  assert.equal(installedLanguage(own), 'en');
  put(own, '.pbai4devs/INSTRUCTIONS.md', '# Instructions\n');
  assert.equal(installedLanguage(own), 'pt');
});
