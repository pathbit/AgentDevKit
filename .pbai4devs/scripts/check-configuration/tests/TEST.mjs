import '../../lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { projectRoot } from '../../lib/runtime.mjs';
import { verifyConfiguration } from '../SCRIPT.mjs';

function fixture(t) {
  const base = join(projectRoot, '.agent-tests'); mkdirSync(base, { recursive: true });
  const root = mkdtempSync(join(base, 'config-gate-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (file, content) => {
    const destination = join(root, file); mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, content);
  };
  for (const file of ['lib/runtime.mjs', 'lib/state-path.mjs', 'lib/script-config.mjs', 'lib/legacy-names.mjs', 'run-script/SCRIPT.mjs', 'check-configuration/SCRIPT.mjs']) {
    const destination = join(root, '.pbai4devs/scripts', file);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(projectRoot, '.pbai4devs/scripts', file), destination);
  }
  const state = (body, folder = 'state') => write(folder === 'estado' ? '.pbai4devs/estado/configuracao/ESTADO.md' : `.pbai4devs/${folder}/configuration/STATE.md`, body);
  const run = (...args) => {
    const file = join(root, '.pbai4devs/scripts/check-configuration/SCRIPT.mjs');
    const result = spawnSync(process.execPath, [file, ...args], { encoding: 'utf8' });
    assert.ifError(result.error);
    return { ...result, report: result.stdout ? JSON.parse(result.stdout) : null };
  };
  return { root, state, write, run };
}

const document = (preparation, configuration) => `---\npreparation: ${preparation}\ntechnical_setup: ${configuration}\ndocuments:\n  prd: docs/PRD.md\n---\n\n# Estado\n`;

test("blocks before code when the state is missing or pending", t => {
  const { root, state, run } = fixture(t);
  assert.deepEqual(run().report.reason, 'state-missing');
  assert.equal(run().status, 1);
  for (const [preparation, configuration] of [['pending', 'pending'], ['done', 'pending'], ['pending', 'done']]) {
    state(document(preparation, configuration));
    const result = run(); assert.equal(result.status, 1);
    assert.equal(result.report.reason, 'configuration-pending');
    assert.equal(existsSync(join(root, 'src')), false);
  }
});

test("accepts the actual model and maintains application evidence as separate verification", t => {
  const { root, state, run } = fixture(t);
  const template = readFileSync(join(projectRoot, '.pbai4devs/templates/configuration/TEMPLATE.md'), 'utf8');
  state(template); assert.equal(run().report.reason, 'configuration-pending');
  state(template.replace('preparation: pending', 'preparation: done')
    .replace('technical_setup: pending', 'technical_setup: done'));
  assert.equal(run().report.status, 'check-evidence');
  assert.equal(existsSync(join(root, 'src')), false);
});

test("consultation only preparation without requiring early technical configuration", t => {
  const { root, state, run, write } = fixture(t);
  assert.equal(run('--preparation').report.reason, 'state-missing');
  state(document('pending', 'done'));
  assert.equal(run('--preparation').report.reason, 'preparation-pending');
  state(document('done', 'pending'));
  write('.gitignore', 'node_modules/\n'); write('AGENTS.md', '# Humano\n');
  assert.equal(spawnSync('git', ['init', '--quiet', root]).status, 0);
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'AGENTS.md']).status, 0);
  const paths = ['.git/index', '.gitignore', 'AGENTS.md', '.pbai4devs/state/configuration/STATE.md'];
  const before = paths.map(path => readFileSync(join(root, path)));
  const result = run('--preparation');
  assert.equal(result.status, 0);
  assert.equal(result.report.status, 'check-evidence');
  assert.match(result.report.limit, /não comprova evidências/);
  assert.equal(run().report.reason, 'configuration-pending');
  assert.deepEqual(paths.map(path => readFileSync(join(root, path))), before);
  state('---\npreparation: done\n---\n\n# Estado\n');
  assert.equal(run('--preparation').report.status, 'check-evidence');
  assert.equal(run().report.reason, 'state-invalid');
  state('---\npreparation: done\npreparation: pending\n---\n\n# Estado\n');
  assert.equal(run('--preparation').report.reason, 'state-invalid');
});

test("completed indicators require further review of evidence and do not change Git", t => {
  const { root, state, write, run } = fixture(t);
  state(document('"done" # aprovado', "'done'"));
  write('.gitignore', 'node_modules/\n'); write('AGENTS.md', '# Instruções humanas\n');
  assert.equal(spawnSync('git', ['init', '--quiet', root]).status, 0);
  assert.equal(spawnSync('git', ['-C', root, 'add', '.gitignore', 'AGENTS.md']).status, 0);
  const index = readFileSync(join(root, '.git/index'));
  const statePath = join(root, '.pbai4devs/state/configuration/STATE.md');
  const original = readFileSync(statePath), ignore = readFileSync(join(root, '.gitignore'));
  const result = run(); assert.equal(result.status, 0);
  assert.equal(result.report.status, 'check-evidence');
  assert.match(result.report.limit, /não comprova evidências/);
  assert.deepEqual(readFileSync(statePath), original);
  assert.deepEqual(readFileSync(join(root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(root, '.gitignore')), ignore);
  assert.equal(existsSync(join(root, 'src')), false);
});

test("refuses missing, unknown, duplicated indicators and does not expose values", t => {
  const { state, run } = fixture(t);
  const secret = 'SENSITIVE_VALUE_47849';
  for (const value of [
    'preparation: done',
    'preparation: done\ntechnical_setup: ausente',
    'preparation: done\npreparation: pending\ntechnical_setup: done',
    'preparation: done\ntechnical_setup: done\n"technical_setup": pending',
    "'preparation': done\npreparation: pending\ntechnical_setup: done",
    'preparation: done\n"prepara\\u0074ion": pending\ntechnical_setup: done',
    'preparation: done\ntechnical_setup: done\n!!str technical_setup: pending',
    'preparation: done\ntechnical_setup: done\npadrao: &base { technical_setup: pending }',
    'preparation: done\ntechnical_setup: done\npadrao: *base',
    'preparation: done\ntechnical_setup: done\npadrao: !!str valor',
    'preparation: done\ntechnical_setup: done\n<<: *base',
    'preparation: done\ntechnical_setup: done\n? technical_setup\n: pending',
    `preparation: done\ntechnical_setup: ${secret}`,
    'preparation: done\ntechnical_setup: true',
  ]) {
    state(`---\n${value}\n---\n# Estado\n`);
    const result = run(); assert.equal(result.status, 1);
    assert.equal(result.report.reason, 'state-invalid');
    assert.ok(!result.stdout.includes(secret)); assert.ok(!result.stderr.includes(secret));
  }
  state('preparation: done\ntechnical_setup: done\n');
  assert.equal(run().report.reason, 'state-invalid');
  state('---\n"preparation": done\n\'technical_setup\': done\n---\n# Estado\n');
  assert.equal(run().report.status, 'check-evidence');
});

test("accepts legacy status and refuses coexistence of state trees", t => {
  const { state, run } = fixture(t);
  state(document('done', 'done'), 'estado');
  assert.equal(run().report.status, 'check-evidence');
  state(document('done', 'done'));
  const result = run(); assert.equal(result.status, 1);
  assert.equal(result.report.reason, 'state-inaccessible-or-unsafe');
});

test("reads the keys, values and flag of earlier versions and never rewrites the file", t => {
  const { root, state, write, run } = fixture(t);
  const earlier = '---\npreparacao: concluido\nconfiguracao_tecnica: pendente\n---\n\n# Estado\n';
  const current = join(root, '.pbai4devs/state/configuration/STATE.md');
  state(earlier);
  assert.equal(run().report.reason, 'configuration-pending');
  const preparation = run('--preparacao');
  assert.equal(preparation.status, 0);
  assert.deepEqual(preparation.report.state, { preparation: 'done', technicalSetup: 'pending' });
  assert.equal(readFileSync(current, 'utf8'), earlier);
  state('---\npreparacao: concluido\npreparation: done\nconfiguracao_tecnica: concluido\n---\n');
  assert.equal(run().report.reason, 'state-invalid');
  // ESTADO.md stays in use where it exists, and a second state file beside it is a conflict.
  unlinkSync(current);
  write('.pbai4devs/state/configuracao/ESTADO.md', earlier.replace('pendente', 'concluido'));
  assert.equal(run().report.status, 'check-evidence');
  state(document('done', 'done'));
  assert.equal(run().report.reason, 'state-inaccessible-or-unsafe');
});

test("does not follow human link in file or status folder", t => {
  const { root, state, run } = fixture(t);
  const outside = join(root, 'fora'); mkdirSync(outside);
  const target = join(outside, 'STATE.md'); writeFileSync(target, document('done', 'done'));
  const directory = join(root, '.pbai4devs/state/configuration'); mkdirSync(directory, { recursive: true });
  try { symlinkSync(target, join(directory, 'STATE.md')); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Sem permissão para links.'); return; } throw error; }
  assert.equal(run().report.reason, 'state-unsafe');
  assert.equal(readFileSync(target, 'utf8'), document('done', 'done'));
  unlinkSync(join(directory, 'STATE.md')); rmdirSync(directory);
  symlinkSync(outside, directory, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(run().report.reason, 'state-unsafe');
  assert.equal(readFileSync(target, 'utf8'), document('done', 'done'));
});

test("requires Node and rejects extra arguments without reading another project", t => {
  const { root, run } = fixture(t);
  const result = run('--root', root); assert.equal(result.status, 2);
  assert.match(result.stderr, /\[--preparation\]/);
  assert.equal(verifyConfiguration(root).status, 'blocked');
});

test("script selector propagates lock and requires evidence review", t => {
  const { root, state } = fixture(t);
  const selector = join(root, '.pbai4devs/scripts/run-script/SCRIPT.mjs');
  const execute = () => spawnSync(process.execPath, [selector, 'check-configuration'], { cwd: root, encoding: 'utf8' });
  state(document('done', 'pending'));
  const pending = execute(); assert.ifError(pending.error); assert.equal(pending.status, 1);
  assert.match(pending.stdout, /"reason":"configuration-pending"/);
  const preparation = spawnSync(process.execPath, [selector, 'check-configuration', '--preparation'], { cwd: root, encoding: 'utf8' });
  assert.ifError(preparation.error); assert.equal(preparation.status, 0);
  assert.match(preparation.stdout, /"status":"check-evidence"/);
  const raw = spawnSync(process.execPath, [selector, '--raw', 'check-configuration', '--preparation'], { cwd: root, encoding: 'utf8' });
  assert.ifError(raw.error); assert.equal(raw.status, 0);
  assert.equal(JSON.parse(raw.stdout).status, 'check-evidence');
  assert.match(raw.stderr, /runtime=node/);
  state(document('done', 'done'));
  const recorded = execute(); assert.ifError(recorded.error); assert.equal(recorded.status, 0);
  assert.match(recorded.stdout, /"status":"check-evidence"/);
});
