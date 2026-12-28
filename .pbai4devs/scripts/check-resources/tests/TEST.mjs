import '../../lib/test-git-environment.mjs';
import assert from 'node:assert/strict';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { projectRoot, requireNode } from '../../lib/runtime.mjs';
import { checkDocumentationLanguages, translationPath, translationSource, checkFrontmatter, localLinks, checkLint, checkSynchronization, checkCatalog, checkResourceReferences, collectMarkdown, localLinkTargets, registryRoots, resourcePaths, verifyResources } from '../SCRIPT.mjs';
import { buildCatalog } from '../../lib/catalog.mjs';
import { platformKey, toolWrapper } from '../../prepare-tools/SCRIPT.mjs';
import './local-environment.mjs';
import { mergeGitignore, planLocalIgnore, applyLocalIgnore, checkLocalIgnore, isGeneratedOutput } from '../../lib/gitignore.mjs';

requireNode();
const markdown = '# Example\n';
const document = body => `---\ndescription: Fixture.\n---\n\n${body}`;
function fixture(t, prefix = 'check-resources-') {
  const home = join(projectRoot, '.agent-tests');
  mkdirSync(home, { recursive: true });
  const root = mkdtempSync(join(home, prefix));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = (name, content = document(markdown)) => {
    const path = join(root, name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, content);
    return path;
  };
  return { root, file };
}
function resourceFixture(t) {
  const context = fixture(t);
  context.file('.pbai4devs/mirrors.conf', 'agent|.codex|flat\n');
  context.file('.pbai4devs/skills/README.md');
  context.file('.pbai4devs/skills/example/SKILL.md');
  context.file('.pbai4devs/tools/README.md');
  context.file('.pbai4devs/tools/demo/TOOL.json', JSON.stringify({ name: 'demo', description: 'Test CLI.', group: 'base', source: 'https://github.com/owner/demo', download: { provider: 'npm', package: 'demo', registry: 'https://registry.npmjs.org/', repository: 'owner/demo', channel: 'latest' }, platforms: [platformKey()], scripts: { entry: 'SCRIPT.mjs' }, probe: ['--version'] }));
  context.file('.pbai4devs/tools/demo/SCRIPT.mjs', toolWrapper('demo'));
  context.file('.pbai4devs/tools/demo/README.md');
  context.file('.codex/skills/example/SKILL.md', document('# Example\n\n[Source](../../../.pbai4devs/skills/example/SKILL.md)\n'));
  return context;
}
const verify = root => verifyResources({ root, synchronize() {}, catalogCheck() {}, lint: () => ['lint=fixture'] });

function installedFixture(t) {
  const context = resourceFixture(t);
  context.file('.pbai4devs/state/README.md');
  const generated = '.agents/skills/managed/SKILL.md';
  context.file(generated, document('# Generated\n'));
  const files = { [generated]: createHash('sha256').update(readFileSync(join(context.root, generated))).digest('hex') };
  context.file('.pbai4devs/state/agentdevkit.json', JSON.stringify({ schemaVersion: 1, version: '0.0.9', language: 'pt', files, blocks: {} }));
  return { ...context, generated };
}

test("verification consultation property legacy and refusal ambiguous state", t => {
  const { root } = installedFixture(t);
  renameSync(join(root, '.pbai4devs/state'), join(root, '.pbai4devs/estado')); // legacy-name
  assert.doesNotThrow(() => collectMarkdown(root));
  mkdirSync(join(root, '.pbai4devs/state'));
  assert.throws(() => collectMarkdown(root), /Both \.pbai4devs\/state and \.pbai4devs\/estado exist/); // legacy-name
});

function writeCatalog(root) {
  for (const [path, content] of buildCatalog(root).outputs) { mkdirSync(join(root, path, '..'), { recursive: true }); writeFileSync(join(root, path), content); }
}

test("gives features without going through downloads or modifying fixture", t => {
  const { root, file } = resourceFixture(t);
  file('.pbai4devs/tools/demo/.local/versions/package/README.md', 'invalid');
  file('.pbai4devs/tools/bin/README.md', 'invalid');
  file('.pbai4devs/tools/.cache/README.md', 'invalid');
  file('.pbai4devs/tools/npm-cache/README.md', 'invalid');
  const before = readdirSync(root, { recursive: true });
  const result = verify(root);
  assert.deepEqual(result.messages, ['lint=fixture', 'resources=passed']);
  assert.ok(result.files.includes(join(root, '.pbai4devs/tools/demo/README.md')));
  assert.ok(!result.files.some(path => path.includes('.local')));
  assert.deepEqual(readdirSync(root, { recursive: true }), before);
});

test("ignores local results in any box and still checks common fixtures", t => {
  const { root, file } = resourceFixture(t);
  for (const path of ['.pbai4devs/TmP/invalid.md', '.pbai4devs/skills/example/.PLAYWRIGHT-MCP/invalid.md', '.pbai4devs/skills/example/playwright-report/invalid.md', '.pbai4devs/skills/example/TEST-RESULTS/invalid.md', '.codex/skills/example/.agent-tests/invalid.md']) file(path, '# Result without front matter\n');
  const kept = file('.pbai4devs/skills/example/fixtures/cache/input.md');
  assert.ok(verify(root).files.includes(kept));
  file('.pbai4devs/skills/example/fixtures/cache/input.md', '# Invalid fixture\n');
  assert.throws(() => verify(root), /fixtures\/cache\/input.md/);
});

test("Checks Markdown of all default folders and root documents", t => {
  const { root, file } = resourceFixture(t);
  const sources = ['src/README.md', 'bin/README.md', 'tests/README.md', 'scripts/release/README.md',
    'examples/README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'GUIDE.MD',
    '.github/PULL_REQUEST_TEMPLATE.md', '.github/ISSUE_TEMPLATE/question.md'];
  for (const source of sources) file(source);
  const collected = verify(root).files;
  for (const source of sources) {
    assert.ok(collected.includes(join(root, source)), source);
    file(source, '# No front matter\n');
    assert.throws(() => verify(root), /Invalid front matter or H1/);
    file(source);
  }
});

test("source-only collection ignores generated examples and customers without requiring Git", t => {
  const { root, file } = resourceFixture(t);
  const guide = file('examples/README.md');
  file('examples/generated/README.md', '# Invalid result\n');
  file('examples/generated/demo/.pbai4devs/README.md', '# Invalid copy\n');
  file('src/node_modules/dependency/README.md', '# Invalid download\n');
  file('scripts/TEST-RESULTS/README.md', '# Invalid result\n');
  file('.github/skills/generated/SKILL.md', '# Invalid client\n');
  file('.codex/skills/generated/SKILL.md', '# Invalid client\n');
  const result = verifyResources({ root, sourceOnly: true, lint: () => ['lint=fixture'] });
  assert.ok(result.files.includes(guide));
  for (const path of result.files) assert.doesNotMatch(relative(root, path), /examples[\\/]generated|node_modules|TEST-RESULTS|\.github[\\/]skills|\.codex/);
});

test("installation validates only sources and Markdown own, preserving human content", t => {
  const { root, file, generated } = installedFixture(t);
  const own = ['README.md', 'AGENTS.md', 'docs/product.md', 'src/README.md', '.codex/README.md', '.codex/templates/custom.md', '.codex/skills/human/SKILL.md'];
  for (const path of own) file(path, '# Human text without front matter\n\n[Own link](missing-human-file.md)\n');
  let linted;
  const result = verifyResources({ root, synchronize() {}, catalogCheck() {}, lint(_root, files) { linted = files; return ['lint=fixture']; } });
  assert.ok(result.files.includes(join(root, generated)));
  assert.ok(result.files.includes(join(root, '.pbai4devs/skills/example/SKILL.md')));
  for (const path of own) assert.equal(result.files.includes(join(root, path)), false, path);
  assert.deepEqual(linted, result.files);
  file('.pbai4devs/skills/example/SKILL.md', '# Invalid kit source\n');
  assert.throws(() => verify(root), /Invalid front matter or H1: .pbai4devs\/skills\/example\/SKILL.md/);
});

test("installation does not cross human links of inputs and skills", t => {
  const { root, file } = installedFixture(t);
  file('AGENTS.md', '# Human instruction without front matter\n');
  file('own-docs/README.md', '# Human README\n');
  file('own-skills/human/SKILL.md', '# Human skill\n');
  rmSync(join(root, '.codex/skills'), { recursive: true });
  const links = [['CLAUDE.md', 'AGENTS.md', 'file'], ['README.md', 'own-docs/README.md', 'file'], ['.codex/skills', '../own-skills', 'dir']];
  for (const [path, target, type] of links) {
    try { symlinkSync(type === 'dir' && process.platform === 'win32' ? join(root, 'own-skills') : target, join(root, path), process.platform === 'win32' && type === 'dir' ? 'junction' : type); }
    catch (error) {
      if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create links on Windows.'); return; }
      throw error;
    }
  }
  const before = links.map(([path]) => readlinkSync(join(root, path)));
  const result = verify(root);
  for (const [path] of links) {
    assert.equal(lstatSync(join(root, path)).isSymbolicLink(), true);
    assert.equal(result.files.includes(join(root, path)), false);
  }
  assert.deepEqual(links.map(([path]) => readlinkSync(join(root, path))), before);
});

test("installation refuses managed path replaced by link", t => {
  const { root, file, generated } = installedFixture(t);
  const target = file('external.md', '# External content\n');
  rmSync(join(root, generated));
  try { symlinkSync(target, join(root, generated), 'file'); }
  catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create links on Windows.'); return; }
    throw error;
  }
  assert.throws(() => verify(root), /Symbolic link: .agents\/skills\/managed\/SKILL.md/);
  assert.equal(readFileSync(target, 'utf8'), '# External content\n');
});

test("installation confers derivative inputs without applying lint to human blocks", t => {
  const { root, file } = installedFixture(t);
  const contents = document('# Generated entry\n');
  file('GEMINI.md', contents);
  file('.pbai4devs/state/derived.json', JSON.stringify({ schemaVersion: 1, entries: { 'GEMINI.md': createHash('sha256').update(contents).digest('hex') } }));
  const block = '<!-- BEGIN AGENTDEVKIT -->\nRead the sources.\n<!-- END AGENTDEVKIT -->';
  file('AGENTS.md', `# Human instructions without front matter\n\n${block}\n`);
  const statePath = join(root, '.pbai4devs/state/agentdevkit.json');
  const state = JSON.parse(readFileSync(statePath, 'utf8'));
  state.blocks['AGENTS.md'] = createHash('sha256').update(block).digest('hex');
  state.files['.pbai4devs/skills/example/SKILL.md'] = createHash('sha256').update('earlier source').digest('hex');
  writeFileSync(statePath, JSON.stringify(state));
  const result = verify(root);
  assert.ok(result.files.includes(join(root, 'GEMINI.md')));
  assert.equal(result.files.includes(join(root, 'AGENTS.md')), false);
  assert.ok(result.files.includes(join(root, '.pbai4devs/skills/example/SKILL.md')));
  file('GEMINI.md', document('# Synchronized source with the hash of an earlier install\n'));
  assert.ok(verify(root).files.includes(join(root, 'GEMINI.md')));
});

test("installation also protects registered manifests in derived.outputs", t => {
  const { root, file } = installedFixture(t);
  const manifest = '.agents/skills.json';
  const contents = '{"entries":[]}\n';
  file(manifest, contents);
  file('.pbai4devs/state/derived.json', JSON.stringify({ schemaVersion: 1, entries: {}, outputs: { [manifest]: createHash('sha256').update(contents).digest('hex') } }));
  assert.ok(!verify(root).files.includes(join(root, manifest)));
  rmSync(join(root, manifest));
  assert.throws(() => verify(root), /Missing managed file: .agents\/skills.json/);
});

test("derivative removals require compatible hash and do not hide recreated human file", t => {
  const { root, file, generated } = installedFixture(t);
  const statePath = join(root, '.pbai4devs/state/agentdevkit.json');
  const state = JSON.parse(readFileSync(statePath, 'utf8'));
  const hash = state.files[generated], derivedPath = '.pbai4devs/state/derived.json';
  rmSync(join(root, generated));
  const record = removedFiles => file(derivedPath, JSON.stringify({ schemaVersion: 1, entries: {}, removedFiles }));
  record({ [generated]: hash });
  assert.doesNotThrow(() => verify(root));
  file(generated, document('# Content created again by the user\n'));
  const recreated = readFileSync(join(root, generated));
  assert.throws(() => verify(root), /A removed file was created again/);
  assert.deepEqual(readFileSync(join(root, generated)), recreated);
  rmSync(join(root, generated));
  record({ [generated]: 'f'.repeat(64) });
  assert.throws(() => verify(root), /Removed files record differs/);
  record({ [generated]: 'invalid' });
  assert.throws(() => verify(root), /Invalid derived entries state/);
  record({ '.pbai4devs/skills/example/SKILL.md': hash });
  assert.throws(() => verify(root), /Invalid removed files record/);
});

test('the derived catalog covers resources and detects edited JSON without rewriting it', t => {
  const { root, file } = resourceFixture(t);
  file('.pbai4devs/commands/inspect/COMMAND.md', document('# Inspect\n\n[Script](../../scripts/inspect/SCRIPT.mjs).\n'));
  file('.pbai4devs/scripts/README.md'); file('.pbai4devs/scripts/inspect/README.md');
  file('.pbai4devs/scripts/inspect/SCRIPT.mjs', 'export {};\n');
  file('.pbai4devs/templates/README.md'); file('.pbai4devs/templates/example/TEMPLATE.md');
  file('.pbai4devs/tools/demo/.local/versions/upstream/README.md', 'do not check');
  writeCatalog(root);
  const catalog = checkCatalog(root);
  assert.equal(catalog.commands[0].id, 'inspect'); assert.equal(catalog.scripts[0].id, 'inspect');
  assert.equal(catalog.templates[0].id, 'example'); assert.equal(catalog.tools[0].name, 'demo');
  assert.ok(!JSON.stringify(catalog).includes('upstream'));
  const path = join(root, '.pbai4devs/catalog.json'); writeFileSync(path, '{"edited":true}\n');
  assert.throws(() => checkCatalog(root), /Catalog differs/);
  assert.equal(readFileSync(path, 'utf8'), '{"edited":true}\n');
  writeCatalog(root);
  const native = join(root, '.pbai4devs/skills.json'); writeFileSync(native, '{"entries":[]}\n');
  assert.throws(() => checkCatalog(root), /skills.json/);
});

test('the catalog refuses an incomplete TOOL, a missing bridge, and a broken command reference', t => {
  const { root, file } = resourceFixture(t); writeCatalog(root);
  rmSync(join(root, '.pbai4devs/tools/demo/SCRIPT.mjs'));
  assert.throws(() => checkCatalog(root), /Missing or invalid script/);
  file('.pbai4devs/tools/demo/SCRIPT.mjs', toolWrapper('demo'));
  file('.pbai4devs/tools/demo/TOOL.json', '{}'); assert.throws(() => checkCatalog(root), /Invalid tool name/);
  rmSync(join(root, '.pbai4devs/tools/demo'), { recursive: true });
  file('.pbai4devs/commands/broken/COMMAND.md', document('# Broken\n\n[Script](../../scripts/missing/SCRIPT.mjs).\n'));
  assert.throws(() => checkCatalog(root), /Missing reference in the catalog/);
});

test("concrete paths in commands and examples point to real files", t => {
  const { root, file } = resourceFixture(t);
  file('.pbai4devs/scripts/task/SCRIPT.mjs', 'export {};\n');
  const command = file('.pbai4devs/commands/task/COMMAND.md', document('# Task\n\n```console\nnode .pbai4devs/scripts/task/SCRIPT.mjs check\n```\n\nTemplate: `.pbai4devs/templates/<name>/TEMPLATE.md`.\n'));
  checkResourceReferences(root, [command]);
  assert.deepEqual(resourcePaths('`.pbai4devs/tools/demo/.local/CURRENT.json` and `.pbai4devs/tools/bin/demo.mjs`'), []);
  assert.deepEqual(resourcePaths('`node .pbai4devs/scripts/task/SCRIPT.mjs`'), ['.pbai4devs/scripts/task/SCRIPT.mjs']);
  rmSync(join(root, '.pbai4devs/scripts/task/SCRIPT.mjs'));
  assert.throws(() => checkResourceReferences(root, [command]), /Missing resource/);
});

test("external-kills keeps your guide validated and only hides the payload .local", t => {
  const { root, file } = resourceFixture(t);
  const guide = file('.pbai4devs/external-skills/README.md');
  file('.pbai4devs/external-skills/CATALOG.json', '{"entries":[]}');
  for (let index = 0; index < 80; index++) file(`.pbai4devs/external-skills/.local/upstream-${index}/SKILL.md`, '# Upstream without front matter\n');
  const result = verify(root);
  assert.ok(result.files.includes(guide));
  assert.ok(!result.files.some(path => /external-skills[\\/]\.local/.test(path)));
  file('.pbai4devs/external-skills/README.md', '# Guide without front matter\n');
  assert.throws(() => verify(root), /Invalid front matter or H1: .pbai4devs\/external-skills\/README.md/);
  file('.pbai4devs/external-skills/README.md');
  file('.pbai4devs/external-skills/notes/guide.md', '# Document outside the payload\n');
  assert.throws(() => verify(root), /Invalid front matter or H1: .pbai4devs\/external-skills\/notes\/guide.md/);
  rmSync(join(root, '.pbai4devs/external-skills/notes'), { recursive: true });
  file('.pbai4devs/skills/.local/guide.md', '# This .local is still checked\n');
  assert.throws(() => verify(root), /Invalid front matter or H1: .pbai4devs\/skills\/.local\/guide.md/);
  assert.equal(isGeneratedOutput('.pbai4devs/skills/.LoCaL/guide.md'), false);
  for (const path of ['.cursor/.LoCaL/private.json', '.pbai4devs/tools/demo/.local/versions/a.md', '.pbai4devs/external-skills/.local/upstream/SKILL.md']) {
    assert.equal(isGeneratedOutput(path), true, path);
  }
});

test("external-skills is prohibited in agent folders", t => {
  const { root, file } = resourceFixture(t);
  file('.codex/external-skills/CATALOG.json', '{"entries":[]}');
  assert.throws(() => verify(root), /Unexpected helper in .codex\/external-skills/);
});

const symlinkCases = [
  ['README.md', 'file', false],
  ['.pbai4devs', 'dir', true],
  ['.pbai4devs/mirrors.conf', 'file', true],
  ['.pbai4devs/mirrors.conf', 'file', false],
  ['.pbai4devs/tools', 'dir', true],
  ['.pbai4devs/tools', 'dir', false],
  ['.pbai4devs/tools/demo', 'dir', true],
  ['.pbai4devs/tools/demo', 'dir', false],
  ['.pbai4devs/tools/demo/README.md', 'file', false],
  ['.pbai4devs/tools/demo/TOOL.json', 'file', false],
  ['.pbai4devs/external-skills/.local', 'dir', true],
  ['.pbai4devs/external-skills/.local', 'dir', false],
];
for (const [name, type, targetExists] of symlinkCases) {
  test(`refuses ${targetExists ? 'a working' : 'a broken'} link at ${name} before reading the target`, t => {
    const { root, file } = resourceFixture(t);
    if (name.startsWith('.pbai4devs/external-skills/')) file('.pbai4devs/external-skills/README.md');
    const target = join(root, 'payload', type === 'dir' ? 'directory' : 'file');
    if (targetExists) {
      if (type === 'dir') { file('payload/directory/README.md', 'invalid payload'); file('payload/directory/mirrors.conf', 'invalid payload'); }
      else file('payload/file', 'invalid payload');
    }
    const link = join(root, name);
    rmSync(link, { recursive: true, force: true });
    try { symlinkSync(target, link, process.platform === 'win32' && type === 'dir' ? 'junction' : type); }
    catch (error) {
      if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code)) { t.skip('No permission to create this link on Windows.'); return; }
      throw error;
    }
    assert.throws(() => verify(root), error => error.message === `Symbolic link: ${name}`);
  });
}

test("frontmatter and first content H1 are required", () => {
  checkFrontmatter(document('# Right\n'), 'ok.md');
  checkFrontmatter(document('# Right\r\n'), 'ok.mdc');
  for (const text of ['# No YAML\n', '---\ndescription: open\n# H1\n', document('Text\n# Late\n'), document('## H2\n')]) {
    assert.throws(() => checkFrontmatter(text, 'error.md'), /Invalid front matter or H1/);
  }
  for (const name of ['README.md', 'README.pt-BR.md', 'README.es.md']) {
    checkFrontmatter('# No YAML\n', name);
    checkFrontmatter(document('# With YAML\n'), name);
    assert.throws(() => checkFrontmatter('Text\n# Late\n', name), /Invalid front matter or H1/);
    assert.throws(() => checkFrontmatter('---\ndescription: open\n# H1\n', name), /Invalid front matter or H1/);
  }
  assert.throws(() => checkFrontmatter('# No YAML\n', 'docs/README.md'), /Invalid front matter or H1/);
  assert.deepEqual(localLinks('[a](guide.md#secci%C3%B3n) [b](#top) [c](https://example.com/#x)\n\n[d]: other.md\n'),
    [{ file: 'guide.md', anchor: 'sección' }, { file: '', anchor: 'top' }, { file: 'other.md', anchor: '' }]);
});

test('every document outside the hub needs a Portuguese and a Spanish version', t => {
  const { root, file } = fixture(t);
  const translations = {
    'README.md': ['README.pt-BR.md', 'README.es.md'],
    'tests/README.md': ['tests/README.pt-BR.md', 'tests/README.es.md'],
    'CHANGELOG.md': ['docs/pt-BR/CHANGELOG.md', 'docs/es/CHANGELOG.md'],
    'CONTRIBUTING.md': ['docs/pt-BR/CONTRIBUTING.md', 'docs/es/CONTRIBUTING.md'],
    'docs/README.md': ['docs/pt-BR/README.md', 'docs/es/README.md'],
    'docs/product/prd.md': ['docs/pt-BR/product/prd.md', 'docs/es/product/prd.md'],
    '.github/PULL_REQUEST_TEMPLATE.md': ['.github/PULL_REQUEST_TEMPLATE/pt-BR.md', '.github/PULL_REQUEST_TEMPLATE/es.md'],
  };
  const hub = file('.pbai4devs/skills/example/SKILL.md');
  const entry = file('AGENTS.md');
  const files = [hub, entry, ...Object.entries(translations).flatMap(([source, mirrors]) => [source, ...mirrors]).map(path => file(path))];
  checkDocumentationLanguages(root, files);
  const policy = file('docs/maintainers/languages.md');
  const all = [...files, policy, file('docs/pt-BR/maintainers/languages.md'), file('docs/es/maintainers/languages.md')];
  checkDocumentationLanguages(root, all);
  const without = path => all.filter(item => item !== join(root, path));
  for (const [source, mirrors] of Object.entries(translations)) {
    for (const mirror of mirrors) {
      const language = mirror.includes('pt-BR') ? 'pt-BR' : 'es';
      assert.equal(translationPath(source, language), mirror);
      assert.equal(translationSource(mirror), source);
      assert.throws(() => checkDocumentationLanguages(root, without(mirror)), new RegExp(`Missing ${language} documentation for ${source.replaceAll('.', '\\.')}`));
    }
    assert.equal(translationSource(source), null);
  }
  assert.throws(() => checkDocumentationLanguages(root, [...all, file('docs/es/guides/orphan.md')]), /Translation without source: docs\/es\/guides\/orphan\.md -> docs\/guides\/orphan\.md/);
  // docs/<language>/kit/ mirrors the hub: an installed project never has to translate it.
  const mirror = file('docs/pt-BR/kit/skills/example/SKILL.md');
  assert.equal(translationPath('.pbai4devs/skills/example/SKILL.md', 'pt-BR'), 'docs/pt-BR/kit/skills/example/SKILL.md');
  assert.equal(translationSource('docs/pt-BR/kit/skills/example/SKILL.md'), '.pbai4devs/skills/example/SKILL.md');
  checkDocumentationLanguages(root, [...all, mirror]);
  assert.throws(() => checkDocumentationLanguages(root, [...all, file('docs/pt-BR/kit/rules/orphan.md')]), /Translation without source: docs\/pt-BR\/kit\/rules\/orphan\.md -> \.pbai4devs\/rules\/orphan\.md/);
  // A project's own docs/kit/ keeps the usual translation folders.
  const own = ['docs/kit/guide.md', 'docs/pt-BR/kit/guide.md', 'docs/es/kit/guide.md'].map(path => file(path));
  checkDocumentationLanguages(root, [...all, ...own]);
  assert.throws(() => checkDocumentationLanguages(root, [...all, own[0], own[1]]), /Missing es documentation for docs\/kit\/guide\.md/);
});

test("validates inline local links, references and encoded names", t => {
  const { root, file } = resourceFixture(t);
  file('docs/target name.md');
  const guide = file('README.md', document('# Links\n\n[Local](docs/target%20name.md#title)\n[Other][target]\n[Web](https://example.com)\n[Email](mailto:test@example.com)\n[Anchor](#title)\n\n[target]: <docs/target name.md>\n\n```md\n[Example](not-there.md)\n```\n'));
  verify(root);
  file('README.md', document('# Failure\n\n[Local](missing.md)\n'));
  assert.throws(() => verify(root), /Missing link: README.md -> missing.md/);
  writeFileSync(guide, document('# Failure\n\n[Local][ref]\n\n[ref]: missing.md\n'));
  assert.throws(() => verify(root), /Missing link/);
  assert.throws(() => localLinkTargets('[Local](invalid%Q0.md)'), /invalid encoding/);
  // Only the file part is resolved: a stray percent sign in the anchor must not fail the check.
  assert.deepEqual(localLinkTargets('[Meta](docs/target%20name.md#100%) [Top](#50%-off)'), ['docs/target name.md']);
  assert.deepEqual(localLinks('[Meta](guide.md#100%) [Top](#50%-off)'), [{ file: 'guide.md', anchor: '100%' }, { file: '', anchor: '50%-off' }]);
  writeFileSync(guide, document('# Links\n\n[Meta](docs/target%20name.md#100%)\n'));
  verify(root);
});

test("includes mdc and documents registered in the catalogue", t => {
  const { root, file } = resourceFixture(t);
  file('.pbai4devs/mirrors.conf', 'agent|.codex|flat\ndocument|EXTRA.md|AGENTS.md\n');
  file('EXTRA.md');
  file('.codex/rules/example.mdc', document('## Invalid H2\n'));
  assert.throws(() => verify(root), /Invalid front matter or H1: .codex\/rules\/example.mdc/);
  file('.codex/rules/example.mdc');
  assert.ok(collectMarkdown(root).includes(join(root, 'EXTRA.md')));
});

test('a hub installed by an earlier version is read through its own manifest', t => {
  const { root, file } = resourceFixture(t);
  rmSync(join(root, '.pbai4devs/mirrors.conf'));
  file('.pbai4devs/espelhos.conf', 'agente|.codex|plano\ndocumento|EXTRA.md|AGENTS.md\n'); // legacy-name
  file('EXTRA.md');
  assert.deepEqual(registryRoots(root), { agents: ['.codex'], paths: ['.codex', 'EXTRA.md'] });
  assert.ok(verify(root).files.includes(join(root, 'EXTRA.md')));
});

test('requires source guides and keeps helpers out of the mirrors', t => {
  const { root, file } = resourceFixture(t);
  rmSync(join(root, '.pbai4devs/tools/demo/README.md'));
  assert.throws(() => verify(root), /Missing README: .pbai4devs\/tools\/demo/);
  file('.pbai4devs/tools/demo/README.md');
  file('.codex/README.md');
  assert.throws(() => verify(root), /Unexpected guide in .codex/);
  rmSync(join(root, '.codex/README.md'));
  file('.codex/tools/tool.json', '{}');
  assert.throws(() => verify(root), /Unexpected helper in .codex\/tools/);
});

test("Synchronizer and linter call by the current Node, no wrappers shell", t => {
  const { root, file } = resourceFixture(t);
  const calls = [];
  const run = (...args) => { calls.push(args); return { status: 0, stdout: 'Finding: fixture\nLinting: 2 files\nSummary: 0 error(s)\n', stderr: '' }; };
  checkSynchronization(root, run);
  assert.equal(calls[0][0], process.execPath);
  assert.deepEqual(calls[0][1], [join(root, '.pbai4devs/scripts/sync-agents/SCRIPT.mjs'), '--check']);
  assert.match(checkLint(root, [], run)[0], /markdownlint-cli2=missing/);
  file('.pbai4devs/tools/markdownlint-cli2/.local/CURRENT.json', '{}');
  const files = [join(root, 'README.md')];
  assert.deepEqual(checkLint(root, files, run), ['Linting: 2 files', 'Summary: 0 error(s)']);
  assert.equal(calls[1][0], process.execPath);
  assert.deepEqual(calls[1][1], [join(root, '.pbai4devs/scripts/prepare-tools/SCRIPT.mjs'), 'run', 'markdownlint-cli2', ...files]);
  assert.throws(() => checkSynchronization(root, () => ({ status: 1, stderr: 'mirrors differ' })), /mirrors differ/);
  assert.equal(calls[0][2].timeout, 60000);
  const expired = options => ({ status: null, error: Object.assign(new Error('spawnSync node ETIMEDOUT'), { code: 'ETIMEDOUT' }), options });
  let limit;
  assert.throws(() => checkSynchronization(root, (_node, _args, options) => { limit = options.timeout; return expired(options); }, { AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS: '180000' }),
    /exceeded the limit of 180 s\..*AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS/);
  assert.equal(limit, 180000);
  for (const invalid of ['', '0', '-1', '1.5', 'abc']) {
    checkSynchronization(root, (_node, _args, options) => { limit = options.timeout; return { status: 0 }; }, { AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS: invalid });
    assert.equal(limit, 60000, invalid);
  }
  assert.throws(() => checkLint(root, files, () => ({ status: 1, stdout: 'Finding: fixture\nREADME.md: MD041' })), /README.md: MD041/);
});


function git(root, args, input) {
  const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', input });
  if (result.error) throw result.error;
  return result;
}
function ignoredPaths(root, paths) {
  const result = git(root, ['check-ignore', '--no-index', '--stdin', '-z'], paths.join('\0') + '\0');
  assert.ok([0, 1].includes(result.status), result.stderr);
  return result.stdout.split('\0').filter(Boolean);
}
function ignoreFixture(t) {
  const context = fixture(t, 'local-source-ignore-');
  assert.equal(git(context.root, ['init', '-q']).status, 0);
  for (const name of ['local.ignore', 'shared.ignore', 'agents.ignore']) context.file('.pbai4devs/templates/gitignore/' + name, readFileSync(join(projectRoot, '.pbai4devs/templates/gitignore/' + name), 'utf8'));
  context.file('.pbai4devs/.gitignore', mergeGitignore('', readFileSync(join(projectRoot, '.pbai4devs/templates/gitignore/shared.ignore'), 'utf8')).text);
  for (const root of ['.github', '.vscode']) context.file(root + '/.gitignore', mergeGitignore('', readFileSync(join(projectRoot, '.pbai4devs/templates/gitignore/agents.ignore'), 'utf8')).text);
  return context;
}

test("sources and customers remain visible, preserving Git and alerting about private files", t => {
  const { root, file } = ignoreFixture(t);
  const outputs = ['.github/skills/generated/SKILL.md', '.vscode/.gitignore', '.github/.gitignore'];
  const sources = ['src/new.mjs', 'bin/new.mjs', 'tests/new.test.mjs', 'scripts/release/new.mjs'];
  const clients = ['.github/workflows/own.yml', '.github/ISSUE_TEMPLATE/bug.yml', '.github/skills/human/SKILL.md', '.vscode/settings.json'];
  const generated = [...outputs, '.pbai4devs/catalog.json', '.pbai4devs/skills.json', '.pbai4devs/mirrors.conf', '.pbai4devs/state/agentdevkit.json'];
  for (const path of [...sources, ...clients, ...generated.filter(path => !path.endsWith('/.gitignore'))]) file(path, 'fixture\n');
  file('.github/auth.json', 'local credential\n');
  file('.vscode/logs/session.log', 'local artifact\n');
  file('.cursor/.LoCaL/private.json', 'visible credential\n');
  file('.gitignore', '# human rules\r\n/human-file\r\n');
  assert.equal(git(root, ['add', '--', clients[0], sources[0]]).status, 0);
  const preserved = ['.gitignore', '.pbai4devs/.gitignore', '.github/.gitignore', '.vscode/.gitignore', '.git/config', '.git/info/exclude', '.git/index'];
  const snapshot = () => new Map(preserved.map(path => [path, readFileSync(join(root, path))]));
  const before = snapshot();
  const plan = planLocalIgnore(root, { outputs });
  const result = applyLocalIgnore(plan);
  assert.equal(result.changed, 0);
  assert.deepEqual(snapshot(), before);
  assert.deepEqual(ignoredPaths(root, sources), []);
  assert.deepEqual(ignoredPaths(root, clients), []);
  assert.deepEqual(new Set(ignoredPaths(root, generated)), new Set(generated.filter(path => !outputs.includes(path))));
  for (const path of outputs) assert.ok(result.pending.some(item => item.code === 'output-visible' && item.path === path), path);
  assert.ok(result.pending.some(item => item.code === 'private-file-visible' && item.path === '.cursor/.LoCaL/private.json'));
  assert.equal(checkLocalIgnore(plan).ok, false);
  for (const path of clients) assert.equal(readFileSync(join(root, path), 'utf8'), 'fixture\n', path);

  const exceptions = '# human exceptions\r\n!/.github/\r\n!/.vscode/\r\n';
  file('.gitignore', exceptions);
  const withExceptions = snapshot();
  const optedPlan = planLocalIgnore(root, { outputs });
  assert.ok(optedPlan.optedRoots.includes('.github'));
  assert.ok(optedPlan.optedRoots.includes('.vscode'));
  const opted = applyLocalIgnore(optedPlan);
  assert.equal(opted.changed, 0);
  assert.deepEqual(snapshot(), withExceptions);
  assert.deepEqual(ignoredPaths(root, clients), []);
  const privateFiles = ['.github/auth.json', '.vscode/logs/session.log'];
  assert.deepEqual(new Set(ignoredPaths(root, privateFiles)), new Set(privateFiles));
  assert.ok(opted.pending.some(item => item.code === 'private-file-visible' && item.path === '.cursor/.LoCaL/private.json'));
  assert.equal(git(root, ['add', '--all']).status, 0);
  const tracked = git(root, ['ls-files', '-z']).stdout.split('\0');
  for (const path of [...sources, ...clients, ...outputs, '.cursor/.LoCaL/private.json']) assert.ok(tracked.includes(path), path);
  for (const path of [...generated.filter(path => !outputs.includes(path)), ...privateFiles]) assert.equal(tracked.includes(path), false, path);
});

test("Local ignores cover results in any box without locking fixtures", t => {
  const { root } = ignoreFixture(t);
  const ignored = ['.pbai4devs/.PLAYWRIGHT-MCP/session.json', '.pbai4devs/tests/TestResults/report.xml', '.github/skills/demo/.env', '.github/skills/demo/NoDe_MoDuLeS/dep.js', '.vscode/logs/session.log'];
  assert.deepEqual(new Set(ignoredPaths(root, ignored)), new Set(ignored));
  assert.deepEqual(ignoredPaths(root, ['.pbai4devs/tests/fixtures/cache/input.json', '.github/skills/demo/.env.development.example', '.vscode/new-config.json']), []);
});

test("source-only validation does not require catalog, manifest or generated adapters", t => {
  const { root, file } = resourceFixture(t);
  rmSync(join(root, '.pbai4devs/mirrors.conf'));
  file('.pbai4devs/README.md', document('# Source\n\n[Index](catalog.json)\n'));
  const before = readdirSync(root, { recursive: true }).sort();
  const result = verifyResources({ root, sourceOnly: true, synchronize() { throw new Error('Do not synchronize sources'); }, lint: () => ['lint=fixture'] });
  assert.ok(result.files.includes(join(root, '.pbai4devs/README.md')));
  assert.deepEqual(readdirSync(root, { recursive: true }).sort(), before);
  file('.pbai4devs/README.md', document('# Source\n\n[Error](not-a-generated-file.json)\n'));
  assert.throws(() => verifyResources({ root, sourceOnly: true, lint: () => [] }), /Missing link/);
});
