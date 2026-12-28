#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { command, outputParent } from './project-matrix.mjs';
import { buildCatalog } from '../.pbai4devs/scripts/lib/catalog.mjs';
import { adapters } from '../src/adapters/index.mjs';

const usage = 'Usage: node tests/native-client-matrix.mjs --package <directory> --version <version> [--output <directory>]';
const hash = text => createHash('sha256').update(text).digest('hex');
export function destination(client, kind, item, policy = adapters) {
  const adapter = policy.find(value => value.id === client);
  if (!adapter || !['skills', 'agents'].includes(kind)) throw Error(`Unsupported client or resource: ${client}/${kind}`);
  const base = item.path.slice('.pbai4devs/'.length);
  const configured = adapter.formats[kind] || 'grouped';
  const root = kind === 'skills' && configured === 'none' ? adapter.skillFallback : adapter.root;
  if (!root) return null;
  const format = kind === 'skills' && configured === 'none' ? 'grouped' : configured;
  if (format === 'grouped') return `${root}/${base}`;
  if (format === 'flat') return kind === 'skills' ? `${root}/skills/${item.name}/SKILL.md` : `${root}/agents/${item.name}.md`;
  if (format === 'file' && kind === 'agents') return `${root}/agents/${item.name}.md`;
  if (format === 'agent-file' && kind === 'agents') return `${root}/agents/${item.name}.agent.md`;
  throw Error(`Format not supported by the runner: ${client}/${kind}/${format}`);
}
// Each path component is checked on disk; this is not atomic against a concurrent swap.
export function safeRead(project, path, encoding = 'utf8') {
  if (!path || path.split('/').some(part => !part || part === '.' || part === '..' || part.includes('\\'))) throw Error('Invalid path.');
  let current = project;
  const root = lstatSync(current);
  if (root.isSymbolicLink() || !root.isDirectory()) throw Error('The root is invalid or a symbolic link.');
  const parts = path.split('/');
  for (const [i, part] of parts.entries()) {
    current = join(current, part);
    const info = lstatSync(current);
    if (info.isSymbolicLink()) throw Error('Symbolic link in a checked path.');
    if (i < parts.length - 1 ? !info.isDirectory() : !info.isFile()) throw Error('Invalid path type.');
  }
  return readFileSync(current, encoding);
}
export function compareInventory(expected, installed) {
  const result = {};
  for (const type of ['skills', 'agents']) {
    if (!Array.isArray(installed?.[type])) throw Error(`Invalid installed inventory: ${type}`);
    const key = x => JSON.stringify([x?.id, x?.name, x?.path]);
    const counts = values => { const out = new Map(); for (const item of values) { const k = key(item); out.set(k, (out.get(k) || 0) + 1); } return out; };
    const want = counts(expected[type]), got = counts(installed[type]);
    const duplicates = [];
    for (const field of ['id', 'name', 'path']) { const seen = new Map(); for (const item of installed[type]) { const value = item?.[field]; seen.set(value, (seen.get(value) || 0) + 1); } for (const [value, count] of seen) if (count > 1) duplicates.push({ field, value, count }); }
    result[type] = { missing: [...want.keys()].filter(k => !got.has(k)).map(JSON.parse), extra: [...got.keys()].filter(k => !want.has(k)).map(JSON.parse), duplicates };
  }
  return result;
}
export function structural(project, client, kind, item, policy = adapters, packageRoot = project) {
  let path;
  try {
    path = destination(client, kind, item, policy);
    if (!path) return { status: 'unsupported', reason: 'The package declares no route for this resource.' };
    const full = join(project, path), text = safeRead(project, path);
    // A fixture without collisions must hold the whole generated pointer, not just
    // a substring that could sit inside code, a comment or escaped text.
    const link = text.match(/^---\r?\n(?:(?!---(?:\r?\n|$))[^\r\n]*\r?\n)*---\r?\n\r?\n# [^\r\n]+\r?\n\r?\n<!-- (?:generated: sync-agents|gerado: sincronizar-agentes) -->\r?\n(?:Read and follow \[source\]|Leia e siga \[origem\])\(([^)\r\n]+)\)\.\r?\n?$/);
    if (!link || relative(project, resolve(dirname(full), decodeURIComponent(link[1]))).split('\\').join('/') !== item.path) return { status: 'failed', path, reason: 'the generated pointer differs' };
    const source = safeRead(project, item.path, null), expected = safeRead(packageRoot, item.path, null);
    const hashes = { sha256: hash(text), sourceSha256: hash(source), expectedSourceSha256: hash(expected) };
    if (!source.equals(expected)) return { status: 'failed', path, reason: 'the installed source differs from the package', ...hashes };
    return { status: 'passed', path, ...hashes };
  } catch (error) { return { status: 'failed', path, reason: error.code || error.message }; }
}
export function discovery(client, kind, item, output, project, policy = adapters, { opencodeV1 = false } = {}) {
  if (client === 'copilot' && kind === 'skills') {
    try {
      const parsed = JSON.parse(output);
      if (!Array.isArray(parsed)) return false;
      const matches = parsed.filter(row => row?.name === item.name);
      const expected = dirname(join(project, destination(client, kind, item, policy)));
      return matches.length === 1 && matches[0].source === 'project' &&
        matches[0].enabled === true && typeof matches[0].path === 'string' &&
        resolve(matches[0].path) === resolve(expected);
    } catch { return false; }
  }
  if (client === 'opencode' && kind === 'agents') {
    try {
      const text = safeRead(project, destination(client, kind, item, policy));
      const match = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n(?:\r?\n)?([\s\S]*?)\s*$/);
      const parsed = JSON.parse(output);
      if (!match) return false;
      if (opencodeV1) return parsed?.name === item.name && parsed.prompt === match[1];
      if (!Array.isArray(parsed)) return false;
      const candidates = parsed.filter(row => row.id === item.name);
      return candidates.length === 1 && candidates[0].name === item.name && candidates[0].system === match[1];
    } catch { return false; }
  }
  return null;
}
function options(args) {
  const out = {};
  while (args.length) {
    const key = args.shift(); if (key === '--help' && !args.length) return { help: true };
    if (!['--package', '--version', '--output'].includes(key) || !args.length || Object.hasOwn(out, key.slice(2))) throw Error(usage);
    const value = args.shift(); if (!value || value.startsWith('--')) throw Error(usage); out[key.slice(2)] = value;
  }
  if (!out.package || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(out.version || '')) throw Error(usage);
  return out;
}
async function main() {
  const opts = options(process.argv.slice(2)); if (opts.help) { console.log(usage); return; }
  if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Use an installed Node 24+.');
  const pkg = realpathSync(resolve(opts.package)), meta = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
  if (meta.name !== '@pathbit/agentdevkit' || meta.version !== opts.version) throw Error('The package or the version does not match.');
  const cli = join(pkg, 'bin/agentdevkit.mjs'); if (!statSync(cli).isFile()) throw Error('The CLI was not found.');
  const directory = mkdtempSync(join(outputParent(opts.output), 'adk-native-matrix-')); const rows = [], cases = [];
  let catalog, policy;
  try {
    const adapterModule = await import(pathToFileURL(join(pkg, '.pbai4devs/scripts/lib/adapters.mjs')).href);
    const catalogModule = await import(pathToFileURL(join(pkg, '.pbai4devs/scripts/lib/catalog.mjs')).href);
    policy = adapterModule.adapters;
    if (!Array.isArray(policy) || !policy.length || typeof catalogModule.buildCatalog !== 'function') throw Error('Unrecognized adapter or catalog contract.');
    for (const adapter of policy) for (const kind of ['skills', 'agents']) {
      const format = adapter.formats?.[kind] || 'grouped';
      if (!['grouped', 'flat', 'file', 'agent-file', 'none'].includes(format) || format === 'none' && kind !== 'skills') throw Error(`Unrecognized format: ${adapter.id}/${kind}/${format}.`);
    }
    catalog = catalogModule.buildCatalog(pkg).catalog;
    if (!catalog.skills.length || !catalog.agents.length) throw Error('The skill or profile inventory is empty.');
  } catch (error) {
    const report = join(directory, 'RESULT.json');
    writeFileSync(report, JSON.stringify({ schemaVersion: 1, package: `${meta.name}@${meta.version}`, node: process.version, cases, rows, error: `Source policy or inventory: ${error.message}` }, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    console.log(JSON.stringify({ report, cases: 0, rows: 0, failed: true })); process.exitCode = 1; return;
  }
  const envBase = Object.fromEntries(['PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT'].filter(k => process.env[k]).map(k => [k, process.env[k]]));
  const good = result => result?.status === 0 && !result.error && !result.timedOut && !result.exceeded;
  for (const client of policy.map(adapter => adapter.id)) for (const kind of ['new', 'existing']) {
    const caseDir = join(directory, `${client}-${kind}`), project = join(caseDir, 'project'), home = join(caseDir, 'home');
    const entry = { client, projectKind: kind, project, init: { status: 'blocked' }, discovery: { status: ['opencode', 'copilot'].includes(client) ? 'blocked' : 'not-run' } }; cases.push(entry);
    let observed = null, caseError = null, opencodeV1 = false;
    const individualObservations = new Map();
    try {
    mkdirSync(project, { recursive: true, mode: 0o700 }); mkdirSync(home, { mode: 0o700 });
    for (const dir of ['config', 'cache', 'data', 'state', 'tmp']) mkdirSync(join(caseDir, dir), { mode: 0o700 });
    const env = { ...envBase, HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: join(caseDir, 'config'), XDG_CACHE_HOME: join(caseDir, 'cache'), XDG_DATA_HOME: join(caseDir, 'data'), XDG_STATE_HOME: join(caseDir, 'state'), TMPDIR: join(caseDir, 'tmp'), TMP: join(caseDir, 'tmp'), TEMP: join(caseDir, 'tmp'), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(caseDir, 'empty-gitconfig'), GIT_TERMINAL_PROMPT: '0', npm_config_offline: 'true', NO_COLOR: '1' };
    writeFileSync(env.GIT_CONFIG_GLOBAL, '', { mode: 0o600, flag: 'wx' });
    if (kind === 'existing') { writeFileSync(join(project, 'README.md'), '# Synthetic project\nExisting content.\n'); writeFileSync(join(project, '.gitignore'), '# synthetic rule\nprivate/\n'); }
    const invoke = async (label, file, args) => {
      const result = await command(file, args, project, env, 60000);
      for (const stream of ['stdout', 'stderr']) writeFileSync(join(caseDir, `${label}.${stream}.log`), result[stream], { mode: 0o600, flag: 'wx' });
      return { ...result, stdoutLog: join(caseDir, `${label}.stdout.log`), stderrLog: join(caseDir, `${label}.stderr.log`) };
    };
    const init = await invoke('init', process.execPath, [cli, 'init', '--target', project, '--agents', client, '--yes', '--json']);
    let initOk = false; try { initOk = good(init) && JSON.parse(init.stdout).ok === true; } catch { /* invalid output */ }
    entry.init = { status: initOk ? 'passed' : 'failed', log: init.stdoutLog, stderr: init.stderrLog };
    if (!initOk) throw Error('Installation failed.');
    const installedCatalog = JSON.parse(safeRead(project, '.pbai4devs/catalog.json'));
    entry.inventory = compareInventory(catalog, installedCatalog);
    if (kind === 'existing') entry.fixturePreserved = safeRead(project, 'README.md') === '# Synthetic project\nExisting content.\n' && safeRead(project, '.gitignore') === '# synthetic rule\nprivate/\n';
    if (['opencode', 'copilot'].includes(client)) {
      const version = await invoke('version', client, ['--version']);
      entry.version = good(version) ? version.stdout.trim() : null;
      opencodeV1 = client === 'opencode' && /^1\./.test(entry.version || '');
      if (opencodeV1) {
        for (const item of catalog.agents) {
          const result = await invoke(`discovery-${individualObservations.size + 1}`, client, ['debug', 'agent', item.name, '--pure']);
          individualObservations.set(item.id, result);
        }
        const failed = [...individualObservations].filter(([, result]) => !good(result)).map(([id]) => id);
        entry.discovery = { status: failed.length ? 'blocked' : 'completed', failed };
      } else {
        const query = client === 'copilot' ? ['skill', 'list', '--json'] : ['debug', 'agents', '--standalone'];
        observed = await invoke('discovery', client, query);
        entry.discovery = { status: good(observed) ? 'completed' : 'blocked', log: observed.stdoutLog, stderr: observed.stderrLog, exitCode: observed.status, error: observed.error, timedOut: observed.timedOut, exceeded: observed.exceeded };
      }
    }
    } catch (error) { caseError = error.message; entry.error = caseError; }
    for (const type of ['skills', 'agents']) for (const item of catalog[type]) {
      const structure = entry.init.status === 'passed' ? structural(project, client, type, item, policy, pkg) : { status: 'blocked', reason: caseError || 'Installation not available.' };
      const supported = (client === 'copilot' && type === 'skills') || (client === 'opencode' && type === 'agents');
      const observation = opencodeV1 ? individualObservations.get(item.id) : observed;
      const validObservation = good(observation);
      const found = validObservation && supported && structure.status === 'passed' ? discovery(client, type, item, observation.stdout, project, policy, { opencodeV1 }) : null;
      rows.push({ client, projectKind: kind, type, id: item.id, name: item.name, source: item.path, structure,
        discovery: { status: !supported ? 'not-run' : !validObservation || structure.status !== 'passed' ? 'blocked' : found ? 'observed' : 'not-observed', evidence: supported && observation ? observation.stdoutLog : null },
        execution: { status: 'not-run', reason: 'This runner does not run inference.' } });
    }
  }
  const report = { schemaVersion: 1, package: `${meta.name}@${meta.version}`, node: process.version, cases, rows,
    limitations: ['The structure check compares the generated pointer and the source bytes with the package, not behavior; it does not include collisions with human files.', 'Discovery is observed only for Copilot skills and OpenCode profiles; other combinations and clients were not tested; pointers may be only references.', 'It runs no inference and no workflows; reading or discovering a resource does not prove that it runs.', 'The runner uses trusted clients and a trusted package with the permissions of the user: an isolated HOME and variables are not a system sandbox and do not block the network.', 'On Windows, ACLs and the termination of child processes are not guaranteed.', 'Logs may hold data printed by the processes; the generated projects and configurations are synthetic.', 'The link check is not atomic against concurrent swaps.', 'It uses the adapters and the catalog builder that the package exports; unknown contracts block the proof.'] };
  const file = join(directory, 'RESULT.json'); writeFileSync(file, JSON.stringify(report, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  const failed = cases.some(c => c.init.status !== 'passed' || !['completed', 'not-run'].includes(c.discovery?.status) || c.fixturePreserved === false || c.error || !c.inventory || Object.values(c.inventory).some(x => x.missing.length || x.extra.length || x.duplicates.length)) || rows.some(r => r.structure.status === 'failed' || r.discovery.status === 'not-observed');
  console.log(JSON.stringify({ report: file, cases: cases.length, rows: rows.length, failed })); if (failed) process.exitCode = 1;
}
let entry = false; try { entry = Boolean(process.argv[1]) && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url)); } catch { /* import */ }
if (entry) main().catch(error => { console.error(error.message); process.exitCode = 1; });
