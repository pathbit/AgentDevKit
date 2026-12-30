import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import './project-portability.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { syncBuiltinESMExports } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { isGeneratedOutput } from '../.pbai4devs/scripts/lib/gitignore.mjs';
import { assessCoverage, command, compareCursorSidecar, cursorMetadataFromPolicy, cursorSidecarSnapshot, expectedLegacyExclude, inspectCursorSidecarScope, inspectGeneratedRuleScope, matchesCopilotCommandHeader, verifyClaudeProfile, matrixCases, options, outputParent, overallStatus, projectCase, provenanceComparison, provenanceSnapshot, verifiedLegacyPairs } from './project-matrix.mjs';

const runner = join(dirname(fileURLToPath(import.meta.url)), 'project-matrix.mjs');
// Isolated copies also need the transitive imports of the runner.
const runnerLibraries = ['managed-content.mjs', 'managed-toml.mjs', 'managed-toml-parser.mjs', 'extended.mjs', 'legacy021.mjs', 'smol-toml.cjs'];
const runtimeSkip = Number(process.versions.node.split('.')[0]) < 24 && 'The kit matrix requires Node.js 24 or later.';
const temp = t => { const root = mkdtempSync(join(tmpdir(), 'adk-matrix-test-')); t.after(() => rmSync(root, { recursive: true, force: true })); return root; };
const put = (file, value) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, value); };
function copiedPackage(root, source = resolve(dirname(fileURLToPath(import.meta.url)), '..')) {
  const dest = join(root, 'package');
  mkdirSync(dest);
  for (const path of ['package.json', 'LICENSE', 'src', 'bin', '.pbai4devs']) {
    cpSync(join(source, path), join(dest, path), { recursive: true, filter: file => {
      const parts = relative(source, file).split(sep), lower = parts.map(part => part.toLowerCase()), info = lstatSync(file);
      if (info.isSymbolicLink() || isGeneratedOutput(parts.join('/'), info.isDirectory())
        || lower.some(part => ['.local', '.cache', 'node_modules'].includes(part))) return false;
      if (parts[0] !== '.pbai4devs' || parts.length === 1) return true;
      if (lower[1] === 'state') return parts[1] === 'state' && (parts.length === 2 && info.isDirectory()
        || parts.length === 3 && parts[2] === 'README.md' && info.isFile());
      if (lower[1] === 'tools' && parts.length > 2) return parts.length === 3 && (info.isDirectory() || info.isFile() && parts[2] === 'README.md')
        || parts.length === 4 && info.isFile() && ['TOOL.json', 'SCRIPT.mjs', 'README.md'].includes(parts[3]);
      if (lower[1] === 'external-skills' && parts.length > 2) return parts.length === 3 && info.isFile()
        && ['README.md', 'CATALOG.json'].includes(parts[2]);
      return true;
    } });
  }
  return dest;
}
test("the temporary copy keeps the state README and leaves out local data", t => {
  const root = temp(t), pkg = copiedPackage(root);
  const source = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  assert.deepEqual(readFileSync(join(pkg, '.pbai4devs/state/README.md')), readFileSync(join(source, '.pbai4devs/state/README.md')));
  assert.equal(existsSync(join(pkg, '.pbai4devs/state/derived.json')), false);
  assert.equal(existsSync(join(pkg, '.pbai4devs/state/configuration')), false);
  assert.equal(existsSync(join(pkg, '.pbai4devs/tools/agent-browser/.local')), false);
});

test("the temporary copy omits local data in any letter case", t => {
  const root = temp(t), source = join(root, 'source');
  for (const dir of ['src', 'bin', '.pbai4devs']) mkdirSync(join(source, dir), { recursive: true });
  for (const path of ['package.json', 'LICENSE', '.pbai4devs/state/README.md', '.pbai4devs/rules/git/RULE.md', '.pbai4devs/tools/sample/TOOL.json']) put(join(source, path), 'allowed content\n');
  const privatePaths = ['.pbai4devs/state/derived.json', '.pbai4devs/state/configuration/STATE.md', '.pbai4devs/tools/sample/.LOCAL/secret', '.pbai4devs/skills/Node_Modules/secret', '.pbai4devs/rules/.CaChE/secret', '.pbai4devs/rules/AUTH.JSON', '.pbai4devs/rules/.ENV', '.pbai4devs/rules/.PLAYWRIGHT-MCP/secret', '.pbai4devs/tools/sample/other.json'];
  for (const path of privatePaths) put(join(source, path), 'private synthetic data\n');
  const pkg = copiedPackage(root, source);
  assert.equal(readFileSync(join(pkg, '.pbai4devs/state/README.md'), 'utf8'), 'allowed content\n');
  assert.equal(readFileSync(join(pkg, '.pbai4devs/rules/git/RULE.md'), 'utf8'), 'allowed content\n');
  for (const path of privatePaths) {
    assert.equal(existsSync(join(pkg, path)), false, path);
    assert.equal(readFileSync(join(source, path), 'utf8'), 'private synthetic data\n');
  }
});

test("the temporary copy leaves out a folder named like the state README", t => {
  const root = temp(t), source = join(root, 'source');
  for (const dir of ['src', 'bin', '.pbai4devs']) mkdirSync(join(source, dir), { recursive: true });
  put(join(source, 'package.json'), '{}'); put(join(source, 'LICENSE'), 'fixture');
  put(join(source, '.pbai4devs/state/README.md/private'), 'private synthetic data');
  const pkg = copiedPackage(root, source);
  assert.equal(existsSync(join(pkg, '.pbai4devs/state/README.md')), false);
  assert.equal(readFileSync(join(source, '.pbai4devs/state/README.md/private'), 'utf8'), 'private synthetic data');
});

test("the temporary copy does not follow links to external files or folders", t => {
  const root = temp(t), source = join(root, 'source'), outside = join(root, 'outside');
  for (const dir of ['src', 'bin', '.pbai4devs/rules', 'outside']) mkdirSync(join(root, dir === 'outside' ? dir : join('source', dir)), { recursive: true });
  put(join(source, 'package.json'), '{}'); put(join(source, 'LICENSE'), 'fixture');
  put(join(outside, 'sentinel'), 'private synthetic data');
  try {
    symlinkSync(join(outside, 'sentinel'), join(source, '.pbai4devs/rules/file-link'), 'file');
    symlinkSync(outside, join(source, '.pbai4devs/rules/dir-link'), process.platform === 'win32' ? 'junction' : 'dir');
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !(process.platform === 'win32' && error.code === 'UNKNOWN')) throw error;
    return t.skip('The system does not allow creating symbolic links.');
  }
  const pkg = copiedPackage(root, source);
  assert.equal(existsSync(join(pkg, '.pbai4devs/rules/file-link')), false);
  assert.equal(existsSync(join(pkg, '.pbai4devs/rules/dir-link')), false);
  assert.equal(readFileSync(join(outside, 'sentinel'), 'utf8'), 'private synthetic data');
});
const fakePackage = (root, script, { install = true, fault = null, rule = null, pointerLine } = {}) => {
  const pkg = join(root, 'fake-package');
  put(join(pkg, 'package.json'), '{"name":"@pathbit/agentdevkit","version":"9.9.9","type":"module"}\n');
  const catalog = Object.fromEntries(['skills', 'agents', 'commands', 'rules'].map(type => [type, [{ id: 'synthetic', name: 'synthetic', path: `.pbai4devs/${type}/synthetic.txt` }]]));
  put(join(pkg, '.pbai4devs/catalog.json'), JSON.stringify({ skills: [], agents: [], commands: [], rules: [] }));
  const ids = ['codex','claude','opencode','vscode','copilot','cursor','kimi','minimax','deepseek','antigravity','antigravity-legacy','zcode','kimi-legacy','mimo'];
  const adapters = ids.map(id => ({ id, root: `.fake-${id}`, formats: {}, ...(id === 'cursor' ? { ruleMetadata: 'cursor.yaml' } : {}) }));
  put(join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json'), JSON.stringify({schemaVersion:1,adapters}));
  // Read fixture data relative to the package, even when the CLI runs in another directory.
  if (rule?.metadata) catalog.rules[0] = { ...catalog.rules[0], ...rule.metadata };
  const agentProfile = '---\nname: synthetic\ndescription: Review files.\ntools: Read\n---\n\n# Synthetic\n\nReview the supplied files without editing them.\n';
  put(join(pkg, 'fixture.json'), JSON.stringify({ catalog, fault, rule, pointerLine, agentProfile }));
  put(join(pkg, 'fixture.mjs'), `import { readFileSync } from 'node:fs';
    export function readFixture() {
      return JSON.parse(readFileSync(new URL('./fixture.json', import.meta.url), 'utf8'));
    }
  `);
  put(join(pkg, '.pbai4devs/scripts/lib/catalog.mjs'), `import { readFixture } from '../../../fixture.mjs';
    export function buildCatalog() { return { catalog: readFixture().catalog }; }
  `);
  put(join(pkg, '.pbai4devs/scripts/lib/resource-path.mjs'), fault === 'not-verified' ? 'export const unsupported=true;' : `
    import { readFixture } from '../../../fixture.mjs';
    const { rule } = readFixture();
    export function clientResourcePath(source, kind) {
      const path = source.slice('.pbai4devs/'.length);
      return kind === 'rules' && rule ? path.replace(/\\.txt$/, () => rule.extension) : path;
    }
  `);
  for (const [type, entries] of Object.entries(catalog)) for (const entry of entries) put(join(pkg, entry.path), type === 'agents' ? agentProfile : `synthetic ${entry.path}\n`);
  const fixture = `import { readFixture } from '../fixture.mjs';
  {
    const fs=await import('node:fs'), path=await import('node:path'), crypto=await import('node:crypto');
    const target=process.argv[process.argv.indexOf('--target')+1];
    const log=console.log;console.log=(value)=>{let data;try{data=JSON.parse(value)}catch{return log(value)};const cmd=process.argv[2];if(cmd==='init'){const statePath=path.join(target,'.pbai4devs/state/agentdevkit.json');const state=JSON.parse(fs.readFileSync(statePath));for(const p of ['AGENTS.md','CLAUDE.md','.claude/skills/create-skill/SKILL.md','.agents/skills/project/create-skill/SKILL.md']){const f=path.join(target,p);if(!fs.existsSync(f))continue;const text=fs.readFileSync(f,'utf8'),begin='<!-- BEGIN AGENTDEVKIT -->',end='<!-- END AGENTDEVKIT -->',a=text.indexOf(begin),b=text.indexOf(end);if(a>=0&&b>a)state.blocks[p]=crypto.createHash('sha256').update(text.slice(a,b+end.length)).digest('hex');}fs.writeFileSync(statePath,JSON.stringify(state));}data.command??=cmd;if(cmd==='update')data.changed??=false;if(cmd==='doctor')data.issues??=[];if(cmd==='sync'){data.plan??=[];data.conflicts??=[]}log(JSON.stringify(data));};
    if(process.argv[2]==='init'){
      const { catalog, fault, rule, agentProfile } = readFixture(), files = {};
      function write(p,v){const f=path.join(target,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v);files[p]=crypto.createHash('sha256').update(v).digest('hex');}
      for(const [type,entries] of Object.entries(catalog))for(const e of entries)write(e.path,type==='agents'?agentProfile:'synthetic '+e.path+'\\n');
      write('.pbai4devs/catalog.json',JSON.stringify(catalog));
      for(const p of ['skills','agents','rules'])write('.pbai4devs/'+p+'.json',JSON.stringify(fault==='index'?{}:{entries:catalog[p].map(e=>({path:p==='skills'?path.posix.dirname(e.path):e.path}))}));
      if(fault!=='dest')for(const id of process.argv[process.argv.indexOf('--agents')+1].split(','))for(const [type,entries] of Object.entries(catalog))for(const e of entries){
        let dest='.fake-'+id+'/'+e.path.slice('.pbai4devs/'.length);
        if(id===rule?.client && e.path.startsWith('.pbai4devs/rules/')) dest=dest.replace(/\\.txt$/, () => rule.extension);
        const rel=path.relative(path.dirname(path.join(target,dest)),path.join(target,e.path)).split(path.sep).join('/');
        const prefix=id==='claude'&&type==='agents'?agentProfile+'\\n':'---\\nname: synthetic\\n---\\n\\n# Synthetic\\n\\n';
        write(dest,prefix+'<!-- generated: sync-agents -->\\nRead and follow [source]('+rel+').\\n');
      }
      const state={schemaVersion:1,version:'9.9.9',clients:process.argv[process.argv.indexOf('--agents')+1].split(','),files,blocks:{}};
      fs.mkdirSync(path.join(target,'.pbai4devs/state'),{recursive:true});fs.writeFileSync(path.join(target,'.pbai4devs/state/agentdevkit.json'),JSON.stringify(state));
    }
  }\n`;
  put(join(pkg, 'exclude-bodies.json'), JSON.stringify(legacyBodies));
  put(join(pkg, 'bin/agentdevkit.mjs'), (install ? fixture : '') + script);
  return pkg;
};
const controlled = root => ({ ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(root, 'no-global'), GIT_TERMINAL_PROMPT: '0' });
// Bodies of the verified 0.0.21 fixture; used only by these tests, without network access.
const legacyBodies = { new: gunzipSync(Buffer.from('H4sIAAAAAAACE7Wc327bNhTG7/MUHnpnIM7NXqBdiu5vWzTZhsEwAsXWEjW25Zmy1/LCzz5QJMVzDnlIiuouikjn+z6apMRfyaTpq9ltfWzO1aYVs227rhox27Sz10/1vrutz7803dXN4vBYNd9v6rO4WVddtW2fFp9Fu0eCeGm2W+HXK9VQoH48betAuRaHevvcisW63f9NlK7atLq9TX1+abpQuvds1IDqTaCTXdXV8Sa0hbSgB3Fjr9TFeludNnV/1W7qL/3F6Sjao7p6arrn06O6Ogslq6v2UO/t9VO9a/aNupK29NLsmmt4o74q1676oi93rZU34vkma5LZp/X/TjPzbLlXpPCpvH739v393WK3ubp6NXvbd2l20G/yTL3M621T77tauOc3n98slr9uV8sP7Wr5w3q1fF2t1P0NsVhJff3xebV8W0NLQp7Pb5bv9/ozbje9+rD8becKv5/6D1XC8k6Q6MPD4eu6Wj/XDw+kV7d3D3dde6xx9WGO7u+fT7tHsdg8ouptLV669rBo9g2qzxeqA8s//10tPx5WnPShJdIFD1b5zFj6Pz81eqxqErzxDdP/7imkKuXjQben8mqKwUReD3FjJHH1VNT03nf9k1ksf/6s+2T6g92q8U9H/WHmA/oPVWk1CPN2qAYSLam3QCWUQaWVSbX811c/qZqkUx14J+OfmJlRYlbOdlq9p7n9++urvhmbSfjfPa3IcrTP5Y9zRFnMr75DYr0/L+ov1e6wrQOK4ISu3h22VReS5kN79u+BJFDSPInjpJwmHEyCLCEoCZKEAQnPER4jmCKjIBJlyDSEjCLINwPIJH4U4KOQHgXwKGDHSHTw5GDBEeMGiw2OGjw0gswwW8YYNKCF4YKxJOQSbrgoAQfoFSAHqPbocPeQHa6K4eHqHj2CksYHkC54sBkAAe4AQYBaghAQz2AIcE+ECGipgCJoqjMxMjpjOJLO+SBJZ3yS5GUSfs0SuBwxTBhF0wSIBCdEEZwAgUIkRJT+6BkFinNwwOgdcbWIJjZJYTL0CLJkKGqU2FtEElskILFlnyMBxWBkUC5ojDkQGcwhhgxiEUKGdA5BBvNUgAwNlfADTHEuPkZGLD1SsQA8UpEAO3Iicbshh1t3BBxBwXBj0Cg2kCCYOoIGUhAz9HepotAAFo4L2pKQi7gxRCk4XK8gOVxVo2O4R+wYqgQeQ92nR0gy+HDSBQ82ByDOHSKIU4sQ4uI5DHHuqRBxLZVQBE51LkbGZixHkrkASJKZAEmyMgm/YQlYjgQmYcXQxIkUJ1gRnICAgiVIFPPd7hhRoIVBhrEk5BKiuCghCugVIAqo9kRx95AoroqJ4uoeUYKSJgqQLniwGUQB7gBRgFpCFBDPIApwTyQKaKmAKGiqM4kyOmOIks75RElnfKLkZRJ+TRS4HDFRGEUTBYiEKEQRnACJQiRIFPNTsxhRoIVBhrEk5BKiuCghCugVIAqo9kRx95AoroqJ4uoeUYKSJgqQLniwGUQB7gBRgFpCFBDPIApwTyQKaKmAKGiqM4kyOmOIks75RElnfKLkZRJ+TRS4HDFRGEUTBYiEKEQRnACJQiRIlOGn7zGmYBODjcGUNJSQBYYJW1DvAF1QvecLrEDCwDpmDFQ8yjCi5gwSL3T4GaxB/gBtkF7CG9RABnGQfyJzUFsF1CFTn8mdgpQhT07SZ09OyqdPbiqZ0ATCixcziNU0hZBMOORpgpcgizwRnZj0v/+JnpiAhTsSaUtCLjoxDVF6YnK9gicmV9UnpuEenZiGKjkxDXX/xBSSzInJSRc82JwTk3OHTkxOLToxuXjOicm5p56YXEslJyY41bknprEZe2JK5gInpmQmcGLKyiT85sQEliM5MYUVc2JyIj0xYUVwAjoxYQkSRSY3NzK5s5HRbY0s3tNIZkMjQ7sZibcyMrSPkeFNjGR3MJLdvki0d5FjNi4ytmuRk7Yscsx+RX6rzYqcslOR47cpsmyPIsdvUOT43YkctzWR7L5EcpsSGdmRSG47Ipm9iGQ3IpLdhbh/chzjBnExdHCutKOEIShNOIJ7CFiChZ4nqASZggTMFSR5bOFUzResXrx5yOAMDgRYgw0lvMEtZDAHByZyBzdWwB76CDL5UxIzDMqK+hzKivksyo6lI5pJZE1jLvGiZhPWCZ98UUQ0yClfpaxKYipJqCicirnEIClEIwyiEIPC+GHJw0IH8WYMamKUmQSYMWz5VliZQpTxMCnjyHiEjKfHOHCwzOBwESEFBwmGDywaglSwvx8VAwPyMMvfelJ6CSFAlkAC9gxwApZ7VIACpAUoY2AAwWNGWNPYgNqFjDoDHtAe4AeUSxAC8xkUgfaJIIFNFbAET3kmTsaHDFEygj5UMkI+VzJDqYCmC1qlGDCcpBkDVYIZKglWgbChGuaN+SXMOHCgiSWKMSUNZcxxYQ86oHeIOqBusOMqmDuuTsHjlAB5gqJFDxAvdPhZ8AH+IH2AXoYf0EAWf4B/MoBAW0UEQlOfjaDRqYFB6WQIQulUiEJ5qWTCcgguXgoiRrMkArKHIqIJXsIwIiKkkfo18BiIBp1BjNJjWgl5TI5Ax/YE8MaWetSYG0gZU8KAMUWPLX5dY8XWL2BEGTCx1gBHrFSCEJvNoIe1TgSHbaaAGW5KM3ExLmBIkQj5kEgEfD5kBGJmTYVhJWEghMqaBVYhGIBlEazCxQ/rbt1fvZp9qsVp2/X/Y0c9q47/nJpzK2Yq2h6rY9OKK90tNUr17oK35rqfU/v+q2v9Yqu3hCr2xVP3dqlHE9fpyKJfNaqsOqdmX61WFVPvp+qselfvu9Vcf0Ku23TozeNqeHRvHkGHVDv2rb/vYP/V09cLFI5oqP4H022oyx9FAAA=', 'base64')).toString('utf8'), existing: gunzipSync(Buffer.from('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', 'base64')).toString('utf8') };
const fakeLegacyPackage = (...args) => {
  const pkg = fakePackage(...args);
  for (const file of ['package.json', 'bin/agentdevkit.mjs']) {
    const path = join(pkg, file);
    writeFileSync(path, readFileSync(path, 'utf8').replaceAll('9.9.9', '0.0.21'));
  }
  const policyFile = join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json');
  const policy = JSON.parse(readFileSync(policyFile, 'utf8'));
  policy.adapters.push({ id: 'gemini', root: '.fake-gemini', formats: {} });
  writeFileSync(policyFile, JSON.stringify(policy));
  return pkg;
};
const fakeExcludeAppend = `
  const fs=await import('node:fs');
  const id=(await import('node:crypto')).createHash('sha256').update(fs.realpathSync(target)).digest('hex').slice(0,16);
  const bodies=JSON.parse(fs.readFileSync(new URL('../exclude-bodies.json', import.meta.url), 'utf8'));
  const body=fs.existsSync(join(target,'.claude/settings.json')) ? bodies.existing : bodies.new;
  appendFileSync(join(target,'.git/info/exclude'),'# BEGIN AGENTDEVKIT LOCAL '+id+'\\n'+body+'# END AGENTDEVKIT LOCAL '+id+'\\n')`;

test("fixture metadata and extensions remain literal data in every generated module", async t => {
  const root = temp(t);
  const plain = fakePackage(root, '');
  const description = "Quotes '\" and backticks ` with \\ and \u2028\u2029";
  const extension = ".$&-${literal}";
  const pkg = fakePackage(join(root, "space # ü '"), '', {
    rule: { client: 'cursor', extension, metadata: { description } },
  });
  for (const file of ['fixture.mjs', 'bin/agentdevkit.mjs', '.pbai4devs/scripts/lib/catalog.mjs', '.pbai4devs/scripts/lib/resource-path.mjs']) {
    assert.deepEqual(readFileSync(join(pkg, file)), readFileSync(join(plain, file)), file);
  }
  const lib = join(pkg, '.pbai4devs/scripts/lib');
  const { buildCatalog } = await import(pathToFileURL(join(lib, 'catalog.mjs')).href);
  const { clientResourcePath } = await import(pathToFileURL(join(lib, 'resource-path.mjs')).href);
  const { catalog } = buildCatalog();
  assert.equal(catalog.rules[0].description, description);
  assert.equal(clientResourcePath(catalog.rules[0].path, 'rules'), 'rules/synthetic' + extension);
  assert.equal(clientResourcePath(catalog.agents[0].path, 'agents'), 'agents/synthetic.txt');
});

test("provenance refuses an input that changed or vanished after the first read", t => {
  const root = temp(t), file = join(root, 'input'); put(file, 'original');
  const before = provenanceSnapshot({ file });
  assert.equal(provenanceComparison(before, provenanceSnapshot({ file })), true);
  put(file, 'changed');
  assert.equal(provenanceComparison(before, provenanceSnapshot({ file })), false);
  unlinkSync(file);
  const after = provenanceSnapshot({ file });
  assert.equal(after.file.error, 'ENOENT');
  assert.equal(provenanceComparison(before, after), false);
  assert.equal(provenanceComparison(after, after), false);
  assert.equal(provenanceComparison({}, {}), false);
  assert.equal(provenanceComparison(before, { ...before, extra: before.file }), false);
  assert.equal(provenanceComparison({ ...before, extra: before.file }, before), false);
  assert.equal(provenanceComparison(before, { other: before.file }), false);
});

test("the Cursor policy needs exactly one entry with a valid sidecar name", () => {
  assert.equal(cursorMetadataFromPolicy({ adapters: [{ id: 'cursor', ruleMetadata: 'cursor.yaml' }] }), 'cursor.yaml');
  for (const policy of [null, {}, { adapters: [] }, { adapters: [{ id: 'cursor' }] }, { adapters: [{ id: 'cursor', ruleMetadata: null }] }, { adapters: [{ id: 'cursor', ruleMetadata: '../outside.yaml' }] }, { adapters: [{ id: 'cursor', ruleMetadata: 'cursor.yaml' }, { id: 'cursor', ruleMetadata: 'cursor.yaml' }] }]) {
    assert.throws(() => cursorMetadataFromPolicy(policy), /Invalid (?:adapter|Cursor metadata) policy/);
  }
});

test("the CLI rejects a linked adapter policy before creating projects", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  copyFileSync(runner, testRunner);
  const pkg = fakePackage(root, "console.log(JSON.stringify({ok:true,version:'9.9.9'}));");
  const policy = join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json'), outside = join(root, 'outside.json');
  put(outside, '{"adapters":[]}'); unlinkSync(policy);
  try { symlinkSync(outside, policy, 'file'); }
  catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !(process.platform === 'win32' && error.code === 'UNKNOWN')) throw error;
    return t.skip('The system does not allow creating a symbolic link.');
  }
  const run = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(run.status, 1, `${run.error?.message || ''}\n${run.stderr}`);
  assert.match(run.stderr, /initial provenance cannot be verified/);
  assert.deepEqual(readdirSync(output), []);
  assert.equal(readFileSync(outside, 'utf8'), '{"adapters":[]}');
});

test("the CLI rejects a policy without Cursor before creating projects", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  copyFileSync(runner, testRunner);
  const pkg = fakePackage(root, "console.log(JSON.stringify({ok:true,version:'9.9.9'}));");
  const file = join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json'), policy = JSON.parse(readFileSync(file, 'utf8'));
  policy.adapters = policy.adapters.filter(adapter => adapter.id !== 'cursor'); writeFileSync(file, JSON.stringify(policy));
  const run = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(run.status, 1, `${run.error?.message || ''}\n${run.stderr}`);
  assert.match(run.stderr, /Invalid Cursor metadata policy/);
  assert.deepEqual(readdirSync(output), []);
});

test("the CLI stops before the fixtures when an initial sidecar is a link", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  copyFileSync(runner, testRunner);
  const pkg = fakePackage(root, "console.log(JSON.stringify({ok:true,version:'9.9.9'}));");
  const sidecar = join(pkg, '.pbai4devs/rules/cursor.yaml'), outside = join(root, 'outside.yaml');
  put(outside, 'private synthetic data');
  try { symlinkSync(outside, sidecar, 'file'); }
  catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !(process.platform === 'win32' && error.code === 'UNKNOWN')) throw error;
    return t.skip('The system does not allow creating a symbolic link.');
  }
  const run = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(run.status, 1, `${run.error?.message || ''}\n${run.stderr}`);
  assert.match(run.stderr, /initial sidecar provenance cannot be verified/);
  assert.deepEqual(readdirSync(output), []);
  assert.equal(readFileSync(outside, 'utf8'), 'private synthetic data');
});

for (const placement of ['file', 'ancestor']) test(`fixed provenance refuses a link at the ${placement} without opening the target`, t => {
  const root = temp(t), outside = join(root, 'outside'), inside = join(root, 'inside');
  mkdirSync(outside); mkdirSync(inside); const sentinel = join(outside, 'secret'); put(sentinel, 'private synthetic data');
  const link = join(inside, 'link'), destination = placement === 'file' ? sentinel : outside;
  try { symlinkSync(destination, link, placement === 'file' ? 'file' : process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !(process.platform === 'win32' && error.code === 'UNKNOWN')) throw error;
    return t.skip('The system does not allow creating a symbolic link.');
  }
  const target = placement === 'file' ? link : join(link, 'secret'), originalOpen = fs.openSync, realSentinel = realpathSync(sentinel);
  let attempts = 0, result;
  try {
    fs.openSync = function (path, ...args) {
      if (typeof path === 'string') {
        let actual; try { actual = realpathSync(path); } catch { /* Another reading may not exist. */ }
        if (actual === realSentinel) { attempts++; throw Error('External open blocked by the fixture.'); }
      }
      return originalOpen.call(this, path, ...args);
    };
    syncBuiltinESMExports();
    assert.throws(() => fs.openSync(sentinel, 'r'), /blocked by the fixture/); attempts = 0;
    result = provenanceSnapshot({ target });
  } finally { fs.openSync = originalOpen; syncBuiltinESMExports(); }
  assert.equal(result.target.error, 'E_SYMLINK');
  assert.equal(attempts, 0);
  assert.equal(readFileSync(sentinel, 'utf8'), 'private synthetic data');
});

test("provenance stops reading when an ancestor changes after the open", t => {
  const root = temp(t), inside = join(root, 'inside'), parent = join(inside, 'folder'), moved = join(inside, 'moved');
  mkdirSync(parent, { recursive: true }); const target = join(parent, 'file'); put(target, 'synthetic data');
  const probe = join(root, 'link-probe');
  try { symlinkSync(parent, probe, process.platform === 'win32' ? 'junction' : 'dir'); unlinkSync(probe); }
  catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !(process.platform === 'win32' && error.code === 'UNKNOWN')) throw error;
    return t.skip('The system does not allow creating a symbolic link.');
  }
  const originalOpen = fs.openSync, originalRead = fs.readFileSync, realTarget = realpathSync(target);
  let injected = false, trackedFd = null, reads = 0, result;
  try {
    fs.openSync = function (path, ...args) {
      let actual; try { if (typeof path === 'string') actual = realpathSync(path); } catch { /* Another path. */ }
      if (!injected && actual === realTarget) {
        renameSync(parent, moved); symlinkSync(moved, parent, process.platform === 'win32' ? 'junction' : 'dir'); injected = true;
        trackedFd = originalOpen.call(this, path, ...args); return trackedFd;
      }
      return originalOpen.call(this, path, ...args);
    };
    fs.readFileSync = function (path, ...args) { if (path === trackedFd) reads++; return originalRead.call(this, path, ...args); };
    syncBuiltinESMExports(); result = provenanceSnapshot({ target });
  } finally { fs.openSync = originalOpen; fs.readFileSync = originalRead; syncBuiltinESMExports(); }
  assert.equal(injected, true);
  assert.equal(result.target.error, 'E_CHANGED');
  assert.equal(reads, 0);
  assert.equal(readFileSync(join(moved, 'file'), 'utf8'), 'synthetic data');
});

test("sidecar provenance detects a change, an addition and a removal", t => {
  const root = temp(t), rules = join(root, '.pbai4devs/rules');
  const first = join(rules, 'first/cursor.yaml'), second = join(rules, 'second/cursor.yaml');
  put(first, '---\nalwaysApply: false\n---\n');
  const before = cursorSidecarSnapshot(root, 'cursor.yaml');
  assert.equal(provenanceComparison(before, cursorSidecarSnapshot(root, 'cursor.yaml')), true);
  assert.equal(provenanceComparison(before, cursorSidecarSnapshot(root, 'CURSOR.YAML')), true);
  put(join(rules, 'first/other.txt'), 'ignored');
  assert.equal(provenanceComparison(before, cursorSidecarSnapshot(root, 'cursor.yaml')), true);
  put(second, '---\nalwaysApply: true\n---\n');
  assert.equal(provenanceComparison(before, cursorSidecarSnapshot(root, 'cursor.yaml')), false);
  unlinkSync(second);
  writeFileSync(first, '---\nalwaysApply: true\n---\n');
  assert.equal(provenanceComparison(before, cursorSidecarSnapshot(root, 'cursor.yaml')), false);
  unlinkSync(first);
  assert.equal(provenanceComparison(before, cursorSidecarSnapshot(root, 'cursor.yaml')), false);
  assert.deepEqual(cursorSidecarSnapshot(root, null), {});
  for (const name of ['../../outside.yaml', '/tmp/outside.yaml', '..\\outside.yaml', 'outside.json', '', 42]) {
    assert.throws(() => cursorSidecarSnapshot(root, name), /Invalid Cursor metadata name/);
  }
});

for (const placement of ['base', 'subfolder', 'sidecar']) test(`provenance refuses a link at the ${placement} without reading the target through the watched APIs`, t => {
  const root = temp(t), parent = join(root, '.pbai4devs'), rules = join(parent, 'rules'); mkdirSync(parent, { recursive: true });
  const outside = join(root, 'outside'); mkdirSync(outside); const sentinel = join(outside, 'cursor.yaml'); put(sentinel, 'private synthetic data');
  if (placement !== 'base') mkdirSync(rules);
  const link = placement === 'base' ? rules : placement === 'subfolder' ? join(rules, 'linked') : join(rules, 'cursor.yaml');
  const destination = placement === 'sidecar' ? sentinel : outside;
  try { symlinkSync(destination, link, placement === 'sidecar' ? 'file' : process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !(process.platform === 'win32' && error.code === 'UNKNOWN')) throw error;
    return t.skip('The system does not allow creating a symbolic link.');
  }
  const originalRead = fs.readFileSync, originalOpen = fs.openSync, realSentinel = realpathSync(sentinel); let attempts = 0, linked;
  const check = path => {
    if (typeof path !== 'string') return;
    let actual; try { actual = realpathSync(path); } catch { return; }
    if (actual === realSentinel) { attempts++; throw Error('External read blocked by the fixture.'); }
  };
  try {
    fs.readFileSync = function (path, ...args) {
      check(path);
      return originalRead.call(this, path, ...args);
    };
    fs.openSync = function (path, ...args) { check(path); return originalOpen.call(this, path, ...args); };
    syncBuiltinESMExports();
    assert.throws(() => fs.readFileSync(sentinel), /blocked by the fixture/);
    assert.throws(() => fs.openSync(sentinel, 'r'), /blocked by the fixture/);
    attempts = 0;
    linked = cursorSidecarSnapshot(root, 'cursor.yaml');
  } finally { fs.readFileSync = originalRead; fs.openSync = originalOpen; syncBuiltinESMExports(); }
  assert.equal(attempts, 0);
  assert.equal(linked['cursorSidecar:inventory'].error, 'E_SIDECAR_INVENTORY');
  assert.equal(readFileSync(sentinel, 'utf8'), 'private synthetic data');
});

test("the overall status puts failures first and keeps unverified cases apart", () => {
  assert.equal(overallStatus(true, 0, 0), 'passed');
  assert.equal(overallStatus(true, 0, 1), 'not-verified');
  assert.equal(overallStatus(true, 1, 1), 'failed');
  assert.equal(overallStatus(false, 0, 0), 'failed');
  assert.equal(overallStatus(false, 0, 1), 'failed');
});

test("generated scope needs exact front matter and leaves sidecars or user sources unverified", () => {
  const rule = { trigger: 'glob', description: 'Test rule', globs: 'src/**/*.js' };
  const check = (path, entry, content, extra = {}) => inspectGeneratedRuleScope({ path, entry, content, sourceMatches: true, hasMetadata: false, ...extra });
  const cursor = '---\ndescription: "Test rule"\nalwaysApply: false\nglobs: "src/**/*.js"\n---\n\n# Title\n';
  const copilot = '---\napplyTo: "src/**/*.js"\n---\n\n# Title\n';
  assert.equal(check('.cursor/rules/test.mdc', rule, cursor), 'verified');
  assert.equal(check('.github/instructions/test.instructions.md', rule, copilot), 'verified');
  assert.equal(check('.cursor/rules/test.mdc', rule, cursor.replace('alwaysApply: false', 'alwaysApply: true')), 'mismatch');
  assert.equal(check('.cursor/rules/test.mdc', rule, cursor.replace('globs: "src/**/*.js"', 'globs: "**"')), 'mismatch');
  assert.equal(check('.cursor/rules/test.mdc', rule, cursor.replace('alwaysApply: false', 'alwaysApply: false\nalwaysApply: true')), 'mismatch');
  assert.equal(check('.github/instructions/test.instructions.md', rule, copilot.replace('src/**/*.js', '**')), 'mismatch');
  assert.equal(check('.github/instructions/test.instructions.md', { ...rule, trigger: 'always_on' }, '---\napplyTo: "**"\n---\n'), 'verified');
  assert.equal(check('.github/instructions/test.instructions.md', { ...rule, trigger: 'manual' }, copilot), 'not-verified');
  assert.equal(check('.cursor/rules/test.mdc', { ...rule, trigger: 'manual' }, '---\ndescription: ""\nalwaysApply: false\n---\n'), 'verified');
  assert.equal(check('.cursor/rules/test.mdc', { ...rule, trigger: 'manual' }, '---\ndescription: "Test rule"\nalwaysApply: false\n---\n'), 'mismatch');
  assert.equal(check('.cursor/rules/test.mdc', rule, cursor, { hasMetadata: true }), 'not-verified');
  assert.equal(check('.cursor/rules/test.mdc', rule, cursor, { sourceMatches: false }), 'not-verified');
  assert.equal(check('.cursor/rules/test.mdc', { ...rule, globs: '' }, cursor), 'not-verified');
});

test("the Cursor sidecar check finds byte differences without claiming native scope", () => {
  const metadata = Buffer.from('---\ndescription: Git rule.\nalwaysApply: false\n---\n');
  const path = '.cursor/rules/git.mdc', content = `${metadata.toString()}\n# Git\n`;
  assert.equal(compareCursorSidecar({ path, metadata, content }), 'matches');
  assert.equal(compareCursorSidecar({ path, metadata, content: content.replace('alwaysApply: false', 'alwaysApply: true') }), 'mismatch');
  assert.equal(compareCursorSidecar({ path, metadata, content: content.replace('Git rule.', 'Another rule.') }), 'mismatch');
  assert.equal(compareCursorSidecar({ path, metadata: Buffer.from('---\ndescription: Rule\nglobs: "**"\n---\n'), content }), 'not-verified');
  assert.equal(compareCursorSidecar({ path, metadata: Buffer.from([0xff]), content }), 'not-verified');
  assert.equal(compareCursorSidecar({ path: '.github/instructions/git.instructions.md', metadata, content }), 'not-verified');
  assert.equal(inspectGeneratedRuleScope({ path, entry: { trigger: 'model_decision', description: 'Git rule.' }, content, sourceMatches: true, hasMetadata: true }), 'not-verified');
});

test("the Cursor sidecar proves the two documented modes and refuses ambiguous YAML", () => {
  const path = '.cursor/rules/git.mdc';
  const check = (trigger, description, alwaysApply, source = `trigger: ${trigger}`) => {
    const metadata = Buffer.from(`---\ndescription: ${description}\nalwaysApply: ${alwaysApply}\n---\n`);
    const content = `${metadata.toString()}\n# Git\n`;
    return inspectCursorSidecarScope({ path, entry: { trigger }, source: Buffer.from(`---\n${source}\n---\n\n# Git\n`), metadata, content });
  };
  assert.equal(check('always_on', 'Active rule.', 'true'), 'always-apply');
  assert.equal(check('model_decision', 'Git rule.', 'false'), 'apply-intelligently');
  assert.equal(check('always_on', 'Git rule.', 'false'), 'mismatch');
  assert.equal(check('model_decision', 'Git rule.', 'true'), 'mismatch');
  assert.equal(check('model_decision', 'Git rule.', 'false', 'trigger: model_decision\ntrigger: always_on'), 'not-verified');
  for (const description of ['null', 'true', 'No', '2026-11-29', 'Rule # comment', 'Rule: alternative', '[Rule]', '&alias', "'Git rule.'", 'Rule\u2028Git', 'Rule\u2029Git']) {
    assert.equal(check('model_decision', description, 'false'), 'not-verified', description);
  }
  assert.equal(check('model_decision', 'Git rule.', '"false"'), 'not-verified');
});

test("the matrix refuses changed Cursor front matter even with an updated hash", { skip: runtimeSkip, timeout: 180_000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root);
  const cli = join(pkg, 'bin/agentdevkit.mjs'), version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  const run = async (file, args, cwd, env) => {
    const result = await command(file, args, cwd, env);
    if (file === process.execPath && args[0] === cli && args[1] === 'init' && result.status === 0) {
      const relative = '.cursor/rules/git.mdc', target = join(cwd, relative);
      const content = readFileSync(target, 'utf8').replace('alwaysApply: false', 'alwaysApply: true');
      assert.match(content, /alwaysApply: true/);
      writeFileSync(target, content);
      const stateFile = join(cwd, '.pbai4devs/state/agentdevkit.json'), state = JSON.parse(readFileSync(stateFile, 'utf8'));
      state.files[relative] = createHash('sha256').update(content).digest('hex');
      writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n');
    }
    return result;
  };
  const result = await projectCase({ number: 1, kind: 'new', selection: 'cursor' }, results, cli, version, controlled(root), run);
  assert.equal(result.status, 'failed');
  assert.match(result.issue, /Cursor front matter differs from the installed sidecar/);
  assert.ok(!result.operations.some(operation => operation.label === 'update'));
});

test("the matrix refuses a wrong Cursor mode even when the sidecar and the pointer agree", { skip: runtimeSkip, timeout: 180_000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root), cli = join(pkg, 'bin/agentdevkit.mjs');
  const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  const sidecar = join(pkg, '.pbai4devs/rules/git/cursor.yaml');
  writeFileSync(sidecar, readFileSync(sidecar, 'utf8').replace('alwaysApply: false', 'alwaysApply: true'));
  const result = await projectCase({ number: 1, kind: 'new', selection: 'cursor' }, results, cli, version, controlled(root));
  assert.equal(result.status, 'failed');
  assert.match(result.issue, /Cursor sidecar mode differs from the source rule/);
});

// Five complete CLI operations launch native metadata probes on Windows and
// macOS. Keep each command's own deadline independent of the total test time.
const scopeProofTimeout = ({ win32: 240000, darwin: 360000 })[process.platform] ?? 90000;

test("Copilot command headers require the routed name and explicit invocation", () => {
  const path = '.github/skills/command-example/SKILL.md';
  const header = '---\nname: "command-example"\ndescription: "Test command."\ndisable-model-invocation: true\n---\n';
  const matches = text => matchesCopilotCommandHeader(path, 'Test command.', text);
  assert.equal(matches(header), true);
  assert.equal(matches(header.replaceAll('\n', '\r\n')), true);
  assert.equal(matches(header.replace('command-example', 'example')), false);
  assert.equal(matches(header.replace('true', 'false')), false);
  assert.equal(matches(header.replace('disable-model-invocation: true\n', '')), false);
  assert.equal(matches(header.replace('true', 'true\ndisable-model-invocation: false')), false);
});

test("the matrix reserves Copilot command names and truncates colliding skill names before suffixes", { skip: runtimeSkip, timeout: scopeProofTimeout }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root), cli = join(pkg, 'bin/agentdevkit.mjs');
  const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  const stem = 'a'.repeat(53), first = stem + '-abcdefghij', second = stem + '-abcdefghik';
  const reserved = 'command-' + stem + '-ab';
  const occupied = 'command-' + stem + '-2';
  for (const name of [first, second, occupied]) {
    put(join(pkg, '.pbai4devs/skills/project', name, 'SKILL.md'), `---\nname: ${name}\ndescription: Local test skill.\n---\n\n# Test skill\n`);
  }
  for (const name of [first, second, reserved]) {
    put(join(pkg, '.pbai4devs/commands', name, 'COMMAND.md'), '---\ndescription: Local test command.\n---\n\n# Test command\n');
  }
  const result = await projectCase({ number: 1, kind: 'new', selection: 'vscode' }, results, cli, version, controlled(root));
  assert.equal(result.status, 'passed', result.issue || result.coverageAssessment.reasons.join('\n'));
  const path = name => join(results, '01-new/project/.github/skills', name, 'SKILL.md');
  for (const [name, expected] of [[first, 'command-' + stem + '-3'], [second, 'command-' + stem + '-4'], [reserved, reserved]]) {
    assert.ok(expected.length <= 64);
    assert.ok(readFileSync(path(expected), 'utf8').includes(`/.pbai4devs/commands/${name}/COMMAND.md)`));
  }
  for (const name of [first, second, occupied]) {
    assert.ok(readFileSync(path(name), 'utf8').includes(`/.pbai4devs/skills/project/${name}/SKILL.md)`));
  }
});

test("the matrix rejects a Copilot command linked to its namesake skill even with a matching hash", { skip: runtimeSkip, timeout: 180_000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root), cli = join(pkg, 'bin/agentdevkit.mjs');
  const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  const pointer = '.github/skills/command-document-legacy/SKILL.md';
  const run = async (file, args, cwd, env) => {
    const result = await command(file, args, cwd, env);
    if (file === process.execPath && args[0] === cli && args[1] === 'init' && result.status === 0) {
      const target = join(cwd, pointer), original = readFileSync(target, 'utf8');
      const content = original.replace('commands/document-legacy/COMMAND.md', 'skills/project/document-legacy/SKILL.md');
      assert.notEqual(content, original);
      writeFileSync(target, content);
      const stateFile = join(cwd, '.pbai4devs/state/agentdevkit.json'), state = JSON.parse(readFileSync(stateFile, 'utf8'));
      state.files[pointer] = createHash('sha256').update(content).digest('hex');
      writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n');
    }
    return result;
  };
  const result = await projectCase({ number: 1, kind: 'new', selection: 'copilot' }, results, cli, version, controlled(root), run);
  assert.equal(result.status, 'failed');
  assert.ok(result.issue.endsWith(`Missing or different native pointer: copilot/${pointer}.`), result.issue);
  assert.equal(result.operations.at(-1).label, 'init');
});

test("the matrix proves the Claude omission and the Cursor modes in all five operations", { skip: runtimeSkip, timeout: scopeProofTimeout }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root), cli = join(pkg, 'bin/agentdevkit.mjs');
  const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'claude,cursor' }, results, cli, version, controlled(root));
  assert.equal(result.status, 'passed', result.issue || result.coverageAssessment.reasons.join('\n'));
  const expectedClaude = { client: 'claude', source: '.pbai4devs/rules/git/RULE.md', target: '.claude/rules/git/RULE.md', mode: 'explicit-source-only' };
  const covers = result.operations.filter(operation => operation.installation).map(operation => operation.installation.coverage);
  assert.equal(covers.length, 5);
  for (const coverage of covers) {
    assert.deepEqual(coverage.ruleScopes.filter(scope => scope.client === 'claude'), [expectedClaude]);
    assert.equal(coverage.ruleScopes.filter(scope => scope.client === 'cursor' && scope.mode === 'always-apply').length, 6);
    const intelligent = coverage.ruleScopes.filter(scope => scope.client === 'cursor' && scope.mode === 'apply-intelligently');
    assert.deepEqual(intelligent.map(scope => scope.target), ['.cursor/rules/git.mdc']);
    assert.deepEqual(coverage.notVerified, []);
  }
});

test("the matrix refuses a managed Claude alias for an explicit reading rule", { skip: runtimeSkip, timeout: 180_000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root), cli = join(pkg, 'bin/agentdevkit.mjs');
  const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  const run = async (file, args, cwd, env) => {
    const result = await command(file, args, cwd, env);
    if (file !== process.execPath || args[0] !== cli || args[1] !== 'init' || result.status !== 0) return result;
    const alias = '.claude/rules/alias/RULE.md';
    const content = readFileSync(join(cwd, '.claude/rules/quality/RULE.md'), 'utf8').replace('/quality/RULE.md', '/git/RULE.md');
    put(join(cwd, alias), content);
    const stateFile = join(cwd, '.pbai4devs/state/agentdevkit.json'), state = JSON.parse(readFileSync(stateFile, 'utf8'));
    state.files[alias] = createHash('sha256').update(content).digest('hex');
    writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n');
    return result;
  };
  const result = await projectCase({ number: 1, kind: 'new', selection: 'claude' }, results, cli, version, controlled(root), run);
  assert.equal(result.status, 'failed');
  assert.match(result.issue, /Claude rule for explicit reading still has a native route/);
});

test("a Cursor sidecar in another valid syntax stays unverified", { skip: runtimeSkip, timeout: 180_000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = copiedPackage(root), cli = join(pkg, 'bin/agentdevkit.mjs');
  const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
  writeFileSync(join(pkg, '.pbai4devs/rules/git/cursor.yaml'), '---\nalwaysApply: false\ndescription: Git rule.\n---\n');
  const result = await projectCase({ number: 1, kind: 'new', selection: 'cursor' }, results, cli, version, controlled(root));
  assert.equal(result.status, 'not-verified', result.issue);
  assert.equal(result.issue, null);
  assert.ok(result.coverage.notVerified.some(reason => reason.includes('cursor/rules')));
  assert.equal(result.operations.at(-1).label, 'sync-check');
  assert.equal(result.preservation.unchanged, true);
});

test("the matrix refuses a metadata name that leaves the rule folder", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, "console.log(JSON.stringify({ok:true,version:'9.9.9'}));");
  const policyFile = join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json');
  const policy = JSON.parse(readFileSync(policyFile, 'utf8'));
  policy.adapters.find(adapter => adapter.id === 'cursor').ruleMetadata = '../../outside.yaml';
  writeFileSync(policyFile, JSON.stringify(policy));
  const outside = join(root, 'outside.yaml'); writeFileSync(outside, 'user content\n');
  const result = await projectCase({ number: 1, kind: 'new', selection: 'cursor' }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  assert.equal(result.status, 'failed');
  assert.match(result.issue, /Invalid metadata name/);
  assert.equal(readFileSync(outside, 'utf8'), 'user content\n');
});

test("coverage needs consistent data in every step", () => {
  const labels = ['init', 'update', 'update-force', 'doctor', 'sync-check'];
  const verified = () => ({ status: 'verified', notVerified: [], checked: { skills: 1, agents: 0, commands: 2, rules: 3 } });
  const operations = () => labels.map(label => ({ label, installation: { coverage: verified() } }));
  assert.deepEqual(assessCoverage(operations()), { status: 'verified', reasons: [] });
  for (const [description, mutate] of [
    ['missing', coverage => { delete coverage.status; }],
    ['unknown', coverage => { coverage.status = 'other'; }],
    ['inconsistent', coverage => { coverage.notVerified.push('destination not inspected'); }],
    ['missing count', coverage => { delete coverage.checked.skills; }],
    ['invalid count', coverage => { coverage.checked.agents = -1; }],
    ['invalid reasons', coverage => { coverage.notVerified = [null]; }],
    ['not verified', coverage => { coverage.status = 'not-verified'; coverage.notVerified = ['destination not inspected']; }],
  ]) {
    const steps = operations(); mutate(steps[0].installation.coverage);
    const result = assessCoverage(steps);
    assert.equal(result.status, 'not-verified', description);
    assert.ok(result.reasons.some(reason => reason.startsWith('init:')), description);
  }
  const missingCoverage = operations(); delete missingCoverage[4].installation.coverage;
  assert.match(assessCoverage(missingCoverage).reasons.join('\n'), /sync-check: coverage missing or invalid/);
  assert.match(assessCoverage(operations().slice(1)).reasons.join('\n'), /init: step missing or duplicated/);
  const repeated = operations(); repeated.push(repeated[0]);
  assert.match(assessCoverage(repeated).reasons.join('\n'), /init: step missing or duplicated/);
});

test("the CLI does not approve missing coverage in an earlier step, and failures win", { skip: runtimeSkip, timeout: 60000 }, t => {
  const root = temp(t), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  const original = readFileSync(runner, 'utf8');
  const reduced = original.replace('const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan);', 'const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan).slice(0, 1);');
  const installation = /^([ \t]*)step\.installation = inspectInstallation\([^\r\n]*\);$/m;
  const injected = reduced.replace(installation, (statement, indent) =>
    statement + '\n' + indent + "if (name === 'init') delete step.installation.coverage;");
  assert.notEqual(reduced, original); assert.notEqual(injected, reduced); writeFileSync(testRunner, injected);
  for (const failure of [false, true]) {
    const scenario = join(root, failure ? 'failed' : 'unverified'), output = join(scenario, 'output');
    mkdirSync(output, { recursive: true });
    const pkg = fakePackage(scenario, failure
      ? "console.log(JSON.stringify({ok:process.argv[2]!=='update',version:'9.9.9'}));"
      : "console.log(JSON.stringify({ok:true,version:'9.9.9'}));");
    const run = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
    assert.equal(run.status, 1, `${run.error?.message || ''}\n${run.stderr}`);
    const summary = JSON.parse(run.stdout), report = JSON.parse(readFileSync(summary.report)), item = report.results[0];
    assert.equal(item.status, failure ? 'failed' : 'not-verified');
    assert.equal(report.status, item.status); assert.equal(summary.status, item.status);
    assert.equal(item.passed, false); assert.equal(report.passed, 0);
    assert.match(item.coverageAssessment.reasons.join('\n'), /init: coverage missing or invalid/);
    if (!failure) { assert.equal(item.coverage.status, 'verified'); assert.equal(item.operations.filter(step => step.installation).length, 5); }
    else assert.match(item.issue, /update failed/);
  }
});

test("the CLI records a failure and exit 1 when the package changes during a passing scenario", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  const original = readFileSync(runner, 'utf8');
  const reduced = original.replace('const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan);', 'const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan).slice(0, 1);');
  assert.notEqual(reduced, original); writeFileSync(testRunner, reduced);
  const pkg = fakePackage(root, `if(process.argv[2]==='sync') { const fs=await import('node:fs'); for(const f of ['../package.json','../.pbai4devs/scripts/lib/catalog.mjs','../.pbai4devs/scripts/lib/resource-path.mjs','../.pbai4devs/templates/clients/ADAPTERS.json','../.pbai4devs/rules/cursor.yaml'])fs.appendFileSync(new URL(f,import.meta.url),' '); } console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const policyFile = join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json');
  const policy = JSON.parse(readFileSync(policyFile, 'utf8'));
  policy.adapters.find(adapter => adapter.id === 'cursor').ruleMetadata = 'cursor.yaml';
  writeFileSync(policyFile, JSON.stringify(policy));
  put(join(pkg, '.pbai4devs/rules/cursor.yaml'), '---\nalwaysApply: false\n---\n');
  const result = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(result.status, 1, `${result.error?.message || ''}\n${result.stderr}`);
  const summary = JSON.parse(result.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(report.projects, 1); assert.equal(report.passed, 1); assert.equal(report.failed, 0);
  assert.equal(summary.status, 'failed'); assert.equal(report.status, 'failed');
  assert.equal(summary.provenancePassed, false); assert.equal(report.provenance.passed, false);
  assert.equal(report.provenance.platform, process.platform); assert.equal(report.provenance.arch, process.arch);
  for (const name of ['packageManifest', 'packageCatalog', 'packageResourcePath', 'packageAdapterPolicy']) assert.notEqual(report.provenance.before[name].sha256, report.provenance.after[name].sha256);
  assert.notEqual(report.provenance.before['cursorSidecar:.pbai4devs/rules/cursor.yaml'].sha256, report.provenance.after['cursorSidecar:.pbai4devs/rules/cursor.yaml'].sha256);
  for (const name of ['runner', 'managedContent', 'managedToml', 'packageCli']) assert.equal(report.provenance.before[name].sha256, report.provenance.after[name].sha256);
});

test("the CLI fails provenance when only one Cursor sidecar changes", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  const original = readFileSync(runner, 'utf8');
  const reduced = original.replace('const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan);', 'const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan).slice(0, 1);');
  assert.notEqual(reduced, original); writeFileSync(testRunner, reduced);
  const pkg = fakePackage(root, `if(process.argv[2]==='sync') { const fs=await import('node:fs'); fs.appendFileSync(new URL('../.pbai4devs/rules/cursor.yaml',import.meta.url),' '); } console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const policyFile = join(pkg, '.pbai4devs/templates/clients/ADAPTERS.json'), policy = JSON.parse(readFileSync(policyFile, 'utf8'));
  policy.adapters.find(adapter => adapter.id === 'cursor').ruleMetadata = 'cursor.yaml'; writeFileSync(policyFile, JSON.stringify(policy));
  put(join(pkg, '.pbai4devs/rules/cursor.yaml'), '---\nalwaysApply: false\n---\n');
  const run = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(run.status, 1, `${run.error?.message || ''}\n${run.stderr}`);
  const summary = JSON.parse(run.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(report.passed, 1); assert.equal(report.failed, 0);
  assert.equal(summary.status, 'failed'); assert.equal(report.provenance.passed, false);
  assert.notEqual(report.provenance.before['cursorSidecar:.pbai4devs/rules/cursor.yaml'].sha256, report.provenance.after['cursorSidecar:.pbai4devs/rules/cursor.yaml'].sha256);
});

test("the CLI reports not-verified when only coverage is incomplete", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  const original = readFileSync(runner, 'utf8');
  const reduced = original.replace('const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan);', 'const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan).slice(0, 1);');
  assert.notEqual(reduced, original); writeFileSync(testRunner, reduced);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, { fault: 'not-verified' });
  const result = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(result.status, 1, `${result.error?.message || ''}\n${result.stderr}`);
  const summary = JSON.parse(result.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(summary.status, 'not-verified'); assert.equal(report.status, 'not-verified');
  assert.equal(report.projects, 1); assert.equal(report.passed, 0); assert.equal(report.failed, 0); assert.equal(report.notVerified, 1);
  assert.equal(report.provenance.passed, true);
});

test("the CLI records a setup exception as a failure in the case and in the summary", { skip: runtimeSkip, timeout: 30000 }, t => {
  const root = temp(t), output = join(root, 'output'), testRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(output); mkdirSync(dirname(testRunner), { recursive: true });
  const lib = join(root, '.pbai4devs/scripts/lib'); mkdirSync(lib, { recursive: true });
  for (const name of runnerLibraries) copyFileSync(resolve(dirname(runner), '../.pbai4devs/scripts/lib', name), join(lib, name));
  const original = readFileSync(runner, 'utf8');
  const reduced = original.replace('const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan);', "const cases = matrixCases(opts.rounds, opts.startRound, matrixPlan).slice(0, 1); mkdirSync(join(directory, '01-new'));");
  assert.notEqual(reduced, original); writeFileSync(testRunner, reduced);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = spawnSync(process.execPath, [testRunner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '1'], { encoding: 'utf8', timeout: 25000 });
  assert.equal(result.status, 1, `${result.error?.message || ''}\n${result.stderr}`);
  const summary = JSON.parse(result.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(summary.status, 'failed'); assert.equal(report.status, 'failed');
  assert.equal(report.projects, 1); assert.equal(report.passed, 0); assert.equal(report.failed, 1); assert.equal(report.notVerified, 0);
  assert.equal(report.provenance.passed, true);
  const item = report.results[0], setup = JSON.parse(readFileSync(item.report));
  assert.equal(item.status, 'failed'); assert.equal(item.passed, false);
  assert.match(item.issue, /EEXIST/); assert.deepEqual(setup, item);
});

test("plans a thousand different, reproducible projects without creating any", () => {
  const cases = matrixCases(25);
  assert.equal(cases.length, 1000);
  assert.deepEqual(cases, matrixCases(25));
  assert.deepEqual(cases.map(item => item.number), Array.from({ length: 1000 }, (_, i) => i + 1));
  const scenario = item => [item.kind, item.fixture, item.selection.split(',').sort().join(',')].join('|');
  assert.equal(new Set(cases.map(scenario)).size, 1000);
  assert.equal(new Set(matrixCases(100).map(scenario)).size, 4000);
  assert.equal(cases.filter(item => item.kind === 'new').length, 500);
  assert.equal(cases.filter(item => item.kind === 'existing').length, 500);
  assert.deepEqual([...new Set(cases.map(item => item.fixture))], [0, 1, 2, 3]);
  assert.ok(new Set(cases.map(item => item.selection)).size > 100);
  assert.ok(cases.some(item => item.selection.split(',').length === 3));
  assert.ok(cases.every(item => new Set(item.selection.split(',')).size === item.selection.split(',').length));
  assert.equal(matrixCases(100).length, 4000);
  for (const rounds of [0, 101, 1.5, NaN]) assert.throws(() => matrixCases(rounds), /--rounds/);
});

test("batches reproduce the whole matrix with no gaps or repeated numbers", () => {
  const full = matrixCases(100);
  const batches = [matrixCases(17), matrixCases(33, 18), matrixCases(50, 51)];
  assert.deepEqual(batches.flat(), full);
  assert.equal(matrixCases(1, 100)[0].number, 3961);
  assert.equal(matrixCases(1, 100).at(-1).number, 4000);
  for (const start of [0, 101, 1.5, NaN]) assert.throws(() => matrixCases(1, start), /--start-round/);
  assert.throws(() => matrixCases(2, 100), /--start-round/);
});

test("the legacy oracle limits pairs to 25 rounds and keeps the formulas distinct", () => {
  assert.ok(matrixCases(25, 1, 'with-gemini').every(item => /^[a-f0-9]{64}$/.test(expectedLegacyExclude(item, '0.0.21'))));
  for (const start of [26, 27, 28, 29]) assert.ok(matrixCases(1, start, 'with-gemini').every(item => expectedLegacyExclude(item, '0.0.21') === null));
  const value = (kind, selection) => expectedLegacyExclude({ kind, selection, fixture: 0 }, '0.0.21');
  assert.notEqual(value('new', 'codex'), value('new', 'claude'));
  assert.notEqual(value('new', 'claude'), value('new', 'gemini,claude'));
  assert.equal(value('existing', 'claude'), value('existing', 'codex'));
  assert.equal(value('existing', 'gemini,claude'), value('existing', 'gemini'));
  assert.equal(expectedLegacyExclude(matrixCases(1)[0], '9.9.9'), null);
});

test("the oracle refuses the whole sample if the generator differs from the 500 confirmed pairs", () => {
  const original = matrixCases(25, 1, 'with-gemini');
  assert.equal(verifiedLegacyPairs(original).size, 500);
  assert.equal(verifiedLegacyPairs([...original].reverse()).size, 500);
  assert.equal(verifiedLegacyPairs(original.slice(1)).size, 0);
  const replacedPair = original.map(item => ({ ...item }));
  const oldPair = `${replacedPair[0].fixture}|${replacedPair[0].selection}`;
  for (const item of replacedPair) if (`${item.fixture}|${item.selection}` === oldPair) item.selection = 'unproven-client';
  assert.equal(verifiedLegacyPairs(replacedPair).size, 0);
  const duplicatedKind = original.map(item => ({ ...item })); duplicatedKind[1].kind = duplicatedKind[0].kind;
  assert.equal(verifiedLegacyPairs(duplicatedKind).size, 0);
  const extra = [...original, { ...original[0], selection: 'unproven-client' }];
  assert.equal(verifiedLegacyPairs(extra).size, 0);
});

test("swapping kimi and mimo in the generator authorizes no new or old pair", async t => {
  const root = temp(t), lib = join(root, '.pbai4devs/scripts/lib'), changedRunner = join(root, 'tests/project-matrix.mjs');
  mkdirSync(lib, { recursive: true }); mkdirSync(dirname(changedRunner), { recursive: true });
  const sourceLib = resolve(dirname(runner), '../.pbai4devs/scripts/lib');
  for (const name of runnerLibraries) copyFileSync(join(sourceLib, name), join(lib, name));
  const original = readFileSync(runner, 'utf8');
  const changed = original.replaceAll("'copilot', 'cursor', 'kimi',", "'copilot', 'cursor', 'mimo',").replaceAll("'kimi-legacy', 'mimo', 'claude,codex'", "'kimi-legacy', 'kimi', 'claude,codex'");
  assert.notEqual(changed, original); writeFileSync(changedRunner, changed);
  const mutated = await import(pathToFileURL(changedRunner).href);
  const expected = new Set(matrixCases(25, 1, 'with-gemini').map(item => `${item.fixture}|${item.selection}`));
  const rogue = mutated.matrixCases(25, 1, 'with-gemini').find(item => !expected.has(`${item.fixture}|${item.selection}`));
  assert.ok(rogue, 'the swap must produce at least one unobserved pair');
  assert.equal(mutated.verifiedLegacyPairs(mutated.matrixCases(25, 1, 'with-gemini')).size, 0);
  assert.equal(mutated.expectedLegacyExclude(rogue, '0.0.21'), null);
  assert.equal(mutated.expectedLegacyExclude({ fixture: 0, selection: 'codex', kind: 'new' }, '0.0.21'), null);
});

test("validates limits and rounds before creating any output", () => {
  const required = ['--package', '/package', '--version', '9.9.9'];
  assert.equal(options([...required]).rounds, 1);
  assert.equal(options([...required, '--rounds', '25']).rounds, 25);
  for (const value of ['0', '101', '1.0', '-1', '01', '99999999999999999']) {
    assert.throws(() => options([...required, '--rounds', value]), /--rounds/);
  }
  assert.throws(() => options([...required, '--rounds', '2', '--rounds', '3']), /--rounds/);
  assert.equal(options([...required]).startRound, 1);
  assert.equal(options([...required, '--start-round', '99', '--rounds', '2']).startRound, 99);
  for (const value of ['0', '101', '1.0', '-1', '01', '99999999999999999']) assert.throws(() => options([...required, '--start-round', value]), /--start-round/);
  assert.throws(() => options([...required, '--start-round', '2', '--start-round', '3']), /--start-round/);
  assert.throws(() => options([...required, '--rounds', '2', '--start-round', '100']), /--start-round/);
  assert.equal(options([...required, '--diagnose-exclude']).diagnoseExclude, true);
  assert.equal(options([...required]).diagnoseExclude, undefined);
  assert.throws(() => options([...required, '--diagnose-exclude', '--diagnose-exclude']), /Repeated option/);
});

test("diagnosis continues only for an additive exclude and keeps the first failure and baseline", { skip: runtimeSkip, timeout: 20000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const script = `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${fakeExcludeAppend}}console.log(JSON.stringify({ok:true,version:'0.0.21'}));`;
  const pkg = fakeLegacyPackage(root, script), cli = join(pkg, 'bin/agentdevkit.mjs');
  const item = { number: 1, kind: 'existing', selection: 'codex' };
  const standard = await projectCase(item, results, cli, '0.0.21', controlled(root));
  assert.equal(standard.status, 'failed'); assert.equal(standard.operations.at(-1).label, 'init');
  assert.equal(standard.issue, 'init did not keep the files or could not be verified.');
  assert.equal(standard.diagnostic, undefined);
  const diagnostic = await projectCase({ ...item, number: 2 }, results, cli, '0.0.21', controlled(root), command, { diagnoseExclude: true });
  assert.equal(diagnostic.status, 'failed'); assert.equal(diagnostic.passed, false);
  assert.equal(diagnostic.diagnostic.triggered, true); assert.match(diagnostic.diagnostic.initialIssue, /init did not keep/);
  assert.deepEqual(diagnostic.operations.slice(-5).map(op => op.label), ['init', 'update', 'update-force', 'doctor', 'sync-check']);
  assert.ok(diagnostic.operations.slice(-5).every(op => op.preservation.diagnosticExcludeAdditive === true));
  assert.equal(diagnostic.preservation.unchanged, false);
  assert.notEqual(diagnostic.preservation.baseline.unchanged['.git/info/exclude'].sha256, diagnostic.preservation.after['.git/info/exclude'].sha256);
  assert.equal(diagnostic.preservation.observedDocumentsPreserved, true);
});

// Each variant initializes a Git project and runs its own CLI process.
const rejectedChanges = [
  { name: 'a replaced exclude file', mutation: `writeFileSync(join(target,'.git/info/exclude'),'replaced\\n')` },
  { name: 'a staged file edit', changesUserFiles: true, mutation: `${fakeExcludeAppend};appendFileSync(join(target,'HUMAN-STAGED.txt'),'changed')` },
  { name: 'an index edit', changesUserFiles: true, mutation: `${fakeExcludeAppend};appendFileSync(join(target,'.git/index'),'changed')` },
  { name: 'an extra ref', changesUserFiles: true, mutation: `${fakeExcludeAppend};writeFileSync(join(target,'.git/refs/heads/extra'),'0000000000000000000000000000000000000000\\n')` },
  { name: 'an unrelated block', mutation: `appendFileSync(join(target,'.git/info/exclude'),'# BEGIN AGENTDEVKIT LOCAL 0123456789abcdef\\n/.claude/\\n# END AGENTDEVKIT LOCAL 0123456789abcdef\\n')` },
  { name: 'a suffix after the block', mutation: `${fakeExcludeAppend};appendFileSync(join(target,'.git/info/exclude'),'arbitrary suffix\\n')` },
  { name: 'a broader pattern', mutation: `${fakeExcludeAppend};writeFileSync(join(target,'.git/info/exclude'),(await import('node:fs')).readFileSync(join(target,'.git/info/exclude'),'utf8').replace('/.claude/','/*'))` },
  { name: 'an extra rule', mutation: `${fakeExcludeAppend};writeFileSync(join(target,'.git/info/exclude'),(await import('node:fs')).readFileSync(join(target,'.git/info/exclude'),'utf8').replace('/.claude/','/human-rule/\\n/.claude/'))` },
  { name: 'an extra comment', mutation: `${fakeExcludeAppend};writeFileSync(join(target,'.git/info/exclude'),(await import('node:fs')).readFileSync(join(target,'.git/info/exclude'),'utf8').replace('/.claude/','# human comment\\n/.claude/'))` },
  { name: 'a duplicate block', mutation: `{${fakeExcludeAppend}};{${fakeExcludeAppend}}` },
];
for (const [i, { name, mutation, changesUserFiles }] of rejectedChanges.entries()) {
  test(`diagnosis refuses ${name}`, { skip: runtimeSkip, timeout: 20000 }, async t => {
    const root = temp(t), results = join(root, 'results'); mkdirSync(results);
    const dir = join(root, `pkg-${i}`); mkdirSync(dir);
    const pkg = fakeLegacyPackage(dir, `import {appendFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${mutation}}console.log(JSON.stringify({ok:true,version:'0.0.21'}));`);
    const result = await projectCase({ number: i + 1, kind: 'existing', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
    assert.equal(result.status, 'failed'); assert.equal(result.diagnostic.triggered, false);
    if (changesUserFiles) assert.equal(result.diagnostic.stopReason, 'init did not keep the files or could not be verified.');
    assert.equal(result.operations.at(-1).label, 'init'); assert.ok(!result.operations.some(op => op.label === 'update'));
  });
}

test("diagnosis refuses a later body change even with intact markers", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakeLegacyPackage(root, `import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1],f=join(target,'.git/info/exclude');if(process.argv[2]==='init'){${fakeExcludeAppend}}if(process.argv[2]==='update')writeFileSync(f,readFileSync(f,'utf8').replace('/.claude/','/*'));console.log(JSON.stringify({ok:true,version:'0.0.21'}));`);
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
  assert.equal(result.status, 'failed'); assert.equal(result.diagnostic.triggered, true);
  assert.match(result.diagnostic.initialIssue, /init did not keep/); assert.match(result.diagnostic.stopReason, /Unknown or changed legacy exception/);
  assert.equal(result.operations.at(-1).label, 'update'); assert.ok(!result.operations.some(op => op.label === 'doctor'));
});

test("diagnosis refuses a known block in an unproven version or fixture", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${fakeExcludeAppend}}console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root), command, { diagnoseExclude: true });
  assert.equal(result.status, 'failed'); assert.equal(result.diagnostic.triggered, false); assert.equal(result.operations.at(-1).label, 'init');
  const legacyDir = join(root, 'legacy'); mkdirSync(legacyDir);
  const legacy = fakeLegacyPackage(legacyDir, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${fakeExcludeAppend}}console.log(JSON.stringify({ok:true,version:'0.0.21'}));`);
  const known = await projectCase({ number: 2, kind: 'new', selection: 'codex', fixture: 1 }, results, join(legacy, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
  assert.equal(known.status, 'failed'); assert.equal(known.diagnostic.triggered, true); assert.equal(known.operations.at(-1).label, 'sync-check');
  const laterSelection = matrixCases(1, 29)[0].selection, outsideSelection = matrixCases(1, 29)[0].selection;
  for (const item of [{ number: 3, kind: 'new', selection: laterSelection, fixture: 1 }, { number: 4, kind: 'new', selection: outsideSelection, fixture: 0 }]) {
    const checked = await projectCase(item, results, join(legacy, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
    assert.equal(checked.status, 'failed'); assert.equal(checked.diagnostic.triggered, false);
    assert.equal(checked.diagnostic.excludeRecognition, 'not-verified'); assert.equal(checked.operations.at(-1).label, 'init');
  }
});

test("diagnosis stops an update that changes user content and keeps the init failure", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakeLegacyPackage(root, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${fakeExcludeAppend}}if(process.argv[2]==='update')appendFileSync(join(target,'HUMAN-STAGED.txt'),'changed');console.log(JSON.stringify({ok:true,version:'0.0.21'}));`);
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
  assert.equal(result.status, 'failed'); assert.equal(result.diagnostic.triggered, true);
  assert.match(result.diagnostic.initialIssue, /init did not keep/); assert.match(result.diagnostic.stopReason, /update did not keep/);
  assert.equal(result.operations.at(-1).label, 'update'); assert.ok(!result.operations.some(op => op.label === 'doctor'));
});

test("diagnosis stops after a timeout; a missing mapping stays unverified", { skip: runtimeSkip, timeout: 15000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const script = `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${fakeExcludeAppend}}console.log(JSON.stringify({ok:true,version:'0.0.21'}));`;
  const pkg = fakeLegacyPackage(root, script), cli = join(pkg, 'bin/agentdevkit.mjs');
  const timed = async (file, args, cwd, env) => {
    if (file === process.execPath && args[1] === 'update') return { status: null, signal: 'SIGKILL', error: null, timedOut: true, exceeded: false, stdout: '', stderr: '' };
    return command(file, args, cwd, env);
  };
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, cli, '0.0.21', controlled(root), timed, { diagnoseExclude: true });
  assert.equal(result.status, 'failed'); assert.equal(result.diagnostic.triggered, true);
  assert.equal(result.operations.at(-1).label, 'update'); assert.equal(result.operations.at(-1).timedOut, true);
  assert.equal(result.preservation.status, 'not-verified'); assert.equal(result.preservation.unchanged, null);
  const unverifiedRoot = join(root, 'unverified'); mkdirSync(unverifiedRoot);
  const unsupported = fakeLegacyPackage(unverifiedRoot, script, { fault: 'not-verified' });
  const unverified = await projectCase({ number: 2, kind: 'new', selection: 'codex' }, results, join(unsupported, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
  assert.equal(unverified.status, 'failed'); assert.equal(unverified.operations.at(-1).label, 'sync-check');
  assert.equal(unverified.diagnostic.continuedWithUnverifiedMapping, true);
  assert.equal(unverified.coverage.status, 'not-verified');
  assert.ok(unverified.coverage.notVerified.every(reason => /destination function not available$/.test(reason)));
  assert.equal(unverified.preservation.unchanged, false);
});

test("diagnosis rejects an exclude file replaced by a symbolic link", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), target = join(root, 'sentinel'), probe = join(root, 'probe'); put(target, 'do not change\n');
  try { symlinkSync(target, probe, 'file'); unlinkSync(probe); }
  catch (error) { if (process.platform === 'win32' && ['EPERM', 'EACCES', 'UNKNOWN'].includes(error.code)) { t.skip('No permission to create a symlink on Windows.'); return; } throw error; }
  const results = join(root, 'results'); mkdirSync(results);
  const pkg = fakeLegacyPackage(root, `import {unlinkSync,symlinkSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){const f=join(target,'.git/info/exclude');unlinkSync(f);symlinkSync((await import('node:url')).fileURLToPath(new URL('../../sentinel',import.meta.url)),f,'file')}console.log(JSON.stringify({ok:true,version:'0.0.21'}));`);
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '0.0.21', controlled(root), command, { diagnoseExclude: true });
  assert.equal(result.status, 'failed'); assert.equal(result.diagnostic.triggered, false); assert.equal(result.operations.at(-1).label, 'init');
  assert.match(result.preservation.after['.git/info/exclude'].error, /Symbolic link/); assert.equal(readFileSync(target, 'utf8'), 'do not change\n');
});

test("CLI diagnosis keeps the failure status in the round summary", { skip: runtimeSkip, timeout: 120000 }, t => {
  const root = temp(t), output = join(root, 'output'); mkdirSync(output);
  const pkg = fakeLegacyPackage(root, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){${fakeExcludeAppend}}console.log(JSON.stringify({ok:true,version:'0.0.21'}));`);
  const run = spawnSync(process.execPath, [runner, '--package', pkg, '--version', '0.0.21', '--output', output, '--jobs', '4', '--diagnose-exclude'], { encoding: 'utf8', timeout: 110000 });
  assert.equal(run.status, 1, `${run.error?.message || ''}\n${run.stderr}`);
  const summary = JSON.parse(run.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(report.diagnosticExclude, true); assert.equal(report.projects, 40);
  assert.equal(summary.diagnosticExclude, true);
  assert.equal(summary.status, 'failed'); assert.equal(report.status, 'failed');
  assert.equal(report.passed, 0); assert.equal(report.failed, 40);
  assert.ok(report.results.every(item => item.status === 'failed'));
  assert.ok(report.results.some(item => item.diagnostic.triggered && item.diagnostic.initialIssue));
});

test("runs two full rounds with different reports and paths", { skip: runtimeSkip, timeout: 120000 }, t => {
  const root = temp(t), output = join(root, 'output'); mkdirSync(output);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const run = spawnSync(process.execPath, [runner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '4', '--rounds', '2', '--start-round', '2'], { encoding: 'utf8', timeout: 110000 });
  assert.equal(run.status, 0, `${run.error?.message || ''}\n${run.stderr}`);
  const summary = JSON.parse(run.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(summary.diagnosticExclude, false);
  assert.equal(report.startRound, 2); assert.equal(report.rounds, 2); assert.equal(report.projects, 80); assert.equal(report.passed, 80);
  assert.equal(summary.status, 'passed'); assert.equal(report.status, 'passed');
  assert.deepEqual(report.results.map(item => item.number), Array.from({ length: 80 }, (_, i) => i + 41));
  assert.equal(new Set(report.results.map(item => item.root)).size, 80);
  assert.equal(new Set(report.results.map(item => item.report)).size, 80);
  for (const item of report.results) {
    assert.equal(existsSync(item.report), true);
    assert.deepEqual(item.operations.slice(-5).map(op => op.label), ['init', 'update', 'update-force', 'doctor', 'sync-check']);
  }
});

test("rejects forged indexes and missing client pointers", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  for (const [i, fault] of ['index', 'dest'].entries()) {
    const folder = join(root, fault); mkdirSync(folder);
    const pkg = fakePackage(folder, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, { fault });
    const result = await projectCase({ number: i + 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
    assert.equal(result.passed, false, fault);
    assert.match(result.issue, fault === 'index' ? /Invalid index/ : /installation not verified/);
  }
});

test("a destination format without a mapping is explicitly not verified", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, { fault: 'not-verified' });
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  assert.equal(result.status, 'not-verified'); assert.equal(result.passed, false);
  assert.equal(result.issue, null); assert.equal(result.coverage.status, 'not-verified');
  assert.ok(result.coverage.notVerified.some(reason => reason.includes('agents')));
  assert.equal(result.operations.at(-1).label, 'sync-check');
});

for (const [client, extension] of [['cursor', '.mdc'], ['copilot', '.instructions.md']]) test(`a ${client} pointer does not certify scope without validating the metadata`, { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, { rule: { client, extension } });
  const cli = join(pkg, 'bin/agentdevkit.mjs');
  const result = await projectCase({ number: 1, kind: 'new', selection: client }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.status, 'not-verified', result.issue);
  assert.ok(result.coverage.notVerified.some(reason => reason.includes('scope metadata not verified')));
  assert.equal(result.operations.at(-1).label, 'sync-check');
});

test("the matrix refuses a different generated scope even with a valid link and hash", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, {
    rule: { client: 'copilot', extension: '.instructions.md', metadata: { trigger: 'always_on', description: 'Test' } },
  });
  const cli = join(pkg, 'bin/agentdevkit.mjs');
  const result = await projectCase({ number: 1, kind: 'new', selection: 'copilot' }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.status, 'failed');
  assert.match(result.issue, /Scope metadata differs/);
  assert.ok(!result.operations.some(operation => operation.label === 'update'));
});

test("a CLI that only reports success does not prove an installation", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, { install: false });
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  assert.equal(result.passed, false); assert.match(result.issue, /installation not verified/);
  assert.ok(!result.operations.some(op => op.label === 'update'));
});

test("accepts only the expected managed block in the user skill", { skip: runtimeSkip, timeout: 20000 }, async t => {
  const root = temp(t);
  // The current line and the one earlier releases wrote.
  for (const [index, line] of ['Read and follow [source]', 'Leia e siga [origem]'].entries()) {
    const folder = join(root, `case-${index}`), results = join(folder, 'results'); mkdirSync(results, { recursive: true });
    const pkg = fakePackage(folder, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')appendFileSync(join(target,'.agents/skills/project/create-skill/SKILL.md'),'\\n<!-- BEGIN AGENTDEVKIT -->\\n'+readFixture().pointerLine+'(../../../../.pbai4devs/skills/project/create-skill/SKILL.md).\\n<!-- END AGENTDEVKIT -->\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`, { pointerLine: line });
    const result = await projectCase({ number: 1, round: 4, kind: 'existing', selection: 'codex', fixture: 3 }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
    assert.equal(result.passed, true, result.issue);
    assert.equal(result.preservation.documents['.agents/skills/project/create-skill/SKILL.md'].allowedContent, true);
  }
});

test("a package of an earlier release with Portuguese pointers still passes", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`), cli = join(pkg, 'bin/agentdevkit.mjs');
  const current = '<!-- generated: sync-agents -->\\nRead and follow [source]', earlier = '<!-- gerado: sincronizar-agentes -->\\nLeia e siga [origem]';
  const body = readFileSync(cli, 'utf8');
  assert.ok(body.includes(current)); writeFileSync(cli, body.replace(current, earlier));
  const result = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.passed, true, result.issue);
});

test("detects a source changed by update and a pending plan in sync", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='update')appendFileSync(join(target,'.pbai4devs/skills/synthetic.txt'),'change');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const corrupted = await projectCase({ number: 1, kind: 'new', selection: 'codex' }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  assert.equal(corrupted.passed, false); assert.match(corrupted.issue, /installed source differs/);
  assert.ok(!corrupted.operations.some(op => op.label === 'doctor'));
  const another = join(root, 'second'); mkdirSync(another);
  const pkg2 = fakePackage(another, `console.log(JSON.stringify({ok:true,version:'9.9.9',...(process.argv[2]==='sync'?{plan:[{action:'create'}]}:{})}));`);
  const pending = await projectCase({ number: 2, kind: 'new', selection: 'codex' }, results, join(pkg2, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  assert.equal(pending.passed, false); assert.match(pending.issue, /sync-check did not confirm/);
});

test("rejects an arbitrary addition even with the user prefix intact", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `import {appendFileSync} from 'node:fs';import {join} from 'node:path';const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')appendFileSync(join(target,'.agents/skills/project/create-skill/SKILL.md'),'intrusive text\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, round: 4, kind: 'existing', selection: 'codex', fixture: 3 }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  const doc = result.preservation.documents['.agents/skills/project/create-skill/SKILL.md'];
  assert.equal(result.passed, false); assert.equal(doc.originalPrefixPreserved, true); assert.equal(doc.allowedContent, false);
  assert.ok(!result.operations.some(op => op.label === 'update'));
});

test("the variants record user files, native configuration and the collision", { skip: runtimeSkip, timeout: 30000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`), cli = join(pkg, 'bin/agentdevkit.mjs');
  const paths = ['.cursor/rules/team.mdc', '.gemini/commands/team.toml', '.agents/skills/project/create-skill/SKILL.md'];
  for (let fixture = 1; fixture <= 3; fixture++) {
    const item = { number: fixture, round: fixture + 1, kind: 'existing', selection: 'codex,claude', fixture };
    const result = await projectCase(item, results, cli, '9.9.9', controlled(root));
    assert.equal(result.passed, true, result.issue);
    assert.deepEqual(result.operations.slice(-5).map(op => op.label), ['init', 'update', 'update-force', 'doctor', 'sync-check']);
    const native = paths[fixture - 1], human = `human/round-${item.round}/case-${item.number}.txt`;
    assert.ok((fixture === 3 ? result.preservation.baseline.documents : result.preservation.baseline.unchanged)[native]);
    assert.ok(result.preservation.baseline.unchanged[human]);
    assert.equal(result.preservation.unchanged, true);
    assert.equal(result.report, join(dirname(result.root), 'RESULT.json'));
    assert.equal(existsSync(result.report), true);
    const status = spawnSync('git', ['status', '--porcelain', '--', human], { cwd: result.root, encoding: 'utf8', env: controlled(root) });
    assert.equal(status.status, 0);
    assert.match(status.stdout, fixture === 2 ? /^(?: {2}|$)/ : /^ M /);
  }
});

test("a new project with fixture 3 includes a user collision that is not tracked yet", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const pkg = fakePackage(root, `console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, round: 4, kind: 'new', selection: 'codex', fixture: 3 }, results, join(pkg, 'bin/agentdevkit.mjs'), '9.9.9', controlled(root));
  assert.equal(result.passed, true, result.issue);
  const native = '.agents/skills/project/create-skill/SKILL.md';
  assert.ok(result.preservation.baseline.documents[native]);
  const status = spawnSync('git', ['status', '--porcelain', '--', native], { cwd: result.root, encoding: 'utf8', env: controlled(root) });
  assert.equal(status.status, 0); assert.match(status.stdout, /^\?\? /);
});

test("detects a change in the user collision and stops the following steps", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), cli = join(root, 'collision.cjs'), results = join(root, 'results'); mkdirSync(results);
  put(cli, `const {writeFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')writeFileSync(join(target,'.agents/skills/project/create-skill/SKILL.md'),'replaced');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, round: 4, kind: 'existing', selection: 'codex', fixture: 3 }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.passed, false);
  assert.equal(result.preservation.documentsPreserved, false);
  assert.equal(result.preservation.documents['.agents/skills/project/create-skill/SKILL.md'].originalPrefixPreserved, false);
  assert.ok(!result.operations.some(op => op.label === 'update'));
});

test("accepts the macOS /tmp alias and refuses a user link", { skip: process.platform !== 'darwin' && 'The physical /tmp -> /private/tmp alias exists only on macOS.' }, t => {
  const root = temp(t), link = join(root, 'user-link'); symlinkSync(realpathSync(tmpdir()), link, 'dir');
  assert.equal(outputParent('/tmp'), realpathSync('/tmp'));
  assert.throws(() => outputParent(link), /without a user symbolic link/);
  const child = join(root, 'folder'); mkdirSync(child); const alias = join(root, 'alias'); symlinkSync(child, alias, 'dir');
  mkdirSync(join(child, 'inner'));
  assert.throws(() => outputParent(join(alias, 'inner')), /without a user symbolic link/);
});

test("refuses output inside a repository even when the folder would be ignored", { skip: runtimeSkip }, t => {
  const root = temp(t), pkg = fakePackage(root, 'process.exitCode=99;');
  const repo = join(root, 'repo'); mkdirSync(repo);
  const init = spawnSync('git', ['init', '--quiet', repo], { encoding: 'utf8', env: controlled(root), timeout: 30000 });
  assert.equal(init.status, 0, init.stderr);
  put(join(repo, '.gitignore'), '*\n!adk-project-matrix-*/\n');
  put(join(repo, 'sentinel'), 'kept\n');
  const before = readdirSync(repo).sort();
  const result = spawnSync(process.execPath, [runner, '--package', pkg, '--version', '9.9.9', '--output', repo], { encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 1, result.stderr); assert.match(result.stderr, /outside Git repositories/);
  assert.deepEqual(readdirSync(repo).sort(), before); assert.equal(readFileSync(join(repo, 'sentinel'), 'utf8'), 'kept\n');
});

test("detects a mode change in the three user documents even with intact prefixes", { skip: runtimeSkip, timeout: 180000 }, t => {
  const root = temp(t);
  const pkg = fakePackage(root, `import {chmodSync,existsSync,statSync} from 'node:fs';\nimport {join} from 'node:path';\nconst target=process.argv[process.argv.indexOf('--target')+1];\nif(process.argv[2]==='init')for(const p of ['AGENTS.md','CLAUDE.md','.claude/skills/create-skill/SKILL.md']){const f=join(target,p);if(existsSync(f))chmodSync(f,(statSync(f).mode&0o777)^0o200)}\nconsole.log(JSON.stringify({ok:true,version:'9.9.9'}));\n`);
  const output = join(root, 'output'); mkdirSync(output);
  const result = spawnSync(process.execPath, [runner, '--package', pkg, '--version', '9.9.9', '--output', output, '--jobs', '4'], { encoding: 'utf8', timeout: 170000, maxBuffer: 1024 * 1024 });
  assert.equal(result.status, 1, `${result.error?.message || ''}\n${result.stderr}\n${result.stdout}`);
  const summary = JSON.parse(result.stdout), report = JSON.parse(readFileSync(summary.report));
  assert.equal(report.projects, 40); assert.equal(report.passed, 20); assert.equal(report.failed, 20);
  for (const item of report.results.filter(item => item.kind === 'existing')) {
    for (const path of ['AGENTS.md', 'CLAUDE.md', '.claude/skills/create-skill/SKILL.md']) {
      assert.equal(item.preservation.documents[path].originalPrefixPreserved, true, `${item.root}: ${path}`);
      assert.equal(item.preservation.documents[path].modePreserved, false, `${item.root}: ${path}`);
      // Read-only files can prevent cleaning on Windows.
      chmodSync(join(item.root, path), 0o600);
    }
    assert.equal(item.preservation.documentsPreserved, false);
  }
  assert.equal(report.modeMask, process.platform === 'win32' ? '0o200' : '0o777');
});

test("stops after an unexpected change, before another step can revert it", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), cli = join(root, 'transient.cjs'), results = join(root, 'results'); mkdirSync(results);
  put(cli, `const {writeFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')writeFileSync(join(target,'.gitignore'),'tampered\\n');if(process.argv[2]==='update')writeFileSync(join(target,'.gitignore'),'# human rule\\nprivate-data/\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.passed, false); assert.equal(result.preservation.unchanged, false);
  assert.deepEqual(result.operations.map(operation => operation.label), ['git-init', 'git-add-base', 'git-commit-base', 'git-add', 'init']);
  assert.equal(result.operations.at(-1).preservation.unchanged, false);
  assert.ok(existsSync(join(results, '01-existing', 'init.snapshot.json')));
  assert.equal(readFileSync(join(result.root, '.gitignore'), 'utf8'), 'tampered\n');
});

test("refuses a user folder swapped for a symbolic link even if the content looks the same", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), probeTarget = join(root, 'probe-target'), probeLink = join(root, 'probe-link'); mkdirSync(probeTarget);
  try { symlinkSync(probeTarget, probeLink, 'dir'); unlinkSync(probeLink); }
  catch (error) { if (process.platform === 'win32' && ['EPERM', 'EACCES', 'UNKNOWN'].includes(error.code)) { t.skip('No permission to create a symlink on Windows.'); return; } throw error; }
  const cli = join(root, 'replace.cjs'), results = join(root, 'results'); mkdirSync(results);
  put(cli, `const {renameSync,symlinkSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){const a=join(target,'.claude');const b=join(target,'.claude-moved');renameSync(a,b);symlinkSync(b,a,'dir')}console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.passed, false); assert.equal(result.preservation.unchanged, false);
  assert.match(result.preservation.after['.claude/settings.json'].error, /Symbolic link/);
  assert.equal(result.preservation.documents['.claude/skills/create-skill/SKILL.md'].originalPrefixPreserved, false);
  assert.ok(!result.operations.some(operation => operation.label === 'update'));
});

test("detects any change in the Git config and the local exclude", { skip: runtimeSkip, timeout: 15000 }, async t => {
  const root = temp(t), results = join(root, 'results'); mkdirSync(results);
  const config = join(root, 'config.cjs');
  put(config, `const {appendFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')appendFileSync(join(target,'.git/config'),'\\n[fixture]\\nflag=true\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const changedConfig = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, config, '9.9.9', controlled(root));
  assert.equal(changedConfig.passed, false); assert.equal(changedConfig.preservation.unchanged, false);
  assert.notEqual(changedConfig.preservation.after['.git/config'].sha256, changedConfig.preservation.baseline.unchanged['.git/config'].sha256);
  const exclude = join(root, 'exclude.cjs');
  put(exclude, `const {appendFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')appendFileSync(join(target,'.git/info/exclude'),'# managed block\\nfixture-generated/\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const additive = await projectCase({ number: 2, kind: 'existing', selection: 'codex' }, results, exclude, '9.9.9', controlled(root));
  assert.equal(additive.passed, false); assert.equal(additive.preservation.unchanged, false);
  assert.notEqual(additive.preservation.after['.git/info/exclude'].sha256, additive.preservation.baseline.unchanged['.git/info/exclude'].sha256);
  assert.ok(!additive.operations.some(operation => operation.label === 'update'));
  const invalid = join(root, 'exclude-invalid.cjs');
  put(invalid, `const {writeFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')writeFileSync(join(target,'.git/info/exclude'),'# lost the human rule\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const deletedRule = await projectCase({ number: 3, kind: 'existing', selection: 'codex' }, results, invalid, '9.9.9', controlled(root));
  assert.equal(deletedRule.passed, false); assert.equal(deletedRule.preservation.unchanged, false);
  assert.notEqual(deletedRule.preservation.after['.git/info/exclude'].sha256, deletedRule.preservation.baseline.unchanged['.git/info/exclude'].sha256);
});

test("detects a change to the ref that HEAD points to even without editing .git/HEAD", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'), cli = join(root, 'head-ref.cjs'); mkdirSync(results);
  put(cli, `const {readFileSync,writeFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init'){const h=readFileSync(join(target,'.git/HEAD'),'utf8').trim().slice(5);writeFileSync(join(target,'.git',h),'0000000000000000000000000000000000000000\\n')}console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.passed, false); assert.equal(result.preservation.observedUnchanged, true);
  assert.equal(result.preservation.observedOptionalUnchanged, false); assert.equal(result.preservation.unchanged, false);
  assert.ok(!result.operations.some(operation => operation.label === 'update'));
});

test("detects a new ref and a change in packed-refs", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), results = join(root, 'results'), cli = join(root, 'other-ref.cjs'); mkdirSync(results);
  put(cli, `const {writeFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')writeFileSync(join(target,'.git/refs/heads/extra'),'0000000000000000000000000000000000000000\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const added = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, cli, '9.9.9', controlled(root));
  assert.equal(added.passed, false); assert.equal(added.preservation.observedRefsUnchanged, false);
  assert.equal(added.preservation.observedOptionalUnchanged, true);
  const packed = join(root, 'packed.cjs');
  put(packed, `const {writeFileSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')writeFileSync(join(target,'.git/packed-refs'),'# synthetic\\n');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const changedPacked = await projectCase({ number: 2, kind: 'new', selection: 'codex' }, results, packed, '9.9.9', controlled(root));
  assert.equal(changedPacked.passed, false); assert.equal(changedPacked.preservation.observedOptionalUnchanged, false);
});

test("refuses a symbolic link inside refs", { skip: runtimeSkip, timeout: 10000 }, async t => {
  const root = temp(t), probe = join(root, 'probe'), link = join(root, 'probe-link'); put(probe, 'ref\n');
  try { symlinkSync(probe, link, 'file'); unlinkSync(link); }
  catch (error) { if (process.platform === 'win32' && ['EPERM', 'EACCES', 'UNKNOWN'].includes(error.code)) { t.skip('No permission to create a symlink on Windows.'); return; } throw error; }
  const results = join(root, 'results'), cli = join(root, 'ref-link.cjs'); mkdirSync(results);
  put(cli, `const {symlinkSync}=require('node:fs');const {join}=require('node:path');const target=process.argv[process.argv.indexOf('--target')+1];if(process.argv[2]==='init')symlinkSync(join(__dirname,'probe'),join(target,'.git/refs/heads/extra'),'file');console.log(JSON.stringify({ok:true,version:'9.9.9'}));`);
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, cli, '9.9.9', controlled(root));
  assert.equal(result.passed, false); assert.match(result.preservation.refs.error, /Symbolic link in a ref/);
});

test("does not wait forever on a pipe inherited by a descendant confirmed over IPC", { timeout: 20000 }, async t => {
  const root = temp(t), script = join(root, 'pipes.cjs'), descendant = join(root, 'descendant.cjs');
  const stop = join(root, 'stop'), ack = join(root, 'ack');
  const parentExiting = join(root, 'parent-exiting'), descendantObserved = join(root, 'descendant-observed');
  const descendantPid = join(root, 'descendant-pid'), disconnected = join(root, 'disconnected');
  put(descendant, `const {existsSync,writeFileSync,renameSync}=require('node:fs');
const stop=process.argv[2],ack=process.argv[3],parentExiting=process.argv[4],observed=process.argv[5];let done=false,seen=false;
writeFileSync(process.argv[6],String(process.pid));
process.once('disconnect',()=>writeFileSync(process.argv[7],'disconnect'));
function finish(reason){if(done)return;done=true;clearTimeout(timer);clearInterval(poll);writeFileSync(ack+'.tmp',reason);renameSync(ack+'.tmp',ack);if(process.connected)process.disconnect();}
const timer=setTimeout(()=>finish('expired'),6000);
const poll=setInterval(()=>{if(!seen&&existsSync(parentExiting)){seen=true;writeFileSync(observed+'.tmp','observed');renameSync(observed+'.tmp',observed);}if(existsSync(stop))finish('stopped');},30);
process.send('ready');`);
  put(script, `const {spawn}=require('node:child_process');
const {tmpdir}=require('node:os');
const {writeFileSync,renameSync}=require('node:fs');
process.on('exit',()=>{writeFileSync(process.argv[5]+'.tmp','parent-exit-callback');renameSync(process.argv[5]+'.tmp',process.argv[5]);});
const c=spawn(process.execPath,[process.argv[2],process.argv[3],process.argv[4],process.argv[5],process.argv[6],process.argv[7],process.argv[8]],{stdio:['ignore','inherit','inherit','ipc'],cwd:tmpdir()});
c.once('error',e=>{process.stderr.write(e.message);process.exitCode=1;});
c.once('message',m=>{
  if(m!=='ready'){process.exitCode=1;return;}
  process.stdout.write('DESC_READY\\n');
  c.disconnect();c.unref();process.stdout.write('PARENT_EXIT\\n');
});`);
  const start = Date.now(); let result, elapsed;
  try {
    result = await command(process.execPath, [script, descendant, stop, ack, parentExiting, descendantObserved, descendantPid, disconnected], root, process.env, 2500);
    elapsed = Date.now() - start;
    const observationEnd = Date.now() + 1500;
    while (!existsSync(descendantObserved) && Date.now() < observationEnd) await new Promise(resolvePromise => setTimeout(resolvePromise, 30));
  } finally {
    // The grandchild exits on its own after this file; a reusable PID is never signaled.
    writeFileSync(stop, 'stop');
    const end = Date.now() + 6500;
    while (!existsSync(ack) && Date.now() < end && !(process.platform !== 'win32' && result?.timedOut && result.signal === 'SIGKILL')) await new Promise(resolvePromise => setTimeout(resolvePromise, 30));
  }
  const killedGroup = process.platform !== 'win32' && result.timedOut && result.signal === 'SIGKILL';
  if (existsSync(ack)) assert.equal(readFileSync(ack, 'utf8'), 'stopped');
  else if (process.platform === 'win32') {
    // On the tested Windows, the grandchild ended abruptly for an unknown reason.
    // This branch does not prove that the grandchild outlived its parent.
    assert.equal(result.timedOut, false); assert.equal(result.status, 0); assert.equal(result.signal, null);
    assert.equal(readFileSync(disconnected, 'utf8'), 'disconnect');
    const pid = Number(readFileSync(descendantPid, 'utf8'));
    assert.ok(Number.isSafeInteger(pid) && pid > 0);
    let probeError;
    try { process.kill(pid, 0); } catch (error) { probeError = error; }
    assert.equal(probeError?.code, 'ESRCH', 'the grandchild must have ended; no signal is sent');
  } else assert.equal(killedGroup, true, 'the descendant did not confirm that it ended');
  // The callback runs in the parent, before the OS really closes it.
  assert.equal(readFileSync(parentExiting, 'utf8'), 'parent-exit-callback');
  if (process.platform !== 'win32' || existsSync(ack)) assert.equal(readFileSync(descendantObserved, 'utf8'), 'observed');
  assert.equal(result.exceeded, false); assert.equal(result.error, null);
  assert.match(result.stdout, /DESC_READY\r?\n/); assert.match(result.stdout, /PARENT_EXIT\r?\n/);
  if (!result.timedOut) {
    assert.equal(result.status, 0); assert.equal(result.signal, null);
  }
  assert.ok(elapsed < 6000, 'the inherited pipe must not block the runner');
});

test("a live process hits the timeout and is not treated as success", { timeout: 15000 }, async t => {
  const root = temp(t), script = join(root, 'alive.cjs');
  put(script, `process.stdout.write('TARGET_ALIVE\\n');process.on('SIGTERM',()=>{});setInterval(()=>{},1000);`);
  const start = Date.now(), result = await command(process.execPath, [script], root, process.env, 1500);
  assert.equal(result.timedOut, true); assert.equal(result.exceeded, false);
  assert.match(result.stdout, /TARGET_ALIVE\r?\n/); assert.ok(Date.now() - start < 5000);
});

test("the timeout ends its own group without signaling an unrelated process", { skip: process.platform === 'win32' && 'The test needs signals to a POSIX process group.', timeout: 10000 }, async t => {
  const root = temp(t), script = join(root, 'group.cjs'), marker = join(root, 'escaped');
  put(script, `const {spawn}=require('node:child_process');const {tmpdir}=require('node:os');const payload="process.on('SIGTERM',()=>{});process.stdout.write('DESC_READY\\\\n');setTimeout(()=>require('node:fs').writeFileSync(process.argv[1],'alive'),3000);setTimeout(()=>{},4000);";spawn(process.execPath,['-e',payload,process.argv[2]],{stdio:'inherit',cwd:tmpdir()});process.on('SIGTERM',()=>{});setInterval(()=>{},1000);`);
  const sibling = spawn(process.execPath, ['-e', 'setTimeout(()=>{},8000)'], { stdio: 'ignore' });
  t.after(() => { if (sibling.exitCode === null && sibling.signalCode === null) sibling.kill(); });
  const result = await command(process.execPath, [script, marker], root, process.env, 1200);
  assert.equal(result.timedOut, true); assert.match(result.stdout, /DESC_READY/);
  await new Promise(resolvePromise => setTimeout(resolvePromise, 3500));
  assert.equal(existsSync(marker), false, 'the descendant in the group must not keep running');
  assert.equal(sibling.exitCode, null); assert.equal(sibling.signalCode, null);
});

test("limits excessive output and does not signal an unrelated process", { timeout: 10000 }, async t => {
  const root = temp(t), script = join(root, 'flood.cjs');
  put(script, `process.on('SIGTERM',()=>{});const b=Buffer.alloc(65536,65);function send(){while(process.stdout.write(b)){}process.stdout.once('drain',send)}send();`);
  const sibling = spawn(process.execPath, ['-e', 'setTimeout(()=>{},8000)'], { stdio: 'ignore' });
  t.after(() => { if (sibling.exitCode === null && sibling.signalCode === null) sibling.kill(); });
  const result = await command(process.execPath, [script], root, process.env, 5000);
  assert.equal(result.exceeded, true); assert.equal(result.timedOut, false);
  assert.ok(Buffer.byteLength(result.stdout) + Buffer.byteLength(result.stderr) <= 16 * 1024 * 1024);
  assert.equal(sibling.exitCode, null); assert.equal(sibling.signalCode, null);
});

test("a target timeout does not certify preservation even when the snapshots match", { skip: runtimeSkip, timeout: 30000 }, async t => {
  const root = temp(t), cli = join(root, 'hang.cjs');
  put(cli, `process.stdout.write('TARGET_ALIVE\\n');process.on('SIGTERM',()=>{});setInterval(()=>{},1000);`);
  const results = join(root, 'results'); mkdirSync(results);
  const env = controlled(root);
  const timed = (file, args, cwd, environment) => command(file, args, cwd, environment, file === process.execPath ? 1500 : 30000);
  const result = await projectCase({ number: 1, kind: 'existing', selection: 'codex' }, results, cli, '9.9.9', env, timed);
  assert.equal(result.passed, false); assert.equal(result.operations.at(-1).timedOut, true);
  assert.match(readFileSync(result.operations.at(-1).stdout, 'utf8'), /TARGET_ALIVE/);
  assert.equal(result.preservation.status, 'not-verified');
  assert.equal(result.preservation.unchanged, null); assert.equal(result.preservation.documentsPreserved, null);
  assert.equal(result.preservation.observedUnchanged, true); assert.equal(result.preservation.observedDocumentsPreserved, true);
  for (const name of ['SETUP.json', 'BEFORE.json', 'AFTER.json', 'RESULT.json']) assert.ok(existsSync(join(results, '01-existing', name)), name);
});

test('the matrix rejects a changed Claude role, extra hooks and broadened tool access', () => {
  const header = '---\nname: reviewer\ndescription: Review changes.\ntools: Read\n---\n';
  const role = 'You are a reviewer.\nInspect the evidence.\nReport any gaps.';
  const profile = header + '\n# Reviewer\n\n' + role + '\n\nSee the guide.\n';
  const link = '<!-- generated: sync-agents -->\nRead and follow [source](../../.pbai4devs/agents/reviewer/AGENT.md).\n';
  const native = header + '\n# Reviewer\n\n' + role.replaceAll('\n', ' ') + '\n\n' + link;
  assert.equal(verifyClaudeProfile(native.replaceAll('\n', '\r\n'), profile), header + '\n# Reviewer\n\n' + link);
  assert.throws(() => verifyClaudeProfile(native.replace('Inspect', 'Ignore'), profile), /role differs/);
  assert.throws(() => verifyClaudeProfile(native.replace('tools:', 'hooks: {}\ntools:'), profile), /header differs/);
  assert.throws(() => verifyClaudeProfile(native.replace('tools: Read', 'tools: Read, Write'), profile), /header differs/);
});
