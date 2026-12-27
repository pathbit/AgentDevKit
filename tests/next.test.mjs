import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { getNextSteps } from '../src/next.mjs';
import { main, parseArgs } from '../src/cli.mjs';
import { packageInfo } from '../src/config.mjs';
import { findNpmCli } from '../.pbai4devs/scripts/lib/npm.mjs';
import { startProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { inspectDocumentation, inspectProject } from '../.pbai4devs/scripts/inspect-project/SCRIPT.mjs';
import { testGitConfig } from '../.pbai4devs/scripts/lib/test-git-environment.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test("possibly partial failure orients backup review in all three languages", () => {
  for (const [language, incomplete] of [['pt', /incompletos/i], ['en', /incomplete/i], ['es', /incompletos/i]]) {
    const steps = getNextSteps({ command: 'error', target: tmpdir(), language, possiblePartial: true });
    assert.equal(steps.length, 1); assert.equal(steps[0].stage, 'review');
    assert.equal(steps[0].command, undefined); assert.match(steps[0].instruction, incomplete);
  }
});

function fixture(t, { withInspector = true } = {}) {
  const target = realpathSync(mkdtempSync(join(tmpdir(), "agentdevkit próximos $() ' -")));
  t.after(() => rmSync(target, { recursive: true, force: true }));
  const write = (file, content) => { const full = join(target, file); mkdirSync(dirname(full), { recursive: true }); writeFileSync(full, content); };
  if (withInspector) {
    write('.pbai4devs/scripts/inspect-project/SCRIPT.mjs', readFileSync(join(root, '.pbai4devs/scripts/inspect-project/SCRIPT.mjs')));
    cpSync(join(root, '.pbai4devs/scripts/lib'), join(target, '.pbai4devs/scripts/lib'), { recursive: true });
  }
  return { target, write };
}
function state(write, { preparation = 'done', technical = 'pending', prd = 'approved', ux = 'not-applicable', design = 'approved', roadmap = 'docs/planos/ROADMAP.md', specs = 'docs/incrementos' } = {}) {
  write('.pbai4devs/state/configuration/STATE.md', `---\npreparation: ${preparation}\ntechnical_setup: ${technical}\ndocuments:\n  prd: docs/prd.md\n  ux_ui: docs/ux.md\n  design: docs/design.md\n  roadmap: ${roadmap}\n  specs: ${specs}\n---\n\n# Estado\n`);
  for (const [name, status] of [['prd', prd], ['ux', ux], ['design', design]]) write(`docs/${name}.md`, `---\nstatus: ${status}\n---\n\n# ${name}\n`);
}

test("exported inspection is read-only and does not maintain exclusions between projects", t => {
  const first = fixture(t), second = fixture(t);
  first.write('.pbai4devs/espelhos.conf', 'agente|.custom|plano\n');
  second.write('.custom/code.js', 'export const source = true;\n');
  assert.equal(inspectProject(first.target).mode, 'agents-without-application');
  assert.equal(inspectProject(second.target).mode, 'application-detected');
});

test("execution indicates the README and the Compose configuration in codeless design", t => {
  const { target, write } = fixture(t);
  write('README.md', '# Serviços locais\n');
  write('infra/compose.yaml', 'services: {}\n');
  write('docker-compose.egress-test.yml', 'services: {}\n');
  const before = intentTree(target);
  const [step] = getNextSteps({ command: 'next', target, installed: true, intent: 'run' });
  assert.equal(step.skill, 'prepare-dev');
  assert.deepEqual(step.references, ['README.md', 'infra/compose.yaml', 'docker-compose.egress-test.yml']);
  assert.match(step.command, /inspect-project/);
  assert.deepEqual(intentTree(target), before);
});

test("execution in unknown stack query documentation instead of starting planning", t => {
  const { target, write } = fixture(t);
  write('Readme.rst', 'Build with the team launcher.\n');
  write('app.custom-dialect', 'Source in a language unknown to the scanner.\n');
  const next = () => getNextSteps({ command: 'next', target, installed: true, intent: 'run' })[0];
  const initial = next();
  assert.equal(initial.skill, null);
  assert.deepEqual(initial.references, ['Readme.rst']);
  assert.match(initial.instruction, /comando usado pela equipe/);
  state(write, { prd: 'draft' });
  assert.equal(next().skill, null);
  assert.deepEqual(next().references, initial.references);
});

test("inventory recognizes new .NET solutions, additional languages and scripts", t => {
  const { target, write } = fixture(t);
  for (const file of ['Suite.slnx', 'pkg/build.zig.zon', 'notebooks/analysis.ipynb', 'scripts/Run.ps1', 'math/solver.f90', 'lang/solver.clj']) {
    write(file, 'fixture\n');
  }
  const report = inspectProject(target);
  assert.deepEqual(report.languages, ['dotnet', 'zig']);
  assert.ok(report.manifests.includes('Suite.slnx'));
  assert.ok(report.sources.includes('math/solver.f90'));
  assert.ok(report.sources.includes('scripts/Run.ps1'));
  assert.ok(report.sources.includes('notebooks/analysis.ipynb'));
});

test("new project receives preparation and existing project preserves discovery", t => {
  const { target, write } = fixture(t);
  assert.equal(getNextSteps({ command: 'next', target, installed: false })[0].stage, 'installation');
  assert.equal(getNextSteps({ command: 'next', target, installed: true })[0].skill, 'configure-project');
  write('src/app.mjs', 'export const app = true;\n');
  for (const language of ['pt', 'en', 'es']) {
    const [next] = getNextSteps({ command: 'next', target, language, installed: true });
    assert.equal(next.skill, 'prepare-dev'); assert.ok(next.instruction);
    assert.doesNotMatch(next.instruction, /status registrado|recorded status|estado registrado/i);
    const escapedTarget = target.replaceAll("'", process.platform === 'win32' ? "''" : "'\\''");
    assert.ok(next.command.includes(escapedTarget));
    assert.doesNotMatch(next.command, /'next'/);
  }
});

test("recorded approvals determine the step without inventing approval", t => {
  const { target, write } = fixture(t);
  const next = () => getNextSteps({ command: 'doctor', target, installed: true })[0];
  state(write, { prd: 'draft' }); assert.equal(next().skill, 'create-prd');
  state(write, { ux: 'pending' }); assert.equal(next().skill, 'create-ux-ui');
  state(write, { design: 'draft' }); assert.equal(next().skill, 'create-design-doc');
  state(write); assert.equal(next().skill, 'manage-roadmap');
  write('docs/planos/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n');
  assert.equal(next().skill, 'create-spec');
  state(write, { technical: 'done' }); assert.equal(next().skill, 'create-spec');
  assert.doesNotMatch(next().command, /'next'/);
});

test("product steps require evidence in standard and product flows", t => {
  const { target, write } = fixture(t);
  for (const [options, expected] of [
    [{ prd: 'draft' }, 'create-prd'],
    [{ ux: 'pending' }, 'create-ux-ui'],
    [{ design: 'draft' }, 'create-design-doc'],
    [{}, 'manage-roadmap'],
  ]) {
    state(write, options);
    for (const intent of [undefined, 'product']) {
      const [step] = getNextSteps({ command: 'next', target, installed: true, intent });
      assert.equal(step.skill, expected);
      assert.match(step.instruction, /status registrado, por si só, não comprova aprovação/i);
    }
  }
});

test("a project that still writes the keys and values of earlier versions follows the same workflow", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  const earlier = (technical, prd) => {
    write('.pbai4devs/state/configuracao/ESTADO.md', `---\npreparacao: concluido\nconfiguracao_tecnica: ${technical}\ndocumentos:\n  prd: docs/prd.md\n  ux_ui: docs/ux.md\n  design: docs/design.md\n  roadmap: docs/planos/ROADMAP.md\n  specs: docs/incrementos\n---\n`);
    for (const [name, status] of [['prd', prd], ['ux', 'nao-aplicavel'], ['design', 'aprovado']]) write(`docs/${name}.md`, `---\nstatus: ${status}\n---\n# ${name}\n`);
  };
  earlier('pendente', 'rascunho'); assert.equal(next().skill, 'create-prd');
  earlier('pendente', 'aprovado');
  write('docs/planos/ROADMAP.md', '---\nstatus: planejado\n---\n# Roadmap\n- [ ] [Spec](../incrementos/primeiro/SPEC.md)\n');
  write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: aprovado\n---\n# Spec\n');
  assert.equal(next().skill, 'implement-spec');
});

test("frontmatter CRLF legitimate maintains approval and selection of spec", t => {
  const { target, write } = fixture(t);
  state(write);
  write('docs/planos/ROADMAP.md', '---\r\nstatus: approved\r\n---\r\n# Roadmap\r\n- [ ] [Spec](../incrementos/primeiro/SPEC.md)\r\n');
  write('docs/incrementos/primeiro/SPEC.md', '---\r\nstatus: approved\r\n---\r\n# Spec\r\n');
  for (const file of ['.pbai4devs/state/configuration/STATE.md', 'docs/prd.md', 'docs/ux.md', 'docs/design.md']) {
    write(file, readFileSync(join(target, file), 'utf8').replaceAll('\n', '\r\n'));
  }
  assert.equal(getNextSteps({ command: 'next', target, installed: true })[0].skill, 'implement-spec');
});

test("respect roadmap, declared spec and configuration before suggesting implementation", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  state(write);
  const roadmap = (status, link = '') => write('docs/planos/ROADMAP.md', `${status ? `---\nstatus: ${status}\n---\n` : ''}# Roadmap\n${link}\n`);
  const spec = status => write('docs/incrementos/primeiro/SPEC.md', `${status ? `---\nstatus: ${status}\n---\n` : ''}# Spec\n`);
  assert.equal(next().skill, 'manage-roadmap');
  roadmap(null); assert.equal(next().skill, 'manage-roadmap');
  roadmap('draft'); assert.equal(next().skill, 'manage-roadmap');
  roadmap('approved'); assert.equal(next().skill, 'create-spec');
  mkdirSync(join(target, 'docs/incrementos'), { recursive: true });
  assert.equal(next().skill, 'create-spec');
  spec('draft'); assert.equal(next().skill, 'manage-roadmap');
  roadmap('planned', '- [ ] [Incremento](../incrementos/primeiro/SPEC.md)');
  assert.equal(next().skill, 'create-spec');
  spec(null); assert.equal(next().skill, 'manage-roadmap');
  spec('approved');
  const report = inspectProject(target).maturity.planning;
  assert.equal(report.specs.items[0].status, 'approved');
  assert.equal(report.specs.items[0].linked, true);
  assert.equal(report.specs.items[0].roadmapState, 'open');
  assert.match(inspectProject(target).maturity.limits[0], /nao substitui aprovacao/);
  assert.equal(next().skill, 'implement-spec');
  assert.match(next().instruction, /confirme as decisões ainda pendentes/);
  for (const [language, warning] of [
    ['pt', /status registrado, por si só, não comprova aprovação/i],
    ['en', /recorded status alone does not establish approval/i],
    ['es', /estado registrado no demuestra por sí solo la aprobación/i],
  ]) {
    const [step] = getNextSteps({ command: 'next', target, language, installed: true });
    assert.equal(step.skill, 'implement-spec');
    assert.match(step.instruction, warning);
  }
  write('docs/planos/PLANO.md', '---\nstatus: approved\n---\n# Plano existente\n');
  assert.equal(next().skill, 'implement-spec');
  state(write, { technical: 'done' });
  assert.equal(next().skill, 'implement-spec');
  write('docs/incrementos/segundo/SPEC.md', '---\nstatus: draft\n---\n# Outro\n');
  assert.equal(next().skill, 'manage-roadmap');
});

test("only explicit local links identify the spec on the agreed path", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  state(write, { specs: 'docs/incrementos com espaços' });
  write('docs/incrementos com espaços/primeiro/SPEC.md', '---\nstatus: approved\n---\n# Spec\n');
  const roadmap = link => write('docs/planos/ROADMAP.md', `---\nstatus: planned\n---\n# Roadmap\n- [ ] ${link}\n`);
  for (const link of [
    '[externo](https://example.com/docs/incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md)',
    '[incorreto](../incrementos%20com%20espa%C3%A7os/outro/SPEC.md)',
    '[inválido](../incrementos%ZZ/primeiro/SPEC.md)',
    '[barra](..%5Cincrementos%20com%20espa%C3%A7os%5Cprimeiro%5CSPEC.md)',
    '[fora](../../../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md)',
    '[incompleto](../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md',
    '![imagem](../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md)',
    '<!-- [comentário](../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md) -->',
    '`[exemplo](../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md)`',
    '```markdown\n[exemplo](../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md)\n```',
    '[spec]: <../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md>',
    '[uso][spec]\n\n[spec]: https://example.com/outro\n[spec]: <../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md>',
  ]) { roadmap(link); assert.equal(next().skill, 'manage-roadmap', link); }
  roadmap('[correto](../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md#aceite)');
  assert.equal(next().skill, 'implement-spec');
  roadmap('[correto](<../incrementos com espaços/primeiro/SPEC.md>)');
  assert.equal(next().skill, 'implement-spec');
  roadmap('[correto][spec]\n\n[spec]: <../incrementos%20com%20espa%C3%A7os/primeiro/SPEC.md>');
  assert.equal(next().skill, 'implement-spec');
});

test("do not reopen completed, cancelled, published or ambiguous delivery", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  state(write, { technical: 'done' });
  write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: approved\n---\n# Spec\n');
  const link = '[Incremento](../incrementos/primeiro/SPEC.md)';
  const roadmap = body => write('docs/planos/ROADMAP.md', `---\nstatus: planned\n---\n# Roadmap\n${body}\n`);
  for (const body of [
    `- [x] ${link}`, `- [X] ${link}`, `- [ ] ${link} — cancelada`,
    `- [ ] ${link} — publicada`, `- [ ] ${link} — concluída`, link,
    `- [ ] ${link}\n- [x] ${link}`, `- [ ] ${link}\n- [ ] ${link}`,
    `- [x] Release\n  - [ ] ${link}`, `- [ ] Release cancelada\n  - [ ] ${link}`,
    `- Release sem estado\n  - [ ] ${link}`,
  ]) { roadmap(body); assert.equal(next().skill, 'manage-roadmap', body); }
  for (const body of [`- [ ] ${link}`, `- [-] ${link}`, `- [ ] Release\n  - [ ] ${link}`]) {
    roadmap(body); assert.equal(next().skill, 'implement-spec', body);
  }
  write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: cancelado\n---\n# Spec\n');
  assert.equal(next().skill, 'manage-roadmap');
  write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: published\n---\n# Spec\n');
  assert.equal(next().skill, 'manage-roadmap');
});

test("duplicate status or syntax YAML relevant unknown does not create approval", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  const link = '- [ ] [Incremento](../incrementos/primeiro/SPEC.md)';
  const files = [
    ['docs/prd.md', 'create-prd', 'approved'],
    ['docs/ux.md', 'create-ux-ui', 'not-applicable'],
    ['docs/design.md', 'create-design-doc', 'approved'],
    ['docs/planos/ROADMAP.md', 'manage-roadmap', 'approved'],
    ['docs/incrementos/primeiro/SPEC.md', 'manage-roadmap', 'approved'],
  ];
  for (const [file, expected, status] of files) {
    for (const header of [
      `status: draft\nstatus: ${status}`,
      `"status": draft\nstatus: ${status}`,
      `'status': draft\nstatus: ${status}`,
      `!!str status: draft\nstatus: ${status}`,
      `!!str "status": draft\nstatus: ${status}`,
      `status: ${status}\n  draft`,
      `status: ${status}\n  draft\ntitulo: Documento`,
      `status: "${status.slice(0, 4)}\r${status.slice(4)}"`,
      `status: '${status.slice(0, 4)}\r${status.slice(4)}'`,
    ]) {
      state(write);
      write('docs/planos/ROADMAP.md', `---\nstatus: approved\n---\n# Roadmap\n${link}\n`);
      write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: approved\n---\n# Spec\n');
      write(file, `---\n${header}\n---\n# Documento\n${file.endsWith('ROADMAP.md') ? link : ''}\n`);
      assert.equal(next().skill, expected, `${file}: ${header}`);
    }
  }
  state(write);
  write('docs/planos/ROADMAP.md', `---\nstatus: approved\n---\n# Roadmap\n${link}\n`);
  write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: approved\n---\n# Spec\n');
  const stateFile = '.pbai4devs/state/configuration/STATE.md';
  write(stateFile, readFileSync(join(target, stateFile), 'utf8').replace('  specs: docs/incrementos', '  specs: docs/incrementos\n  "specs": docs/outro'));
  assert.equal(next().skill, 'manage-roadmap');
});

test("do not assume missing, invalid paths or directory with ambiguous content", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  write('docs/planos/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n');
  for (const configured of ['null', '../fora', '/etc', 'docs/.GiT/specs', 'docs/incrementos\\externos', 'docs/incrementos:outros']) {
    state(write, { specs: configured });
    assert.equal(next().skill, 'manage-roadmap', configured);
  }
  state(write);
  write('docs/incrementos/observacoes.md', '# Arquivo próprio\n');
  assert.equal(next().skill, 'manage-roadmap');
});

test("reserved subtrees are not interpreted as project specs", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  state(write);
  write('docs/planos/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n[Spec](../incrementos/.GiT/SPEC.md)\n');
  write('docs/incrementos/.GiT/SPEC.md', '---\nstatus: approved\n---\n# Conteúdo protegido\n');
  assert.equal(next().skill, 'manage-roadmap');
  assert.equal(inspectProject(target).maturity.planning.specs.complete, false);
});

test("enumeration of specs and their children is limited and does not return partial selection", t => {
  for (const mode of ['root', 'child']) {
    const { target, write } = fixture(t);
    state(write);
    write('docs/planos/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n');
    const folder = mode === 'root' ? 'docs/incrementos' : 'docs/incrementos/primeiro';
    for (let index = 0; index < 205; index++) write(`${folder}/nota-${index}.md`, '# Nota\n');
    if (mode === 'child') write(`${folder}/SPEC.md`, '---\nstatus: approved\n---\n# Spec\n');
    const original = fs.opendirSync; const openings = [];
    fs.opendirSync = (...args) => {
      const handle = original(...args), name = String(args[0]);
      const read = handle.readSync.bind(handle), close = handle.closeSync.bind(handle);
      const opening = { name, reads: 0, closed: false }; openings.push(opening);
      handle.readSync = () => { opening.reads++; return read(); };
      handle.closeSync = () => { opening.closed = true; return close(); };
      return handle;
    };
    let report;
    try { report = inspectProject(target); } finally { fs.opendirSync = original; }
    assert.equal(report.maturity.planning.specs.complete, false, mode);
    assert.deepEqual(report.maturity.planning.specs.items, [], mode);
    const large = join(target, folder);
    assert.ok(openings.some(item => item.name === large && item.reads === 201), mode);
    assert.ok(openings.every(item => item.closed), mode);
    assert.equal(getNextSteps({ command: 'next', target, installed: true })[0].skill, 'manage-roadmap');
  }
});

test("limited generic inventory asks manual inspection without assuming empty design", t => {
  const { target, write } = fixture(t), large = join(target, 'huge');
  mkdirSync(large);
  write('src/existing.mjs', 'export const existing = true;\n');
  const original = fs.opendirSync, openings = [];
  const ignored = { name: 'node_modules', isDirectory: () => true, isFile: () => false, isSymbolicLink: () => false };
  fs.opendirSync = (...args) => {
    if (String(args[0]) !== large) return original(...args);
    const opening = { reads: 0, closed: false }; openings.push(opening);
    return { readSync: () => (++opening.reads <= 30000 ? ignored : null), closeSync: () => { opening.closed = true; } };
  };
  let report, next;
  try {
    report = inspectProject(target);
    next = ['pt', 'en', 'es'].map(language => getNextSteps({ command: 'next', target, installed: true, language })[0]);
  } finally { fs.opendirSync = original; }
  assert.equal(report.scan.truncated, true);
  assert.equal(report.documentation.scan.truncated, true);
  assert.match(next[0].instruction, /Inspecione manualmente/);
  assert.match(next[1].instruction, /Inspect .* manually/);
  assert.match(next[2].instruction, /Inspeccione manualmente/);
  assert.ok(next.every(item => !item.skill && !item.command && !Object.hasOwn(item, 'stage')));
  assert.ok(openings.length >= 2);
  assert.ok(openings.every(item => item.closed && item.reads <= 25001));
});

test("does not follow roadmap or specs links, including in ancestors", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  state(write);
  write('outro/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n');
  mkdirSync(join(target, 'docs/planos'), { recursive: true });
  try { symlinkSync(join(target, 'outro/ROADMAP.md'), join(target, 'docs/planos/ROADMAP.md'), 'file'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Sem permissão para links simbólicos.'); return; } throw error; }
  assert.equal(next().skill, 'manage-roadmap');
  rmSync(join(target, 'docs/planos/ROADMAP.md'));
  write('docs/planos/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n');
  mkdirSync(join(target, 'outro/specs'), { recursive: true });
  symlinkSync(join(target, 'outro/specs'), join(target, 'docs/incrementos'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(next().skill, 'manage-roadmap');
});

test("spec and human metadata with links are not followed or interpreted as approval", t => {
  const { target, write } = fixture(t); const next = () => getNextSteps({ command: 'next', target, installed: true })[0];
  state(write);
  write('docs/planos/ROADMAP.md', '---\nstatus: approved\n---\n# Roadmap\n[Spec](../incrementos/primeiro/SPEC.md)\n');
  mkdirSync(join(target, 'docs/incrementos/primeiro'), { recursive: true });
  write('externo/spec.md', '---\nstatus: approved\n---\n# Fora\n');
  try { symlinkSync(join(target, 'externo/spec.md'), join(target, 'docs/incrementos/primeiro/SPEC.md'), 'file'); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Sem permissão para links simbólicos.'); return; } throw error; }
  assert.equal(next().skill, 'manage-roadmap');
  const planning = inspectProject(target).maturity.planning;
  assert.equal(planning.specs.complete, false);
  assert.deepEqual(planning.specs.items, []);
  assert.equal(readFileSync(join(target, 'externo/spec.md'), 'utf8'), '---\nstatus: approved\n---\n# Fora\n');
});

test("ancestor exchange during inspection does not use external metadata", t => {
  const { target, write } = fixture(t);
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'adk-next-outside-')));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const probe = join(target, 'link-probe');
  try { symlinkSync(outside, probe, process.platform === 'win32' ? 'junction' : 'dir'); unlinkSync(probe); }
  catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Sem permissão para links simbólicos.'); return; } throw error; }
  state(write);
  write('docs/planos/ROADMAP.md', '---\nstatus: draft\n---\n# Local\n');
  writeFileSync(join(outside, 'ROADMAP.md'), '---\nstatus: approved\n---\n# Externo\n');
  const file = join(target, 'docs/planos/ROADMAP.md');
  const originalLstat = fs.lstatSync, originalOpen = fs.openSync;
  let hits = 0, swapped = false, openedExternal = false;
  fs.lstatSync = (value, ...args) => {
    if (String(value) === file && ++hits === 3) {
      renameSync(join(target, 'docs/planos'), join(target, 'docs/planos-original'));
      symlinkSync(outside, join(target, 'docs/planos'), process.platform === 'win32' ? 'junction' : 'dir');
      swapped = true;
    }
    return originalLstat(value, ...args);
  };
  fs.openSync = (value, ...args) => {
    if (String(value) === file && swapped && realpathSync(dirname(file)) === outside) openedExternal = true;
    return originalOpen(value, ...args);
  };
  let report;
  try { report = inspectProject(target); } finally { fs.lstatSync = originalLstat; fs.openSync = originalOpen; }
  assert.equal(swapped, true);
  assert.equal(openedExternal, false);
  assert.equal(report.maturity.planning.roadmap.status, null);
  assert.equal(getNextSteps({ command: 'next', target, installed: true })[0].skill, 'manage-roadmap');
  assert.equal(readFileSync(join(outside, 'ROADMAP.md'), 'utf8'), '---\nstatus: approved\n---\n# Externo\n');
});

test("directory change after listing does not enumerate external content", t => {
  for (const mode of ['project', 'documentation']) {
    const { target, write } = fixture(t);
    const outside = realpathSync(mkdtempSync(join(tmpdir(), 'adk-next-dir-outside-')));
    t.after(() => rmSync(outside, { recursive: true, force: true }));
    const probe = join(target, 'link-probe');
    try { symlinkSync(outside, probe, process.platform === 'win32' ? 'junction' : 'dir'); unlinkSync(probe); }
    catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('Sem permissão para links simbólicos.'); return; } throw error; }
    write('docs/safe/README.md', '# Local\n');
    writeFileSync(join(outside, 'package.json'), '{"scripts":{"outside":"echo outside"}}\n');
    const folder = join(target, 'docs/safe'), original = fs.opendirSync;
    let swapped = false, externalReads = 0;
    fs.opendirSync = (value, ...args) => {
      if (String(value) === folder && !swapped) {
        renameSync(folder, join(target, 'docs/safe-original'));
        symlinkSync(outside, folder, process.platform === 'win32' ? 'junction' : 'dir');
        swapped = true;
        const handle = original(value, ...args), read = handle.readSync.bind(handle);
        handle.readSync = () => { externalReads++; return read(); };
        return handle;
      }
      return original(value, ...args);
    };
    let result;
    try { result = mode === 'project' ? inspectProject(target) : inspectDocumentation(target); }
    finally { fs.opendirSync = original; }
    assert.equal(swapped, true, mode);
    assert.equal(externalReads, 0, mode);
    assert.equal(result.scan.truncated, true, mode);
    assert.ok(result.warnings.some(item => item.reason === 'changed-during-read'), mode);
    assert.equal(readFileSync(join(outside, 'package.json'), 'utf8'), '{"scripts":{"outside":"echo outside"}}\n');
  }
});

test("inspection preserves destination with spaces and metacharacters without shell", t => {
  const { target } = fixture(t);
  const [next] = getNextSteps({ command: 'next', target, language: 'en', installed: true });
  assert.ok(next.command.includes('inspect-project'));
  const result = spawnSync(process.execPath, [join(target, '.pbai4devs/scripts/inspect-project/SCRIPT.mjs')], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).maturity.level, 'preparation');
});

test("maintenance guides roadmap and does not create a loop next", t => {
  const { target, write } = fixture(t);
  state(write, { technical: 'done' });
  const file = join(target, '.pbai4devs/state/configuration/STATE.md');
  write('.pbai4devs/state/configuration/STATE.md', readFileSync(file, 'utf8').replace('  design: docs/design.md', '  design: docs/design.md\n  releases: docs/releases'));
  write('docs/releases/v1/RELEASE.md', '---\nstatus: published\n---\n\n# Release\n');
  for (const directory of ['.vscode', 'src', 'tests', 'infra', '.agents', '.agent', '.gemini', '.claude', '.codex', '.cursor', '.github', '.opencode']) mkdirSync(join(target, directory), { recursive: true });
  for (const name of ['.gitignore', '.gitattributes', '.editorconfig', '.dockerignore', 'Makefile', 'README.md', 'infra/compose/compose.local.yml']) write(name, '# Fixture\n');
  write('src/app.mjs', 'export const app = true;\n');
  const [next] = getNextSteps({ command: 'next', target, installed: true });
  assert.equal(next.stage, 'maintenance'); assert.equal(next.skill, 'manage-roadmap');
  assert.doesNotMatch(next.command, /'next'/);
});

test("installation uses registry package in macOS and Windows with literal destination", t => {
  const { target } = fixture(t);
  for (const platform of ['darwin', 'win32']) {
    const [next] = getNextSteps({ command: 'next', target, language: 'es', installed: false, platform });
    assert.equal(next.command.startsWith('& '), platform === 'win32');
    assert.ok(next.command.includes(target.replaceAll("'", platform === 'win32' ? "''" : "'\\''")));
    assert.ok(next.command.includes('--target '));
    assert.equal(next.command.includes('--registry='), false);
    assert.ok(next.command.includes(`--package=${packageInfo.name}@${packageInfo.version}`));
    assert.ok(next.command.includes('--ignore-scripts'));
    assert.doesNotMatch(next.command, /node_modules|_npx|releases\/download|\.tgz|--package=https/);
  }
  const result = spawnSync(process.execPath, [join(root, 'bin/agentdevkit.mjs'), 'next', '--target', target, '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const command = JSON.parse(result.stdout).next[0].command;
  assert.ok(command.includes(`--package=${packageInfo.name}@${packageInfo.version}`));
  assert.equal(command.includes('--registry='), false);
  assert.doesNotMatch(command, /releases\/download|\.tgz|--package=https/);
});

test("command respects package metadata and uses npmjs when registry is missing", async t => {
  const { target } = fixture(t);
  const source = readFileSync(join(root, 'src/config.mjs'));
  for (const [id, registry] of [['custom', 'https://registry.example.test'], ['github', 'https://npm.pkg.github.com'], ['npmjs', 'https://registry.npmjs.org/'], ['default', undefined]]) {
    const directory = join(target, id); mkdirSync(join(directory, 'src'), { recursive: true });
    writeFileSync(join(directory, 'src/config.mjs'), source);
    writeFileSync(join(directory, 'package.json'), JSON.stringify({ name: '@fixture/custom-kit', version: '9.8.7', ...(registry ? { publishConfig: { registry } } : {}) }));
    const config = await import(pathToFileURL(join(directory, 'src/config.mjs')).href);
    const option = registry && new URL(registry).hostname !== 'registry.npmjs.org' ? ` --registry=${registry}` : '';
    assert.equal(config.releaseCommand, `npx --yes --ignore-scripts${option} --package=@fixture/custom-kit@9.8.7 agentdevkit`);
  }
});

test("repo uses public npm and overrides legacy mapping of user without editing credentials", t => {
  const { target } = fixture(t), userConfig = join(target, 'user.npmrc');
  writeFileSync(userConfig, '@pathbit:registry=https://npm.pkg.github.com\n');
  assert.equal(packageInfo.publishConfig.registry, 'https://registry.npmjs.org');
  assert.equal(packageInfo.publishConfig.access, 'public');
  const result = spawnSync(process.execPath, [findNpmCli(), 'config', 'get', '@pathbit:registry', `--userconfig=${userConfig}`], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout.trim().replace(/\/$/, ''), 'https://registry.npmjs.org');
  assert.equal(readFileSync(userConfig, 'utf8'), '@pathbit:registry=https://npm.pkg.github.com\n');
});

// The query must preserve both the user's files and Git's staged state.
function intentTree(root) {
  const rows = [];
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  function visit(relative = '') {
    const absolute = join(root, relative), info = fs.lstatSync(absolute);
    if (info.isSymbolicLink()) { rows.push([relative, 'link', fs.readlinkSync(absolute)]); return; }
    if (info.isDirectory()) {
      rows.push([relative, 'directory', info.mode & 0o777]);
      for (const name of fs.readdirSync(absolute).sort()) visit(join(relative, name));
      return;
    }
    assert.ok(info.isFile(), `Tipo inesperado na fixture: ${relative}`);
    rows.push([relative, 'file', info.mode & 0o777, hash(fs.readFileSync(absolute))]);
  }
  visit(); return rows;
}

function guidanceFixture(t) {
  const { target, write } = fixture(t, { withInspector: false });
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_|^NODE_OPTIONS$/i.test(key)));
  Object.assign(env, { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: testGitConfig, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' });
  function invoke(program, args, expected = 0) {
    const result = spawnSync(program, args, { cwd: target, env, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
    assert.ifError(result.error);
    assert.equal(result.status, expected, result.stderr || result.stdout);
    return result;
  }
  const cliResult = (args, expected, destination = target) =>
    invoke(process.execPath, [join(root, 'bin/agentdevkit.mjs'), ...args, '--target', destination], expected);
  const cli = (args, expected) => cliResult(args, expected).stdout;
  return { target, write, cli, cliResult, json: (args, expected) => JSON.parse(cli([...args, '--json'], expected)),
    git: (...args) => invoke('git', args).stdout };
}

test("document would inventory legacy application and export only evidence of a draft", {
  timeout: process.platform === 'win32' ? 480000 : 180000,
}, t => {
  const { target, write, json, cli, git } = guidanceFixture(t);
  const privateText = /ADK_PRIVATE|status:\s*approved/;
  const executionProbe = 'import { writeFileSync } from "node:fs";\nwriteFileSync(new URL("../executed.flag", import.meta.url), "unexpected");\n';
  git('init', '--quiet');
  write('package.json', JSON.stringify({
    name: 'ADK_PRIVATE_MANIFEST',
    scripts: { test: 'node tests/app.test.mjs', start: 'node src/app.mjs # ADK_PRIVATE_SCRIPT' },
  }));
  write('package-lock.json', '{"name":"ADK_PRIVATE_LOCK","lockfileVersion":3}');
  write('src/app.mjs', executionProbe + '// ADK_PRIVATE_SOURCE\n');
  write('tests/app.test.mjs', executionProbe + '// ADK_PRIVATE_TEST\n');
  write('infra/compose/compose.local.yml', 'services:\n  web:\n    image: ADK_PRIVATE_IMAGE\n');
  write('Dockerfile', 'FROM ADK_PRIVATE_IMAGE\n');
  write('.env', 'TOKEN=ADK_PRIVATE_ENV\n');
  write('README.md', '# Projeto humano\n');
  write('docs/PRD.md', '---\nstatus: approved\n---\n# ADK_PRIVATE_DOC\n');
  git('add', '--', 'README.md', 'docs/PRD.md', 'package.json');
  write('README.md', '# Projeto humano\nADK_PRIVATE_UNSTAGED\n');

  const before = intentTree(target);
  const result = json(['document']);
  assert.equal(result.ok, true);
  assert.equal(result.command, 'document');
  assert.equal(result.version, packageInfo.version);
  const { status, evidence, coverage, gaps } = result.documentation;
  assert.equal(status, 'draft');
  for (const [field, path] of [
    ['manifests', 'package.json'], ['lockfiles', 'package-lock.json'], ['sources', 'src/app.mjs'],
    ['tests', 'tests/app.test.mjs'], ['compose', 'infra/compose/compose.local.yml'], ['dockerfiles', 'Dockerfile'],
  ]) assert.deepEqual(evidence[field], [path], field);
  assert.deepEqual(evidence.commands, [{ file: 'package.json', names: ['start', 'test'] }]);
  assert.deepEqual(evidence.documents.toSorted((left, right) => left.path.localeCompare(right.path)), [
    { path: 'docs/PRD.md', roles: ['product'] }, { path: 'README.md', roles: ['readme'] },
  ]);
  assert.equal(coverage.inventoryComplete, true);
  assert.equal(coverage.documentationComplete, true);
  assert.equal(coverage.applicationDetected, true);
  assert.deepEqual(coverage.sampledFields.toSorted(), ['sources', 'tests']);
  assert.deepEqual(gaps, ['behavior-unverified']);
  assert.doesNotMatch(JSON.stringify(result), privateText);
  const markdown = cli(['document', '--markdown']);
  assert.match(markdown, /^---\r?\ndescription: \S[^\r\n]+\r?\nstatus: draft\r?\n---\r?\n/);
  assert.match(markdown, /^# Levantamento do sistema existente$/m);
  for (const heading of ['Escopo', 'Evidências observadas', 'Comportamentos', 'Lacunas', 'Revisão']) {
    assert.ok(markdown.split(/\r?\n/).includes('## ' + heading), heading);
  }
  for (const path of ['package.json', 'src/app.mjs', 'tests/app.test.mjs', 'docs/PRD.md']) assert.ok(markdown.includes(path), path);
  assert.doesNotMatch(markdown, privateText);
  assert.match(cli(['document']), /^# Levantamento do sistema existente/m);
  assert.equal(fs.existsSync(join(target, 'executed.flag')), false);
  assert.deepEqual(intentTree(target), before);
});

test("document distinguishes partial inventories without publishing data from unreadable files", t => {
  const { target, write, json } = guidanceFixture(t);
  write('package.json', '{"scripts": "ADK_PRIVATE_INVALID_MANIFEST"');
  write('README.md', 'ADK_PRIVATE_OVERSIZED_DOC'.padEnd(2 * 1024 * 1024 + 1, ' '));
  const before = intentTree(target);
  const result = json(['document']);
  const { evidence, coverage, gaps } = result.documentation;
  assert.equal(coverage.inventoryComplete, false);
  assert.equal(coverage.documentationComplete, false);
  assert.deepEqual(evidence.manifests, ['package.json']);
  assert.deepEqual(evidence.commands, []);
  assert.deepEqual(evidence.documents, []);
  assert.ok(gaps.includes('behavior-unverified'));
  assert.ok(gaps.includes('inventory-incomplete'));
  assert.ok(gaps.includes('documentation-incomplete'));
  assert.doesNotMatch(JSON.stringify(result), /ADK_PRIVATE/);
  assert.deepEqual(intentTree(target), before);
});

test("document preserves legible evidence when a subfolder refuses access", async t => {
  const { target, write } = guidanceFixture(t);
  write('README.md', '# Documento existente\n');
  write('restrito/package.json', '{"scripts":{"ADK_PRIVATE_RESTRICTED":"node app.js"}}');
  write('restrito/README.md', '# Documento restrito\n');
  const before = intentTree(target);
  const restricted = join(target, 'restrito');
  const open = fs.opendirSync;
  let attempts = 0, stdout = '';
  fs.opendirSync = (path, ...args) => {
    if (path !== restricted) return open(path, ...args);
    attempts++;
    throw Object.assign(new Error('ADK_PRIVATE_ACCESS'), { code: 'EACCES', path });
  };
  try {
    assert.equal(await main(['document', '--json', '--target', target], {
      stdout: { write: text => { stdout += text; } },
    }), 0, stdout);
  } finally {
    fs.opendirSync = open;
  }
  assert.ok(attempts > 0, 'A subpasta restrita precisa ser consultada');
  const { evidence, coverage, gaps } = JSON.parse(stdout).documentation;
  assert.deepEqual(evidence.documents, [{ path: 'README.md', roles: ['readme'] }]);
  assert.deepEqual(evidence.manifests, []);
  assert.equal(coverage.inventoryComplete, false);
  assert.equal(coverage.documentationComplete, false);
  assert.ok(gaps.includes('inventory-incomplete'));
  assert.ok(gaps.includes('documentation-incomplete'));
  assert.doesNotMatch(stdout, /ADK_PRIVATE/);
  assert.deepEqual(intentTree(target), before);
});

test("document uses Portuguese with legacy state pt-BR and preserves its bytes", t => {
  const { target, write, cli, json } = guidanceFixture(t);
  const stateFile = '.pbai4devs/estado/agentdevkit.json';
  const legacyState = '{"schemaVersion":1,"version":"0.0.21","language":"pt-BR","files":{},"blocks":{}}\r\n';
  write(stateFile, legacyState);
  write('README.md', '# Documento legado\n');
  const before = intentTree(target);
  const report = json(['document']);
  assert.equal(report.ok, true);
  assert.equal(report.language, 'pt');
  assert.equal(report.documentation.status, 'draft');
  assert.match(cli(['document', '--markdown']), /^# Levantamento do sistema existente$/m);
  assert.deepEqual(readFileSync(join(target, stateFile)), Buffer.from(legacyState));
  assert.deepEqual(intentTree(target), before);
});

test("document keeps fixture artifacts out of application evidence", t => {
  const { target, write, json } = guidanceFixture(t);
  const mock = 'tests/fixtures/mock';
  write(`${mock}/package.json`, '{"scripts":{"fixture-start":"node app.mjs"}}');
  write(`${mock}/package-lock.json`, '{}');
  write(`${mock}/compose.yml`, 'services: {}\n');
  write(`${mock}/Dockerfile`, 'FROM scratch\n');
  write(`${mock}/app.mjs`, 'export const fixture = true;\n');
  write('tests/app.test.mjs', 'export const test = true;\n');
  const before = intentTree(target);
  const { evidence, coverage, gaps } = json(['document']).documentation;
  for (const field of ['manifests', 'lockfiles', 'commands', 'compose', 'dockerfiles', 'sources']) {
    assert.deepEqual(evidence[field], [], field);
  }
  assert.deepEqual(evidence.tests, ['tests/app.test.mjs']);
  assert.equal(coverage.applicationDetected, false);
  assert.ok(gaps.includes('no-application-evidence'));
  assert.deepEqual(intentTree(target), before);
});

test("next documents the route before and after the init and empty inventory explains gaps", {
  timeout: process.platform === 'win32' ? 480000 : 180000,
}, t => {
  const { target, write, json, git } = guidanceFixture(t);
  git('init', '--quiet');
  const before = intentTree(target);
  const { evidence, coverage, gaps } = json(['document']).documentation;
  assert.ok(Object.values(evidence).every(items => Array.isArray(items) && items.length === 0));
  assert.equal(coverage.applicationDetected, false);
  assert.deepEqual(gaps.toSorted(), ['behavior-unverified', 'no-application-evidence', 'no-documents']);
  const [preinstall] = json(['next', '--intent', 'document']).next;
  assert.match(preinstall.command, /\bagentdevkit document\b/);
  assert.equal(preinstall.skill, undefined);
  assert.deepEqual(intentTree(target), before);

  write('docs/README.md', '# Documento humano\n');
  git('add', '--', 'docs/README.md');
  const index = readFileSync(join(target, '.git/index'));
  const init = json(['init', '--agents', 'codex', '--lang', 'pt', '--purpose', 'document', '--yes']);
  assert.ok(init.next.some(step => /\bnext --intent document\b/.test(step.command ?? '')));
  assert.equal(fs.existsSync(join(target, '.pbai4devs/skills/project/document-legacy/SKILL.md')), true);
  assert.deepEqual(fs.readdirSync(join(target, 'docs')), ['README.md']);
  assert.equal(readFileSync(join(target, 'docs/README.md'), 'utf8'), '# Documento humano\n');
  assert.deepEqual(readFileSync(join(target, '.git/index')), index);

  const installed = intentTree(target);
  const [postinstall] = json(['next', '--intent', 'document']).next;
  assert.match(postinstall.command, /\bagentdevkit document\b/);
  assert.equal(postinstall.skill, 'document-legacy');
  assert.deepEqual(intentTree(target), installed);
});

test("document and init for documentary purposes respect the barriers to recovery", t => {
  const { target, write, json, cliResult } = guidanceFixture(t);
  write('package.json', '{"name":"ADK_PRIVATE_PROJECT","scripts":{"start":"node server.js"}}');
  const tx = startProjectRecovery(target, []);
  const verifyBlocked = (status, code) => {
    const before = intentTree(target);
    for (const args of [['document'], ['init', '--purpose', 'document', '--yes']]) {
      const result = json(args, 1);
      assert.equal(result.ok, false);
      assert.equal(result.error.code, code);
      assert.equal(result.recovery.status, status);
      assert.equal(result.documentation, undefined);
      assert.doesNotMatch(JSON.stringify(result), /ADK_PRIVATE/);
    }
    const { stdout, stderr } = cliResult(['document', '--markdown'], 1);
    assert.equal(stdout, '');
    assert.ok(stderr.includes(code), stderr);
    assert.doesNotMatch(stderr, /^---|Levantamento do sistema existente|ADK_PRIVATE/m);
    const result = json(['next', '--intent', 'document']);
    assert.equal(result.next.length, 1);
    assert.equal(result.next[0].stage, 'review');
    assert.equal(result.next[0].skill, undefined);
    assert.doesNotMatch(result.next[0].command ?? '', /\bagentdevkit document\b/);
    assert.deepEqual(intentTree(target), before);
  };
  verifyBlocked('pending', 'E_RECOVERY_PENDING');
  writeFileSync(join(tx.journal, 'records', 'invalido'), 'ADK_PRIVATE_JOURNAL');
  verifyBlocked('invalid', 'E_RECOVERY_STORE');

  const unreadable = guidanceFixture(t);
  unreadable.write('.pbai4devs/state/agentdevkit.json', 'ADK_PRIVATE_STATE');
  const before = intentTree(unreadable.target);
  const result = unreadable.json(['document'], 1);
  assert.equal(result.configurationStatus, 'unreadable');
  assert.equal(result.error.code, 'E_STATE');
  assert.equal(result.documentation, undefined);
  assert.doesNotMatch(JSON.stringify(result), /ADK_PRIVATE/);
  assert.deepEqual(intentTree(unreadable.target), before);
});

test("document markdown forwards invalid target to stderr and keeps stdout empty", t => {
  const { target, write, cliResult } = guidanceFixture(t);
  write('README.md', '# Bytes humanos\n');
  const before = intentTree(target);
  const { stdout, stderr } = cliResult(['document', '--markdown'], 1, join(target, 'README.md'));
  assert.equal(stdout, '');
  assert.match(stderr, /\bE_TARGET\b/);
  assert.doesNotMatch(stderr, /^---|Levantamento do sistema existente/m);
  assert.deepEqual(intentTree(target), before);
});

test("installation 0.0.34 without regular document skill orients update after survey", async t => {
  const { target, write, json } = guidanceFixture(t);
  write('.pbai4devs/state/agentdevkit.json', JSON.stringify({
    schemaVersion: 1, version: '0.0.34', language: 'pt', clients: ['codex'], files: {}, blocks: {},
  }));
  write('README.md', '# Projeto em 0.0.34\n');
  function verify() {
    const before = intentTree(target);
    const next = json(['next', '--intent', 'document']).next;
    assert.match(next[0].command, /\bagentdevkit document\b/);
    assert.ok(next.every(step => step.skill === undefined));
    const result = json(['document']);
    assert.equal(result.documentation.status, 'draft');
    assert.ok(result.next.some(step => /\bagentdevkit update\b/.test(step.command ?? '')));
    assert.ok(result.next.every(step => step.skill === undefined));
    assert.deepEqual(intentTree(target), before);
  }
  verify();
  await t.test("skill directory is link to another tree", subtest => {
    const outside = guidanceFixture(subtest);
    outside.write('SKILL.md', '# Link para uma skill fora do projeto\n');
    const link = join(target, '.pbai4devs/skills/project/document-legacy');
    mkdirSync(dirname(link), { recursive: true });
    try { symlinkSync(outside.target, link, process.platform === 'win32' ? 'junction' : 'dir'); }
    catch (error) {
      if (['EPERM', 'EACCES', 'ENOSYS', 'ENOTSUP'].includes(error.code)) {
        subtest.skip('A plataforma não permite criar links de diretório na fixture');
        return;
      }
      throw error;
    }
    const before = intentTree(outside.target);
    verify();
    assert.deepEqual(intentTree(outside.target), before);
  });
});

const integrationFixtures = {
  bmad: ['_bmad/config.toml', '_bmad/scripts/render_skill.py'],
  openspec: ['openspec/specs/conta/spec.md'],
  'spec-kit': ['.specify/memory/constitution.md'],
  tlc: ['.specs/STATE.md'],
  dotcontext: ['.context/docs/README.md'],
};
const privateFixtureText = 'ADK_INTEGRACAO_CONTEUDO_NAO_CONSULTAR';
const integrationHint = /\bnext\b[^\r\n]*--integrations/;

test("next identifies five integration structures before and after installation without writing", {
  timeout: process.platform === 'win32' ? 480000 : 180000,
}, t => {
  const { target, write, json, cli, git } = guidanceFixture(t);
  git('init', '--quiet');
  write('.gitignore', '# Ignore humano\nprivate/\n');
  write('README.md', '# Projeto existente\n');
  write('src/app.mjs', 'export const app = true;\n');
  for (const path of Object.values(integrationFixtures).flat()) write(path, privateFixtureText);
  git('add', '--', 'README.md', '.gitignore', '.specify/memory/constitution.md');
  write('.specify/memory/constitution.md', privateFixtureText + ' edição ainda não preparada');
  const staged = git('diff', '--cached', '--binary', '--no-ext-diff', '--no-textconv');
  assert.match(staged, new RegExp(privateFixtureText));
  function verify(phase) {
    const before = intentTree(target);
    const result = json(['next', '--integrations']);
    assert.equal(result.ok, true);
    assert.equal(result.command, 'next');
    assert.equal(result.version, packageInfo.version);
    assert.deepEqual(result.integrations.map(item => item.id).sort(), Object.keys(integrationFixtures).sort());
    assert.doesNotMatch(JSON.stringify(result), new RegExp(privateFixtureText), phase);
    for (const item of result.integrations) {
      const plugin = { openspec: 'openspec', dotcontext: 'dotcontext-mcp' }[item.id];
      const keys = ['id', 'instruction', 'name', 'paths', 'url'];
      if (plugin) keys.push('plugin');
      assert.deepEqual(Object.keys(item).sort(), keys.sort());
      assert.equal(item.plugin, plugin);
      assert.ok(item.name.trim() && item.instruction.trim(), item.id);
      assert.equal(new URL(item.url).protocol, 'https:', item.id);
      assert.ok(Array.isArray(item.paths) && item.paths.length, item.id);
      assert.equal(new Set(item.paths).size, item.paths.length, item.id);
      for (const evidence of item.paths) {
        assert.ok(evidence.split('/').every(part => part && part !== '..' && part !== '.' && !part.includes('\\')), item.id);
        assert.ok(integrationFixtures[item.id].some(path => path === evidence || path.startsWith(evidence + '/')), evidence);
        assert.ok(!fs.lstatSync(join(target, evidence)).isSymbolicLink(), evidence);
      }
    }
    const product = json(['next', '--integrations', '--intent', 'product']).integrations;
    const run = json(['next', '--integrations', '--intent', 'run']).integrations;
    const methods = items => items.map(({ id, paths }) => [id, paths]);
    assert.deepEqual(methods(product), methods(result.integrations));
    assert.deepEqual(methods(run), methods(result.integrations));
    assert.notDeepEqual(product.map(item => item.instruction), run.map(item => item.instruction));
    const human = cli(['next', '--integrations']);
    for (const { name } of result.integrations) assert.ok(human.includes(name), name);
    assert.doesNotMatch(human, new RegExp(privateFixtureText), phase);
    assert.equal(git('diff', '--cached', '--binary', '--no-ext-diff', '--no-textconv'), staged);
    assert.deepEqual(intentTree(target), before, phase);
  }
  verify('antes do init');
  assert.equal(json(['init', '--agents', 'codex', '--lang', 'pt', '--yes']).ok, true);
  verify('depois do init');

  const before = intentTree(target);
  for (const [intent, skill] of [['product', 'configure-project'], ['run', 'prepare-dev'], [null, 'prepare-dev']]) {
    const result = json(intent ? ['next', '--intent', intent] : ['next']);
    assert.equal(result.next[0].skill, skill);
    assert.doesNotMatch(result.next[0].command || '', integrationHint, 'A orientação principal deve continuar primeiro.');
    const hint = result.next.slice(1).find(step => integrationHint.test(step.command || ''));
    assert.ok(hint, intent || 'sem intenção explícita');
    if (intent) assert.ok(hint.command.includes(`--intent ${intent}`), hint.command);
  }
  assert.deepEqual(intentTree(target), before);
});

test("next recognizes alternative structures without opening integration files", async t => {
  const { target, write, git, json } = guidanceFixture(t);
  const paths = [
    '_bmad/config.toml', '_bmad-output/planning-artifacts/plan.md',
    'openspec/specs/conta/spec.md', '.specify/memory/constitution.md', '.specs/STATE.md', '.context/plans/roadmap.md',
  ];
  for (const path of paths) write(path, privateFixtureText);
  git('init', '--quiet');
  assert.equal(json(['init', '--agents', 'codex', '--yes']).ok, true);
  const before = intentTree(target), landmarks = new Set(paths.map(path => join(target, path)));
  const attemptedReads = [];
  const originalOpen = fs.openSync, originalRead = fs.readFileSync;
  const record = (operation, path) => {
    if (landmarks.has(path)) attemptedReads.push([operation, path]);
  };
  fs.openSync = (path, ...args) => { record('open', path); return originalOpen(path, ...args); };
  fs.readFileSync = (path, ...args) => { record('read', path); return originalRead(path, ...args); };
  syncBuiltinESMExports();
  let output = '';
  try {
    const status = await main(['next', '--integrations', '--json', '--target', target], {
      stdin: { isTTY: true }, stdout: { isTTY: true, write: text => { output += text; } },
      ask: () => assert.fail('A consulta de integrações não deve perguntar.'),
    });
    assert.equal(status, 0, output);
  } finally {
    fs.openSync = originalOpen;
    fs.readFileSync = originalRead;
    syncBuiltinESMExports();
  }
  assert.deepEqual(JSON.parse(output).integrations.map(item => item.id).sort(), Object.keys(integrationFixtures).sort());
  assert.match(JSON.parse(output).next[0].command, /\bnext --target\b/);
  assert.deepEqual(attemptedReads, []);
  assert.doesNotMatch(output, new RegExp(privateFixtureText));
  assert.deepEqual(intentTree(target), before);
});

test("next refuses incomplete structures and does not follow link integration directories", t => {
  const { target, write, json } = guidanceFixture(t);
  const external = fixture(t, { withInspector: false });
  write('_bmad/config.toml', privateFixtureText);
  write('.specs/README.md', privateFixtureText);
  write('openspec/conta/spec.md', privateFixtureText);
  write('.context/README.md', privateFixtureText);
  mkdirSync(join(target, '.specify/memory'), { recursive: true });
  mkdirSync(join(target, '.specify/memory/constitution.md'));
  const before = intentTree(target);
  assert.deepEqual(json(['next', '--integrations']).integrations, []);
  const next = json(['next']);
  assert.ok(next.next.every(step => !integrationHint.test(step.command || '')));
  assert.deepEqual(intentTree(target), before);
  external.write('.specify/memory/constitution.md', privateFixtureText);
  external.write('openspec/specs/conta/spec.md', privateFixtureText);
  mkdirSync(join(target, 'openspec/specs'), { recursive: true });
  rmSync(join(target, '.specify'), { recursive: true });
  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  symlinkSync(join(external.target, '.specify'), join(target, '.specify'), linkType);
  symlinkSync(join(external.target, 'openspec/specs/conta'), join(target, 'openspec/specs/conta'), linkType);
  if (process.platform !== 'win32') {
    external.write('.specs/STATE.md', privateFixtureText);
    symlinkSync(join(external.target, '.specs/STATE.md'), join(target, '.specs/STATE.md'), 'file');
  }
  const linked = intentTree(target), outside = intentTree(external.target);
  assert.deepEqual(json(['next', '--integrations']).integrations, []);
  assert.deepEqual(intentTree(target), linked);
  assert.deepEqual(intentTree(external.target), outside);
});

test("integrations are a next option and clean diagnosis forwards without writing", {
  timeout: process.platform === 'win32' ? 480000 : 180000,
}, t => {
  const { target, write, json, git } = guidanceFixture(t);
  for (const command of ['init', 'update', 'doctor', 'sync', 'agents', 'lang', 'recovery']) {
    assert.throws(() => parseArgs([command, '--integrations']), { code: 'E_ARGS' });
  }
  assert.throws(() => parseArgs(['next', '--integrations', '--integrations']), { code: 'E_ARGS' });
  assert.deepEqual(parseArgs(['tools', 'run', 'agent-browser', '--', '--integrations']).toolArgs,
    ['run', 'agent-browser', '--', '--integrations']);
  git('init', '--quiet');
  write('README.md', '# Projeto existente\n');
  write('src/app.mjs', 'export const app = true;\n');
  git('add', '--', 'README.md', 'src/app.mjs');
  assert.equal(json(['init', '--agents', 'codex', '--lang', 'pt', '--yes']).ok, true);
  const before = intentTree(target);
  const invalid = json(['init', '--integrations'], 2);
  assert.equal(invalid.error.code, 'E_ARGS');
  const doctor = json(['doctor']);
  assert.deepEqual(doctor.issues, []);
  assert.match(doctor.next[0].command, /\bsync\b[^\r\n]*--check/);
  const sync = json(['sync', '--check']);
  assert.deepEqual(sync.plan, []);
  assert.match(sync.next[0].command, /\bnext\b/);
  const guidance = json(['next']);
  assert.equal(guidance.next[0].skill, 'prepare-dev');
  assert.ok(guidance.next.every(step => !integrationHint.test(step.command || '')));
  assert.deepEqual(intentTree(target), before);

  const output = '.codex/agents/performance-analyst/AGENT.md';
  unlinkSync(join(target, output));
  const missing = intentTree(target);
  assert.match(json(['doctor'], 1).next[0].command, /\bsync --dry-run --json\b/);
  assert.match(json(['sync', '--check', '--agents', 'codex'], 1).next[0].command,
    /\bsync --dry-run --json --agents codex\b/);
  const preview = json(['sync', '--dry-run', '--agents', 'codex']);
  assert.ok(preview.plan.some(entry => entry.path === output));
  assert.match(preview.next[0].command, /\bsync --agents codex --target\b/);
  assert.doesNotMatch(preview.next[0].command, /--force/);
  assert.deepEqual(intentTree(target), missing);
});

test("execution intention keeps focus on application with an open spec", t => {
  const { target, write } = fixture(t);
  state(write);
  write('package.json', '{"scripts":{"start":"node src/app.mjs"}}');
  write('src/app.mjs', 'export const app = true;\n');
  write('docs/incrementos/primeiro/SPEC.md', '---\nstatus: approved\n---\n# Spec\n');
  write('docs/planos/ROADMAP.md', '---\nstatus: planned\n---\n# Roadmap\n- [ ] [Spec](../incrementos/primeiro/SPEC.md)\n');
  const next = intent => getNextSteps({ command: 'next', target, installed: true, intent })[0];
  assert.equal(next('product').skill, 'implement-spec');
  assert.equal(next().skill, 'implement-spec');
  assert.equal(next('run').skill, 'prepare-dev');
});

test("next differentiates product intention and execution without changing project or Git", t => {
  const { target, write } = fixture(t);
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_|^NODE_OPTIONS$/i.test(name)));
  Object.assign(env, { GIT_CONFIG_GLOBAL: testGitConfig, GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' });
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: target, env, encoding: 'utf8', timeout: 30000 });
    assert.equal(result.status, 0, result.stderr || result.error?.message); return result.stdout;
  };
  write('.gitignore', '# regras humanas\nprivate/\n');
  write('README.md', '# Projeto existente\n');
  write('docs/PRD.md', '# Documento humano existente\n');
  write('docs/decisoes/DESIGN.md', '# Design existente\n');
  write('src/app.mjs', 'export const app = true;\n');
  write('human.txt', 'conteúdo staged\n');
  write('.pbai4devs/state/agentdevkit.json', JSON.stringify({ schemaVersion: 1, version: packageInfo.version, language: 'pt', files: {}, blocks: {} }));
  git('init', '--quiet'); git('add', '--', '.gitignore', 'README.md', 'docs', 'src', 'human.txt');
  write('human.txt', 'conteúdo staged\nalteração não staged\n');
  const staged = git('diff', '--cached', '--binary', '--no-ext-diff', '--no-textconv');
  assert.match(staged, /conteúdo staged/);
  const before = intentTree(target);
  const cli = (...args) => {
    const result = spawnSync(process.execPath, [join(root, 'bin/agentdevkit.mjs'), 'next', '--target', target, '--json', ...args], { cwd: target, env, encoding: 'utf8', timeout: 60000 });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const value = JSON.parse(result.stdout); assert.equal(value.ok, true); return value.next[0];
  };
  const product = cli('--intent', 'product');
  assert.equal(product.skill, 'configure-project');
  assert.equal(product.stage, 'preparation');
  assert.equal(product.maturity, 'implementation');
  assert.match(product.instruction, /inventari|mape/i);
  assert.doesNotMatch(`${product.label} ${product.instruction}`, /(?:não|nao) (?:há|ha|existem?|existe) (?:documentos|docs|prd|design)/i);
  for (const step of [cli('--intent', 'run'), cli()]) assert.equal(step.skill, 'prepare-dev');
  assert.equal(git('diff', '--cached', '--binary', '--no-ext-diff', '--no-textconv'), staged);
  assert.deepEqual(intentTree(target), before);
});

test("product intention respects new design, mapped state and gaps", t => {
  const { target, write } = fixture(t);
  const next = intent => getNextSteps({ command: 'next', target, installed: true, intent })[0];
  const notInstalled = getNextSteps({ command: 'next', target, installed: false, intent: 'product' })[0];
  assert.equal(notInstalled.stage, 'installation');
  assert.equal(notInstalled.maturity, undefined);
  assert.equal(next('product').skill, 'configure-project');
  write('src/app.mjs', 'export const app = true;\n');
  state(write, { prd: 'draft' });
  assert.equal(next('product').skill, 'create-prd');
  assert.equal(next('run').skill, 'prepare-dev');
  const before = intentTree(target);
  const stateFile = '.pbai4devs/state/configuration/STATE.md';
  write(stateFile, readFileSync(join(target, stateFile), 'utf8').replace('  prd: docs/prd.md', '  prd: null'));
  const incomplete = next('product');
  assert.notEqual(incomplete.skill, 'create-prd', 'caminho não mapeado não comprova ausência do PRD');
  assert.notEqual(incomplete.skill, 'implement-spec');
  assert.ok(incomplete.instruction);
  assert.notDeepEqual(intentTree(target), before, 'a alteração foi feita pela fixture, não por next');
  const afterFixtureEdit = intentTree(target);
  next('product'); assert.deepEqual(intentTree(target), afterFixtureEdit);
});

test("product intention identifies the first pending step before unmapped phases", t => {
  const { target, write } = fixture(t);
  const stateFile = '.pbai4devs/state/configuration/STATE.md';
  const next = () => getNextSteps({ command: 'next', target, installed: true, intent: 'product' })[0];
  const clearPaths = (...paths) => {
    let value = readFileSync(join(target, stateFile), 'utf8');
    for (const name of paths) value = value.replace(`  ${name}: docs/${name === 'ux_ui' ? 'ux' : name}.md`, `  ${name}: null`);
    write(stateFile, value);
  };
  state(write, { prd: 'draft' }); clearPaths('ux_ui', 'design');
  let before = intentTree(target);
  assert.equal(next().skill, 'create-prd');
  assert.equal(next().stage, 'prd');
  assert.deepEqual(intentTree(target), before);
  state(write, { ux: 'draft' }); clearPaths('design');
  before = intentTree(target);
  assert.equal(next().skill, 'create-ux-ui');
  assert.equal(next().stage, 'ux');
  assert.deepEqual(intentTree(target), before);
  state(write); clearPaths('prd');
  before = intentTree(target);
  assert.equal(next().skill, null);
  assert.equal(next().stage, 'inspection');
  assert.match(next().instruction, /caminhos.*evidências/i);
  assert.deepEqual(intentTree(target), before);
});

test('pastas além do limite de profundidade viram nota com o caminho, sem invalidar o inventário', t => {
  const { target, write, json } = guidanceFixture(t);
  write('package.json', '{"scripts":{"start":"node src/index.js"}}\n');
  write('src/index.js', 'export {};\n');
  write('src/main/java/com/example/app/Application.java', 'class Application {}\n');
  const cut = ['service', 'web', 'a', 'b', 'c', 'd'].sort().map(name => `src/main/java/com/example/app/${name}`);
  for (const directory of cut) write(`${directory}/Foo.java`, 'class Foo {}\n');
  const report = inspectProject(target);
  assert.equal(report.scan.truncated, false);
  assert.equal(report.scan.depthLimited, cut.length);
  assert.deepEqual(report.warnings, cut.slice(0, 5).map(file => ({ file, reason: 'depth-limit' })));
  assert.ok(report.sources.includes('src/main/java/com/example/app/Application.java'));
  for (const [language, wording] of [['pt', /não entrou em/], ['en', /did not enter/], ['es', /no entró en/]]) {
    const [step] = getNextSteps({ command: 'next', target, installed: true, language });
    assert.equal(step.skill, 'prepare-dev', language);
    assert.match(step.instruction, wording);
    assert.ok(step.instruction.endsWith(`: ${JSON.stringify(cut[0])} (+${cut.length - 1}).`), step.instruction);
  }
  write('raso/Foo.java', 'class Foo {}\n');
  for (const directory of cut) rmSync(join(target, directory), { recursive: true });
  const shallow = inspectProject(target);
  assert.equal(shallow.scan.depthLimited, 0); assert.deepEqual(shallow.warnings, []);
  assert.doesNotMatch(getNextSteps({ command: 'next', target, installed: true })[0].instruction, /não entrou em/);
  write(`${cut[0]}/Foo.java`, 'class Foo {}\n');
  const documentation = json(['document']).documentation;
  assert.equal(documentation.coverage.inventoryComplete, false);
  assert.ok(documentation.gaps.includes('inventory-incomplete'));
});

test("Product intent maintains conservative inspection when inventory is truncated", t => {
  const { target, write } = fixture(t), large = join(target, 'huge');
  mkdirSync(large); write('src/app.mjs', 'export const app = true;\n');
  write('docs/PRD.md', '# Documento existente\n');
  const original = fs.opendirSync;
  const ignored = { name: 'node_modules', isDirectory: () => true, isFile: () => false, isSymbolicLink: () => false };
  fs.opendirSync = (...args) => {
    if (String(args[0]) !== large) return original(...args);
    let reads = 0; return { readSync: () => (++reads <= 30000 ? ignored : null), closeSync: () => {} };
  };
  let step;
  try { step = getNextSteps({ command: 'next', target, installed: true, intent: 'product' })[0]; }
  finally { fs.opendirSync = original; }
  assert.match(step.instruction, /inspecione manualmente/i);
  assert.equal(step.skill, undefined); assert.equal(step.command, undefined);
  assert.doesNotMatch(step.instruction, /(?:não|nao) (?:há|ha|existem?|existe) (?:documentos|docs|prd|design)/i);
});

test("product intention does not choose step with truncated documentary inventory", t => {
  const { target, write } = fixture(t);
  write('src/app.mjs', 'export const app = true;\n');
  state(write, { prd: 'draft' });
  write('docs/PRD-grande.md', '# Documento humano\n' + 'a'.repeat(2 * 1024 * 1024 + 1));
  const report = inspectProject(target);
  assert.equal(report.scan.truncated, false);
  assert.equal(report.documentation.scan.truncated, true);
  const product = getNextSteps({ command: 'next', target, installed: true, intent: 'product' })[0];
  assert.equal(product.skill, undefined);
  assert.equal(product.stage, undefined);
  assert.equal(product.maturity, undefined);
  assert.match(product.instruction, /inspecione manualmente/i);
  for (const intent of [undefined, 'run']) {
    assert.equal(getNextSteps({ command: 'next', target, installed: true, intent })[0].skill, 'prepare-dev');
  }
});

test("product intention asks for inspection when the documentary inventory has warnings", t => {
  const { target, write } = fixture(t);
  write('src/app.mjs', 'export const app = true;\n');
  state(write, { prd: 'draft' });
  const stateFile = '.pbai4devs/state/configuration/STATE.md';
  const originalState = readFileSync(join(target, stateFile), 'utf8');
  const next = intent => getNextSteps({ command: 'next', target, installed: true, intent })[0];
  write(stateFile, originalState.replace('  prd: docs/prd.md', '  changelog: ../fora.md\n  prd: docs/prd.md'));
  let report = inspectProject(target);
  assert.equal(report.documentation.scan.truncated, false);
  assert.equal(report.documentation.scan.complete, false);
  assert.ok(report.documentation.warnings.some(item => item.reason === 'invalid-configured-path'));
  let before = intentTree(target);
  assert.equal(next('product').skill, undefined);
  assert.match(next('product').instruction, /inspecione manualmente/i);
  assert.equal(next('run').skill, 'prepare-dev');
  assert.deepEqual(intentTree(target), before);

  write(stateFile, originalState);
  write('docs/nao-lido.md', '# Documento humano\n');
  const document = join(target, 'docs/nao-lido.md'), originalOpen = fs.openSync;
  fs.openSync = (...args) => {
    if (String(args[0]) === document) throw Object.assign(new Error('fixture unreadable'), { code: 'EACCES' });
    return originalOpen(...args);
  };
  try {
    report = inspectProject(target);
    assert.equal(report.documentation.scan.truncated, false);
    assert.equal(report.documentation.scan.complete, false);
    assert.ok(report.documentation.warnings.some(item => item.reason === 'unreadable-document'));
    assert.equal(next('product').skill, undefined);
    assert.match(next('product').instruction, /inspecione manualmente/i);
    assert.equal(next('run').skill, 'prepare-dev');
  } finally { fs.openSync = originalOpen; }
  before = intentTree(target);
  assert.equal(next('product').skill, 'create-prd');
  assert.deepEqual(intentTree(target), before);
});

test("Product intent asks inspection for opaque link", t => {
  const { target, write } = fixture(t);
  write('src/app.mjs', 'export const app = true;\n');
  state(write, { prd: 'draft' });
  mkdirSync(join(target, 'assets'), { recursive: true });
  try { symlinkSync('destino-nao-inspecionado', join(target, 'assets/icon.png')); }
  catch (error) {
    if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) return t.skip('links simbólicos indisponíveis');
    throw error;
  }
  const report = inspectProject(target), before = intentTree(target);
  assert.equal(report.documentation.scan.complete, false);
  assert.ok(report.documentation.warnings.some(item => item.reason === 'symbolic-link-not-inspected'));
  const product = getNextSteps({ command: 'next', target, installed: true, intent: 'product' })[0];
  assert.equal(product.skill, undefined);
  assert.match(product.instruction, /inspecione manualmente/i);
  assert.equal(getNextSteps({ command: 'next', target, installed: true, intent: 'run' })[0].skill, 'prepare-dev');
  assert.deepEqual(intentTree(target), before);
});

test("Product intent informs global inspection failure without choosing step", t => {
  const { target } = fixture(t), originalRealpath = fs.realpathSync;
  fs.realpathSync = (...args) => {
    if (String(args[0]) === target) throw Object.assign(new Error('fixture unreadable'), { code: 'EACCES' });
    return originalRealpath(...args);
  };
  try {
    const product = getNextSteps({ command: 'next', target, installed: true, intent: 'product' })[0];
    assert.equal(product.skill, undefined);
    assert.equal(product.command, undefined);
    assert.equal(product.stage, undefined);
    assert.equal(product.maturity, undefined);
    assert.match(product.instruction, /inspecione manualmente/i);
    for (const intent of [undefined, 'run']) {
      const legacy = getNextSteps({ command: 'next', target, installed: true, intent })[0];
      assert.equal(legacy.stage, 'verification');
      assert.match(legacy.command, /doctor/);
    }
  } finally { fs.realpathSync = originalRealpath; }
});

test("CLI refusal of intention, invalid, repeated or in another command", t => {
  const { target } = fixture(t), before = intentTree(target);
  for (const args of [
    ['next', '--intent'], ['next', '--intent', 'unknown'],
    ['next', '--intent', 'product', '--intent', 'run'],
    ['next', '--intent', 'run', '--intent', 'run'],
    ['doctor', '--intent', 'product'], ['init', '--intent', 'run'],
  ]) {
    const result = spawnSync(process.execPath, [join(root, 'bin/agentdevkit.mjs'), ...args, '--target', target, '--json'], { cwd: target, encoding: 'utf8', timeout: 60000 });
    assert.notEqual(result.status, 0, args.join(' '));
    assert.equal(JSON.parse(result.stdout).ok, false, args.join(' '));
  }
  const missing = spawnSync(process.execPath, [join(root, 'bin/agentdevkit.mjs'), '--json', '--target', target, 'next', '--intent'], { cwd: target, encoding: 'utf8', timeout: 60000 });
  assert.notEqual(missing.status, 0); assert.equal(JSON.parse(missing.stdout).ok, false);
  assert.deepEqual(intentTree(target), before);
});

test("tools preserves arguments --intent opaque after separator", t => {
  const opaque = ['--', '--intent', 'unknown', '--intent', 'product'];
  const parsed = parseArgs(['tools', 'run', 'agent-browser', ...opaque]);
  assert.equal(parsed.command, 'tools');
  assert.deepEqual(parsed.toolArgs, ['run', 'agent-browser', ...opaque]);
  assert.equal(parsed.intent, undefined);
  const { target, write } = fixture(t);
  write('.pbai4devs/state/agentdevkit.json', JSON.stringify({ schemaVersion: 1, version: packageInfo.version, language: 'pt', files: {}, blocks: {} }));
  write('.pbai4devs/scripts/prepare-tools/SCRIPT.mjs', 'process.stdout.write(JSON.stringify(process.argv.slice(2)));\n');
  const result = spawnSync(process.execPath, [join(root, 'bin/agentdevkit.mjs'), '--json', '--target', target, 'tools', 'run', 'agent-browser', ...opaque], { cwd: target, encoding: 'utf8', timeout: 60000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const response = JSON.parse(result.stdout);
  assert.deepEqual(JSON.parse(response.toolOutput), ['run', 'agent-browser', ...opaque]);
});

test("help and version remain global with valid intent", t => {
  const { target } = fixture(t), before = intentTree(target);
  for (const [flag, expected] of [['--help', 'help'], ['--version', 'version']]) {
    const args = ['next', '--intent', 'product', flag, '--json', '--target', target];
    const result = spawnSync(process.execPath, [join(root, 'bin/agentdevkit.mjs'), ...args], { cwd: target, encoding: 'utf8', timeout: 60000 });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const response = JSON.parse(result.stdout);
    assert.equal(response.ok, true);
    assert.equal(response.command, expected);
  }
  assert.deepEqual(intentTree(target), before);
});
