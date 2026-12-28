import '../../lib/test-git-environment.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkCommit, checkMerge, checkReview, prepareReview, sealReview, specCriteria } from '../SCRIPT.mjs';
import { projectRoot } from '../../lib/runtime.mjs';

function fixture(t) {
  mkdirSync(join(projectRoot, '.agent-tests'), { recursive: true });
  const root = mkdtempSync(join(projectRoot, '.agent-tests/review-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr); return result.stdout;
  };
  git('init', '-q');
  const put = (file, body) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), body); };
  put('.gitignore', '/.agent-tests/\n'); put('README.md', '# Project\n'); put('src/main.mjs', 'export const value=1;\n');
  put('spec.md', '# Spec\n\n## Acceptance criteria\n\n| ID | Result |\n| --- | --- |\n| AC-001 | One |\n| AC-002 | Two |\n\n## Dependencies\n\nNone.\n');
  return { root, git, put };
}

function approved(t, options = {}, setup = () => {}, seal = true) {
  const f = fixture(t);
  setup(f);
  const made = prepareReview({ root: f.root, id: 'change', execution: 'exec-1', scope: ['src/main.mjs'], spec: 'spec.md', ...options });
  const report = made.report;
  for (const item of report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'External behavior preserved; reviewed.' });
  const proof = '.agent-tests/change/exec-1/test.txt'; f.put(proof, 'the real fixture test passed\n');
  for (const item of report.validation) Object.assign(item, { method: 'node --test', prerequisite: 'Node 24', assertion: 'The expected result is present', evidence: [proof], status: 'passed' });
  report.review = { status: 'approved', reviewer: 'independent-reviewer', findings: [] };
  const save = () => f.put(made.file, JSON.stringify(report, null, 2)); save();
  if (seal) sealReview(made.file, { root: f.root });
  return { ...f, ...made, save, proof };
}

test('approves a complete report and links the spec, the documents, and the ignored evidence', t => {
  const f = approved(t);
  const result = checkReview(f.file, { root: f.root });
  assert.equal(result.status, 'passed');
  assert.equal(result.reviewVerification, 'not-verified');
  assert.equal(sealReview(f.file, { root: f.root }).reviewVerification, 'not-verified');
  assert.equal(f.report.validation.length, 2);
  assert.ok(f.report.snapshot.files.some(item => item.path === 'README.md'));
  assert.ok(f.report.snapshot.files.some(item => item.path === 'spec.md'));
  assert.equal(f.git('ls-files', '--', '.agent-tests').trim(), '');
});

for (const [part, label] of [
  ['report', 'review report'],
  ['baseline', 'review baseline'],
  ['seal', 'review seal'],
]) test(`malformed JSON in the ${part} does not expose content through the API or the CLI`, t => {
  const f = approved(t, {}, f => {
    f.git('add', '--', 'README.md');
    const scripts = join(f.root, '.pbai4devs/scripts');
    cpSync(join(projectRoot, '.pbai4devs/scripts/lib'), join(scripts, 'lib'), { recursive: true });
    mkdirSync(join(scripts, 'review-delivery'), { recursive: true });
    cpSync(join(projectRoot, '.pbai4devs/scripts/review-delivery/SCRIPT.mjs'), join(scripts, 'review-delivery/SCRIPT.mjs'));
  });
  const location = part === 'report' ? f.file : `.agent-tests/change/exec-1/${part}.json`;
  const marker = 'SYNTHETIC_PRIVATE_MARKER';
  f.put(location, `${marker} malformed`);
  const before = readFileSync(join(f.root, location));
  const index = readFileSync(join(f.root, '.git/index'));
  const human = readFileSync(join(f.root, 'README.md'));
  assert.throws(() => checkReview(f.file, { root: f.root }), error => {
    assert.ok(error instanceof SyntaxError);
    assert.equal(error.message, `Invalid JSON: ${label}.`);
    assert.ok(!String(error.stack).includes(marker));
    return true;
  });
  const result = spawnSync(process.execPath, [join(f.root, '.pbai4devs/scripts/review-delivery/SCRIPT.mjs'), 'check', f.file], {
    cwd: f.root, encoding: 'utf8', timeout: 30000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  assert.equal(result.status, 1);
  assert.equal(result.stderr.trim(), `Invalid JSON: ${label}.`);
  assert.ok(!`${result.stdout}${result.stderr}`.includes(marker));
  assert.deepEqual(readFileSync(join(f.root, location)), before);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(f.root, 'README.md')), human);
});

test("a missing report keeps the ENOENT read error", t => {
  const f = fixture(t);
  assert.throws(() => checkReview('.agent-tests/missing.json', { root: f.root }), error => {
    assert.equal(error.code, 'ENOENT');
    assert.ok(!(error instanceof SyntaxError));
    return true;
  });
});

test('existing instruction files are reviewed, and later changes invalidate the seal', async t => {
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) await t.test(file, t => {
    const f = approved(t, {}, f => f.put(file, '# Instructions\n'));
    assert.ok(f.report.documentation.some(item => item.path === file));
    assert.ok(f.report.snapshot.files.some(item => item.path === file));
    f.put(file, '# Changed instructions\n');
    assert.throws(() => checkReview(f.file, { root: f.root }), /changed after the snapshot/);
  });
});

test("instruction files created after prepare require a new snapshot, even with a limited scope", async t => {
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) await t.test(file, t => {
    const f = approved(t, {}, () => {}, false);
    f.put(file, '# New instructions\n');
    f.report.documentation.push({ path: file, decision: 'no-impact', reason: 'Reviewed after prepare.' });
    f.save();
    assert.throws(() => sealReview(f.file, { root: f.root }), /Required documents changed/);
  });
});

test('the initial report approves nothing, and prepare does not overwrite earlier evidence', t => {
  const f = fixture(t);
  const options = { root: f.root, id: 'change', execution: 'exec-1', scope: ['src/main.mjs'] };
  const result = prepareReview(options);
  assert.throws(() => checkReview(result.file, { root: f.root }), /Pending or invalid/);
  assert.throws(() => prepareReview(options), /already exists/);
});

test('a change to the code, the spec, or a document after the snapshot requires a new review', async t => {
  for (const file of ['src/main.mjs', 'spec.md', 'README.md']) await t.test(file, t => {
    const f = approved(t); f.put(file, readFileSync(join(f.root, file), 'utf8') + '\nLater change.');
    assert.throws(() => checkReview(f.file, { root: f.root }), /changed after the snapshot/);
  });
});

test('in git mode, a new eligible file invalidates the review', t => {
  const f = approved(t, { scope: [] });
  f.put('new.mjs', 'export {};');
  assert.throws(() => checkReview(f.file, { root: f.root }), /changed after the snapshot/);
});

test("every criterion needs a result and proof; not run is not approved", async t => {
  for (const status of ['pending', 'failed', 'not-run', 'not-applicable']) await t.test(status, t => {
    const f = approved(t); f.report.validation[0].status = status; f.save();
    assert.throws(() => checkReview(f.file, { root: f.root }), /without passing proof/);
  });
  await t.test('missing criterion', t => {
    const f = approved(t); f.report.validation.pop(); f.save();
    assert.throws(() => checkReview(f.file, { root: f.root }), /without a result/);
  });
});

test('refuses empty proof, proof outside the folder, and proof forced into Git', async t => {
  await t.test('empty', t => { const f = approved(t); f.put(f.proof, ''); assert.throws(() => checkReview(f.file, { root: f.root }), /empty evidence/); });
  await t.test('outside', t => { const f = approved(t); f.report.validation[0].evidence = ['README.md']; f.save(); assert.throws(() => checkReview(f.file, { root: f.root }), /Evidence must be in/); });
  await t.test('versioned', t => { const f = approved(t); f.git('add', '-f', f.proof); assert.throws(() => checkReview(f.file, { root: f.root }), /outside the Git index/); });
});

test("no impact requires a reason; an omitted document or an open finding blocks", async t => {
  await t.test('reason', t => { const f = approved(t); f.report.documentation[0].reason = ''; f.save(); assert.throws(() => checkReview(f.file, { root: f.root }), /documentation decision/); });
  await t.test('document', t => { const f = approved(t); f.report.documentation = []; f.save(); assert.throws(() => checkReview(f.file, { root: f.root }), /Document without review/); });
  await t.test('finding', t => { const f = approved(t); f.report.review.findings.push({ id: 'R1', description: 'A fix is required', status: 'open' }); f.save(); assert.throws(() => checkReview(f.file, { root: f.root }), /still open/); });
});

test('refuses dangerous paths and reports outside an ignored location', t => {
  const f = fixture(t);
  for (const scope of [['../outside'], ['.git/config']]) assert.throws(() => prepareReview({ root: f.root, id: 'change', scope }), /out of scope/);
  f.put('.gitignore', '');
  assert.throws(() => prepareReview({ root: f.root, id: 'change', scope: ['src/main.mjs'] }), /must be ignored/);
});

test('symbolic links do not become accepted proof or documents', t => {
  const f = approved(t); const target = '.agent-tests/change/exec-1/link.txt';
  try { symlinkSync(join(f.root, f.proof), join(f.root, target)); }
  catch (error) { if (['EPERM', 'EACCES'].includes(error.code)) return t.skip('No permission to create symbolic links.'); throw error; }
  f.report.validation[0].evidence = [target]; f.save();
  assert.throws(() => checkReview(f.file, { root: f.root }), /Symbolic link not allowed/);
});

test("a spec without clear IDs does not pass prepare", () => {
  assert.throws(() => specCriteria('## Acceptance criteria\n\nIt works.\n'), /AC-001/);
  assert.deepEqual(specCriteria('## Acceptance criteria\nAC-001\nAC-001\n\n## References\nAC-999'), ['AC-001']);
  // legacy-name: specs written by earlier versions keep the Portuguese heading.
  assert.throws(() => specCriteria('## Critérios de aceite\n\nFunciona.\n'), /AC-001/);
  assert.deepEqual(specCriteria('## Critérios de aceite\nAC-001\nAC-001\n\n## Referências\nAC-999'), ['AC-001']); // legacy-name
  // A Spanish project writes its specs in Spanish.
  assert.deepEqual(specCriteria('## Criterios de aceptación\nAC-001\n\n## Referencias\nAC-999'), ['AC-001']);
  assert.deepEqual(specCriteria('## CRITERIOS DE ACEPTACIÓN\r\nAC-001\r\n'), ['AC-001']);
});

test('placeholders in the plan do not count as a defined validation', t => {
  const f = approved(t);
  // legacy-name: the Portuguese ones come from reports of earlier versions.
  for (const placeholder of ['TBD.', 'Pending.', 'A definir.', 'Pendente', 'Pendiente.', 'Por definir']) {
    f.report.validation[0].assertion = placeholder; f.save();
    assert.throws(() => checkReview(f.file, { root: f.root }), /Incomplete validation plan/, placeholder);
  }
});

test("an extra non-Markdown document stays required and protected by the snapshot", t => {
  const f = fixture(t); f.put('api/openapi.yaml', 'openapi: 3.1.0\n');
  const made = prepareReview({ root: f.root, id: 'change', execution: 'extra', scope: ['src/main.mjs'], documents: ['api/openapi.yaml'] });
  assert.ok(made.report.snapshot.documents.includes('api/openapi.yaml'));
  assert.ok(made.report.snapshot.files.some(file => file.path === 'api/openapi.yaml'));
  made.report.documentation = made.report.documentation.filter(item => item.path !== 'api/openapi.yaml');
  for (const item of made.report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'Reviewed without changes.' });
  f.put(made.file, JSON.stringify(made.report));
  assert.throws(() => checkReview(made.file, { root: f.root }), /Document without review/);
});

test("the spec and reference documents cannot be ignored artifacts", t => {
  const f = fixture(t); f.put('.agent-tests/spec.md', readFileSync(join(f.root, 'spec.md')));
  assert.throws(() => prepareReview({ root: f.root, id: 'change', spec: '.agent-tests/spec.md' }), /versionable document/);
  assert.throws(() => prepareReview({ root: f.root, id: 'change', documents: ['.agent-tests/report.txt'] }), /must be versionable/);
});

test('removing the spec reference from the report does not make the spec optional', t => {
  const f = approved(t); f.report.spec = null; f.save();
  assert.throws(() => checkReview(f.file, { root: f.root }), /baseline differs|changed references/);
});

test("the Git index must match the tested code before commit", t => {
  const f = approved(t, {}, f => {
    f.git('add', 'src/main.mjs');
    f.put('src/main.mjs', 'export const value=2;\n');
  }, false);
  assert.throws(() => checkReview(f.file, { root: f.root }), /Git index differs/);
  f.git('add', 'src/main.mjs');
  sealReview(f.file, { root: f.root });
  assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
});

test("prepare, seal, check, and check-commit keep an index with a stale stat", t => {
  const f = fixture(t);
  f.git('add', '.');
  f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', 'test: base');
  f.put('src/main.mjs', 'export const value=2;\n'); f.git('add', 'src/main.mjs');
  const path = join(f.root, 'src/main.mjs'), index = join(f.root, '.git/index');
  const stale = () => { const info = statSync(path); utimesSync(path, info.atime, new Date(info.mtimeMs - 120000)); };
  const preserved = call => { stale(); const before = readFileSync(index); const result = call(); assert.deepEqual(readFileSync(index), before); return result; };
  const made = preserved(() => prepareReview({ root: f.root, id: 'stat-cache', execution: 'case' }));
  for (const item of made.report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'Document examined in the fixture.' });
  const proof = '.agent-tests/stat-cache/case/proof.txt'; f.put(proof, 'Synthetic proof.\n');
  for (const item of made.report.validation) Object.assign(item, { method: 'fixture', prerequisite: 'local Git', assertion: 'Reviewed blob', evidence: [proof], status: 'passed' });
  made.report.review = { status: 'approved', reviewer: 'test simulation', findings: [] };
  f.put(made.file, JSON.stringify(made.report));
  assert.equal(preserved(() => sealReview(made.file, { root: f.root })).status, 'passed');
  assert.equal(preserved(() => checkReview(made.file, { root: f.root })).status, 'passed');
  const commitCheck = preserved(() => checkCommit([made.file], { root: f.root }));
  assert.equal(commitCheck.status, 'passed');
  assert.equal(commitCheck.reviewVerification, 'not-verified');
});

test('automatic collection includes a reverted staged change and both ends of a rename', async t => {
  for (const name of ['reverted', 'renamed']) await t.test(name, t => {
    const f = fixture(t);
    f.git('add', '.');
    f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', 'test: base');
    if (name === 'reverted') {
      f.put('src/main.mjs', 'export const value=2;\n'); f.git('add', 'src/main.mjs');
      f.put('src/main.mjs', 'export const value=1;\n');
    } else f.git('mv', 'src/main.mjs', 'src/new name.mjs');
    const index = readFileSync(join(f.root, '.git/index'));
    const made = prepareReview({ root: f.root, id: 'collect', execution: 'case' });
    const paths = made.report.snapshot.files.map(file => file.path);
    assert.ok(paths.includes('src/main.mjs'));
    if (name === 'renamed') assert.ok(paths.includes('src/new name.mjs'));
    assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  });
});

test("automatic collection refuses a name with a line break without touching the index", t => {
  if (process.platform === 'win32') return t.skip('Line breaks are not valid in Windows file names.');
  const f = fixture(t); f.put('line\nbreak.txt', 'content\n'); f.git('add', 'line\nbreak.txt');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => prepareReview({ root: f.root, id: 'newline', execution: 'case' }), /Invalid path/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  assert.equal(existsSync(join(f.root, '.agent-tests/newline')), false);
});

test('automatic collection allows a configured global filter that no attribute applies', t => {
  const f = fixture(t); f.git('add', 'src/main.mjs');
  f.put('.agent-tests/global-git-config', '');
  const globalConfig = join(f.root, '.agent-tests/global-git-config');
  f.git('config', '--file', globalConfig, 'filter.fixture.clean', 'false');
  const previous = process.env.GIT_CONFIG_GLOBAL;
  process.env.GIT_CONFIG_GLOBAL = globalConfig;
  t.after(() => { if (previous === undefined) delete process.env.GIT_CONFIG_GLOBAL; else process.env.GIT_CONFIG_GLOBAL = previous; });
  const index = readFileSync(join(f.root, '.git/index'));
  const made = prepareReview({ root: f.root, id: 'global-filter', execution: 'case' });
  assert.ok(made.report.snapshot.files.some(file => file.path === 'src/main.mjs'));
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('automatic collection refuses an applied filter without running it, and --scope still works', t => {
  const f = fixture(t); f.git('add', '.');
  f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', 'test: base');
  const executable = process.execPath.replaceAll('\\', '/');
  const clean = `"${executable}" -e "require('fs').writeFileSync('filter-marker','hit');process.stdin.pipe(process.stdout)"`;
  f.git('config', 'filter.fixture.clean', clean);
  f.put('.git/info/attributes', 'src/main.mjs filter=fixture\n');
  f.put('src/main.mjs', 'export const value=2;\n');
  const marker = join(f.root, 'filter-marker'), index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => prepareReview({ root: f.root, id: 'filter', execution: 'auto' }), /applied Git filters.*--scope/);
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  const made = prepareReview({ root: f.root, id: 'filter', execution: 'scope', scope: ['src/main.mjs'] });
  assert.ok(made.report.snapshot.files.some(file => file.path === 'src/main.mjs'));
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test("the gate refuses a split index without changing the index or the shared index", t => {
  const f = fixture(t); f.git('add', 'src/main.mjs'); f.git('update-index', '--split-index');
  const sharedPath = f.git('rev-parse', '--shared-index-path').trim();
  assert.ok(sharedPath);
  const shared = resolve(f.root, sharedPath), before = statSync(shared, { bigint: true });
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => prepareReview({ root: f.root, id: 'split', execution: 'case', scope: ['src/main.mjs'] }), /split index is not supported/);
  const after = statSync(shared, { bigint: true });
  assert.equal(after.mtimeNs, before.mtimeNs); assert.equal(after.ctimeNs, before.ctimeNs);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('automatic collection refuses flags that hide changes, without changing them', async t => {
  for (const flag of ['--assume-unchanged', '--skip-worktree']) await t.test(flag, t => {
    const f = fixture(t); f.git('add', 'src/main.mjs'); f.git('update-index', flag, 'src/main.mjs');
    f.put('src/main.mjs', 'export const value=2;\n');
    const index = readFileSync(join(f.root, '.git/index'));
    assert.throws(() => prepareReview({ root: f.root, id: 'hidden', execution: 'case' }), /flags that hide changes.*--scope/);
    assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  });
});

test("the gate refuses flags that hide differences between the index and the file", async t => {
  for (const [name, options] of [
    ['assume-unchanged', ['--assume-unchanged']],
    ['skip-worktree', ['--skip-worktree']],
    ['both', ['--assume-unchanged', '--skip-worktree']],
  ]) await t.test(name, t => {
    const f = approved(t, {}, f => {
      f.git('add', 'src/main.mjs');
      for (const option of options) f.git('update-index', option, 'src/main.mjs');
      f.put('src/main.mjs', 'export const value=2;\n');
    }, false);
    // Git itself reports equality here even though staged and working differ.
    f.git('--literal-pathspecs', 'diff', '--quiet', '--no-ext-diff', '--', 'src/main.mjs');
    const index = readFileSync(join(f.root, '.git/index'));
    const flags = f.git('-c', 'core.fsmonitor=false', 'ls-files', '-v', '--', 'src/main.mjs');
    const staged = f.git('show', ':src/main.mjs');
    assert.notEqual(staged, readFileSync(join(f.root, 'src/main.mjs'), 'utf8'));
    assert.throws(() => sealReview(f.file, { root: f.root }), /assume-unchanged or skip-worktree/);
    assert.throws(() => checkReview(f.file, { root: f.root }), /assume-unchanged or skip-worktree/);
    assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
    assert.equal(f.git('-c', 'core.fsmonitor=false', 'ls-files', '-v', '--', 'src/main.mjs'), flags);
    assert.equal(f.git('show', ':src/main.mjs'), staged);
  });
});

test('the gate accepts a staged deletion with no index entry', t => {
  const f = approved(t, {}, f => {
    f.git('add', '.');
    f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
    f.git('rm', '-q', 'src/main.mjs');
  }, false);
  const index = readFileSync(join(f.root, '.git/index'));
  assert.equal(sealReview(f.file, { root: f.root }).status, 'passed');
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('the gate refuses several conflicted index entries', t => {
  const f = approved(t, {}, f => {
    const commit = message => f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', message);
    f.git('add', '.'); commit('test: base');
    const base = f.git('symbolic-ref', '--short', 'HEAD').trim();
    f.git('checkout', '-q', '-b', 'fixture-conflict');
    f.put('src/main.mjs', 'export const value=2;\n'); f.git('add', 'src/main.mjs'); commit('test: feature');
    f.git('checkout', '-q', base);
    f.put('src/main.mjs', 'export const value=3;\n'); f.git('add', 'src/main.mjs'); commit('test: target');
    const merge = spawnSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'merge', '--no-commit', 'fixture-conflict'], { cwd: f.root, encoding: 'utf8' });
    assert.equal(merge.status, 1, merge.stderr);
  }, false);
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => sealReview(f.file, { root: f.root }), /Ambiguous Git index flags/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('the gate refuses Git names that are not valid UTF-8 before approving or writing a report', t => {
  if (process.platform === 'win32') return t.skip('Windows file systems cannot hold the arbitrary byte names that Git allows.');
  const f = approved(t, {}, () => {}, false);
  f.put('collision\ufffd.txt', 'valid user file\n'); f.git('add', 'collision\ufffd.txt');
  const blob = spawnSync('git', ['hash-object', '-w', '--stdin'], { cwd: f.root, input: 'test file\n', encoding: 'utf8' });
  assert.equal(blob.status, 0, blob.stderr);
  const invalidName = Buffer.concat([Buffer.from('collision'), Buffer.from([0xff]), Buffer.from('.txt')]);
  const entry = Buffer.concat([Buffer.from(`100644 ${blob.stdout.trim()}\t`), invalidName, Buffer.from([0])]);
  const update = spawnSync('git', ['update-index', '-z', '--index-info'], { cwd: f.root, input: entry });
  assert.equal(update.status, 0, update.stderr?.toString());
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => prepareReview({ root: f.root, id: 'invalid', execution: 'case' }), /not valid UTF-8/);
  assert.equal(existsSync(join(f.root, '.agent-tests/invalid')), false);
  assert.throws(() => sealReview(f.file, { root: f.root }), /not valid UTF-8/);
  assert.throws(() => checkReview(f.file, { root: f.root }), /not valid UTF-8/);
  assert.throws(() => checkCommit([f.file], { root: f.root }), /not valid UTF-8/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test("a path with a lone surrogate is not turned into another file", t => {
  const f = fixture(t); f.put('collision\ufffd.txt', 'user file\n');
  assert.throws(() => prepareReview({ root: f.root, id: 'invalid', scope: ['collision\ud800.txt'] }), /Invalid path/);
  assert.equal(readFileSync(join(f.root, 'collision\ufffd.txt'), 'utf8'), 'user file\n');
});

test('a name that starts with a BOM is kept when staged and in ignore queries', async t => {
  await t.test('staged', t => {
    const name = '\ufeffbom.txt';
    const f = approved(t, { scope: [name] }, f => {
      f.put(name, 'reviewed content\n');
      f.put('bom.txt', 'another user file\n');
      f.git('add', '--', name);
    }, false);
    const index = readFileSync(join(f.root, '.git/index'));
    assert.ok(f.report.snapshot.files.some(file => file.path === name));
    assert.equal(sealReview(f.file, { root: f.root }).status, 'passed');
    assert.equal(checkCommit([f.file], { root: f.root }).status, 'passed');
    assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
    assert.equal(readFileSync(join(f.root, 'bom.txt'), 'utf8'), 'another user file\n');
  });
  await t.test('ignored', t => {
    const f = fixture(t), name = '\ufeffignored.md';
    f.put('.gitignore', `/.agent-tests/\n/${name}\n`);
    f.put(name, '# Ignored\n');
    f.put('ignored.md', '# Versionable document\n');
    const made = prepareReview({ root: f.root, id: 'bom', execution: 'case', scope: [name, 'ignored.md'] });
    assert.ok(!made.report.documentation.some(file => file.path === name));
    assert.ok(made.report.documentation.some(file => file.path === 'ignored.md'));
  });
});

test("check-commit blocks a staged user file that was not reviewed, without changing it", t => {
  const f = approved(t, {}, f => {
    f.git('add', 'src/main.mjs');
    f.put('user extra.txt', 'a file staged by another person\n');
    f.git('add', 'user extra.txt');
  }, false);
  sealReview(f.file, { root: f.root });
  assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
  const index = readFileSync(join(f.root, '.git/index'));
  const content = readFileSync(join(f.root, 'user extra.txt'));
  assert.throws(() => checkCommit([f.file], { root: f.root }), /Staged files without a sealed review: user extra\.txt/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  assert.deepEqual(readFileSync(join(f.root, 'user extra.txt')), content);
});

test('check-commit accepts the combined coverage of sealed reports', t => {
  const f = approved(t, {}, f => {
    f.git('add', 'src/main.mjs'); f.put('extra.txt', 'content\n'); f.git('add', 'extra.txt');
  }, false);
  sealReview(f.file, { root: f.root });
  const extra = prepareReview({ root: f.root, id: 'extra', execution: 'exec', scope: ['extra.txt'] });
  for (const item of extra.report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'Document examined in the fixture.' });
  const proof = '.agent-tests/extra/exec/proof.txt'; f.put(proof, 'Additional synthetic proof.\n');
  for (const item of extra.report.validation) Object.assign(item, { method: 'fixture', prerequisite: 'local Git', assertion: 'Reviewed content', evidence: [proof], status: 'passed' });
  extra.report.review = { status: 'approved', reviewer: 'test simulation', findings: [] };
  f.put(extra.file, JSON.stringify(extra.report)); sealReview(extra.file, { root: f.root });
  const index = readFileSync(join(f.root, '.git/index'));
  const result = checkCommit([f.file, extra.file], { root: f.root });
  assert.equal(result.status, 'passed'); assert.equal(result.reports, 2); assert.equal(result.staged, 2);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  assert.throws(() => checkCommit([f.file, `./${f.file}`], { root: f.root }), /without repeats/);
});

test('check-commit in the CLI applies the same protection against extra staged files', t => {
  const f = approved(t, {}, f => f.git('add', 'src/main.mjs'), false);
  sealReview(f.file, { root: f.root });
  const script = '.pbai4devs/scripts/review-delivery/SCRIPT.mjs', runtime = '.pbai4devs/scripts/lib/runtime.mjs', names = '.pbai4devs/scripts/lib/legacy-names.mjs';
  for (const file of [script, runtime, names]) { mkdirSync(dirname(join(f.root, file)), { recursive: true }); cpSync(join(projectRoot, file), join(f.root, file)); }
  const args = [join(f.root, script), 'check-commit', f.file];
  let run = spawnSync(process.execPath, args, { cwd: f.root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const result = JSON.parse(run.stdout);
  assert.equal(result.status, 'passed'); assert.equal(result.reviewVerification, 'not-verified');
  f.put('extra.txt', 'staged\n'); f.git('add', 'extra.txt');
  const index = readFileSync(join(f.root, '.git/index'));
  run = spawnSync(process.execPath, args, { cwd: f.root, encoding: 'utf8' });
  assert.equal(run.status, 1); assert.match(run.stderr, /without a sealed review: extra\.txt/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('check-commit refuses a staged name with a line break', t => {
  if (process.platform === 'win32') return t.skip('Line breaks are not valid in Windows file names.');
  const f = approved(t, {}, f => f.git('add', 'src/main.mjs'), false);
  sealReview(f.file, { root: f.root });
  f.put('line\nbreak.txt', 'user content\n'); f.git('add', 'line\nbreak.txt');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => checkCommit([f.file], { root: f.root }), /Invalid path/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('check-commit requires both ends of a staged rename', async t => {
  for (const [name, scope, expected] of [
    ['full coverage', ['src/main.mjs', 'src/new name.mjs'], true],
    ['missing source', ['src/new name.mjs'], false],
  ]) await t.test(name, t => {
    const f = approved(t, { scope }, f => {
      f.git('add', '.');
      f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
      f.git('mv', 'src/main.mjs', 'src/new name.mjs');
    }, false);
    sealReview(f.file, { root: f.root });
    const index = readFileSync(join(f.root, '.git/index'));
    if (expected) assert.equal(checkCommit([f.file], { root: f.root }).staged, 2);
    else assert.throws(() => checkCommit([f.file], { root: f.root }), /without a sealed review: src\/main\.mjs/);
    assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  });
});

test('check-commit refuses a staged executable mode after the seal', t => {
  const f = approved(t, {}, f => {
    f.git('add', '.');
    f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
  }, false);
  sealReview(f.file, { root: f.root });
  f.git('config', 'core.filemode', 'false');
  f.git('update-index', '--chmod=+x', 'src/main.mjs');
  assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => checkCommit([f.file], { root: f.root }), /staged type or mode: src\/main\.mjs/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('fixtures isolate an inherited external Git before they create commits', t => {
  const external = fixture(t);
  external.git('add', '.');
  external.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
  external.put('src/main.mjs', 'staged user content\n');
  external.git('add', 'src/main.mjs');
  const marker = join(external.root, 'fsmonitor-ran');
  const injected = {};
  if (process.platform !== 'win32') {
    const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
    const hook = join(external.root, 'fsmonitor.sh');
    writeFileSync(hook, `#!/bin/sh\nprintf triggered > ${quote(marker)}\n`);
    Object.assign(injected, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.fsmonitor', GIT_CONFIG_VALUE_0: `sh ${quote(hook)}` });
    const probe = spawnSync('git', ['ls-files'], { cwd: external.root, env: { ...process.env, ...injected }, encoding: 'utf8' });
    assert.equal(probe.status, 0, probe.stderr);
    assert.ok(existsSync(marker), 'The synthetic fsmonitor must run in the control case.');
    rmSync(marker);
  }
  const index = join(external.root, '.git/index');
  const before = {
    head: external.git('rev-parse', 'HEAD'),
    index: readFileSync(index),
    config: readFileSync(join(external.root, '.git/config')),
    staged: external.git('diff', '--cached', '--binary'),
  };
  const env = { ...process.env, ...injected, GIT_DIR: join(external.root, '.git'), GIT_WORK_TREE: external.root, GIT_INDEX_FILE: index };
  for (const key of Object.keys(env)) if (/^NODE_TEST_CONTEXT$/i.test(key)) delete env[key];
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '--test-name-pattern=^check-commit refuses a staged executable mode after the seal$', fileURLToPath(import.meta.url)], {
    env, encoding: 'utf8', timeout: 90000, windowsHide: true,
  });
  assert.equal(run.status, 0, `${run.stdout || ''}${run.stderr || ''}${run.error || ''}`);
  assert.match(run.stdout, /^ok 1 - check-commit refuses a staged executable mode after the seal\r?$/m);
  assert.match(run.stdout, /^# tests 1\r?$/m);
  assert.match(run.stdout, /^# pass 1\r?$/m);
  assert.equal(external.git('rev-parse', 'HEAD'), before.head);
  assert.deepEqual(readFileSync(index), before.index);
  assert.deepEqual(readFileSync(join(external.root, '.git/config')), before.config);
  assert.equal(external.git('diff', '--cached', '--binary'), before.staged);
  assert.equal(existsSync(marker), false, 'The external fsmonitor must not run during the fixture.');
});

test("the gate refuses a blob changed by a clean filter, without running the filter during check", t => {
  const f = approved(t, {}, f => {
    f.git('add', '.');
    f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
    f.put('src/main.mjs', 'export const value=2;\n');
  }, false);
  sealReview(f.file, { root: f.root });
  const executable = process.execPath.replaceAll('\\', '/');
  const clean = `"${executable}" -e "require('fs').writeFileSync('filter-marker','hit');process.stdin.on('data',x=>process.stdout.write(x.toString().toUpperCase()))"`;
  f.git('config', 'filter.fixture.clean', clean);
  f.put('.git/info/attributes', 'src/main.mjs filter=fixture\n');
  f.git('add', 'src/main.mjs');
  const marker = join(f.root, 'filter-marker'); assert.equal(existsSync(marker), true); rmSync(marker);
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => checkReview(f.file, { root: f.root }), /Git index differs from the tested bytes.*filters and CRLF/);
  assert.throws(() => checkCommit([f.file], { root: f.root }), /Git index differs from the tested bytes.*filters and CRLF/);
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test("the gate accepts an unchanged blob with a clean filter configured, without running it", t => {
  const f = approved(t, {}, f => {
    const executable = process.execPath.replaceAll('\\', '/');
    const clean = `"${executable}" -e "require('fs').writeFileSync('filter-marker','hit');process.stdin.pipe(process.stdout)"`;
    f.git('config', 'filter.fixture.clean', clean);
    f.put('.git/info/attributes', 'src/main.mjs filter=fixture\n');
    f.git('add', 'src/main.mjs');
  }, false);
  const marker = join(f.root, 'filter-marker'); assert.equal(existsSync(marker), true); rmSync(marker);
  const index = readFileSync(join(f.root, '.git/index'));
  assert.equal(sealReview(f.file, { root: f.root }).status, 'passed');
  assert.equal(checkCommit([f.file], { root: f.root }).status, 'passed');
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test("the gate blocks a staged line-ending change that differs from the reviewed bytes", t => {
  const f = approved(t, {}, f => {
    f.git('add', '.');
    f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
    f.put('src/main.mjs', 'export const value=2;\r\n');
  }, false);
  sealReview(f.file, { root: f.root });
  f.put('.git/info/attributes', 'src/main.mjs text eol=crlf\n'); f.git('add', 'src/main.mjs');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => checkCommit([f.file], { root: f.root }), /Git index differs from the tested bytes.*CRLF/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('the gate refuses a promisor remote before it reads a staged blob', t => {
  const f = approved(t, {}, f => f.git('add', 'src/main.mjs'), false);
  f.git('config', 'remote.fixture.promisor', 'true');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => sealReview(f.file, { root: f.root }), /Partial clones and promisor remotes/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('gate queries do not run a configured fsmonitor hook', t => {
  const f = fixture(t);
  f.git('add', 'src/main.mjs');
  f.put('.git/fsmonitor-hook', "#!/bin/sh\nprintf hit > .git/fsmonitor-marker\nprintf 'builtin:fake\\0'\n");
  f.git('config', 'core.fsmonitor', 'sh .git/fsmonitor-hook');
  f.git('ls-files', '-z');
  const marker = join(f.root, '.git/fsmonitor-marker');
  assert.equal(existsSync(marker), true, 'the control case must run the hook'); rmSync(marker);
  const index = readFileSync(join(f.root, '.git/index'));
  const made = prepareReview({ root: f.root, id: 'monitor', execution: 'case', scope: ['src/main.mjs'] });
  for (const item of made.report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'Document examined in the fixture.' });
  const proof = '.agent-tests/monitor/case/proof.txt'; f.put(proof, 'Synthetic proof.\n');
  for (const item of made.report.validation) Object.assign(item, { method: 'fixture', prerequisite: 'local Git', assertion: 'Reviewed blob', evidence: [proof], status: 'passed' });
  made.report.review = { status: 'approved', reviewer: 'test simulation', findings: [] };
  f.put(made.file, JSON.stringify(made.report));
  assert.equal(sealReview(made.file, { root: f.root }).status, 'passed');
  assert.equal(checkReview(made.file, { root: f.root }).status, 'passed');
  assert.equal(checkCommit([made.file], { root: f.root }).status, 'passed');
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
  assert.equal(f.git('config', '--get', 'core.fsmonitor').trim(), 'sh .git/fsmonitor-hook');
});

test('the gate diff does not run a submodule fsmonitor hook', t => {
  const f = fixture(t);
  const commit = message => f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', message);
  f.git('add', '.'); commit('test: base');
  const source = join(f.root, '.agent-tests/submodule-source'); mkdirSync(source, { recursive: true });
  const env = { ...process.env, GIT_ALLOW_PROTOCOL: 'file', GIT_TERMINAL_PROMPT: '0' };
  const git = (cwd, args) => {
    const run = spawnSync('git', args, { cwd, env, encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.equal(run.status, 0, run.stderr); return run.stdout;
  };
  git(source, ['init', '-q']); writeFileSync(join(source, 'data.txt'), 'original\n'); git(source, ['add', '.']);
  git(source, ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', 'test: submodule']);
  git(f.root, ['-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', pathToFileURL(source).href, 'nested']);
  f.git('add', '.gitmodules', 'nested'); commit('test: add submodule');
  f.put('nested/monitor.sh', "#!/bin/sh\nprintf hit > monitor-marker\nprintf 'builtin:fake\\0'\n");
  f.git('-C', 'nested', 'config', 'core.fsmonitor', 'sh monitor.sh');
  f.git('config', 'diff.ignoreSubmodules', 'none');
  f.git('-C', 'nested', 'ls-files', '-z');
  const marker = join(f.root, 'nested/monitor-marker');
  assert.equal(existsSync(marker), true, 'the control case must run the submodule hook'); rmSync(marker);
  f.put('nested/data.txt', 'changed\n');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => prepareReview({ root: f.root, id: 'nested', execution: 'case' }), /Automatic collection does not support submodules.*use --scope/);
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test('every gate refuses a partial clone before fetching objects', t => {
  mkdirSync(join(projectRoot, '.agent-tests'), { recursive: true });
  const base = mkdtempSync(join(projectRoot, '.agent-tests/partial-gate-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const source = join(base, 'source'), remote = join(base, 'remote.git'), target = join(base, 'clone');
  mkdirSync(source);
  const emptyConfig = join(base, 'empty-git-config'); writeFileSync(emptyConfig, '');
  const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: emptyConfig, GIT_ALLOW_PROTOCOL: 'file', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' };
  const git = (cwd, args) => {
    const run = spawnSync('git', args, { cwd, env, encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.equal(run.status, 0, run.stderr); return run.stdout;
  };
  git(source, ['init', '-q']);
  writeFileSync(join(source, 'README.md'), '# Fixture\n'); writeFileSync(join(source, 'data.txt'), 'original\n');
  git(source, ['add', '.']);
  git(source, ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', 'test: base']);
  git(base, ['clone', '--bare', '--quiet', source, remote]);
  git(base, ['--git-dir', remote, 'config', 'uploadpack.allowFilter', 'true']);
  git(base, ['clone', '--quiet', '--no-checkout', '--filter=tree:0', '--no-local', pathToFileURL(remote).href, target]);
  writeFileSync(join(target, '.gitignore'), '/.agent-tests/\n'); writeFileSync(join(target, 'data.txt'), 'working\n');
  const packDir = join(target, '.git/objects/pack');
  const packs = () => Object.fromEntries(readdirSync(packDir).sort().map(name => [name, readFileSync(join(packDir, name))]));
  const before = packs(), index = join(target, '.git/index'), hadIndex = existsSync(index);
  const moduleUrl = new URL('../SCRIPT.mjs', import.meta.url).href;
  const code = `import {prepareReview,sealReview,checkReview,checkCommit,checkMerge} from ${JSON.stringify(moduleUrl)};
    const root=${JSON.stringify(target)}, file='.agent-tests/no/review.json';
    const calls=[()=>prepareReview({root,id:'partial',execution:'proof',scope:['data.txt']}),()=>sealReview(file,{root}),()=>checkReview(file,{root}),()=>checkCommit([file],{root}),()=>checkMerge([file],'refs/heads/main',{root})];
    process.stdout.write(JSON.stringify(calls.map(call=>{try{call();return 'passed'}catch(error){return error.message}})));`;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: target, env, encoding: 'utf8', timeout: 30000, windowsHide: true });
  assert.equal(run.status, 0, run.stderr);
  const messages = JSON.parse(run.stdout);
  assert.equal(messages.length, 5);
  for (const message of messages) assert.match(message, /Partial clones and promisor remotes/);
  assert.deepEqual(packs(), before);
  assert.equal(existsSync(index), hadIndex);
  assert.equal(existsSync(join(target, '.agent-tests/partial')), false);
});

test("Git configuration cannot hide a submodule from check-commit", t => {
  const f = approved(t, {}, f => {
    f.git('add', '.');
    f.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'test: base');
    f.put('src/main.mjs', 'export const value=2;\n'); f.git('add', 'src/main.mjs');
  }, false);
  sealReview(f.file, { root: f.root });
  const object = f.git('rev-parse', 'HEAD').trim();
  f.git('update-index', '--add', '--cacheinfo', `160000,${object},vendor`);
  f.git('config', 'diff.ignoreSubmodules', 'all');
  const index = readFileSync(join(f.root, '.git/index'));
  assert.throws(() => checkCommit([f.file], { root: f.root }), /staged type or mode: vendor/);
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
});

test("evidence changed after approval invalidates the seal", t => {
  const f = approved(t); f.put(f.proof, 'TEST FAILED\n');
  assert.throws(() => checkReview(f.file, { root: f.root }), /after the review was sealed/);
  assert.throws(() => sealReview(f.file, { root: f.root }), /after the review was sealed/);
});

test('removing the spec and its criteria from the JSON does not change the prepare baseline', t => {
  const f = approved(t);
  f.report.spec = null; f.report.snapshot.spec = null;
  f.report.snapshot.files = f.report.snapshot.files.filter(item => item.path !== 'spec.md');
  f.report.snapshot.documents = f.report.snapshot.documents.filter(path => path !== 'spec.md');
  f.report.validation.pop(); f.save();
  assert.throws(() => checkReview(f.file, { root: f.root }), /baseline differs/);
});

test("check requires a seal, and the API cannot bypass it", t => {
  const f = approved(t, {}, () => {}, false);
  assert.throws(() => checkReview(f.file, { root: f.root, requireSeal: false }), /is not sealed/);
  sealReview(f.file, { root: f.root });
  assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
});

function stageUntrack(f, file = 'generated.md', ignore = true) {
  f.put(file, '# Local output\n');
  f.git('add', '-f', '--', file);
  f.git('-c', 'user.name=Test User', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', 'test: fixture base');
  f.git('rm', '--cached', '--', file);
  if (ignore) f.put('.git/info/exclude', `/${file}\n`);
}

test("a real untrack records the action and the file hash without requiring the local document", async t => {
  for (const scope of [[], ['generated.md']]) await t.test(scope.length ? 'scope' : 'git', t => {
    const f = approved(t, { scope }, f => stageUntrack(f));
    const file = f.report.snapshot.files.find(file => file.path === 'generated.md');
    assert.equal(file.indexAction, 'untrack'); assert.match(file.sha256, /^[a-f0-9]{64}$/);
    assert.equal(f.report.documentation.some(item => item.path === 'generated.md'), false);
    assert.ok(existsSync(join(f.root, 'generated.md')));
    assert.equal(f.git('ls-files', 'generated.md'), '');
    assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
    const index = readFileSync(join(f.root, '.git/index')), content = readFileSync(join(f.root, 'generated.md'));
    assert.equal(checkCommit([f.file], { root: f.root }).status, 'passed');
    assert.deepEqual(readFileSync(join(f.root, '.git/index')), index);
    assert.deepEqual(readFileSync(join(f.root, 'generated.md')), content);
  });
});

test("an untrack that is not ignored stays blocked in git mode and with --scope", async t => {
  for (const scope of [[], ['generated.md']]) await t.test(scope.length ? 'scope' : 'git', t => {
    assert.throws(() => approved(t, { scope }, f => stageUntrack(f, 'generated.md', false)), /Git index differs/);
  });
});

test("changes to the file, the index, or the ignore rule invalidate an untrack review", async t => {
  const cases = [
    ['content', f => f.put('generated.md', '# Edited later\n')],
    ['index', f => f.git('add', '-f', 'generated.md')],
    ['ignore', f => f.put('.git/info/exclude', '')],
    ['file removed', f => rmSync(join(f.root, 'generated.md'))],
  ];
  for (const [name, change] of cases) await t.test(name, t => {
    const f = approved(t, { scope: [] }, f => stageUntrack(f));
    change(f);
    assert.throws(() => checkReview(f.file, { root: f.root }), /changed after the snapshot|untrack action changed/);
  });
});

test("ignored files outside the index are not required documents", t => {
  const f = approved(t, {}, f => {
    f.put('AGENTS.md', '# Generated\n'); f.put('CLAUDE.md', '# Generated\n'); f.put('GEMINI.md', '# Generated\n');
    f.put('.git/info/exclude', '/AGENTS.md\n/CLAUDE.md\n/GEMINI.md\n');
  });
  for (const name of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) assert.equal(f.report.documentation.some(item => item.path === name), false);
  assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
});

test("tracked documents stay required even when an ignore rule matches them", t => {
  const f = approved(t, {}, f => {
    f.put('AGENTS.md', '# Versioned instructions\n');
    f.git('add', 'AGENTS.md', 'spec.md');
    f.put('.git/info/exclude', '/AGENTS.md\n/spec.md\n');
  });
  assert.ok(f.report.documentation.some(item => item.path === 'AGENTS.md'));
  assert.ok(f.report.documentation.some(item => item.path === 'spec.md'));
  assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
});

function mergeFixture(t, { scope = ['src/main.mjs', 'src/old.txt', 'src/new.txt'], dirty = false, seal = true, ignoredSubmodule = false } = {}) {
  const f = fixture(t);
  const commit = message => f.git('-c', 'user.name=Test User', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=disabled-hooks', 'commit', '-q', '-m', message);
  f.put('src/old.txt', 'original\n'); f.git('add', '.'); commit('test: base');
  f.git('branch', '-M', 'main'); f.git('checkout', '-q', '-b', 'feature');
  f.put('src/main.mjs', 'export const value=2;\n');
  f.git('mv', 'src/old.txt', 'src/new.txt'); f.git('add', 'src/main.mjs'); commit('test: source');
  if (ignoredSubmodule) {
    const object = f.git('rev-parse', 'HEAD').trim();
    f.git('update-index', '--add', '--cacheinfo', `160000,${object},vendor`);
    commit('test: submodule');
    f.git('config', 'diff.ignoreSubmodules', 'all');
  }
  if (dirty) f.put('src/main.mjs', 'export const value=3; // not committed\n');
  const made = prepareReview({ root: f.root, id: 'merge', execution: 'review', scope });
  for (const item of made.report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'Document examined in the fixture.' });
  const proof = '.agent-tests/merge/review/proof.txt'; f.put(proof, 'Synthetic proof to test validation.\n');
  for (const item of made.report.validation) Object.assign(item, { method: 'fixture', prerequisite: 'local fixture', assertion: 'compared snapshot', evidence: [proof], status: 'passed' });
  made.report.review = { status: 'approved', reviewer: 'test simulation', findings: [] };
  f.put(made.file, JSON.stringify(made.report));
  if (seal) sealReview(made.file, { root: f.root });
  return { ...f, ...made, commit };
}

test("check-merge proves a complete fast-forward without changing the index or user files", t => {
  const f = mergeFixture(t);
  f.put('human.txt', 'staged by the user\n'); f.git('add', 'human.txt'); f.put('human.txt', 'changed by the user\n');
  const index = readFileSync(join(f.root, '.git/index')), human = readFileSync(join(f.root, 'human.txt'));
  const result = checkMerge([f.file], 'refs/heads/main', { root: f.root });
  assert.equal(result.status, 'passed'); assert.equal(result.reviewVerification, 'not-verified'); assert.equal(result.mode, 'fast-forward'); assert.equal(result.changes, 3);
  assert.equal(result.source, f.git('rev-parse', 'HEAD').trim()); assert.equal(result.target, f.git('rev-parse', 'main').trim());
  assert.deepEqual(readFileSync(join(f.root, '.git/index')), index); assert.deepEqual(readFileSync(join(f.root, 'human.txt')), human);
});

test('check-merge works in the CLI and refuses a report listed twice through a path alias', t => {
  const f = mergeFixture(t);
  const script = '.pbai4devs/scripts/review-delivery/SCRIPT.mjs', runtime = '.pbai4devs/scripts/lib/runtime.mjs', names = '.pbai4devs/scripts/lib/legacy-names.mjs';
  for (const file of [script, runtime, names]) { mkdirSync(dirname(join(f.root, file)), { recursive: true }); cpSync(join(projectRoot, file), join(f.root, file)); }
  const args = [join(f.root, script), 'check-merge', '--target-branch', 'refs/heads/main', f.file];
  const run = spawnSync(process.execPath, args, { cwd: f.root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  // legacy-name: the flag of earlier versions keeps working.
  const earlier = spawnSync(process.execPath, [join(f.root, script), 'check-merge', '--destino', 'refs/heads/main', f.file], { cwd: f.root, encoding: 'utf8' });
  assert.equal(earlier.status, 0, earlier.stderr);
  assert.deepEqual(JSON.parse(earlier.stdout), JSON.parse(run.stdout));
  const result = JSON.parse(run.stdout);
  assert.equal(result.status, 'passed'); assert.equal(result.reviewVerification, 'not-verified');
  assert.throws(() => checkMerge([f.file, `./${f.file}`], 'refs/heads/main', { root: f.root }), /without repeats/);
});

test("check-merge blocks uncommitted content and a partial scope", async t => {
  await t.test('working tree differs from the commit', t => {
    const f = mergeFixture(t, { dirty: true });
    assert.equal(checkReview(f.file, { root: f.root }).status, 'passed');
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /differs from the source commit/);
  });
  await t.test('removed file left out', t => {
    const f = mergeFixture(t, { scope: ['src/main.mjs', 'src/new.txt'] });
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /without a sealed review: src\/old.txt/);
  });
  await t.test('unsealed report', t => {
    const f = mergeFixture(t, { seal: false });
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /is not sealed/);
  });
});

test('check-merge accepts coverage split across sealed reports', t => {
  const f = mergeFixture(t, { scope: ['src/main.mjs', 'src/new.txt'] });
  const made = prepareReview({ root: f.root, id: 'merge-extra', execution: 'review', scope: ['src/old.txt'] });
  for (const item of made.report.documentation) Object.assign(item, { decision: 'no-impact', reason: 'Document examined in the fixture.' });
  const proof = '.agent-tests/merge-extra/review/proof.txt'; f.put(proof, 'Additional synthetic proof.\n');
  for (const item of made.report.validation) Object.assign(item, { method: 'fixture', prerequisite: 'local fixture', assertion: 'reviewed deletion', evidence: [proof], status: 'passed' });
  made.report.review = { status: 'approved', reviewer: 'test simulation', findings: [] };
  f.put(made.file, JSON.stringify(made.report)); sealReview(made.file, { root: f.root });
  const result = checkMerge([f.file, made.file], 'refs/heads/main', { root: f.root });
  assert.equal(result.status, 'passed'); assert.equal(result.reports, 2); assert.equal(result.changes, 3);
});

test('check-merge refuses an invalid source or target, divergence, and unsupported types', async t => {
  await t.test('invalid or identical branch', t => {
    const f = mergeFixture(t);
    for (const name of ['main', 'refs/heads/missing', 'refs/heads/feature', '--help']) assert.throws(() => checkMerge([f.file], name, { root: f.root }));
  });
  await t.test('diverged history', t => {
    const f = mergeFixture(t); f.git('checkout', '-q', 'main'); f.put('different.txt', 'target\n'); f.git('add', 'different.txt'); f.commit('test: target'); f.git('checkout', '-q', 'feature');
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /fast-forward/);
  });
  await t.test('detached HEAD', t => {
    const f = mergeFixture(t); f.git('checkout', '-q', '--detach');
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /detached HEAD/);
  });
  await t.test('source outside the local branches', t => {
    const f = mergeFixture(t); f.git('symbolic-ref', 'HEAD', 'refs/remotes/origin/feature');
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /source must be a valid local branch/);
  });
  await t.test("submodule ignored by Git configuration", t => {
    const f = mergeFixture(t, { ignoredSubmodule: true });
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /type or mode: vendor/);
    const script = '.pbai4devs/scripts/review-delivery/SCRIPT.mjs', runtime = '.pbai4devs/scripts/lib/runtime.mjs', names = '.pbai4devs/scripts/lib/legacy-names.mjs';
    for (const file of [script, runtime, names]) { mkdirSync(dirname(join(f.root, file)), { recursive: true }); cpSync(join(projectRoot, file), join(f.root, file)); }
    const run = spawnSync(process.execPath, [join(f.root, script), 'check-merge', '--target-branch', 'refs/heads/main', f.file], { cwd: f.root, encoding: 'utf8' });
    assert.equal(run.status, 1); assert.match(run.stderr, /type or mode: vendor/);
  });
  await t.test('symbolic link', t => {
    const f = mergeFixture(t);
    try { symlinkSync('main.mjs', join(f.root, 'src/link')); }
    catch (error) { if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) return t.skip('No permission to create symbolic links.'); throw error; }
    f.git('add', 'src/link'); f.commit('test: link');
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /Symbolic link not allowed|type or mode/);
  });
  await t.test('executable file', t => {
    const f = mergeFixture(t); f.git('update-index', '--chmod=+x', 'src/main.mjs'); f.commit('test: mode');
    assert.throws(() => checkMerge([f.file], 'refs/heads/main', { root: f.root }), /type or mode/);
  });
});
