#!/usr/bin/env node
// Opt-in integration runner. It never runs the cloned applications.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { gitPathsOverlap } from '../.pbai4devs/scripts/lib/git-environment.mjs';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findNpmCli, npmPackEntries } from '../.pbai4devs/scripts/lib/npm.mjs';
import { createExampleOutput } from '../.pbai4devs/scripts/test-maturity/SCRIPT.mjs';
import { inspectProjectRecovery } from '../.pbai4devs/scripts/lib/project-recovery.mjs';
import { verifyRecoveryBackup } from '../.pbai4devs/scripts/lib/recovery-backup.mjs';
import { assertPrivateRecoveryPaths } from '../.pbai4devs/scripts/lib/recovery-privacy.mjs';

const repositoryRoot = realpathSync.native(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const hash = content => createHash('sha256').update(content).digest('hex');
const portable = path => path.split(sep).join('/');
const statePath = '.pbai4devs/state/agentdevkit.json';
const recoveryPath = '.pbai4devs/.local/agentdevkit/recovery';
const registry = 'https://registry.npmjs.org';
const put = (path, text) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); };
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const info = path => { try { return lstatSync(path); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } };
const expectedProjectIssues = (projectId, disjointDirectoryNegations) => projectId === 'ef6' ? [
  ...['.agents', '.agent', '.claude', '.codex', '.cursor', '.github', '.vscode', '.opencode', '.gemini', '.zcode', '.kimi-code', '.kimi', '.minimax', '.mimocode', '.dsh']
    .map(root => ({ code: 'private-file-visible', path: `${root}/.Cache/.agentdevkit-ignore-probe` })),
  ...(disjointDirectoryNegations ? [] : [{ code: 'ignore-ambiguous', path: '.gitignore: !**/[Pp]ackages/build/' }]),
  { code: 'ignore-ambiguous', path: '.gitignore: !*.[Cc]ache/' },
] : [];

function parse(args) {
  const options = { version: json(join(repositoryRoot, 'package.json')).version, versionExplicit: false };
  for (let index = 0; index < args.length; index++) {
    const option = args[index];
    if (['--help', '-h'].includes(option)) options.help = true;
    else if (['--project', '--output', '--version', '--tarball'].includes(option) && args[index + 1] && !args[index + 1].startsWith('--')) {
      options[option.slice(2)] = args[++index];
      if (option === '--version') options.versionExplicit = true;
    }
    else throw new Error(`Invalid option: ${option}. Use --help.`);
  }
  if (!/^\d+\.\d+\.\d+$/.test(options.version)) throw new Error('--version requires a stable x.y.z version.');
  return options;
}

function projects(options) {
  const value = json(join(repositoryRoot, 'tests/fixtures/oss-projects.json'));
  assert.ok(Array.isArray(value.projects) && value.projects.length, 'The fixture has no projects.');
  const ids = new Set();
  const entries = value.projects.map(project => {
    assert.match(project.id || '', /^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid project ID.');
    assert.ok(!ids.has(project.id), `Duplicate ID: ${project.id}`); ids.add(project.id);
    assert.match(project.repository || '', /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/, 'Use a public GitHub HTTPS repository.');
    assert.match(project.commit || '', /^[a-f0-9]{40}$/i, 'A full commit is required.');
    assert.ok(typeof project.profile === 'string' && project.profile.length, 'A profile is required.');
    const clients = Array.isArray(project.clients) ? project.clients : String(project.clients || '').split(',');
    assert.ok(clients.length && clients.every(client => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(client)), 'Invalid clients.');
    assert.ok(project.dirty === undefined || typeof project.dirty === 'boolean', 'dirty must be a boolean.');
    assert.ok(project.dirtyFile === undefined || ['README.md', '.gitignore'].includes(project.dirtyFile), 'dirtyFile must be README.md or .gitignore.');
    return { ...project, clients };
  });
  const selected = options.project ? entries.filter(project => project.id === options.project) : entries;
  assert.ok(selected.length, `Unknown project: ${options.project}`);
  return selected;
}

// Filesystems may fold Unicode or unusual names differently from JavaScript.
// Treat ambiguous components as potential aliases instead of risking a staged
// file that is absent from the worktree.
export function mayAliasPath(left, right, { root, platform = process.platform } = {}) {
  const a = left.split('/'), b = right.split('/');
  for (let index = 0; index < Math.min(a.length, b.length); index++) {
    if (a[index].normalize('NFD').toLowerCase() === b[index].normalize('NFD').toLowerCase()) continue;
    const ordinary = part => /^[a-z0-9_.-]+$/i.test(part) && !part.endsWith('.');
    // On Windows even an ordinary ASCII name may be an arbitrary 8.3 alias.
    // A missing output ancestor is distinct only when the indexed entry exists
    // and the shared parent is verified. Check each destination prefix so the
    // existing helper can establish that fact for an intermediate component.
    if (ordinary(a[index]) && ordinary(b[index])) {
      if (platform !== 'win32') return false;
      for (let length = 1; length <= b.length; length++) {
        if (!gitPathsOverlap(left, b.slice(0, length).join('/'), { root, platform, allowMissingTarget: true })) return false;
      }
      return true;
    }
  }
  return true;
}

function outputDirectory(requested, { root = repositoryRoot, environment = process.env } = {}) {
  root = realpathSync.native(root);
  const path = resolve(root, requested || `tmp/oss-compatibility/${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`);
  const rel = portable(relative(root, path));
  assert.ok(rel.startsWith('tmp/') && rel !== 'tmp/' && !isAbsolute(rel), '--output must be inside tmp/ of the repository.');
  let current = root;
  for (const part of rel.split('/')) {
    current = join(current, part);
    const item = info(current);
    assert.ok(!item || item.isDirectory() && !item.isSymbolicLink(), 'The output must not pass through files or links.');
  }
  assert.ok(!existsSync(path), 'The output folder already exists; use a new run.');
  assert.ok(!Object.entries(environment).some(([key, value]) => /^(?:GIT_DIR|GIT_WORK_TREE|GIT_COMMON_DIR|GIT_INDEX_FILE|GIT_CEILING_DIRECTORIES|GIT_DISCOVERY_ACROSS_FILESYSTEM|GIT_OBJECT_DIRECTORY|GIT_ALTERNATE_OBJECT_DIRECTORIES|GIT_NAMESPACE)$/i.test(key) && value), 'The local output does not allow a redirected Git repository or index.');
  const env = { ...environment };
  for (const key of Object.keys(env)) if (/^GIT_OPTIONAL_LOCKS$/i.test(key)) delete env[key];
  env.GIT_OPTIONAL_LOCKS = '0';
  const git = (args, options = {}) => {
    const result = spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', root, ...args], {
      env, timeout: 30000, maxBuffer: 64 * 1024 * 1024, windowsHide: true, shell: false, ...options,
    });
    assert.ok(!result.error && !result.signal, 'Could not check Git for the output.');
    return result;
  };
  const top = git(['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  assert.equal(top.status, 0, 'Run from a Git checkout of AgentDevKit.');
  let topName = top.stdout.endsWith('\n') ? top.stdout.slice(0, -1) : top.stdout;
  if (process.platform === 'win32' && topName.endsWith('\r')) topName = topName.slice(0, -1);
  assert.equal(realpathSync.native(topName), root, 'The Git repository found does not belong to AgentDevKit.');
  const target = `${rel}/`;
  const ignored = git(['check-ignore', '--no-index', '--verbose', '-z', '--stdin'], { input: `${target}\0`, encoding: 'utf8' });
  assert.equal(ignored.status, 0, 'Git must ignore the output before cloning.');
  const match = ignored.stdout.split('\0');
  assert.ok(match.length === 5 && match[4] === '' && match[0] && /^[1-9]\d*$/.test(match[1]) && match[2] && !match[2].startsWith('!') && match[3] === target, 'Invalid Git response while checking ignore.');
  const indexed = git(['ls-files', '--cached', '-z']);
  assert.equal(indexed.status, 0, 'Could not check the Git index.');
  let names;
  try { names = new TextDecoder('utf-8', { fatal: true }).decode(indexed.stdout); }
  catch { throw new Error('The Git index has paths that cannot be checked.'); }
  assert.ok(!names || names.endsWith('\0'), 'Invalid Git response while checking the index.');
  assert.ok(!names.split('\0').filter(Boolean).some(name => mayAliasPath(name, rel, { root })), 'The output conflicts with a staged file or an ambiguous path in the Git index.');
  return path;
}

function prepareOutput(path, root = repositoryRoot) {
  return createExampleOutput({ sourceRoot: root, outputRoot: path });
}

function environment(output) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_|^npm_config_|^git_|^node_options$|^node_test_context$|(?:^|_)(?:token|secret|password)(?:_|$)/i.test(key)));
  const work = join(output, 'npm-work'); mkdirSync(work, { recursive: true });
  put(join(work, 'package.json'), '{"name":"agentdevkit-oss-probe","private":true}\n');
  put(join(output, 'npmrc'), `@pathbit:registry=${registry}\n`);
  put(join(output, 'empty-config'), '');
  mkdirSync(join(output, 'empty-hooks'));
  mkdirSync(join(output, 'xdg-config'));
  const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') || 'PATH';
  env[pathKey] = `${dirname(process.execPath)}${delimiter}${env[pathKey] || ''}`;
  return { ...env, npm_config_registry: registry, npm_config_userconfig: join(output, 'npmrc'),
    npm_config_globalconfig: join(output, 'empty-config'), npm_config_cache: join(output, 'npm-cache'),
    npm_config_ignore_scripts: 'true', npm_config_offline: 'false', npm_config_audit: 'false', npm_config_fund: 'false',
    XDG_CONFIG_HOME: join(output, 'xdg-config'), GIT_CONFIG_GLOBAL: join(output, 'empty-config'), GIT_CONFIG_SYSTEM: join(output, 'empty-config'), GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: 'https', GIT_OPTIONAL_LOCKS: '0' };
}

function recorder(output, env, { timeout = 240000 } = {}) {
  const commands = [];
  // overrides: variables for this command only; the shared environment stays as restrictive as before.
  const run = (name, command, args, cwd, expected = 0, overrides = {}) => {
    assert.ok(command !== 'git' || !args.includes('push'), 'The runner does not allow git push.');
    const number = String(commands.length + 1).padStart(3, '0'), prefix = join(output, 'logs', `${number}-${name}`);
    const result = spawnSync(command, args, { cwd, env: { ...env, ...overrides }, encoding: 'utf8', shell: false, windowsHide: true,
      timeout: command === 'git' ? 180000 : timeout, maxBuffer: 64 * 1024 * 1024 });
    put(`${prefix}.stdout.log`, result.stdout || ''); put(`${prefix}.stderr.log`, result.stderr || '');
    commands.push({ name, command, args, cwd, status: result.status, error: result.error?.code || null,
      stdout: portable(relative(output, `${prefix}.stdout.log`)), stderr: portable(relative(output, `${prefix}.stderr.log`)) });
    put(join(output, 'commands.json'), JSON.stringify(commands, null, 2) + '\n');
    assert.ifError(result.error);
    if (expected !== null) assert.equal(result.status, expected, `${name}: expected ${expected}, got ${result.status}; see ${prefix}.stderr.log`);
    return result.stdout;
  };
  return { run, commands };
}

function packCheckout(output, env, npm, version) {
  const destination = join(output, 'local-package');
  mkdirSync(destination);
  const { run } = recorder(destination, env);
  const [archive] = npmPackEntries(run('npm-pack', process.execPath,
    [npm, 'pack', '--offline', '--ignore-scripts', '--json', '--pack-destination', destination], repositoryRoot));
  const name = 'pathbit-agentdevkit-' + version + '.tgz';
  assert.equal(archive?.name, '@pathbit/agentdevkit', 'npm packed a different project.');
  assert.equal(archive.version, version, 'The local package differs from the checkout version.');
  assert.equal(archive.filename, name, 'npm created an unexpected file.');
  return join(destination, name);
}

function validateLocalPackage(path, version, output, env, npm) {
  const item = info(path);
  assert.ok(path.endsWith('.tgz') && item?.isFile() && !item.isSymbolicLink(), '--tarball requires a regular .tgz file.');
  const bytes = readFileSync(path);
  const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
  const { run } = recorder(join(output, 'package-validation'), env);
  const [archive] = npmPackEntries(run('npm-pack-dry-run', process.execPath,
    [npm, 'pack', path, '--dry-run', '--offline', '--ignore-scripts', '--json'], join(output, 'npm-work')));
  assert.equal(archive?.name, '@pathbit/agentdevkit', 'The tarball must belong to AgentDevKit.');
  assert.equal(archive.version, version, 'The tarball version differs from the expected version.');
  assert.equal(archive.integrity, integrity, 'The tarball changed while the manifest was validated.');
  return { kind: 'local-tarball', path, sha256: hash(bytes), expectedVersion: version };
}

function parseCliResult(text, status, { name, expected, version }) {
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error(`${name}: CLI output is not valid JSON.`); }
  const conflicts = Array.isArray(value.conflicts) ? value.conflicts : [];
  const details = conflicts.length ? `; conflicts: ${conflicts.join(', ')}` : '';
  assert.equal(status, expected, `${name}: expected ${expected}, got ${status}${details}.`);
  assert.equal(value.version, version, 'The version that ran differs from the requested package.');
  assert.equal(value.ok, expected === 0, `${name}: unexpected JSON status.`);
  return value;
}

function fileSnapshot(root, path) {
  assert.ok(!isAbsolute(path) && !path.split('/').includes('..'), 'Path outside the clone.');
  let parent = root;
  for (const part of path.split('/').slice(0, -1)) {
    parent = join(parent, part);
    const ancestor = info(parent);
    assert.ok(!ancestor?.isSymbolicLink(), `Symbolic link in an ancestor directory: ${path}`);
    if (!ancestor) return { kind: 'missing' };
    assert.ok(ancestor.isDirectory(), `Ancestor is not a directory: ${path}`);
  }
  const item = info(join(root, path));
  if (!item) return { kind: 'missing' };
  const mode = item.mode & 0o777;
  if (item.isSymbolicLink()) {
    const target = readlinkSync(join(root, path)); return { kind: 'symlink', mode, target, sha256: hash(target) };
  }
  if (item.isDirectory()) return { kind: 'directory', mode };
  assert.ok(item.isFile(), `Not a regular file: ${path}`);
  return { kind: 'file', mode, sha256: hash(readFileSync(join(root, path))) };
}

function stateJson(root, path, required = true) {
  const snapshot = fileSnapshot(root, path);
  assert.ok(snapshot.kind === 'file' || !required && snapshot.kind === 'missing', `State is not a regular file: ${path}`);
  return snapshot.kind === 'missing' ? null : json(join(root, path));
}

function writeClone(root, path, content) {
  assert.ok(!isAbsolute(path) && !path.split('/').includes('..'), 'Write outside the clone.');
  let current = root;
  for (const part of path.split('/')) {
    current = join(current, part);
    assert.ok(!info(current)?.isSymbolicLink(), `Write through a link refused: ${path}`);
  }
  put(join(root, path), content);
}

function workspace(root) {
  const files = [];
  function visit(path = '') {
    for (const name of readdirSync(join(root, path)).sort()) {
      if (!path && name === '.git') continue;
      const child = path ? `${path}/${name}` : name;
      const item = fileSnapshot(root, child);
      files.push([child, item]);
      if (item.kind === 'directory') visit(child);
    }
  }
  visit(); return Object.fromEntries(files);
}

// Check path components before reading or invoking Git. This detects existing
// links but does not provide atomic protection against concurrent replacement.
function validateGitSnapshotPaths(root) {
  for (const [path, kind, required] of [['.git', 'directory', true], ['.git/info', 'directory', false],
    ['.git/index', 'file', false], ['.git/config', 'file', true], ['.git/info/exclude', 'file', false]]) {
    const item = info(join(root, path));
    assert.ok(item ? !item.isSymbolicLink() && (kind === 'directory' ? item.isDirectory() : item.isFile()) : !required,
      `Invalid Git path or symbolic link: ${path}`);
  }
}

function checkHumanExcludeBytes(root, original) {
  validateGitSnapshotPaths(root);
  const path = join(root, '.git/info/exclude'), item = info(path);
  assert.ok(item?.isFile() && !item.isSymbolicLink(), 'The human local excludes were removed or replaced.');
  assert.ok(readFileSync(path).equals(original), 'The human local excludes were changed.');
}

export function classifyIgnoreStatus(path, status) {
  assert.ok(status === 0 || status === 1, `Could not query ignore for ${path}: git=${status}.`);
  return { path, ignored: status === 0, status };
}

export function checkExcludeOrigin(text) {
  assert.match(text, /^\.git\/info\/exclude:[1-9]\d*:\/oss-human-private\/\toss-human-private\/probe\r?\n$/, 'The human exclude rule was not the effective rule.');
}

function sortedIssues(issues) {
  if (!Array.isArray(issues)) return issues;
  return issues.toSorted((left, right) => String(left?.code).localeCompare(String(right?.code), 'en')
    || String(left?.path).localeCompare(String(right?.path), 'en'));
}

export function checkDoctorIssues(value, privatePath, ignored, extraIssues = []) {
  const expected = [...(ignored ? [] : [{ code: 'private-file-visible', path: privatePath }]), ...extraIssues];
  assert.deepEqual(sortedIssues(value.issues), sortedIssues(expected), 'The diagnosis has missing or unexpected issues.');
}

export function checkSyncIssues(value, privatePath, ignored, extraIssues = []) {
  assert.ok(Array.isArray(value.localIgnore?.pending), 'The sync diagnosis is missing.');
  const blocking = value.localIgnore.pending.filter(item => !['artifact-unprotected', 'artifact-coverage-unverified', 'output-visible'].includes(item.code));
  const expected = [...(ignored ? [] : [{ code: 'private-file-visible', path: privatePath }]), ...extraIssues];
  assert.deepEqual(sortedIssues(blocking), sortedIssues(expected), 'Sync reported missing or unexpected issues.');
  assert.deepEqual(value.conflicts, [], 'Sync reported conflicts.');
  assert.deepEqual(value.localIgnore.trackedOutputs, [], 'Sync found tracked artifacts.');
}

export function checkStandaloneSync(text, value) {
  assert.ok(Array.isArray(value?.localIgnore?.pending), 'The JSON diagnosis is required to validate the text summary.');
  const pending = value.localIgnore.pending;
  const blocking = pending.filter(item => !['artifact-unprotected', 'artifact-coverage-unverified', 'output-visible'].includes(item.code));
  const summary = `0 outdated; 0 stale; 0 conflicts; 0 missing native sources; 0 old documents; 0 derived indexes; 0 gitignores; ${blocking.length} local excludes.`;
  assert.equal(text.split(/\r?\n/)[0], summary, 'The standalone sync summary shows unexpected changes or issues.');
  const displayed = [...blocking, ...pending.filter(item => !blocking.includes(item))].slice(0, 12);
  const expectedLines = displayed.map(item => `${blocking.includes(item) ? 'Pending' : 'Warning'}: ${item.code}: ${item.path}`);
  const actualLines = text.split(/\r?\n/).filter(line => /^(?:Pending|Warning): /.test(line));
  assert.deepEqual(actualLines, expectedLines, 'Unexpected pending preview in the standalone sync.');
  const truncations = text.split(/\r?\n/).filter(line => /^\+\d+; use agentdevkit sync --check --json for details\.$/.test(line));
  const expectedTruncations = pending.length > 12 ? [`+${pending.length - 12}; use agentdevkit sync --check --json for details.`] : [];
  assert.deepEqual(truncations, expectedTruncations, 'The count of omitted pending items differs from the full JSON.');
}

function gitSnapshot(root, git) {
  validateGitSnapshotPaths(root);
  const indexPath = join(root, '.git/index');
  const indexHash = () => {
    const item = info(indexPath);
    assert.ok(!item || item.isFile() && !item.isSymbolicLink(), 'The Git index must be a regular file.');
    return item ? hash(readFileSync(indexPath)) : null;
  };
  const indexSha256 = indexHash();
  const snapshot = { head: git('rev-parse', 'HEAD').trim(), index: git('ls-files', '--stage', '-z'),
    stagedDiff: git('diff', '--cached', '--binary', '--no-ext-diff', '--no-color'),
    remotes: git('config', '--get-regexp', '^remote\\..*\\.(url|pushurl)$'),
    configSha256: hash(readFileSync(join(root, '.git/config'))),
    exclude: info(join(root, '.git/info/exclude')) ? hash(readFileSync(join(root, '.git/info/exclude'))) : null,
    indexMode: info(indexPath) ? info(indexPath).mode & 0o777 : null,
    configMode: info(join(root, '.git/config')).mode & 0o777,
    excludeMode: info(join(root, '.git/info/exclude')) ? info(join(root, '.git/info/exclude')).mode & 0o777 : null };
  assert.equal(indexHash(), indexSha256, 'A Git query changed the index bytes.');
  return { ...snapshot, indexSha256 };
}

function originalSnapshot(root, paths) {
  return Object.fromEntries(paths.map(path => [path, fileSnapshot(root, path)]));
}

function linkedDirectoryRoots(root, snapshot) {
  const roots = new Set();
  for (const [path, item] of Object.entries(snapshot)) if (item.kind === 'symlink') {
    const destination = portable(relative(root, resolve(dirname(join(root, path)), item.target)));
    // A link to the project root is preserved, but its entire target tree is
    // not audited here: state/backups may be created outside the CLI plan.
    if (!destination || destination === '..' || destination.startsWith('../') || isAbsolute(destination)
        || snapshot[destination]?.kind !== 'directory') continue;
    roots.add(destination);
  }
  return [...roots];
}

function linkedDirectoryPaths(root, snapshot) {
  const paths = new Set();
  for (const destination of linkedDirectoryRoots(root, snapshot)) for (const candidate of Object.keys(snapshot))
    if (candidate === destination || candidate.startsWith(`${destination}/`)) paths.add(candidate);
  return [...paths];
}

// Only destinations actually considered by the installer must be reported in
// preserved. All pre-existing links must still remain untouched and unowned.
function checkPreservedLinks({ root, before, treeBefore = before, after, state, derived = {}, outcome, requiredReports = [] }) {
  assert.ok(Array.isArray(outcome?.plan) && Array.isArray(outcome?.preserved), 'The plan or the preserved list is missing.');
  const pathWithin = (candidate, base) => {
    const path = candidate.toLowerCase(), prefix = base.toLowerCase();
    return path === prefix || path.startsWith(`${prefix}/`);
  };
  for (const [path, original] of Object.entries(before)) {
    if (original.kind !== 'symlink') continue;
    assert.deepEqual(after[path], original, `Original link changed: ${path}`);
    for (const [name, paths] of [['files', state.files], ['blocks', state.blocks], ...['entries', 'outputs', 'blocks', 'files', 'catalogs', 'removedFiles'].map(key => [`derived.${key}`, derived[key]])]) {
      assert.ok(!Object.keys(paths || {}).some(owned => pathWithin(owned, path)), `The kit adopted a human link in ${name}: ${path}`);
    }
    assert.ok(!(derived.removedBlocks || []).some(owned => pathWithin(owned, path)), `A human link appears in the removal state: ${path}`);
    assert.ok(!outcome.plan.some(item => typeof item.path === 'string' && (pathWithin(item.path, path) || pathWithin(path, item.path))), `The plan changes a human link: ${path}`);
    if (requiredReports.includes(path)) assert.ok(outcome.preserved.some(item => item.path === path && item.reason === 'symbolic-link'), `The colliding link was not reported: ${path}`);
  }
  if (!root) return;
  const roots = linkedDirectoryRoots(root, before);
  const plannedCreates = new Set(outcome.plan.filter(item => item.action === 'create' && typeof item.path === 'string').map(item => item.path));
  const plannedUpdates = new Set(outcome.plan.filter(item => item.action === 'update' && typeof item.path === 'string').map(item => item.path));
  const provesHumanBlock = (path, original, current) => {
    const expected = state.blocks?.[path] || derived.blocks?.[path];
    if (!expected || current.kind !== 'file' || current.mode !== original.mode || !root) return false;
    if (JSON.stringify(fileSnapshot(root, path)) !== JSON.stringify(current)) return false;
    const content = readFileSync(join(root, path)), first = Buffer.from('<!-- BEGIN AGENTDEVKIT -->'), last = Buffer.from('<!-- END AGENTDEVKIT -->');
    const start = content.indexOf(first), end = content.indexOf(last, start + first.length);
    if (start < 0 || end < 0 || content.indexOf(first, start + first.length) >= 0 || content.indexOf(last, end + last.length) >= 0
        || !/^(?:\r\n|\n|\r)?$/.test(content.subarray(end + last.length).toString()) || hash(content.subarray(start, end + last.length)) !== expected) return false;
    const prefix = content.subarray(0, start);
    if (hash(prefix) === original.sha256) return true;
    for (let removed = 1; removed <= Math.min(4, prefix.length); removed++)
      if (/^[\r\n]+$/.test(prefix.subarray(prefix.length - removed).toString()) && hash(prefix.subarray(0, prefix.length - removed)) === original.sha256) return true;
    return false;
  };
  for (const [path, item] of Object.entries(after)) {
    if (!roots.some(destination => pathWithin(path, destination))) continue;
    const previous = treeBefore[path];
    if (previous) {
      if (previous.kind === 'directory' || previous.kind === 'symlink') assert.deepEqual(item, previous, `Target directory or link changed: ${path}`);
      else if (JSON.stringify(item) !== JSON.stringify(previous)) {
        const ownedHashes = [state.files?.[path], derived.entries?.[path], derived.outputs?.[path], derived.files?.[path], derived.catalogs?.[path]];
        const generatedUpdate = !before[path] && item.kind === 'file' && item.mode === previous.mode && ownedHashes.includes(item.sha256);
        const humanUpdate = before[path]?.kind === 'file' && provesHumanBlock(path, before[path], item);
        assert.ok(plannedUpdates.has(path) && (generatedUpdate || humanUpdate), `Target file changed without a proven update: ${path}`);
      }
      continue;
    }
    const plannedFile = item.kind === 'file' && plannedCreates.has(path);
    const plannedDirectory = item.kind === 'directory' && [...plannedCreates].some(file => file.startsWith(`${path}/`) && after[file]?.kind === 'file' && !treeBefore[file]);
    assert.ok(plannedFile || plannedDirectory, `Unexpected entry in a link target: ${path}`);
  }
  for (const [path, item] of Object.entries(treeBefore)) if (roots.some(destination => pathWithin(path, destination))) {
    assert.ok(after[path], `Entry removed from a link target: ${path}`);
    if (item.kind !== 'file') assert.deepEqual(after[path], item, `Target directory or link changed: ${path}`);
  }
}

function checkNativeOwnership(state, derived, paths) {
  for (const path of paths) for (const [name, entries] of [['files', state.files], ...['entries', 'outputs', 'files', 'catalogs'].map(key => [`derived.${key}`, derived[key]])]) {
    assert.ok(!Object.hasOwn(entries || {}, path), `A human file was recorded as fully owned in ${name}: ${path}`);
  }
}

// Only recognized instruction entrypoints or native resource paths may receive
// managed Markdown blocks. A forged state entry must never allow editing code.
function permitsManagedAppend(path) {
  const parts = path.split('/');
  if (parts.length === 1) return ['agents.md', 'claude.md', 'gemini.md'].includes(parts[0].toLowerCase());
  const roots = new Set(['.agents', '.agent', '.claude', '.codex', '.cursor', '.github', '.opencode', '.gemini', '.zcode', '.kimi-code', '.kimi', '.minimax', '.mimocode', '.dsh']);
  const resources = new Set(['skills', 'agents', 'commands', 'rules', 'instructions', 'prompts']);
  return parts.length >= 3 && roots.has(parts[0]) && resources.has(parts[1]) && /\.(?:md|mdc)$/i.test(parts.at(-1));
}

function checkOriginals(root, baseline, git) {
  const state = stateJson(root, statePath, false);
  for (const [path, original] of Object.entries(baseline.files)) {
    const current = fileSnapshot(root, path);
    if (JSON.stringify(current) === JSON.stringify(original)) continue;
    assert.notEqual(path, '.gitignore', 'The root .gitignore belongs to the project and must not change.');
    assert.ok(permitsManagedAppend(path), `The original file does not accept a managed block: ${path}`);
    assert.equal(original.kind, 'file', `The original file type changed: ${path}`);
    assert.equal(current.kind, 'file', `The original file type changed: ${path}`);
    assert.equal(current.mode, original.mode, `The original file permission changed: ${path}`);
    const content = readFileSync(join(root, path));
    // Existing Markdown receives an appended, kit-owned block. Verify every
    // original byte by its pre-install hash, including original line endings.
    const marker = Buffer.from('<!-- BEGIN AGENTDEVKIT -->');
    const position = content.indexOf(marker);
    assert.ok(position >= 0 && content.indexOf(marker, position + marker.length) < 0, `Original file changed: ${path}`);
    const blockEnd = Buffer.from('<!-- END AGENTDEVKIT -->');
    const end = content.indexOf(blockEnd, position + marker.length);
    const suffix = end < 0 ? '' : content.subarray(end + blockEnd.length).toString();
    assert.ok(end >= 0 && /^(?:\r\n|\n|\r)?$/.test(suffix), `Invalid added block: ${path}`);
    assert.equal(state?.blocks?.[path], hash(content.subarray(position, end + blockEnd.length)), `The block does not belong to the kit: ${path}`);
    const prefix = content.subarray(0, position);
    let preserved = hash(prefix) === original.sha256;
    for (let removed = 1; !preserved && removed <= Math.min(4, prefix.length); removed++) {
      if (!/^[\r\n]+$/.test(prefix.subarray(prefix.length - removed).toString())) break;
      preserved = hash(prefix.subarray(0, prefix.length - removed)) === original.sha256;
    }
    assert.ok(preserved, `Original content changed: ${path}`);
  }
  const now = gitSnapshot(root, git);
  for (const field of ['head', 'index', 'indexSha256', 'stagedDiff', 'remotes', 'configSha256']) assert.equal(now[field], baseline.git[field], `Git ${field} changed.`);
  if (baseline.excludeOriginal !== undefined) {
    checkHumanExcludeBytes(root, Buffer.from(baseline.excludeOriginal, 'base64'));
  }
  for (const field of ['exclude', 'indexMode', 'configMode', 'excludeMode']) {
    if (Object.hasOwn(baseline.git, field)) assert.equal(now[field], baseline.git[field], `Git ${field} changed.`);
  }
}

function parentPaths(path) {
  const parts = path.split('/');
  return parts.slice(1).map((_, index) => parts.slice(0, index + 1).join('/'));
}

function managedEditRecoveryPaths(root, before, after, previous, added) {
  const current = inspectProjectRecovery(root);
  assert.equal(previous?.status, 'ready', 'The previous recovery is not ready.');
  assert.equal(current.status, 'ready', 'The update recovery is not ready.');
  if (!previous.store && !current.store) return [];
  assert.equal(current.store, join(root, recoveryPath), 'Update used recovery storage outside the clone.');
  if (previous.store) assert.equal(current.store, previous.store, 'The recovery storage moved.');
  assert.equal(current.generation, previous.generation + 1, 'Update must record a single recovery generation.');
  assert.equal(current.terminal, 'done', 'The update generation must end in done.');
  assert.equal(current.resolvedCount, previous.resolvedCount ?? 0, 'Update must not resolve earlier generations.');

  const journal = `${recoveryPath}/journal`, records = `${journal}/records`, staging = `${journal}/staging`;
  const number = String(current.generation).padStart(12, '0');
  const receipts = ['claim', 'begin', 'done'].map(kind => `${records}/${number}.${kind}.json`);
  for (const path of receipts) assert.ok(added.has(path) && after[path].kind === 'file', 'Update must publish three new receipts.');
  const [claim, begin] = receipts.map(path => json(join(root, path)));
  assert.equal(claim.previous, previous.head, 'The update generation does not continue the previous chain.');

  const operation = `${recoveryPath}/backups/${begin.id}`;
  const snapshot = `${operation}/snapshot`, stage = `${operation}/stage`, origin = `${operation}/root.json`;
  const manifest = `${snapshot}/manifest.json`, blob = `${snapshot}/blobs/00000001.bin`;
  const originalRoot = { version: 1, target: root, anchor: root, missing: [] };
  assert.ok(added.has(origin) && after[origin].kind === 'file', 'The transaction did not record its origin.');
  assert.equal(after[origin].sha256, hash(JSON.stringify(originalRoot) + '\n'), 'The transaction origin does not match the clone.');
  if (process.platform !== 'win32') assert.equal(after[origin].mode, 0o600, 'The transaction origin must be private.');
  assert.ok(added.has(manifest) && after[manifest].kind === 'file', 'The transaction did not record its manifest.');
  const backupManifest = after[manifest].sha256;
  assert.equal(begin.manifest, hash(JSON.stringify({ version: 1, originalRoot, backupManifest }) + '\n'), 'The receipt does not match the transaction manifest.');
  const parents = parentPaths(statePath);
  assert.deepEqual(verifyRecoveryBackup(join(root, snapshot), backupManifest), {
    manifest: backupManifest, entries: parents.length + 1, files: 1,
  }, 'The recovery backup must hold only the previous state and its directories.');
  const { entries } = json(join(root, manifest));
  assert.deepEqual(entries.map(({ path, action, type, mode, sha256 }) => ({ path, action, type, mode, sha256 })), [
    ...parents.map(path => ({ path, action: 'retain', type: 'directory', mode: before[path]?.mode, sha256: undefined })),
    { path: statePath, action: 'update', type: 'file', mode: before[statePath].mode, sha256: before[statePath].sha256 },
  ], 'The recovery backup does not match the previous state.');

  const privateDirs = [operation, stage, ...parents.map(path => `${stage}/${path}`)];
  for (const path of privateDirs) {
    assert.ok(added.has(path) && after[path].kind === 'directory', 'Transaction directory is missing, preexisting, or invalid.');
    if (process.platform !== 'win32') assert.equal(after[path].mode, 0o700, 'The transaction directory must be private.');
  }
  assertPrivateRecoveryPaths([...privateDirs, origin].map(path => join(root, path)));

  // Each staging name is the other hardlink of one of the new journal receipts.
  const identity = path => {
    const stat = lstatSync(join(root, path), { bigint: true });
    assert.ok(stat.isFile() && stat.ino !== 0n && stat.nlink === 2n, 'A recovery receipt needs two regular hardlinks.');
    return `${stat.dev}:${stat.ino}`;
  };
  const links = [...added].filter(path => path.startsWith(`${staging}/`));
  const expectedLinks = new Set(receipts.map(identity));
  assert.equal(links.length, receipts.length, 'Staging must hold only the hardlinks of the new receipts.');
  for (const path of links) {
    assert.match(path.slice(staging.length + 1), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.record$/);
    assert.ok(expectedLinks.delete(identity(path)), 'Staging does not match the transaction receipts.');
  }
  const initialized = previous.store ? [] : [recoveryPath, journal, records, staging, `${recoveryPath}/backups`, `${recoveryPath}/origin.json`];
  const artifacts = [...initialized, ...privateDirs, origin, snapshot, `${snapshot}/blobs`, manifest, blob, ...receipts, ...links];
  assert.ok(artifacts.every(path => added.has(path)), 'The transaction holds missing or preexisting artifacts.');
  return artifacts;
}

// Once hand-edited, only the ownership entry and the update's backups and
// recovery receipts may change. Compare all other paths and the Git snapshot.
function checkPreservedManagedEdit({ root, previousRecovery, before, after, beforeGit, afterGit, managed, edited, outcome, beforeState, state }) {
  assert.equal(outcome?.ok, true, 'An update with a human edit must preserve the content.');
  assert.ok(outcome.preserved?.some(item => item.path === managed && item.reason === 'edited-managed-file'), 'The human edit was not reported.');
  assert.deepEqual(outcome.conflicts || [], [], 'A preserved edit must not be treated as a conflict.');
  assert.equal(before[managed]?.kind, 'file', 'The probe needs a regular file.');
  assert.equal(before[managed]?.sha256, hash(edited), 'The snapshot does not hold the expected edit.');
  assert.deepEqual(after[managed], before[managed], 'The edited file or its permissions changed.');
  assert.ok(beforeState?.files && Object.hasOwn(beforeState.files, managed), 'The file was not owned by the kit.');
  assert.ok(state?.files && !Object.hasOwn(state.files, managed), 'The edited file is still owned by the kit.');
  const expectedState = structuredClone(beforeState);
  delete expectedState.files[managed];
  assert.deepEqual(state, expectedState, 'The state changed beyond dropping ownership of the edited file.');
  assert.deepEqual(afterGit, beforeGit, 'Update changed Git, the index, or the local excludes.');
  assert.equal(before[statePath]?.kind, 'file', 'The previous state is missing.');
  assert.equal(after[statePath]?.kind, 'file', 'The later state is missing.');
  assert.equal(after[statePath].mode, before[statePath].mode, 'The state permissions changed.');
  const backup = outcome.backup;
  assert.ok(typeof backup === 'string', 'A backup of the previous state is required.');
  assert.match(backup, /^\.pbai4devs\/\.local\/agentdevkit\/backups\/[A-Za-z0-9-]+$/, 'Backup outside the expected local directory.');
  assert.ok(!Object.hasOwn(before, backup), 'The reported backup already existed.');
  const backupState = `${backup}/${statePath}`;
  const backupParents = parentPaths(backupState);
  for (const path of backupParents) assert.equal(after[path]?.kind, 'directory', 'The backup path is not a regular directory.');
  assert.deepEqual(after[backupState], before[statePath], 'The backup of the previous state is missing, changed, or has different permissions.');
  const altered = Object.keys(before).filter(path => path !== statePath && JSON.stringify(before[path]) !== JSON.stringify(after[path]));
  assert.deepEqual(altered, [], `Update changed other preexisting files: ${altered.join(', ')}`);
  const added = new Set(Object.keys(after).filter(path => !Object.hasOwn(before, path)));
  const allowed = new Set([...backupParents, backupState]);
  if (root) for (const path of managedEditRecoveryPaths(root, before, after, previousRecovery, added)) allowed.add(path);
  const unexpected = [...added].filter(path => !allowed.has(path));
  assert.deepEqual(unexpected, [], `Update changed other files: ${unexpected.join(', ')}`);
}

function testProject(project, options, output, env, npm) {
  const directory = join(output, 'projects', project.id), evidence = join(output, 'results', project.id);
  mkdirSync(evidence, { recursive: true });
  const { run, commands } = recorder(evidence, env);
  const gitPrefix = ['-c', `core.hooksPath=${join(output, 'empty-hooks')}`, '-c', `core.excludesFile=${join(output, 'empty-config')}`, '-C', directory];
  const git = (...args) => run(`git-${args[0]}`, 'git', [...gitPrefix, ...args], output);
  const result = { id: project.id, repository: project.repository, commit: project.commit, profile: project.profile,
    clients: project.clients, dirty: Boolean(project.dirty), dirtyFile: project.dirty ? project.dirtyFile || 'README.md' : null, packageSource: options.packageSource,
    status: 'failed', checks: [], failures: [] };
  const checked = (name, status = 'passed') => { result.checks.push({ name, status }); console.log(`${project.id}: ${name}=${status}`); };
  let baseline, paths;
  try {
    assert.ok(!existsSync(directory), 'The clone already exists.'); mkdirSync(directory, { recursive: true });
    git('init', '--quiet', '--template=');
    git('remote', 'add', 'origin', project.repository);
    git('fetch', '--depth=1', '--no-tags', '--no-recurse-submodules', 'origin', project.commit);
    git('checkout', '--quiet', '--detach', project.commit);
    assert.equal(git('rev-parse', 'HEAD').trim().toLowerCase(), project.commit.toLowerCase());
    validateGitSnapshotPaths(directory);
    const excludePath = join(directory, '.git/info/exclude'), excludeInfo = info(excludePath);
    assert.ok(!excludeInfo || excludeInfo.isFile() && !excludeInfo.isSymbolicLink(), 'Local excludes must be a regular file.');
    const existingExclude = excludeInfo ? readFileSync(excludePath) : Buffer.alloc(0);
    const excludeOriginal = Buffer.concat([existingExclude, existingExclude.length && existingExclude.at(-1) !== 10 ? Buffer.from('\n') : Buffer.alloc(0), Buffer.from('# AgentDevKit OSS human exclusion probe.\n/oss-human-private/\n')]);
    put(excludePath, excludeOriginal);
    const checkHumanExclude = () => {
      validateGitSnapshotPaths(directory);
      checkExcludeOrigin(git('check-ignore', '--no-index', '--verbose', '--', 'oss-human-private/probe'));
    };
    checkHumanExclude();
    const trackedPaths = git('ls-files', '-z').split('\0').filter(Boolean);
    const nativeRoot = project.clients.some(client => ['all', 'claude'].includes(client)) ? '.claude' : '.opencode';
    const nativeSkill = `${nativeRoot}/skills/oss-preexisting-${project.id}/SKILL.md`;
    const nativeReference = `${nativeRoot}/skills/oss-preexisting-${project.id}/REFERENCE.md`;
    const nativeAgent = `${nativeRoot}/agents/reviewer.md`;
    const nativeConfig = `${nativeRoot}/settings.local.json`;
    assert.ok(!existsSync(join(directory, nativeSkill)) && !existsSync(join(directory, nativeReference)), 'The native sentinel already exists.');
    writeClone(directory, nativeSkill, `---\nname: oss-preexisting-${project.id}\ndescription: Existing user-owned native skill.\n---\n\n# Existing native skill\n\nPreserve this file.\n`);
    writeClone(directory, nativeReference, '# Project reference\n\nRead [manual](https://example.com/manual).\n');
    assert.ok(!info(join(directory, nativeAgent)) && !info(join(directory, nativeConfig)), 'The sentinel configuration already exists.');
    writeClone(directory, nativeAgent, `---\nname: reviewer\ndescription: Existing project reviewer.\n---\n\n# Project reviewer\n\nPreserve this project-specific agent and its instructions.\n`);
    writeClone(directory, nativeConfig, '{"projectSetting":"preserve-existing-configuration"}\n');
    if (project.dirty) {
      const path = project.dirtyFile || 'README.md';
      assert.equal(fileSnapshot(directory, path).kind, 'file', `dirty requires a regular ${path}.`);
      const comment = path === '.gitignore' ? '\n# AgentDevKit OSS dirty-stage probe.\n' : '\n\n<!-- AgentDevKit OSS dirty-stage probe. -->\n';
      writeClone(directory, path, Buffer.concat([readFileSync(join(directory, path)), Buffer.from(comment)]));
      git('add', '--', path);
    }
    paths = [...trackedPaths, nativeSkill, nativeReference, nativeAgent, nativeConfig];
    baseline = { files: originalSnapshot(directory, paths), git: gitSnapshot(directory, git), excludeOriginal: excludeOriginal.toString('base64'), trackedPaths, nativeSentinel: nativeSkill, nativeReference };
    put(join(evidence, 'baseline.json'), JSON.stringify(baseline, null, 2) + '\n');
    result.originalFiles = trackedPaths.length; result.nativeSentinel = nativeSkill; result.nativeReference = nativeReference; result.checkout = baseline.git.head; checked('checkout-pinned');
    const cli = (name, args, expected = 0) => {
      const text = run(name, process.execPath, [npm, 'exec', '--yes', '--ignore-scripts', `--registry=${registry}`,
        `--package=${options.tarball || `@pathbit/agentdevkit@${options.version}`}`, '--', 'agentdevkit', ...args, '--json'], join(output, 'npm-work'), null);
      return parseCliResult(text, commands.at(-1).status, { name, expected, version: options.version });
    };
    cli('package-version', ['--version']);
    const init = ['init', '--target', directory, '--agents', project.clients.join(','), '--lang', 'en', '--yes'];
    const dryBefore = { workspace: workspace(directory), git: gitSnapshot(directory, git) };
    // Include existing files in internal link targets without ever traversing
    // the link; originalSnapshot enforces ordinary, non-link ancestors.
    paths = [...new Set([...paths, ...linkedDirectoryPaths(directory, dryBefore.workspace)])];
    baseline.files = originalSnapshot(directory, paths);
    put(join(evidence, 'baseline.json'), JSON.stringify(baseline, null, 2) + '\n');
    put(join(evidence, 'dry-run-before.json'), JSON.stringify(dryBefore, null, 2) + '\n');
    try { cli('init-dry-run', [...init, '--dry-run']); }
    finally {
      const after = { workspace: workspace(directory), git: gitSnapshot(directory, git) };
      put(join(evidence, 'dry-run-after.json'), JSON.stringify(after, null, 2) + '\n');
      assert.deepEqual(after, dryBefore, 'Dry-run changed the clone.'); result.dryRunPreserved = true;
    }
    checked('dry-run-read-only');
    const installed = cli('init', init);
    result.preserved = installed.preserved;
    const state = stateJson(directory, statePath);
    assert.ok(!Object.hasOwn(state.files, nativeAgent), 'The human agent was recorded as fully owned by the kit.');
    assert.ok(state.blocks?.[nativeAgent] || installed.preserved?.some(item => item.path === nativeAgent), 'The colliding human agent was neither integrated nor preserved.');
    const verifyLinks = (treeBefore, outcome, requiredReports = []) => {
      const currentState = stateJson(directory, statePath), currentDerived = stateJson(directory, '.pbai4devs/state/derived.json', false) || {};
      checkNativeOwnership(currentState, currentDerived, [nativeSkill, nativeReference, nativeAgent, nativeConfig]);
      checkPreservedLinks({ root: directory, before: dryBefore.workspace, treeBefore, after: workspace(directory),
        state: currentState, derived: currentDerived, outcome, requiredReports });
      checkHumanExcludeBytes(directory, excludeOriginal);
      checkHumanExclude();
    };
    const protectedCli = (name, args, expected = 0) => {
      const before = workspace(directory), outcome = cli(name, args, expected);
      verifyLinks(before, outcome);
      checkOriginals(directory, baseline, git);
      return outcome;
    };
    const protectedRun = (name, args, expected = 0) => {
      const before = workspace(directory);
      const text = run(name, process.execPath, args, directory, expected);
      // The standalone script returns no structured plan; require that the
      // target trees stay stable across these calls.
      verifyLinks(before, { plan: [], preserved: [] });
      checkOriginals(directory, baseline, git);
      return text;
    };
    verifyLinks(dryBefore.workspace, installed, ['README.md', ...(project.clients.some(client => ['all', 'claude'].includes(client)) ? ['CLAUDE.md'] : [])]);
    if (project.clients.includes('all') || project.clients.includes('codex')) {
      assert.equal(fileSnapshot(directory, '.agents/skills/project/configure-project/SKILL.md').kind, 'file', 'The native Codex route did not receive the skill.');
    }
    checkOriginals(directory, baseline, git); checked('init-preserves-originals');
    result.ignoreChecks = [];
    for (const path of ['.agent-tests/probe', 'tmp/probe', '.PlAyWrIgHt-McP/probe', 'playwright-report/probe', 'test-results/probe']) {
      run('ignore-check', 'git', [...gitPrefix, 'check-ignore', '--no-index', '--quiet', '--', path], output, null);
      const status = commands.at(-1).status;
      const observation = classifyIgnoreStatus(path, status);
      const match = status === 0 ? '' : run('ignore-diagnostic', 'git', [...gitPrefix, 'check-ignore', '--no-index', '--verbose', '--', path], output, null);
      result.ignoreChecks.push({ ...observation, match: match.trim() });
    }
    checked('artifact-ignore-observed');
    const privateObservation = () => {
      run('private-ignore-check', 'git', ['-c', `core.hooksPath=${join(output, 'empty-hooks')}`, '-C', directory, 'check-ignore', '--no-index', '--quiet', '--', nativeConfig], output, null);
      return classifyIgnoreStatus(nativeConfig, commands.at(-1).status);
    };
    // The published 0.0.38 and the current checkout can share a version.
    // Detect the newer CLI before expecting the narrower POSIX diagnostic.
    const disjointDirectoryNegations = project.id === 'ef6' && process.platform !== 'win32'
      && cli('agentdevkit-help', ['--help']).message.includes('--local');
    const extraIssues = expectedProjectIssues(project.id, disjointDirectoryNegations);
    for (const issue of extraIssues) {
      if (issue.code === 'private-file-visible' && issue.path.endsWith('/.agentdevkit-ignore-probe')) {
        assert.equal(info(join(directory, issue.path)), null, `The diagnostic probe must not exist: ${issue.path}`);
        run('expected-diagnostic-probe-ignore-check', 'git', [...gitPrefix, 'check-ignore', '--no-index', '--quiet', '--', issue.path], output, null);
        assert.equal(commands.at(-1).status, 1, `The unignored probe differs from the diagnosis: ${issue.path}`);
      } else if (issue.code === 'ignore-ambiguous') {
        const match = issue.path.match(/^\.gitignore: (.*)$/);
        assert.ok(match, `Unexpected origin of an ambiguous rule: ${issue.path}`);
        const lines = readFileSync(join(directory, '.gitignore'), 'utf8').split(/\r?\n/);
        assert.ok(lines.includes(match[1]), `Source rule is missing: ${issue.path}`);
      } else assert.fail(`Unsupported project diagnosis: ${JSON.stringify(issue)}`);
    }
    const doctor = name => {
      const observation = privateObservation();
      const expectedExit = !observation.ignored || extraIssues.length ? 1 : 0;
      const outcome = cli(name, ['doctor', '--target', directory], expectedExit);
      checkDoctorIssues(outcome, nativeConfig, observation.ignored, extraIssues);
      checkOriginals(directory, baseline, git);
      return outcome;
    };
    const syncCheck = name => {
      const observation = privateObservation();
      const expectedExit = !observation.ignored || extraIssues.length ? 1 : 0;
      const outcome = protectedCli(name, ['sync', '--check', '--target', directory], expectedExit);
      checkSyncIssues(outcome, nativeConfig, observation.ignored, extraIssues);
      return outcome;
    };
    const doctorOutcome = doctor('doctor');
    const syncOutcome = syncCheck('sync-check');
    const expectedBlocking = [...(privateObservation().ignored ? [] : [{ code: 'private-file-visible', path: nativeConfig }]), ...extraIssues];
    const requiresAttention = expectedBlocking.length > 0;
    result.diagnostics = { status: requiresAttention ? 'attention-required' : 'healthy', doctorOk: doctorOutcome.ok, syncOk: syncOutcome.ok, expectedBlocking };
    checked(requiresAttention ? 'doctor-and-sync-known-diagnostics' : 'doctor-and-sync', requiresAttention ? 'attention-required' : 'passed');
    const observation = privateObservation();
    const expectedExit = !observation.ignored || extraIssues.length ? 1 : 0;
    const standaloneCheck = protectedRun('standalone-sync-check', ['.pbai4devs/scripts/sync-agents/SCRIPT.mjs', '--check'], expectedExit);
    checkStandaloneSync(standaloneCheck, syncOutcome);
    run('installed-resource-check', process.execPath, ['.pbai4devs/scripts/check-resources/SCRIPT.mjs'], directory, expectedExit);
    if (expectedExit !== 0) {
      const stderr = readFileSync(join(evidence, commands.at(-1).stderr), 'utf8');
      checkStandaloneSync(stderr, syncOutcome);
      // The normal verifier stops at sync when private data is visible. Sync
      // was checked above; separately execute the remaining resource checks.
      const script = 'import { verifyResources } from "./.pbai4devs/scripts/check-resources/SCRIPT.mjs"; const result = verifyResources({root: process.cwd(), synchronize() {}}); if (!Array.isArray(result.messages) || !result.messages.includes("resources=passed")) throw Error("Incomplete resource check"); for (const message of result.messages) console.log(message);';
      run('installed-resource-check-after-sync-diagnostic', process.execPath, ['--input-type=module', '-e', script], directory);
      result.resourceCheck = 'sync-private-block-then-resource-check';
    } else result.resourceCheck = 'normal';
    checkOriginals(directory, baseline, git); checked('standalone-sync-preserves-agents');
    const stable = workspace(directory);
    protectedCli('init-repeat', init); protectedCli('update-repeat', ['update', '--target', directory, '--yes']);
    assert.deepEqual(workspace(directory), stable, 'A repeat changed the installation.');
    checkOriginals(directory, baseline, git); checked('idempotent');
    protectedCli('update-force-preservation', ['update', '--target', directory, '--yes', '--force']);
    protectedRun('standalone-force-preservation', ['.pbai4devs/scripts/sync-agents/SCRIPT.mjs', '--force']);
    assert.deepEqual(workspace(directory), stable, 'A forced sync changed preserved configuration or a stable installation.');
    checkOriginals(directory, baseline, git); checked('force-preserves-existing-agents');
    const skillPath = `.pbai4devs/skills/project/oss-user-${project.id}/SKILL.md`;
    assert.ok(!existsSync(join(directory, skillPath)), 'The test skill already exists.');
    const skill = `---\nname: oss-user-${project.id}\ndescription: User-owned OSS compatibility fixture.\n---\n\n# OSS user skill\n\nPreserve this user-owned resource.\n`;
    writeClone(directory, skillPath, skill);
    baseline.files[skillPath] = fileSnapshot(directory, skillPath);
    put(join(evidence, 'baseline.json'), JSON.stringify(baseline, null, 2) + '\n');
    protectedCli('update-user-skill', ['update', '--target', directory, '--yes']);
    assert.equal(readFileSync(join(directory, skillPath), 'utf8'), skill);
    doctor('doctor-user-skill');
    syncCheck('sync-user-skill');
    checkOriginals(directory, baseline, git); checked('user-skill-preserved');
    const managed = '.pbai4devs/rules/quality/RULE.md', original = readFileSync(join(directory, managed));
    const beforeState = stateJson(directory, statePath);
    assert.equal(beforeState.files[managed], hash(original), 'The probe needs a file proven to be managed.');
    try {
      const edited = Buffer.concat([original, Buffer.from('\n<!-- Deliberate human edit. -->\n')]);
      writeClone(directory, managed, edited);
      const before = workspace(directory), beforeGit = gitSnapshot(directory, git);
      const previousRecovery = inspectProjectRecovery(directory);
      const outcome = protectedCli('update-human-edit', ['update', '--target', directory, '--yes']);
      const after = workspace(directory), afterGit = gitSnapshot(directory, git);
      checkPreservedManagedEdit({ root: directory, previousRecovery, before, after, beforeGit, afterGit, managed, edited, outcome, beforeState, state: stateJson(directory, statePath) });
      const repeat = protectedCli('update-human-edit-repeat', ['update', '--target', directory, '--yes']);
      assert.equal(repeat.changed, false, 'A repeat changed the installation with a human edit.');
      assert.deepEqual(workspace(directory), after, 'A repeat changed preserved files or state.');
      assert.deepEqual(gitSnapshot(directory, git), afterGit, 'A repeat changed Git.');
      doctor('doctor-human-edit');
      syncCheck('sync-human-edit');
    } finally { writeClone(directory, managed, original); }
    assert.deepEqual(readFileSync(join(directory, managed)), original, 'The fixture file was not restored.');
    checkOriginals(directory, baseline, git); checked('human-edit-preserved-and-restored');
    put(join(evidence, 'after.json'), JSON.stringify({ files: originalSnapshot(directory, paths), git: gitSnapshot(directory, git) }, null, 2) + '\n');
    assert.ok(commands.every(command => command.command !== 'git' || !command.args.includes('push')));
    result.remoteUrlsUnchanged = true; result.originalsPreserved = true; result.runnerPushCommands = 0;
    result.status = result.failures.length ? 'failed' : 'passed';
  } catch (error) {
    result.error = error.message; result.failures.push(error.message);
    if (baseline) try {
      put(join(evidence, 'after.json'), JSON.stringify({ files: originalSnapshot(directory, paths), git: gitSnapshot(directory, git) }, null, 2) + '\n');
      checkOriginals(directory, baseline, git); result.originalsPreserved = true;
    } catch (failure) { result.originalsPreserved = false; result.failures.push(`Preservation: ${failure.message}`); }
  }
  result.commands = commands.length;
  result.evidence = portable(relative(output, evidence));
  put(join(evidence, 'REPORT.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(`${project.id}=${result.status}${result.failures.length ? `: ${result.failures.join('; ')}` : ''}`);
  return result;
}

export function main(args = process.argv.slice(2)) {
  const options = parse(args);
  if (options.help) {
    console.log('Usage: node tests/oss-compatibility.mjs [--project id] [--output tmp/oss-compatibility/new-run] [--version x.y.z] [--tarball file.tgz]\nClones pinned public commits without running their applications. By default it packs the checkout. To check the public npm package, pass --version without --tarball. Output stays in the ignored tmp/.');
    return 0;
  }
  assert.ok(Number(process.versions.node.split('.')[0]) >= 24, 'Use Node.js 24+.');
  const selected = projects(options), output = outputDirectory(options.output), npm = findNpmCli();
  assert.ok(npm, 'npm CLI was not found next to Node or on PATH.');
  const prepared = prepareOutput(output);
  prepared.verifyOutput();
  const env = environment(output);
  if (!options.tarball && !options.versionExplicit) {
    options.tarball = packCheckout(output, env, npm, options.version);
    prepared.verifyOutput();
  }
  if (options.tarball) {
    options.tarball = resolve(options.tarball);
    options.packageSource = validateLocalPackage(options.tarball, options.version, output, env, npm);
    prepared.verifyOutput();
  } else options.packageSource = { kind: 'public-registry', registry, package: `@pathbit/agentdevkit@${options.version}`, expectedVersion: options.version };
  const results = selected.map(project => {
    prepared.verifyOutput();
    const result = testProject(project, options, output, env, npm);
    prepared.verifyOutput();
    return result;
  });
  let archiveUnchanged = true;
  if (options.tarball) try { archiveUnchanged = hash(readFileSync(options.tarball)) === options.packageSource.sha256; }
  catch { archiveUnchanged = false; }
  const report = { status: archiveUnchanged && results.every(result => result.status === 'passed') ? 'passed' : 'failed',
    health: results.some(result => result.diagnostics?.status === 'attention-required') ? 'attention-required' : 'healthy', version: options.version,
    packageSource: { ...options.packageSource, ...(options.tarball ? { unchanged: archiveUnchanged } : {}) },
    node: process.version, platform: process.platform, arch: process.arch, output, results,
    limits: ['Only kit installation compatibility; applications, builds, and services did not run.',
      'No push, no remote changes after the clone, no global configuration, and no npm credentials.',
      'Links to the project root have identity, plan, and ownership checked, but not the whole target tree.',
      'status=passed validates preservation and expected behavior; see health and results[].diagnostics for project issues.',
      'Results are limited to the recorded commits, clients, operating system, and runtime.'] };
  prepared.verifyOutput();
  put(join(output, 'REPORT.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, health: report.health, projects: results.length, report: join(output, 'REPORT.json') }));
  return report.status === 'passed' ? 0 : 1;
}

// Shared by the opt-in documentation exercise; no helper runs on import.
export {
  parse as parseCompatibilityArgs, outputDirectory, prepareOutput, environment, recorder,
  fileSnapshot, stateJson, workspace, gitSnapshot, checkHumanExcludeBytes, linkedDirectoryPaths, checkOriginals, checkNativeOwnership, checkPreservedLinks, checkPreservedManagedEdit, parseCliResult, info, put, json, hash, portable,
  repositoryRoot, registry,
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
