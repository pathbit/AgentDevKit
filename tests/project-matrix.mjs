#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, existsSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, parse, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { managedBlockDigest } from '../.pbai4devs/scripts/lib/managed-content.mjs';
import { tomlManagedBlockDigest } from '../.pbai4devs/scripts/lib/managed-toml.mjs';

const selections = [
  'codex', 'claude', 'opencode', 'vscode', 'copilot', 'cursor', 'kimi',
  'minimax', 'deepseek', 'antigravity', 'antigravity-legacy', 'zcode',
  'kimi-legacy', 'mimo', 'claude,codex', 'copilot,cursor', 'codex,opencode',
  'antigravity,claude', 'deepseek,minimax', 'antigravity,copilot',
];
const geminiSelections = [
  'codex', 'claude', 'opencode', 'gemini', 'copilot', 'cursor', 'kimi',
  'minimax', 'deepseek', 'antigravity', 'antigravity-legacy', 'zcode',
  'kimi-legacy', 'mimo', 'claude,codex', 'copilot,cursor', 'codex,opencode',
  'gemini,claude', 'deepseek,minimax', 'antigravity,copilot',
];
const usage = 'Usage: node tests/project-matrix.mjs --package <directory> --version <version> [--output <directory>] [--jobs 1..4] [--rounds 1..100] [--start-round 1..100] [--diagnose-exclude]';
const sha = value => createHash('sha256').update(value).digest('hex');
function readProvenanceFile(file) {
  let path = resolve(file);
  if (process.platform === 'darwin') for (const [alias, actual] of [['/var', '/private/var'], ['/tmp', '/private/tmp']]) {
    if ((path === alias || path.startsWith(`${alias}/`)) && lstatSync(alias).isSymbolicLink() && realpathSync(alias) === actual) {
      path = `${actual}${path.slice(alias.length)}`; break;
    }
  }
  const root = parse(path).root; let current = root, before; const ancestors = [];
  const parts = path.slice(root.length).split(sep).filter(Boolean);
  for (const [index, part] of parts.entries()) {
    current = join(current, part); before = lstatSync(current);
    if (before.isSymbolicLink()) throw Object.assign(new Error('Link in a provenance input.'), { code: 'E_SYMLINK' });
    if (index < parts.length - 1) {
      if (!before.isDirectory()) throw Object.assign(new Error('Invalid provenance ancestor.'), { code: 'E_PATH' });
      ancestors.push({ path: current, dev: before.dev, ino: before.ino });
    }
  }
  if (!before?.isFile()) throw Object.assign(new Error('A provenance input is not a regular file.'), { code: 'E_PATH' });
  const checkAncestors = () => {
    for (const ancestor of ancestors) {
      const info = lstatSync(ancestor.path);
      if (info.isSymbolicLink() || !info.isDirectory() || info.dev !== ancestor.dev || info.ino !== ancestor.ino) throw Object.assign(new Error('A provenance ancestor changed.'), { code: 'E_CHANGED' });
    }
  };
  checkAncestors();
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
  try {
    const opened = fstatSync(fd);
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino) throw Object.assign(new Error('A provenance input changed.'), { code: 'E_CHANGED' });
    checkAncestors();
    const bytes = readFileSync(fd), after = fstatSync(fd), currentInfo = lstatSync(path);
    if (currentInfo.isSymbolicLink() || [opened, after, currentInfo].some(info => info.dev !== before.dev || info.ino !== before.ino || info.size !== before.size || info.mtimeMs !== before.mtimeMs || info.ctimeMs !== before.ctimeMs)) throw Object.assign(new Error('A provenance input changed.'), { code: 'E_CHANGED' });
    checkAncestors();
    return bytes;
  } finally { closeSync(fd); }
}
// This measurement covers only these files, at the two observed moments.
export function provenanceSnapshot(files) {
  return Object.fromEntries(Object.entries(files).map(([name, file]) => {
    try { return [name, { path: file, sha256: sha(readProvenanceFile(file)) }]; }
    catch (error) { return [name, { path: file, error: error.code || error.message }]; }
  }));
}
export function provenanceComparison(before, after) {
  const keys = Object.keys(before), afterKeys = Object.keys(after);
  return keys.length > 0 && keys.length === afterKeys.length && keys.every(name => Object.hasOwn(after, name) && before[name].sha256 && before[name].sha256 === after[name]?.sha256);
}
export function overallStatus(provenancePassed, failed, notVerified) {
  return !provenancePassed || failed ? 'failed' : notVerified ? 'not-verified' : 'passed';
}
export function cursorMetadataFromPolicy(policy) {
  if (!Array.isArray(policy?.adapters)) throw Error('Invalid adapter policy.');
  const matches = policy.adapters.filter(adapter => adapter?.id === 'cursor');
  if (matches.length !== 1 || typeof matches[0].ruleMetadata !== 'string'
    || !/^[a-z0-9][a-z0-9._-]*\.ya?ml$/i.test(matches[0].ruleMetadata)) throw Error('Invalid Cursor metadata policy.');
  return matches[0].ruleMetadata;
}
const installationStages = ['init', 'update', 'update-force', 'doctor', 'sync-check'];
export function assessCoverage(operations) {
  const reasons = [];
  for (const label of installationStages) {
    const matches = operations.filter(operation => operation.label === label);
    if (matches.length !== 1) { reasons.push(`${label}: step missing or duplicated`); continue; }
    const coverage = matches[0].installation?.coverage;
    if (!coverage || typeof coverage !== 'object' || Array.isArray(coverage)) {
      reasons.push(`${label}: coverage missing or invalid`); continue;
    }
    const counts = coverage.checked;
    const countsValid = counts && typeof counts === 'object' && !Array.isArray(counts) &&
      ['skills', 'agents', 'commands', 'rules'].every(key => Number.isSafeInteger(counts[key]) && counts[key] >= 0);
    const reasonsValid = Array.isArray(coverage.notVerified) && coverage.notVerified.every(reason => typeof reason === 'string' && reason.trim());
    if (!countsValid || !reasonsValid) { reasons.push(`${label}: coverage data incomplete or invalid`); continue; }
    if (coverage.status !== 'verified' && coverage.status !== 'not-verified') {
      reasons.push(`${label}: unknown coverage status`); continue;
    }
    if (coverage.status === 'not-verified' || coverage.notVerified.length) {
      reasons.push(`${label}: coverage not verified${coverage.notVerified.length ? `: ${coverage.notVerified.join('; ')}` : ''}`);
    }
  }
  return { status: reasons.length ? 'not-verified' : 'verified', reasons };
}
// Exact bodies confirmed in 1,000 scenarios of rounds 1-25 with the npm 0.0.21
// tarball (SHA-512 recorded in .agent-tests/matrix-npm-021-20261115).
// A match does not authenticate the package: check its integrity separately.
// Other versions and variants stay unchecked.
const legacy021 = {
  new: { normal: 'b85536e82145fa8a9c651674c7883c99e61dd15fbc175fb4575901deb39b5b61', claude: '045810d8b0b972cd1d20de6a3a378a97830b0eeadbef94aa1a72a5b1c941341f', gemini: '4f21a8e1e2063bbeb7a2e9f56ebd1599bd6d10c6fa0f5f4d20db5d6c50c431ca', both: 'ee886e5631a5bbada1b8c2aa49ee79351545a697a0598fa6cb0c28d78aab96ff' },
  existing: { normal: 'a36d313b9e7f65316a5bad6dcf4ef97c98eecced86a377dcb062b0462075ca31', gemini: '05aee8c7484f129c20ede306e243254873162eafb563b64454701b1a9be85b2a' },
};
export function expectedLegacyExclude(item, version) {
  if (version !== '0.0.21' || !legacy021Pairs.has(`${item.fixture ?? 0}|${item.selection}`) || !Object.hasOwn(legacy021, item.kind)) return null;
  const ids = item.selection.split(','), gemini = ids.some(id => ['gemini', 'antigravity', 'antigravity-legacy'].includes(id)), claude = ids.includes('claude');
  const key = item.kind === 'new' && gemini && claude ? 'both' : gemini ? 'gemini' : item.kind === 'new' && claude ? 'claude' : 'normal';
  return legacy021[item.kind][key] || null;
}
// Windows reports only the write bit, with no POSIX ACL equivalent.
const modeMask = process.platform === 'win32' ? 0o200 : 0o777;
const within = (root, path) => { const p = relative(root, path); return p === '' || (!isAbsolute(p) && p !== '..' && !p.startsWith(`..${sep}`)); };

export function options(args) {
  const out = { jobs: 3, rounds: 1, startRound: 1 };
  while (args.length) {
    const key = args.shift();
    if (key === '--help' || key === '-h') { if (args.length) throw Error(usage); return { help: true }; }
    if (key === '--diagnose-exclude') {
      if (out.diagnoseExclude) throw Error('Repeated option: --diagnose-exclude');
      out.diagnoseExclude = true; continue;
    }
    if (!['--package', '--version', '--output', '--jobs', '--rounds', '--start-round'].includes(key) || !args.length) throw Error(usage);
    const name = key.slice(2);
    if (Object.hasOwn(out, name) && !['jobs', 'rounds'].includes(name)) throw Error(`Repeated option: ${key}`);
    const value = args.shift();
    if (!value || value.startsWith('--')) throw Error(usage);
    if (name === 'jobs') {
      if (out.jobsSet || !/^[1-4]$/.test(value)) throw Error('--jobs must be between 1 and 4.');
      out.jobsSet = true; out.jobs = Number(value);
    } else if (name === 'rounds' || name === 'start-round') {
      const property = name === 'rounds' ? 'rounds' : 'startRound', flag = `${property}Set`;
      if (out[flag] || !/^(?:[1-9]|[1-9][0-9]|100)$/.test(value)) throw Error(`--${name} must be between 1 and 100 and cannot be repeated.`);
      out[flag] = true; out[property] = Number(value);
    } else out[name] = value;
  }
  if (!out.package || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(out.version || '')) throw Error(usage);
  if (out.startRound + out.rounds - 1 > 100) throw Error('--start-round and --rounds go past round 100.');
  return out;
}

// Canonical selections: the same agents in another order are not repeated.
export function matrixCases(rounds, startRound = 1, matrixPlan = 'current') {
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 100) throw Error('--rounds must be between 1 and 100.');
  if (!Number.isInteger(startRound) || startRound < 1 || startRound > 100 || startRound + rounds - 1 > 100) throw Error('--start-round and --rounds must stay within rounds 1 to 100.');
  const initial = matrixPlan === 'with-gemini' ? geminiSelections : selections;
  const agents = initial.slice(0, 14), pool = [], seen = new Set();
  const add = selection => {
    const key = selection.split(',').sort().join(',');
    if (!seen.has(key)) { seen.add(key); pool.push(selection); }
  };
  initial.forEach(add);
  const combinations = (chosen, start, remaining) => {
    if (!remaining) { add(chosen.join(',')); return; }
    for (let i = start; i <= agents.length - remaining; i++) combinations([...chosen, agents[i]], i + 1, remaining - 1);
  };
  for (let size = 1; size <= 4; size++) combinations([], 0, size);
  const cases = [];
  for (let round = startRound - 1; round < startRound - 1 + rounds; round++) {
    const fixture = round % 4, offset = Math.floor(round / 4) * 20;
    for (const selection of pool.slice(offset, offset + 20)) {
      for (const kind of ['new', 'existing']) cases.push({ number: (startRound - 1) * 40 + cases.length + 1, round: round + 1, selection, kind, fixture });
    }
  }
  return cases;
}

// Hash of the 500 pairs taken from the 40+160+800 reports, independent of the
// generator. If it changes, no new combination is implicitly allowed.
const observedLegacyPairsHash = 'a4eb9070d1210ea79885552ca6ef5b4c4048465f02e47c774363c905c792f03a';
export function verifiedLegacyPairs(items) {
  if (!Array.isArray(items) || items.length !== 1000) return new Set();
  const pairs = new Map();
  for (const item of items) {
    if (!item || !Number.isInteger(item.fixture) || item.fixture < 0 || item.fixture > 3 || typeof item.selection !== 'string' || !['new', 'existing'].includes(item.kind)) return new Set();
    const key = `${item.fixture}|${item.selection}`, kinds = pairs.get(key) || new Set();
    if (kinds.has(item.kind)) return new Set();
    kinds.add(item.kind); pairs.set(key, kinds);
  }
  const keys = [...pairs.keys()].sort();
  if (keys.length !== 500 || [...pairs.values()].some(kinds => kinds.size !== 2) || sha(JSON.stringify(keys)) !== observedLegacyPairsHash) return new Set();
  return new Set(keys);
}
const legacy021Pairs = verifiedLegacyPairs(matrixCases(25, 1, 'with-gemini'));

export function outputParent(requested) {
  const configuredTemp = resolve(tmpdir()), canonicalTemp = realpathSync(configuredTemp);
  let path = resolve(requested || canonicalTemp);
  // On macOS the system tmpdir usually goes through /var -> /private/var.
  if (within(configuredTemp, path)) path = resolve(canonicalTemp, relative(configuredTemp, path));
  const root = parse(path).root; let current = root;
  for (const part of path.slice(root.length).split(sep).filter(Boolean)) {
    current = join(current, part);
    const st = lstatSync(current);
    const systemTmp = process.platform === 'darwin' && current === '/tmp' && st.isSymbolicLink() && realpathSync(current) === '/private/tmp';
    if (st.isSymbolicLink() && !systemTmp) throw Error('--output must be an existing directory without a user symbolic link.');
  }
  if (!statSync(path).isDirectory()) throw Error('--output must be an existing directory.');
  const actual = realpathSync(path);
  const temporary = [tmpdir(), ...(process.platform === 'win32' ? [] : ['/tmp', '/private/tmp'])]
    .filter(path => existsSync(path)).map(path => realpathSync(path));
  let ancestor = actual, hasGitMarker = false;
  while (true) {
    if (lstatSync(join(ancestor, '.git'), { throwIfNoEntry: false })) { hasGitMarker = true; break; }
    const parent = dirname(ancestor);
    if (parent === ancestor) break;
    ancestor = parent;
  }
  if (temporary.some(root => within(root, actual)) && !hasGitMarker) return actual;
  throw Error('--output must be a temporary directory outside Git repositories.');
}

export function command(file, args, cwd, env, timeout = 180000) {
  return new Promise(resolvePromise => {
    let child;
    try { child = spawn(file, args, { cwd, env, windowsHide: true, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (error) { resolvePromise({ status: null, signal: null, error: error.message, stdout: '', stderr: '' }); return; }
    const stdout = [], stderr = []; let bytes = 0, error = null, exceeded = false, timedOut = false, settled = false, stopTimer;
    const settle = (status, signal) => {
      if (settled) return;
      settled = true; clearTimeout(timer); clearTimeout(stopTimer);
      child.stdout?.destroy(); child.stderr?.destroy();
      resolvePromise({ status, signal, error, timedOut, exceeded, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') });
    };
    const stop = reason => {
      if (timedOut || exceeded || settled) return;
      if (reason === 'timeout') timedOut = true; else exceeded = true;
      // The group was created for this child; never signal the runner's own group.
      if (child.exitCode === null && child.signalCode === null && child.pid) {
        try {
          if (process.platform === 'win32') child.kill('SIGKILL');
          else process.kill(-child.pid, 'SIGKILL');
        } catch (err) { if (err.code !== 'ESRCH') error = err.message; }
      }
      child.stdout?.destroy(); child.stderr?.destroy();
      stopTimer = setTimeout(() => settle(null, null), 500);
    };
    const collect = (which, chunk) => {
      if (settled || timedOut || exceeded) return;
      const remaining = 16 * 1024 * 1024 - bytes;
      const part = chunk.subarray(0, remaining);
      if (part.length) (which === 'stdout' ? stdout : stderr).push(Buffer.from(part));
      bytes += part.length;
      if (part.length < chunk.length) stop('exceeded');
    };
    child.stdout.on('data', chunk => collect('stdout', chunk));
    child.stderr.on('data', chunk => collect('stderr', chunk));
    child.stdout.on('error', () => {}); child.stderr.on('error', () => {});
    child.on('error', err => { error = err.message; });
    const timer = setTimeout(() => stop('timeout'), timeout);
    child.on('close', settle);
  });
}

const snapshot = (root, path) => {
  const parts = path.split('/'); let current = root; const directories = {};
  const rootStat = lstatSync(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) throw Error('The fixture root is not a regular directory.');
  directories['.'] = { type: 'directory', mode: rootStat.mode & modeMask };
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const st = lstatSync(current);
    if (st.isSymbolicLink()) throw Error(`Symbolic link in a monitored path: ${parts.slice(0, index + 1).join('/')}`);
    if (index < parts.length - 1) {
      if (!st.isDirectory()) throw Error(`Ancestor is not a directory: ${parts.slice(0, index + 1).join('/')}`);
      directories[parts.slice(0, index + 1).join('/')] = { type: 'directory', mode: st.mode & modeMask };
    } else {
      if (!st.isFile()) throw Error(`Fixture is not a regular file: ${path}`);
      return { sha256: sha(readFileSync(current)), mode: st.mode & modeMask, directories };
    }
  }
  throw Error(`Empty path: ${path}`);
};

// Captures presence and bytes of the configured Cursor sidecars at each end of
// a run. It does not authenticate the package or detect transient alterations.
export function cursorSidecarSnapshot(pkg, metadataName) {
  if (metadataName == null) return {};
  if (typeof metadataName !== 'string' || !/^[a-z0-9][a-z0-9._-]*\.ya?ml$/i.test(metadataName)) throw Error('Invalid Cursor metadata name.');
  const base = '.pbai4devs/rules', result = {};
  try {
    let current = pkg;
    for (const part of base.split('/')) {
      current = join(current, part);
      const info = lstatSync(current);
      if (info.isSymbolicLink() || !info.isDirectory()) throw Error('The rules directory cannot be verified.');
    }
    const visit = relativePath => {
      const absolute = join(pkg, ...relativePath.split('/')), info = lstatSync(absolute);
      if (info.isSymbolicLink()) throw Error('Symbolic link in the package rules.');
      if (info.isDirectory()) {
        if (posix.basename(relativePath).toLowerCase() === metadataName.toLowerCase()) throw Error('The Cursor sidecar is not a regular file.');
        for (const name of readdirSync(absolute).sort()) visit(`${relativePath}/${name}`);
      } else if (posix.basename(relativePath).toLowerCase() === metadataName.toLowerCase()) {
        if (!info.isFile()) throw Error('The Cursor sidecar is not a regular file.');
        result[`cursorSidecar:${relativePath}`] = { path: absolute, sha256: sha(readProvenanceFile(absolute)) };
      }
    };
    visit(base);
    return result;
  } catch {
    return { 'cursorSidecar:inventory': { path: join(pkg, base), error: 'E_SIDECAR_INVENTORY' } };
  }
}

function snapshotRefs(root) {
  const refs = {};
  const git = lstatSync(join(root, '.git'));
  if (!git.isDirectory() || git.isSymbolicLink()) throw Error('.git is not a regular directory.');
  const visit = path => {
    const file = join(root, path), st = lstatSync(file);
    if (st.isSymbolicLink()) throw Error(`Symbolic link in a ref: ${path}`);
    if (st.isDirectory()) {
      refs[path] = { type: 'directory', mode: st.mode & modeMask };
      for (const name of readdirSync(file).sort()) visit(`${path}/${name}`);
    } else if (st.isFile()) refs[path] = { type: 'file', ...snapshot(root, path) };
    else throw Error(`Invalid type in a ref: ${path}`);
  };
  visit('.git/refs');
  return refs;
}

const catalogTypes = ['skills', 'agents', 'commands', 'rules'];
const safePath = path => typeof path === 'string' && !isAbsolute(path) && !path.includes('\\') && path.split('/').every(part => part && part !== '.' && part !== '..');
const generatedPointer = /^---\r?\n(?:(?!---(?:\r?\n|$))[^\r\n]*\r?\n)*---\r?\n\r?\n# [^\r\n]+\r?\n\r?\n<!-- (?:generated: sync-agents|gerado: sincronizar-agentes) -->\r?\n(?:(?:Read and follow|Leia e siga) )?@?\[(?:source|origem)\]\(([^)\r\n]+)\)\.?\r?\n?$/;

function sourceTrigger(bytes) {
  const text = bytes.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(bytes)) return null;
  const header = /^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!header) return null;
  const fields = header[1].split(/\r?\n/).map(line => /^([a-z_][a-z0-9_]*): ([^\r\n]+)$/.exec(line));
  if (fields.some(field => field === null) || new Set(fields.map(field => field[1])).size !== fields.length) return null;
  const trigger = fields.find(field => field[1] === 'trigger')?.[2];
  return ['always_on', 'model_decision', 'manual', 'glob'].includes(trigger) ? trigger : null;
}

function ownRuleSource(root, entry, humanPaths) {
  if (humanPaths.has(entry.path)) return null;
  const source = readProvenanceFile(join(root, entry.path));
  return sha(source) === entry.sha256 && sourceTrigger(source) === entry.trigger ? source : null;
}

// Only certify the observable generated rule tree. Unknown files or import
// forms cannot be used to establish that the source has no native route.
function claudeRuleOrigins(root, state) {
  const origins = new Set();
  function visit(path) {
    const info = lstatSync(join(root, path), { throwIfNoEntry: false });
    if (!info || !info.isDirectory() || info.isSymbolicLink()) return false;
    for (const child of readdirSync(join(root, path), { withFileTypes: true })) {
      const target = `${path}/${child.name}`;
      if (child.isDirectory()) { if (!visit(target)) return false; continue; }
      if (!child.isFile() || child.isSymbolicLink() || !/\.md$/i.test(target)) return false;
      const bytes = readProvenanceFile(join(root, target));
      const text = bytes.toString('utf8');
      if (!Buffer.from(text, 'utf8').equals(bytes)) return false;
      const href = generatedPointer.exec(text)?.[1];
      if (!href || state.files[target] !== sha(bytes)) return false;
      const origin = posix.normalize(posix.join(posix.dirname(target), decodeURIComponent(href)));
      if (!safePath(origin) || !origin.startsWith('.pbai4devs/rules/')) return false;
      snapshot(root, origin);
      origins.add(realpathSync.native(join(root, origin)));
    }
    return true;
  }
  const claude = lstatSync(join(root, '.claude'), { throwIfNoEntry: false });
  if (claude && (!claude.isDirectory() || claude.isSymbolicLink())) return null;
  if (claude && lstatSync(join(root, '.claude/rules'), { throwIfNoEntry: false }) && !visit('.claude/rules')) return null;
  for (const guide of ['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md']) {
    if (!lstatSync(join(root, guide), { throwIfNoEntry: false })) continue;
    const bytes = readProvenanceFile(join(root, guide)), text = bytes.toString('utf8');
    if (!Buffer.from(text, 'utf8').equals(bytes)) return null;
    const imports = text.split(/\r?\n/).filter(line => line.includes('@'));
    if (imports.some(line => guide !== 'CLAUDE.md' || line.trim() !== '@AGENTS.md')) return null;
  }
  return origins;
}

function inspectClaudeOmission(root, entry, state, humanPaths, outcome) {
  if (!['manual', 'model_decision', 'glob'].includes(entry.trigger) || !ownRuleSource(root, entry, humanPaths)) return null;
  const target = `.claude/${entry.path.slice('.pbai4devs/'.length)}`;
  const omissions = outcome.scopeOmissions?.filter(item => item?.source === entry.path || item?.target === target);
  const omission = omissions?.[0];
  if (omissions?.length !== 1 || omission.source !== entry.path || omission.target !== target
    || omission.trigger !== entry.trigger || omission.status !== 'explicit-reference-planned') return null;
  if (outcome.retainedClaudeRules?.length) return null;
  if (Object.hasOwn(state.files, target) || Object.hasOwn(state.blocks || {}, target)) {
    throw Error(`The omitted Claude rule is still in the state: ${target}.`);
  }
  const manifest = readProvenanceFile(join(root, '.pbai4devs/mirrors.conf')).toString('utf8').split(/\r?\n/);
  const nativeAlias = manifest.some(line => {
    const [kind, destination, source] = line.split('|').map(part => part.trim());
    return kind === 'native' && destination?.startsWith('.claude/rules/') && (destination === target || source === entry.path);
  });
  if (nativeAlias) throw Error(`The omitted Claude rule is still in the manifest: ${target}.`);
  const origins = claudeRuleOrigins(root, state);
  if (!origins) return null;
  if (lstatSync(join(root, target), { throwIfNoEntry: false }) || origins.has(realpathSync.native(join(root, entry.path)))) {
    throw Error(`The Claude rule for explicit reading still has a native route: ${target}.`);
  }
  return { client: 'claude', source: entry.path, target, mode: 'explicit-source-only' };
}

// Only certify the simple, generated frontmatter whose origin is unchanged.
// Sidecars and human content require separate scope analysis.
export function inspectGeneratedRuleScope({ path, entry, content, sourceMatches, hasMetadata }) {
  if (!(path.endsWith('.mdc') || path.endsWith('.instructions.md'))) return 'not-applicable';
  if (!sourceMatches || hasMetadata || !entry || typeof entry.description !== 'string'
    || !['always_on', 'model_decision', 'manual', 'glob'].includes(entry.trigger)
    || entry.trigger === 'glob' && (typeof entry.globs !== 'string' || !entry.globs)) return 'not-verified';
  let expected;
  if (path.endsWith('.mdc')) {
    expected = `---\ndescription: ${JSON.stringify(entry.trigger === 'manual' ? '' : entry.description)}\nalwaysApply: ${entry.trigger === 'always_on'}\n${entry.trigger === 'glob' ? `globs: ${JSON.stringify(entry.globs)}\n` : ''}---\n`;
  } else {
    if (!['always_on', 'glob'].includes(entry.trigger)) return 'not-verified';
    expected = `---\napplyTo: ${JSON.stringify(entry.trigger === 'glob' ? entry.globs : '**')}\n---\n`;
  }
  return content.startsWith(expected) ? 'verified' : 'mismatch';
}

// Checks byte fidelity only; matching YAML does not prove its semantics or
// native activation.
const cursorSidecarHeader = /^---\ndescription: ([^\r\n]+)\nalwaysApply: (true|false)\n---\n$/;

export function compareCursorSidecar({ path, metadata, content }) {
  if (!path.endsWith('.mdc') || !Buffer.isBuffer(metadata) || typeof content !== 'string') return 'not-verified';
  const text = metadata.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(metadata)
    || !cursorSidecarHeader.test(text)) return 'not-verified';
  return content.startsWith(text) ? 'matches' : 'mismatch';
}

// Cursor documents alwaysApply: true as unconditional, and a nonempty
// description without a glob with alwaysApply: false as Apply Intelligently.
// Restrict certification to the two-field scalar form proven here.
export function inspectCursorSidecarScope({ path, entry, source, metadata, content }) {
  const fidelity = compareCursorSidecar({ path, metadata, content });
  if (fidelity !== 'matches') return fidelity;
  const [, description, alwaysApply] = cursorSidecarHeader.exec(metadata.toString('utf8'));
  if (!/^\p{L}[\p{L}\p{M}\p{N} .,/()'_-]*$/u.test(description)
    || /^(?:true|false|null|yes|no|on|off|y|n)$/i.test(description.trim())) return 'not-verified';
  const trigger = Buffer.isBuffer(source) ? sourceTrigger(source) : null;
  if (!trigger || trigger !== entry.trigger) return 'not-verified';
  if (alwaysApply === 'true') return trigger === 'always_on' ? 'always-apply' : 'mismatch';
  return trigger === 'model_decision' ? 'apply-intelligently' : 'mismatch';
}

const inventoryCache = new Map();
function packageInventory(pkg) {
  if (!inventoryCache.has(pkg)) inventoryCache.set(pkg, (async () => {
    const builder = '.pbai4devs/scripts/lib/catalog.mjs', policyFile = '.pbai4devs/templates/clients/ADAPTERS.json';
    snapshot(pkg, builder); snapshot(pkg, policyFile);
    const module = await import(pathToFileURL(join(pkg, builder)).href);
    const resourceFile = '.pbai4devs/scripts/lib/resource-path.mjs';
    snapshot(pkg, resourceFile);
    const resourceModule = await import(pathToFileURL(join(pkg, resourceFile)).href);
    if (typeof module.buildCatalog !== 'function') throw Error('The package catalog builder is not supported.');
    const catalog = module.buildCatalog(pkg).catalog;
    const policy = JSON.parse(readFileSync(join(pkg, policyFile), 'utf8'));
    if (policy.schemaVersion !== 1 || !Array.isArray(policy.adapters) || !policy.adapters.length) throw Error('The package adapter policy is invalid.');
    const inventory = {};
    for (const type of catalogTypes) {
      if (!Array.isArray(catalog[type]) || !catalog[type].length) throw Error(`The source catalog is empty: ${type}.`);
      inventory[type] = catalog[type].map(entry => {
        if (!safePath(entry.path) || !entry.path.startsWith(`.pbai4devs/${type}/`) || typeof entry.name !== 'string' || !entry.name || !/^[A-Za-z0-9._-]+$/.test(entry.name)) throw Error(`Invalid catalog entry: ${entry.path}`);
        return { ...entry, sha256: snapshot(pkg, entry.path).sha256 };
      });
    }
    return { inventory, policy: policy.adapters, pkg, buildCatalog: module.buildCatalog, resourcePath: resourceModule.clientResourcePath };
  })());
  return inventoryCache.get(pkg);
}

function skillDestination(adapter, entry) {
  const format = adapter.formats?.skills || 'grouped';
  const root = format === 'none' ? adapter.skillFallback : adapter.root;
  if (typeof root !== 'string' || !/^\.[a-z0-9][a-z0-9-]*$/.test(root)) throw Error(`Invalid skills root: ${adapter.id}.`);
  if (format === 'flat') return `${root}/skills/${posix.basename(posix.dirname(entry.path))}/SKILL.md`;
  if (format === 'grouped' || format === 'none') return `${root}/${entry.path.slice('.pbai4devs/'.length)}`;
  throw Error(`Unknown skills format: ${adapter.id}/${format}.`);
}

// Copilot commands share the flat skill namespace. Reserve all catalog
// names before assigning an alternate name to a command that collides.
function copilotCommandPaths(inventory) {
  const slug = entry => posix.basename(posix.dirname(entry.path));
  const prefix = 'command-';
  const taken = new Set(inventory.skills.map(entry => slug(entry).toLowerCase()));
  const reserved = new Set(inventory.commands.map(slug));
  const result = new Map();
  for (const entry of inventory.commands) {
    const base = slug(entry);
    if (base.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(base)) throw Error(`Invalid Copilot command name: ${entry.path}.`);
    let name = base;
    if (taken.has(name)) {
      for (let i = 1; ; i++) {
        const suffix = i === 1 ? '' : `-${i}`;
        const stem = base.slice(0, 64 - prefix.length - suffix.length).replace(/-+$/, '');
        name = prefix + stem + suffix;
        if (!taken.has(name) && !reserved.has(name)) break;
      }
    }
    taken.add(name);
    result.set(entry.path, { initial: `skills/${base}/SKILL.md`, destination: `.github/skills/${name}/SKILL.md` });
  }
  return result;
}

// A command projected as a skill must remain explicitly invoked. Compare
// the full generated header so duplicate or additional fields fail too.
export function matchesCopilotCommandHeader(path, description, content) {
  if (typeof description !== 'string') return false;
  const name = posix.basename(posix.dirname(path));
  const summary = [...description].slice(0, 1024).join('');
  const expected = `---\nname: ${JSON.stringify(name)}\ndescription: ${JSON.stringify(summary)}\ndisable-model-invocation: true\n---\n`;
  return content.replaceAll('\r\n', '\n').startsWith(expected);
}

// Check the installed role against the package, independently of the
// synchronizer. Keep the strict pointer grammar for the rest of the file.
export function verifyClaudeProfile(content, profile, override) {
  const normalized = profile.replaceAll('\r\n', '\n');
  const header = /^---\n[\s\S]+?\n---\n/;
  const expected = override?.replaceAll('\r\n', '\n') ?? normalized.match(header)?.[0];
  const native = content.replaceAll('\r\n', '\n');
  if (!expected || native.match(header)?.[0] !== expected) throw Error('Claude agent header differs from the supplied profile.');
  const [heading, first] = normalized.replace(header, '').trim().split('\n\n');
  const role = first?.split('\n').join(' ').trim();
  if (!role || !/^[\p{L}\p{N}][\p{L}\p{N} ,.'’!?():;-]{0,499}$/u.test(role)) return native;
  const prefix = expected + '\n' + heading + '\n\n';
  if (!native.startsWith(prefix + role + '\n\n')) throw Error('Claude agent role differs from the supplied profile.');
  return prefix + native.slice(prefix.length + role.length + 2);
}

function inspectInstallation(root, version, selection, packageData, humanPaths, expectedDocuments, outcome) {
  const { inventory, policy, pkg, resourcePath, buildCatalog } = packageData;
  const coverage = { status: 'verified', notVerified: [], checked: { skills: 0, agents: 0, commands: 0, rules: 0 } };
  const readJson = path => { snapshot(root, path); return JSON.parse(readFileSync(join(root, path), 'utf8')); };
  const state = readJson('.pbai4devs/state/agentdevkit.json');
  const requested = new Set(selection.split(',').map(id => {
    const matches = policy.filter(adapter => adapter?.id === id || adapter?.aliases?.includes(id));
    if (matches.length !== 1) throw Error(`Adapter not found or ambiguous: ${id}.`);
    return matches[0].id;
  }));
  if (state.schemaVersion !== 1 || state.version !== version || !Array.isArray(state.clients) || [...state.clients].sort().join(',') !== [...requested].sort().join(',')) throw Error('The installed state does not confirm the version and the selected agents.');
  if (!state.files || Array.isArray(state.files) || typeof state.files !== 'object' || !Object.keys(state.files).length) throw Error('The installed state has no managed files.');
  const catalog = readJson('.pbai4devs/catalog.json'), actualSources = buildCatalog(root).catalog;
  for (const type of catalogTypes) {
    if (!Array.isArray(catalog[type])) throw Error(`The installed catalog has no ${type}.`);
    if (!Array.isArray(actualSources[type])) throw Error(`Invalid installed sources: ${type}.`);
    const key = entry => JSON.stringify([entry.id, entry.name, entry.path]);
    if (JSON.stringify(catalog[type].map(key).sort()) !== JSON.stringify(actualSources[type].map(key).sort())) throw Error(`The catalog does not match the sources: ${type}.`);
    const installed = new Set(catalog[type].map(entry => entry.path));
    for (const entry of inventory[type]) {
      if (!installed.has(entry.path)) throw Error(`The installed catalog omits ${entry.path}.`);
      const actual = snapshot(root, entry.path);
      if (!humanPaths.has(entry.path) && (actual.sha256 !== entry.sha256 || state.files[entry.path] !== actual.sha256)) throw Error(`The installed source differs: ${entry.path}.`);
    }
  }
  if (!state.files['.pbai4devs/catalog.json']) throw Error('The catalog is missing from the state.');
  for (const type of ['skills', 'agents', 'rules']) {
    const path = `.pbai4devs/${type}.json`, index = readJson(path);
    if (!state.files[path] || !Array.isArray(index.entries)) throw Error(`Invalid index: ${path}.`);
    const expected = catalog[type].map(entry => type === 'skills' ? posix.dirname(entry.path) : entry.path).sort();
    const actual = index.entries.map(entry => entry?.path).sort();
    if (actual.some(path => !safePath(path)) || JSON.stringify(expected) !== JSON.stringify(actual)) throw Error(`Incomplete or different index: ${path}.`);
  }
  const selected = new Set(requested);
  for (const id of selected) {
    const adapter = policy.find(item => item?.id === id);
    if (!adapter) throw Error(`Adapter not found: ${id}.`);
    for (const dependency of adapter.requires || []) selected.add(dependency);
  }
  for (const path of ['.pbai4devs/.gitignore', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
    const full = join(root, path);
    if (!existsSync(full)) continue;
    snapshot(root, path);
    const content = readFileSync(full, 'utf8');
    if ((content.includes('<!-- BEGIN AGENTDEVKIT -->') || content.includes('# BEGIN AGENT IGNORE')) && !state.blocks?.[path] && !state.files[path]) throw Error(`Managed block missing from the state: ${path}.`);
  }
  for (const [path, original] of Object.entries(expectedDocuments)) {
    if (!readFileSync(join(root, path)).equals(Buffer.from(original)) && !state.blocks?.[path]) throw Error(`Managed block missing from the state: ${path}.`);
  }
  for (const id of selected) {
    const matches = policy.filter(adapter => adapter?.id === id);
    if (matches.length !== 1) throw Error(`Adapter not found: ${id}.`);
    const adapter = matches[0];
    const commands = id === 'copilot' && adapter.root === '.github' && adapter.formats?.commands === 'command-skill'
      ? copilotCommandPaths(inventory) : null;
    for (const type of catalogTypes) for (const entry of inventory[type]) {
      const format = adapter.formats?.[type] || 'grouped';
      const command = type === 'commands' && commands?.get(entry.path);
      let path, hasMetadata = false, metadata = null, packageMetadata = null;
      if (type === 'skills') path = skillDestination(adapter, entry);
      else if (typeof resourcePath !== 'function') { coverage.notVerified.push(`${id}/${type}: destination function not available`); continue; }
      else {
        const metadataName = type === 'rules' ? adapter.ruleMetadata : type === 'agents' ? adapter.agentMetadata : null;
        if (metadataName != null && (typeof metadataName !== 'string' || !/^[a-z0-9][a-z0-9._-]*\.ya?ml$/i.test(metadataName))) throw Error(`Invalid metadata name for ${id}/${type}.`);
        metadata = metadataName && `${posix.dirname(entry.path)}/${metadataName}`;
        hasMetadata = Boolean(metadata && existsSync(join(pkg, metadata)));
        if (hasMetadata) packageMetadata = snapshot(pkg, metadata);
        const relativeTarget = resourcePath(entry.path, type, format, adapter.root, entry, Boolean(hasMetadata));
        if (command && relativeTarget !== command.initial) throw Error(`Invalid Copilot command destination for ${entry.path}.`);
        if (relativeTarget === null) {
          const proof = id === 'claude' && adapter.root === '.claude' && type === 'rules' && format === 'grouped' && !hasMetadata
            ? inspectClaudeOmission(root, entry, state, humanPaths, outcome) : null;
          if (proof) (coverage.ruleScopes ??= []).push(proof);
          else coverage.notVerified.push(`${id}/${type}: native scope not proven for ${entry.path}`);
          continue;
        }
        path = command ? command.destination : `${adapter.root}/${relativeTarget}`;
        if (id === 'gemini' && type === 'commands') path = path.replace(/\.md$/, '.toml');
      }
      if (!safePath(path)) throw Error(`Invalid destination: ${path}.`);
      const target = snapshot(root, path);
      const content = readFileSync(join(root, path), 'utf8');
      if (path.endsWith('.toml')) {
        const lines = content.trimEnd().split(/\r?\n/);
        let description, prompt;
        try { description = JSON.parse(lines[1]?.slice('description = '.length)); prompt = JSON.parse(lines[2]?.slice('prompt = '.length)); } catch { /* invalid format */ }
        if (lines.length !== 3 || !['# generated: sync-agents', '# gerado: sincronizar-agentes'].includes(lines[0]) || !lines[1]?.startsWith('description = ') || typeof description !== 'string' || !lines[2]?.startsWith('prompt = ') || prompt !== `@{${entry.path}}\n\n{{args}}` || !state.files[path]) throw Error(`Missing or different TOML pointer: ${id}/${path}.`);
        coverage.checked[type]++; continue;
      }
      if (Object.hasOwn(expectedDocuments, path)) {
        if (content === expectedDocuments[path]) coverage.notVerified.push(`${id}/${type}: user destination kept ${path}`);
        else if (!state.blocks?.[path]) throw Error(`Managed block missing from the state: ${path}.`);
        else coverage.checked[type]++;
        if (type === 'rules' && (path.endsWith('.mdc') || path.endsWith('.instructions.md'))) coverage.notVerified.push(`${id}/rules: user scope not verified for ${path}`);
        continue;
      }
      const claudeProfile = id === 'claude' && type === 'agents' && !humanPaths.has(entry.path);
      const pointer = claudeProfile ? verifyClaudeProfile(content, readProvenanceFile(join(pkg, entry.path)).toString('utf8'),
        hasMetadata ? readProvenanceFile(join(pkg, metadata)).toString('utf8') : null) : content;
      const link = generatedPointer.exec(pointer);
      if (!link || resolve(dirname(join(root, path)), decodeURIComponent(link[1])) !== join(root, entry.path) || !state.files[path]) throw Error(`Missing or different native pointer: ${id}/${path}.`);
      if (command && !matchesCopilotCommandHeader(path, entry.description, content)) throw Error(`Invalid Copilot command header: ${path}.`);
      coverage.checked[type]++;
      if (type === 'rules' && (path.endsWith('.mdc') || path.endsWith('.instructions.md'))) {
        let scope = inspectGeneratedRuleScope({ path, entry, content, hasMetadata, sourceMatches: !humanPaths.has(entry.path) && snapshot(root, entry.path).sha256 === entry.sha256 });
        if (id === 'cursor' && hasMetadata && !humanPaths.has(metadata) && existsSync(join(root, metadata))) {
          const localMetadata = snapshot(root, metadata);
          if (localMetadata.sha256 === packageMetadata.sha256 && state.files[metadata] === localMetadata.sha256) {
            const metadataBytes = readFileSync(join(root, metadata));
            if (sha(metadataBytes) === localMetadata.sha256) {
              if (compareCursorSidecar({ path, metadata: metadataBytes, content }) === 'mismatch') {
                throw Error(`Cursor front matter differs from the installed sidecar: ${path}.`);
              }
              const mode = inspectCursorSidecarScope({ path, entry, source: ownRuleSource(root, entry, humanPaths), metadata: metadataBytes, content });
              if (mode === 'mismatch') throw Error(`The Cursor sidecar mode differs from the source rule: ${path}.`);
              if (mode !== 'not-verified' && state.files[path] === target.sha256) {
                (coverage.ruleScopes ??= []).push({ client: id, source: entry.path, target: path, mode, metadata });
                scope = 'verified';
              }
            }
          }
        }
        if (scope === 'mismatch') throw Error(`Scope metadata differs: ${id}/${path}.`);
        if (scope !== 'verified') coverage.notVerified.push(`${id}/rules: scope metadata not verified for ${path}`);
      }
    }
  }
  if (!state.blocks || Array.isArray(state.blocks) || typeof state.blocks !== 'object') throw Error('The state has no map of managed blocks.');
  for (const [path, hash] of Object.entries(state.blocks)) {
    if (!safePath(path) || !/^[a-f0-9]{64}$/.test(hash)) throw Error(`Invalid managed block: ${path}.`);
    snapshot(root, path);
    const content = readFileSync(join(root, path));
    let digest;
    if (path.endsWith('.toml')) digest = tomlManagedBlockDigest(content);
    else if (path === '.gitignore' || path.endsWith('/.gitignore')) {
      const first = path === '.gitignore' ? '# BEGIN AGENTDEVKIT' : '# BEGIN AGENT IGNORE';
      const last = path === '.gitignore' ? '# END AGENTDEVKIT' : '# END AGENT IGNORE';
      const text = content.toString('utf8'), start = text.indexOf(first), end = text.indexOf(last);
      if (start < 0 || end < start || text.indexOf(first, start + first.length) !== -1 || text.indexOf(last, end + last.length) !== -1) throw Error(`Invalid markers: ${path}.`);
      digest = sha(text.slice(start, end + last.length));
    } else digest = managedBlockDigest(content);
    if (digest !== hash) throw Error(`Block hash differs: ${path}.`);
  }
  const files = Object.entries(state.files);
  for (const [path, hash] of files) {
    if (!safePath(path) || !/^[a-f0-9]{64}$/.test(hash) || snapshot(root, path).sha256 !== hash) throw Error(`Invalid managed file: ${path}.`);
  }
  if (!files.some(([path]) => !path.startsWith('.pbai4devs/'))) throw Error('The state has no managed client pointers.');
  if (coverage.notVerified.length) coverage.status = 'not-verified';
  return { clients: state.clients, files: files.length, coverage, fingerprint: sha(JSON.stringify({ files: Object.fromEntries(files.sort(([a], [b]) => a.localeCompare(b))), blocks: state.blocks })) };
}

export async function projectCase(item, directory, cli, version, env, runCommand = command, { diagnoseExclude = false } = {}) {
  const id = `${String(item.number).padStart(2, '0')}-${item.kind}`;
  const caseDirectory = join(directory, id); mkdirSync(caseDirectory);
  const root = join(caseDirectory, 'project'); mkdirSync(root);
  const put = (path, value) => { const file = join(root, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, value, { flag: 'wx' }); };
  const staged = `human staged ${item.selection}\n`, unstaged = `${staged}human unstaged\n`;
  const humanDocuments = {
    'AGENTS.md': '# Team\n\nExclusive human instruction.\n',
    'CLAUDE.md': '# Team Claude\n\nHuman decisions kept.\n',
    '.claude/skills/create-skill/SKILL.md': '---\nname: create-skill\ndescription: The team process.\n---\n\n# Create skill\n\nDo not replace.\n',
  };
  const humanHubSkills = {
    '.pbai4devs/skills/team/own-skill/SKILL.md': '---\nname: own-skill\ndescription: Additional team skill.\n---\n\n# Own skill\n\nHuman content kept.\n',
    '.pbai4devs/skills/project/create-skill/SKILL.md': '---\nname: create-skill\ndescription: Own human process.\n---\n\n# Create skill\n\nKeep this human source.\n',
  };
  const expectedDocuments = item.kind === 'existing' ? { ...humanDocuments } : {};
  // The exact line a managed block may add. Earlier releases wrote it in Portuguese.
  const managedBodies = {
    'AGENTS.md': ['Read and follow', 'Leia e siga'].map(follow => `${follow} [.pbai4devs/INSTRUCTIONS.md](.pbai4devs/INSTRUCTIONS.md).`),
    'CLAUDE.md': ['@AGENTS.md'],
    ...Object.fromEntries([['.claude/skills/create-skill/SKILL.md', '../../..'], ['.agents/skills/project/create-skill/SKILL.md', '../../../..']]
      .map(([path, up]) => [path, [['Read and follow', 'source'], ['Leia e siga', 'origem']]
        .map(([follow, label]) => `${follow} [${label}](${up}/.pbai4devs/skills/project/create-skill/SKILL.md).`)])),
  };
  // The variants add real user data and native paths that already exist.
  // The last variant includes an intentional collision with a managed destination.
  const fixture = item.fixture ?? 0;
  const extraFiles = {};
  if (fixture > 0) {
    extraFiles[`human/round-${item.round ?? 1}/case-${item.number}.txt`] = `Human content ${item.number} (${item.selection})\n`;
    if (item.kind === 'existing' || fixture === 3) {
      const native = [null, '.cursor/rules/team.mdc', '.gemini/commands/team.toml', '.agents/skills/project/create-skill/SKILL.md'][fixture];
      extraFiles[native] = fixture === 2 ? 'description = "Human command"\nprompt = "Keep"\n' : `# Human configuration ${item.number}\nKeep the team content.\n`;
      if (fixture === 3) expectedDocuments[native] = extraFiles[native];
    }
  }
  for (const [path, content] of Object.entries(extraFiles)) put(path, content);
  put('.gitignore', '# human rule\nprivate-data/\n');
  put('HUMAN-STAGED.txt', staged);
  put('HUMAN-UNTRACKED.txt', 'Untracked human file.\n');
  if (item.kind === 'existing') {
    for (const [path, content] of Object.entries(humanDocuments)) put(path, content);
    put('.claude/settings.json', '{"human":"keep"}\n');
    put('.claude/skills/team/SKILL.md', '---\nname: team\ndescription: Own.\n---\n\n# Team\n');
    for (const [path, content] of Object.entries(humanHubSkills)) put(path, content);
    put('src/main.js', 'export const human = true;\n');
  }
  const initialPaths = [...Object.keys(extraFiles), '.gitignore', 'HUMAN-STAGED.txt', 'HUMAN-UNTRACKED.txt', ...(item.kind === 'existing' ? [...Object.keys(humanDocuments), ...Object.keys(humanHubSkills), '.claude/settings.json', '.claude/skills/team/SKILL.md', 'src/main.js'] : [])];
  const initial = Object.fromEntries(initialPaths.map(path => [path, snapshot(root, path)]));
  writeFileSync(join(caseDirectory, 'SETUP.json'), JSON.stringify(initial, null, 2) + '\n', { flag: 'wx' });
  const operations = [];
  const invoke = async (label, file, args) => {
    const result = await runCommand(file, args, root, env);
    const stem = join(caseDirectory, `${label}`);
    writeFileSync(`${stem}.stdout.log`, result.stdout, { flag: 'wx' });
    writeFileSync(`${stem}.stderr.log`, result.stderr, { flag: 'wx' });
    operations.push({ label, args, status: result.status, signal: result.signal, error: result.error, timedOut: result.timedOut, exceeded: result.exceeded,
      stdout: `${stem}.stdout.log`, stderr: `${stem}.stderr.log`, stdoutSha256: sha(result.stdout), stderrSha256: sha(result.stderr) });
    return result;
  };
  const good = r => r.status === 0 && !r.error && !r.timedOut && !r.exceeded;
  let baseline = null, preservation = null, issue = null, inventory = null, installedBaseline = null, excludeOriginal = null, acceptedExclude = null;
  const diagnostic = { enabled: diagnoseExclude, triggered: false, initialIssue: null, stopReason: null, continuedWithUnverifiedMapping: false };
  const optionalSnapshot = path => {
    try { return snapshot(root, path); }
    catch (error) { if (error.code === 'ENOENT' && error.path === join(root, path)) return null; return { error: error.message }; }
  };
  const assess = () => {
    const after = {};
    for (const path of Object.keys(baseline.unchanged)) {
      try { after[path] = snapshot(root, path); } catch (error) { after[path] = { error: error.message }; }
    }
    const documents = {};
    for (const [path, content] of Object.entries(expectedDocuments)) {
      try { const original = Buffer.from(content), documentAfter = snapshot(root, path), actual = readFileSync(join(root, path)); const managed = (managedBodies[path] ?? []).map(body => Buffer.from(`\n<!-- BEGIN AGENTDEVKIT -->\n${body}\n<!-- END AGENTDEVKIT -->\n`)); documents[path] = { after: documentAfter, originalPrefixPreserved: actual.subarray(0, original.length).equals(original), allowedContent: actual.equals(original) || managed.some(block => actual.equals(Buffer.concat([original, block]))), modePreserved: documentAfter.mode === baseline.documents[path].mode, directoriesPreserved: JSON.stringify(documentAfter.directories) === JSON.stringify(baseline.documents[path].directories) }; }
      catch (error) { documents[path] = { error: error.message, originalPrefixPreserved: false, allowedContent: false, modePreserved: false, directoriesPreserved: false }; }
    }
    const uncertain = operations.some(operation => operation.timedOut || operation.exceeded || operation.signal);
    const observedUnchanged = Object.keys(baseline.unchanged).every(path => JSON.stringify(baseline.unchanged[path]) === JSON.stringify(after[path]));
    const optional = Object.fromEntries(Object.keys(baseline.optional).map(path => [path, optionalSnapshot(path)]));
    const observedOptionalUnchanged = Object.keys(baseline.optional).every(path => JSON.stringify(baseline.optional[path]) === JSON.stringify(optional[path]));
    let refs; try { refs = snapshotRefs(root); } catch (error) { refs = { error: error.message }; }
    const observedRefsUnchanged = JSON.stringify(baseline.refs) === JSON.stringify(refs);
    const observedDocumentsPreserved = Object.values(documents).every(document => document.originalPrefixPreserved && document.allowedContent && document.modePreserved && document.directoriesPreserved);
    return { baseline, after, optional, refs, documents, status: uncertain ? 'not-verified' : 'verified', observedUnchanged, observedOptionalUnchanged, observedRefsUnchanged, observedDocumentsPreserved,
      unchanged: uncertain ? null : observedUnchanged && observedOptionalUnchanged && observedRefsUnchanged, documentsPreserved: uncertain ? null : observedDocumentsPreserved };
  };
  try {
    const init = await invoke('git-init', 'git', ['init', '--quiet']);
    if (!good(init)) throw Error('git init failed; see the log.');
    const exclude = join(root, '.git/info/exclude');
    excludeOriginal = Buffer.concat([readFileSync(exclude), Buffer.from('\n# local human rule\nprivate-local/\n')]);
    writeFileSync(exclude, excludeOriginal);
    if (item.kind === 'existing') {
      const addBase = await invoke('git-add-base', 'git', ['add', '--', '.gitignore', 'AGENTS.md', 'CLAUDE.md', '.claude', '.pbai4devs/skills', 'src/main.js', ...Object.keys(extraFiles)]);
      if (!good(addBase)) throw Error('The first fixture git add failed; see the log.');
      const commit = await invoke('git-commit-base', 'git', ['-c', 'user.name=Fixture Developer', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'test: create synthetic fixture']);
      if (!good(commit)) throw Error('The first fixture commit failed; see the log.');
    }
    const extraHuman = Object.keys(extraFiles).find(path => path.startsWith('human/'));
    const add = await invoke('git-add', 'git', ['add', '--', '.gitignore', 'HUMAN-STAGED.txt', ...(extraHuman ? [extraHuman] : [])]);
    if (!good(add)) throw Error('The fixture git add failed; see the log.');
    writeFileSync(join(root, 'HUMAN-STAGED.txt'), unstaged);
    if (extraHuman && fixture !== 2) writeFileSync(join(root, extraHuman), `${extraFiles[extraHuman]}Change not staged yet.\n`);
    const paths = [...Object.keys(extraFiles).filter(path => !Object.hasOwn(expectedDocuments, path)), '.git/index', '.git/HEAD', '.git/config', '.git/info/exclude', '.gitignore', 'HUMAN-STAGED.txt', 'HUMAN-UNTRACKED.txt', ...(item.kind === 'existing' ? [...Object.keys(humanHubSkills), '.claude/settings.json', '.claude/skills/team/SKILL.md', 'src/main.js'] : [])];
    const head = readFileSync(join(root, '.git/HEAD'), 'utf8').trim();
    const symbolic = /^ref: (refs\/heads\/[A-Za-z0-9._/-]+)$/.exec(head);
    if (!symbolic || symbolic[1].split('/').some(part => !part || part === '.' || part === '..')) throw Error('The synthetic HEAD does not point to a safe branch.');
    const optionalPaths = [`.git/${symbolic[1]}`, '.git/packed-refs'];
    baseline = { unchanged: Object.fromEntries(paths.map(path => [path, snapshot(root, path)])),
      documents: Object.fromEntries(Object.keys(expectedDocuments).map(path => [path, snapshot(root, path)])),
      optional: Object.fromEntries(optionalPaths.map(path => [path, optionalSnapshot(path)])), refs: snapshotRefs(root) };
    if (Object.values(baseline.optional).some(value => value?.error)) throw Error('Could not inspect the fixture refs.');
    writeFileSync(join(caseDirectory, 'BEFORE.json'), JSON.stringify(baseline, null, 2) + '\n', { flag: 'wx' });
    for (const [name, args] of [['init', ['init', '--agents', item.selection]], ['update', ['update']], ['update-force', ['update', '--force']], ['doctor', ['doctor']], ['sync-check', ['sync', '--check']]]) {
      const result = await invoke(name, process.execPath, [cli, ...args, '--target', root, '--json']);
      let json; try { json = JSON.parse(result.stdout); } catch { json = null; }
      const step = operations.at(-1); step.ok = json?.ok ?? null; step.version = json?.version ?? null;
      const stepSnapshot = assess();
      step.preservation = { status: stepSnapshot.status, unchanged: stepSnapshot.unchanged, documentsPreserved: stepSnapshot.documentsPreserved, snapshot: join(caseDirectory, `${name}.snapshot.json`) };
      writeFileSync(step.preservation.snapshot, JSON.stringify(stepSnapshot, null, 2) + '\n', { flag: 'wx' });
      if (!good(result) || json?.ok !== true || json?.version !== version) { diagnostic.stopReason = `${name} failed or did not confirm the requested version.`; issue ??= diagnostic.stopReason; break; }
      if (stepSnapshot.status !== 'verified' || !stepSnapshot.unchanged || !stepSnapshot.documentsPreserved || diagnostic.triggered) {
        const problem = `${name} did not keep the files or could not be verified.`;
        let additive = false, excludeInspected = false;
        if (diagnoseExclude && (name === 'init' || diagnostic.triggered) && stepSnapshot.status === 'verified' && stepSnapshot.documentsPreserved && stepSnapshot.observedOptionalUnchanged && stepSnapshot.observedRefsUnchanged) {
          const key = '.git/info/exclude', original = baseline.unchanged[key], current = stepSnapshot.after[key];
          const others = Object.keys(baseline.unchanged).filter(path => path !== key).every(path => JSON.stringify(baseline.unchanged[path]) === JSON.stringify(stepSnapshot.after[path]));
          if (others && current && !current.error && current.mode === original.mode && JSON.stringify(current.directories) === JSON.stringify(original.directories)) {
            excludeInspected = true;
            // snapshot rejects non-regular links and ancestors before reading.
            const bytes = readFileSync(exclude), tailBytes = bytes.subarray(excludeOriginal.length), tail = tailBytes.toString('utf8');
            const block = /^# BEGIN AGENTDEVKIT LOCAL ([0-9a-f]{16})\n([\s\S]*)# END AGENTDEVKIT LOCAL \1\n$/.exec(tail);
            const expectedId = sha(realpathSync(root)).slice(0, 16), expectedBody = expectedLegacyExclude(item, version);
            additive = bytes.subarray(0, excludeOriginal.length).equals(excludeOriginal) && Buffer.from(tail, 'utf8').equals(tailBytes) && Boolean(block) && block[1] === expectedId && Boolean(expectedBody) && sha(block[2]) === expectedBody && (!acceptedExclude || acceptedExclude.equals(tailBytes));
            if (additive && !acceptedExclude) acceptedExclude = Buffer.from(tailBytes);
          }
        }
        if (!additive) {
          diagnostic.excludeRecognition = 'not-verified';
          diagnostic.stopReason = excludeInspected ? `${problem} Unknown or changed legacy exception.` : problem;
          issue ??= diagnostic.stopReason; break;
        }
        diagnostic.excludeRecognition = 'matched-known-bytes';
        if (!diagnostic.triggered) { diagnostic.triggered = true; diagnostic.initialIssue = problem; issue = problem; }
        step.preservation.diagnosticExcludeAdditive = true;
      }
      try {
        inventory ??= await packageInventory(dirname(dirname(cli)));
        step.installation = inspectInstallation(root, version, item.selection, inventory, new Set([...Object.keys(humanHubSkills), ...Object.keys(expectedDocuments)]), expectedDocuments, json);
        if (diagnostic.triggered && step.installation.coverage.status !== 'verified') {
          const missing = step.installation.coverage.notVerified;
          const onlyMissingMapping = typeof inventory.resourcePath !== 'function' && missing.length > 0 && missing.every(reason => /^[a-z0-9-]+\/(?:agents|commands|rules): destination function not available$/.test(reason));
          if (!onlyMissingMapping) throw Error('installation coverage not verified for other reasons');
          diagnostic.continuedWithUnverifiedMapping = true;
        }
        if (!installedBaseline) installedBaseline = step.installation.fingerprint;
        else if (step.installation.fingerprint !== installedBaseline) { diagnostic.stopReason = `${name} changed the managed inventory after init.`; issue ??= diagnostic.stopReason; break; }
        const expectedCommand = name === 'sync-check' ? 'sync' : name === 'update-force' ? 'update' : name;
        if (json.command !== expectedCommand || (name.startsWith('update') && json.changed !== false) || (name === 'doctor' && (!Array.isArray(json.issues) || json.issues.length)) || (name === 'sync-check' && (!Array.isArray(json.plan) || json.plan.length || !Array.isArray(json.conflicts) || json.conflicts.length))) { diagnostic.stopReason = `${name} did not confirm the expected operation result.`; issue ??= diagnostic.stopReason; break; }
      } catch (error) { diagnostic.stopReason = `${name}: installation not verified: ${error.message}`; issue ??= diagnostic.stopReason; break; }
    }
  } catch (error) { diagnostic.stopReason = error.message; issue ??= error.message; }
  if (baseline) {
    preservation = assess();
    writeFileSync(join(caseDirectory, 'AFTER.json'), JSON.stringify(preservation, null, 2) + '\n', { flag: 'wx' });
  }
  const report = join(caseDirectory, 'RESULT.json');
  const coverage = operations.at(-1)?.installation?.coverage ?? null;
  const complete = !issue && operations.filter(operation => installationStages.includes(operation.label)).length === 5 && preservation?.unchanged === true && preservation?.documentsPreserved === true;
  const coverageAssessment = assessCoverage(operations);
  const status = !complete ? 'failed' : coverageAssessment.status === 'verified' ? 'passed' : 'not-verified';
  const result = { ...item, root, report, operations, preservation, coverage, coverageAssessment, issue, ...(diagnoseExclude ? { diagnostic } : {}), status, passed: status === 'passed' };
  writeFileSync(report, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  return result;
}

async function main() {
  const opts = options(process.argv.slice(2));
  if (opts.help) { console.log(usage); return; }
  if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Use an installed Node.js 24+; this runner does not install runtimes.');
  const pkg = realpathSync(resolve(opts.package));
  if (!statSync(pkg).isDirectory()) throw Error('--package must point to the directory of an installed package.');
  const runnerPath = fileURLToPath(import.meta.url), runnerDir = dirname(runnerPath);
  const provenanceFiles = {
    runner: runnerPath,
    managedContent: resolve(runnerDir, '../.pbai4devs/scripts/lib/managed-content.mjs'),
    managedToml: resolve(runnerDir, '../.pbai4devs/scripts/lib/managed-toml.mjs'),
    packageManifest: join(pkg, 'package.json'),
    packageCli: join(pkg, 'bin/agentdevkit.mjs'),
    packageCatalog: join(pkg, '.pbai4devs/scripts/lib/catalog.mjs'),
    packageResourcePath: join(pkg, '.pbai4devs/scripts/lib/resource-path.mjs'),
    packageAdapterPolicy: join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json'),
  };
  const fixedBefore = provenanceSnapshot(provenanceFiles);
  if (Object.values(fixedBefore).some(item => !item.sha256)) throw Error('The initial provenance cannot be verified.');
  const policyBytes = readProvenanceFile(provenanceFiles.packageAdapterPolicy);
  if (sha(policyBytes) !== fixedBefore.packageAdapterPolicy.sha256) throw Error('The adapter policy changed while it was read.');
  const policy = JSON.parse(policyBytes.toString('utf8'));
  const cursorMetadataName = cursorMetadataFromPolicy(policy);
  const matrixPlan = policy.adapters.some(adapter => adapter.id === 'gemini') ? 'with-gemini' : 'current';
  const sidecarsBefore = cursorSidecarSnapshot(pkg, cursorMetadataName);
  if (Object.values(sidecarsBefore).some(item => !item.sha256)) throw Error('The initial sidecar provenance cannot be verified.');
  const provenanceBefore = { ...fixedBefore, ...sidecarsBefore };
  const meta = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
  if (meta.name !== '@pathbit/agentdevkit' || meta.version !== opts.version) throw Error(`Different package or version: ${meta.name}@${meta.version}.`);
  const cli = join(pkg, 'bin/agentdevkit.mjs');
  if (!statSync(cli).isFile()) throw Error('The installed package CLI was not found.');
  const directory = mkdtempSync(join(outputParent(opts.output), 'adk-project-matrix-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_|^npm_config_|^NODE_OPTIONS$/i.test(k) && !/(?:^|_)(?:token|secret|password)(?:_|$)/i.test(k)));
  Object.assign(env, { GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(directory, 'empty-gitconfig'), npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' });
  writeFileSync(join(directory, 'empty-gitconfig'), '', { flag: 'wx' });
  const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan);
  const results = new Array(cases.length); let cursor = 0;
  const worker = async () => { while (true) { const index = cursor++; if (index >= cases.length) return; try { results[index] = await projectCase(cases[index], directory, cli, opts.version, env, command, { diagnoseExclude: Boolean(opts.diagnoseExclude) }); } catch (error) {
    const report = join(directory, `case-${cases[index].number}-setup-error.json`);
    results[index] = { ...cases[index], report, status: 'failed', passed: false, issue: error.stack || error.message };
    writeFileSync(report, JSON.stringify(results[index], null, 2) + '\n', { flag: 'wx' });
  } } };
  await Promise.all(Array.from({ length: opts.jobs }, worker));
  const provenanceAfter = { ...provenanceSnapshot(provenanceFiles), ...cursorSidecarSnapshot(pkg, cursorMetadataName) };
  const provenance = { platform: process.platform, arch: process.arch, algorithm: 'sha256', before: provenanceBefore, after: provenanceAfter, passed: provenanceComparison(provenanceBefore, provenanceAfter) };
  const summary = { version: meta.version, matrixPlan, package: pkg, node: process.version, provenance, modeMask: `0o${modeMask.toString(8)}`, startRound: opts.startRound, rounds: opts.rounds, ...(opts.diagnoseExclude ? { diagnosticExclude: true } : {}), projects: results.length, passed: results.filter(r => r.passed).length, failed: results.filter(r => !r.passed && r.status !== 'not-verified').length, notVerified: results.filter(r => r.status === 'not-verified').length,
    limitations: ['Each round has 40 projects; the limit is 100 rounds (4,000 projects), with time and disk cost in proportion; there is no global disk or duration limit.', 'Extensible documents accept only the original content, or the original followed by the exact expected AgentDevKit block, with mode and folders kept; legitimate variants of that block may be reported and need review.', 'Local synthetic projects; the installed inventory, hashes and selection are checked after each step, but no skills, agents, native clients or application tests run.', 'A stable inventory shows that the observed managed files are idempotent; update, doctor and sync depend on the CLI and its output and do not prove an update from different legacy content.', 'Markdown pointers for skills, profiles, commands and rules use the package policy and sources; user destinations kept without a block are marked as not verified. Native discovery and execution are not tested.', 'Output logs are text decoded as UTF-8; invalid bytes are not kept faithfully.', 'Network access by the operating system is not blocked.', 'No real configuration or credentials are tested: NODE_OPTIONS, GIT_* and npm_config_* are removed and the global Git configuration is isolated.', 'Snapshots cover the recorded files and index at the end of each step; they do not detect a change that is reverted within one process.', 'Fixture refs use .git/refs and packed-refs; other formats and Git metadata are not covered.', 'A timeout or too much output leaves preservation unverified; descendants that leave the group may keep running.', ...(process.platform === 'win32' ? ['On Windows, the mode compares only the write bit reported by Node; ACLs are not checked.', 'On Windows, only the child process is ended; descendants may keep running.'] : [])], results };
  summary.status = overallStatus(provenance.passed, summary.failed, summary.notVerified);
  summary.limitations.push('ruleScopes records configuration as documented: a source to read explicitly with no Claude pointer in the fixture, or the Cursor mode compared with the rule and the sidecar. Client execution stays untested.');
  summary.limitations.push('Provenance compares the eight listed files and the Cursor sidecars present at the start and at the end; it does not authenticate the package, cover other files or detect a transient change that was reverted. Imports may have been loaded before the first measurement.');
  const report = join(directory, 'RESULT.json'); writeFileSync(report, JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ report, version: summary.version, status: summary.status, diagnosticExclude: Boolean(opts.diagnoseExclude), startRound: summary.startRound, rounds: summary.rounds, projects: summary.projects, passed: summary.passed, failed: summary.failed, notVerified: summary.notVerified, provenancePassed: provenance.passed }));
  if (summary.status !== 'passed') process.exitCode = 1;
}

let entry = false;
try { entry = Boolean(process.argv[1]) && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url)); } catch { /* Absent import or entry. */ }
if (entry) main().catch(error => { console.error(error.message); process.exitCode = 1; });
