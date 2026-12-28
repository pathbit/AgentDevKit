#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findNpmCli, npmPackEntries } from '../../.pbai4devs/scripts/lib/npm.mjs';

export const releaseRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const sha256 = value => createHash('sha256').update(value).digest('hex');

export function npmExecutable(env = process.env, nodePath = process.execPath) {
  const file = findNpmCli({ node: nodePath, environment: env });
  if (!file) throw new Error('Node.js 24+ and npm are required to pack.');
  return file;
}

function repositoryBase(pkg) {
  const source = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  const match = source?.match(/^(?:git\+)?https:\/\/github\.com\/([^/]+)\/([^/#]+?)(?:\.git)?\/?$/);
  if (!match) throw new Error('The metadata needs an HTTPS GitHub repository.');
  return `https://github.com/${match[1]}/${match[2]}/blob/main/`;
}

function validateMetadata(pkg) {
  const present = value => typeof value === 'string' && value.trim().length > 0;
  for (const key of ['name', 'description', 'license']) {
    if (!present(pkg[key])) throw new Error(`Missing required metadata: ${key}.`);
  }
  if (!present(typeof pkg.author === 'string' ? pkg.author : pkg.author?.name)) throw new Error('Missing required metadata: author.');
  if (!Array.isArray(pkg.keywords) || !pkg.keywords.length || !pkg.keywords.every(present)) throw new Error('Missing required metadata: keywords.');
  for (const [key, value] of [['homepage', pkg.homepage], ['bugs', typeof pkg.bugs === 'string' ? pkg.bugs : pkg.bugs?.url]]) {
    if (!present(value) || !/^https:\/\//.test(value)) throw new Error(`Missing required HTTPS metadata: ${key}.`);
    try { new URL(value); } catch { throw new Error(`Invalid HTTPS metadata: ${key}.`); }
  }
  if (pkg.bin?.agentdevkit !== 'bin/agentdevkit.mjs' || !present(pkg.engines?.node)) throw new Error('CLI and Node.js metadata are required.');
  return repositoryBase(pkg);
}

function rewriteInlineLinks(line, target) {
  let output = '', cursor = 0;
  for (let index = 0; index < line.length; index++) {
    if (line[index] === '\\') { index++; continue; }
    if (line[index] === '`') {
      const ticks = /^`+/.exec(line.slice(index))[0];
      let end = line.indexOf(ticks, index + ticks.length);
      while (end >= 0 && (line[end - 1] === '`' || line[end + ticks.length] === '`')) end = line.indexOf(ticks, end + ticks.length);
      if (end >= 0) { index = end + ticks.length - 1; continue; }
    }
    if (line[index] !== ']' || line[index + 1] !== '(') continue;
    let start = index + 2;
    while (/\s/.test(line[start] || '') && start < line.length) start++;
    const angled = line[start] === '<';
    if (angled) start++;
    let end = start, depth = 0;
    for (; end < line.length; end++) {
      const char = line[end];
      if (char === '\\') { end++; continue; }
      if (angled ? char === '>' : depth === 0 && (char === ')' || /\s/.test(char))) break;
      if (!angled && char === '(') depth++;
      if (!angled && char === ')') depth--;
    }
    if (end === start || end >= line.length) continue;
    const suffix = line.slice(end + (angled ? 1 : 0));
    const close = /^\s*(?:(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^)\\])*\))\s*)?\)/.exec(suffix);
    if (!close) continue;
    output += line.slice(cursor, start) + target(line.slice(start, end));
    cursor = end;
    index = end + (angled ? 1 : 0) + close[0].length - 1;
  }
  return output + line.slice(cursor);
}

export function renderNpmReadme(source, base) {
  const body = source.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '').replace(/^(?:\r?\n)+/, '');
  if (!/^#\s+\S/m.test(body)) throw new Error('README.md needs an H1 title.');
  const target = value => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return value;
    const link = new URL(value.replace(/^\/+/, ''), base);
    if (!link.href.startsWith(base)) throw new Error(`README link outside the repository: ${value}`);
    return link.href;
  };
  let fence = null;
  return body.split(/(?<=\n)/).map(line => {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      return line;
    }
    if (marker) { fence = marker[1]; return line; }
    const reference = /^( {0,3}\[[^\]]+\]:\s*)(?:<([^>]+)>|(\S+))(.*)$/.exec(line.replace(/\r?\n$/, ''));
    if (reference) return `${reference[1]}${reference[2] !== undefined ? `<${target(reference[2])}>` : target(reference[3])}${reference[4]}${line.endsWith('\r\n') ? '\r\n' : line.endsWith('\n') ? '\n' : ''}`;
    return rewriteInlineLinks(line, target);
  }).join('');
}

// The package has no docs/: the other root documents point at GitHub too.
export function renderPackageDocs(directory, base) {
  for (const file of ['README.pt-BR.md', 'README.es.md', 'CONTRIBUTING.md', 'CHANGELOG.md'].map(path => join(directory, path))) {
    if (existsSync(file)) writeFileSync(file, renderNpmReadme(readFileSync(file, 'utf8'), base));
  }
}

function validatePaths(paths) {
  for (const path of paths) {
    if (typeof path !== 'string' || !path || isAbsolute(path) || /[\\\x00-\x1f:]/.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid path in the package.');
  }
  if (!paths.includes('bin/agentdevkit.mjs') || !paths.includes('src/cli.mjs') || !paths.some(path => path.startsWith('.pbai4devs/skills/'))) throw new Error('The package lacks the CLI, the core or the skills.');
  if (!paths.includes('README.md') || !paths.includes('LICENSE')) throw new Error('The package needs README.md and LICENSE.');
  if (paths.some(path => /(^|\/)(?:\.git|\.agent-tests|node_modules|\.local|\.cache|tmp|temp)(\/|$)/i.test(path) || /(^|\/)\.playwright/i.test(path) || /^(?:tests|scripts\/release|examples)\//.test(path))) throw new Error('The package includes local artifacts or development-only files.');
}

// These checks cover static paths, not concurrent replacement of an ancestor.
function releaseParent(root, canonical) {
  let current=root;
  for(const name of ['.agent-tests','release']) {
    current=join(current,name);
    let info;
    try {info=lstatSync(current)} catch(error) {
      if(error.code!=='ENOENT')throw error;
      mkdirSync(current);info=lstatSync(current);
    }
    if(info.isSymbolicLink()||!info.isDirectory())throw new Error('Invalid release directory: '+current);
    const within=relative(canonical,realpathSync(current));
    if(within==='..'||within.startsWith('..'+sep)||isAbsolute(within))throw new Error('Release directory outside the project: '+current);
  }
  return current;
}

function cleanupPrivate(path, primary) {
  try {rmSync(path,{recursive:true,force:true})}
  catch(cleanup) {
    const code=typeof cleanup.code==='string'&&/^[A-Z][A-Z0-9_]{0,31}$/.test(cleanup.code)?' ('+cleanup.code+')':'';
    const e=new AggregateError(primary?[primary,cleanup]:[cleanup],'Could not clean the temporary area'+code+': '+path+(primary?'; original failure: '+primary.message:''));
    e.cause=primary||cleanup;e.cleanupFailure=true;e.preservedPaths=[path];throw e;
  }
  if(primary)throw primary;
}

// Existing output is read-only. Matching bytes do not establish ownership.
function sameRelease(existing, generated) {
  const a=lstatSync(existing), b=lstatSync(generated);
  if (!a.isDirectory() || a.isSymbolicLink() || !b.isDirectory() || b.isSymbolicLink()) return false;
  const left=readdirSync(existing).sort(), right=readdirSync(generated).sort();
  if(JSON.stringify(left)!==JSON.stringify(right))return false;
  for(const name of left) {
    const a=join(existing,name), b=join(generated,name), x=lstatSync(a), y=lstatSync(b);
    if(!x.isFile()||x.isSymbolicLink()||!y.isFile()||y.isSymbolicLink()||(x.mode&0o7777)!==(y.mode&0o7777))return false;
    if((name!=='package-manifest.json'&&x.size!==y.size)||(name==='package-manifest.json'&&x.size>y.size+1024))return false;
    const old=readFileSync(a), fresh=readFileSync(b);
    if(old.equals(fresh))continue;
    if(name!=='package-manifest.json')return false;
    let prev, current;try{prev=JSON.parse(old);current=JSON.parse(fresh)}catch{return false}
    const v=prev.verification;
    if(!v||typeof v!=='object'||Array.isArray(v)
      ||JSON.stringify(Object.keys(v).sort())!==JSON.stringify(['checkedAt','profile','sourceCommit','status'])
      ||v.status!=='passed'||v.profile!=='full'||v.sourceCommit!==current.sourceCommit||typeof v.checkedAt!=='string')return false;
    try { if(new Date(v.checkedAt).toISOString()!==v.checkedAt)return false; } catch { return false; }
    // Exact encoding rejects duplicate keys, edits, formatting changes and unknown fields.
    current.verification=v;
    if(!old.equals(Buffer.from(JSON.stringify(current,null,2)+'\n')))return false;
  }
  return true;
}

export function buildRelease(root = releaseRoot, { env = process.env } = {}) {
  if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('Use Node.js 24+.');
  root = resolve(root);
  const packageBytes = readFileSync(join(root, 'package.json'));
  const pkg = JSON.parse(packageBytes);
  if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) throw new Error('A release needs a stable SemVer version.');
  if (env.GITHUB_REF_TYPE === 'tag' && env.GITHUB_REF_NAME !== `v${pkg.version}`) throw new Error('The tag differs from the package version.');
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  if (lock.version !== pkg.version || lock.packages?.['']?.version !== pkg.version) throw new Error('The lockfile version differs from the package version.');
  if (env.GITHUB_SHA && !/^[a-f0-9]{40}$/i.test(env.GITHUB_SHA)) throw new Error('Invalid source commit.');
  const base = validateMetadata(pkg);
  const license = readFileSync(join(root, 'LICENSE'));
  if (!license.toString('utf8').trim()) throw new Error('LICENSE must not be empty.');
  const readmeSource = readFileSync(join(root, 'README.md'));
  const readme = renderNpmReadme(readmeSource.toString('utf8'), base);
  const npm = npmExecutable(env);
  const pack = (directory, args) => {
    const result = spawnSync(process.execPath, [npm, 'pack', '--ignore-scripts', '--json', ...args], { cwd: directory, env, encoding: 'utf8', timeout: 120000, shell: false });
    if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr || 'npm pack failed.');
    const data = npmPackEntries(result.stdout);
    if (data.length !== 1 || !Array.isArray(data[0]?.files)) throw new Error('Invalid npm pack result.');
    return data[0];
  };
  const listed = pack(root, ['--dry-run']);
  const originalPaths = listed.files.map(item => item.path);
  validatePaths(originalPaths);
  const canonical = realpathSync(root);
  let result;
  const finalOutput = join(releaseParent(root, canonical), pkg.version);
  const output = mkdtempSync(join(dirname(finalOutput), '.release-staging-'));
  try {
  const stage = mkdtempSync(join(tmpdir(), 'agentdevkit-package-'));
  let stageError;
  try {
    for (const path of originalPaths) {
      const source = join(root, path), destination = join(stage, path);
      let ancestor = source;
      while (ancestor !== root && ancestor !== dirname(ancestor)) {
        if (lstatSync(ancestor).isSymbolicLink()) throw new Error(`Symbolic link refused in the package: ${path}`);
        ancestor = dirname(ancestor);
      }
      const info = lstatSync(source), within = relative(canonical, realpathSync(source));
      if (!info.isFile() || within === '..' || within.startsWith(`..${sep}`) || isAbsolute(within)) throw new Error(`File outside the package: ${path}`);
      mkdirSync(dirname(destination), { recursive: true });
      copyFileSync(source, destination); chmodSync(destination, info.mode & 0o777);
    }
    if (!readFileSync(join(stage, 'package.json')).equals(packageBytes) || !readFileSync(join(stage, 'README.md')).equals(readmeSource)) throw new Error('The metadata or README changed while packing.');
    writeFileSync(join(stage, 'README.md'), readme);
    renderPackageDocs(stage, base);
    if (!readFileSync(join(stage, 'LICENSE')).equals(license)) throw new Error('LICENSE changed while packing.');
    mkdirSync(output, { recursive: true });
    result = pack(stage, ['--pack-destination', output]);
    validatePaths(result.files.map(item => item.path));
    if (JSON.stringify([...originalPaths].sort()) !== JSON.stringify(result.files.map(item => item.path).sort())) throw new Error('The file list changed while packing.');
  } catch(error) { stageError=error; }
  cleanupPrivate(stage,stageError);
  const paths = result.files.map(item => item.path);
  const file = join(output, `agentdevkit-${pkg.version}.tgz`);
  const generated = join(output, basename(result.filename));
  if (generated !== file) renameSync(generated, file);
  const digest = sha256(readFileSync(file));
  writeFileSync(join(output, 'SHA256SUMS'), `${digest}  ${basename(file)}\n`);
  const registry = pkg.publishConfig?.registry || 'https://registry.npmjs.org';
  const scopedName = pkg.name.match(/^@([^/]+)\/(.+)$/);
  const github = new URL(registry).hostname === 'npm.pkg.github.com';
  const repository = (typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url)?.match(/^(?:git\+)?https:\/\/github\.com\/([^/]+)\/([^/#]+?)(?:\.git)?\/?$/);
  const packageSlug = encodeURIComponent(scopedName?.[2] || pkg.name);
  const githubPage = repository ? `https://github.com/${repository[1]}/${repository[2]}/pkgs/npm/${packageSlug}` : `https://github.com/orgs/${encodeURIComponent(scopedName?.[1] || 'pathbit')}/packages/npm/package/${packageSlug}`;
  const npmInstall = `### Public npm\n\nPackage: [${pkg.name}](https://www.npmjs.com/package/${pkg.name}). No login is needed to install it.\n\n\`\`\`text\nnpx --yes --ignore-scripts --package=${pkg.name}@${pkg.version} agentdevkit init\n\`\`\`\n`;
  const githubInstall = `### GitHub Packages\n\nPublic package: [${pkg.name}](${githubPage}). This registry requires authentication to download.\n\nSign in once with your GitHub user and a classic token with \`read:packages\` as the password:\n\n\`\`\`text\nnpm login --registry=https://npm.pkg.github.com --auth-type=legacy --scope=\nnpx --yes --ignore-scripts --registry=https://npm.pkg.github.com --package=${pkg.name}@${pkg.version} agentdevkit init\n\`\`\`\n\nThe empty scope avoids a permanent mapping; keep the token out of the repository.\n`;
  const installation = (github ? [githubInstall, npmInstall] : [npmInstall, githubInstall]).join('\n');
  writeFileSync(join(output, 'NOTES.txt'), `# AgentDevKit ${pkg.version}\n\nA kit of skills, specs and commands for coding agents.\n\n## Upgrading\n\nBefore updating an existing installation, read the [upgrade notes](${base}CHANGELOG.md): a release can rename or remove commands.\n\n## Install\n\n${installation}\nUse Node.js 24+ with npm. With Node 18–23 already installed, the launcher prepares Node.js 24+ locally. Without Node/npm, follow the [prerequisites](${base}docs/guides/prerequisites.md) before using npx.\n\nThe [installation guide](${base}docs/guides/installation.md) lists the other ways to install; [troubleshooting](${base}docs/guides/troubleshooting.md#download-platform-or-tool-failing) shows how to check existing registry mappings. New installations are in English; use \`--lang pt\` or \`--lang es\`. Name the agents with \`--agents codex,claude\` or answer the first question.\n\n## Technical artifacts\n\n\`${basename(file)}\` and \`SHA256SUMS\` check the same bytes published to both registries.\n\n**[ Next step ]** Run the install command in the project folder.\n`);
  const manifest = {
    version: pkg.version, file: basename(file), sha256: digest, files: result.files,
    sourceCommit: env.GITHUB_SHA || null,
    provenance: {
      repository: env.GITHUB_REPOSITORY || null, workflow: env.GITHUB_WORKFLOW || null,
      runId: env.GITHUB_RUN_ID || null, runAttempt: env.GITHUB_RUN_ATTEMPT || null,
      event: env.GITHUB_EVENT_NAME || null, ref: env.GITHUB_REF || null,
    },
  };
  writeFileSync(join(output, 'package-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  let exists=true;
  try { lstatSync(finalOutput); } catch(error) { if(error.code!=='ENOENT')throw error; exists=false; }
  if(exists) {
    if(!sameRelease(finalOutput,output))throw new Error('The earlier output differs; it was kept.');
    cleanupPrivate(output);
  } else renameSync(output,finalOutput);
  return { version: pkg.version, file:join(finalOutput,basename(file)), sha256:digest, files:paths.length, directory:finalOutput };
  } catch(error) {
    if(error.cleanupFailure) { if(!error.preservedPaths.includes(output))error.preservedPaths.push(output);error.message += '; area kept: '+output;throw error; }
    cleanupPrivate(output,error);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(buildRelease()));
    console.log('\n[ Next step ] Check the package and publish the matching release.');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
