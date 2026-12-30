import { initialProvenance } from './fixtures/migration-provenance.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir,devNull} from 'node:os';import {join,dirname,resolve} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const packageRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..'),cli=join(packageRoot,'bin/agentdevkit.mjs');const attrs=['org.pathbit.synthetic.one','org.pathbit.synthetic.two'];const sha=x=>createHash('sha256').update(x).digest('hex');
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_|^NODE_OPTIONS$/i.test(k)));Object.assign(env,{GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_NOSYSTEM:'1',GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0'});
function snapshot(root){const out=[];function visit(p){const f=p?join(root,p):root,s=lstatSync(f);assert.ok(!s.isSymbolicLink()&&(s.isFile()||s.isDirectory()),'unexpected type');out.push([p,s.mode&0o7777,s.isFile()?sha(readFileSync(f)):null]);if(s.isDirectory())for(const n of readdirSync(f).sort())visit(p?`${p}/${n}`:n)}visit('');return out;}
for(const mode of ['agents','agents-force','sync-force'])test(`planned removal ${mode} preserves two synthetic xattrs`,{timeout:240000,skip:process.platform!=='darwin' && 'The removal needs native macOS extended attributes.'},t=>{
 const root=mkdtempSync(join(tmpdir(),'adk-xattr-removal-fixture-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const run=(p,a)=>{const r=spawnSync(p,a,{cwd:root,env,encoding:'utf8',timeout:180000,maxBuffer:12*1024*1024,shell:false});assert.equal(r.error,undefined,'failed to start');assert.equal(r.signal,null,'process interrupted');return r};
 const ok=(p,a)=>{const r=run(p,a);assert.equal(r.status,0,'preparation failed');return r};const put=(p,c)=>{const f=join(root,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,c)};
 ok('git',['init','--quiet']);put('.gitignore','# human\nprivate/\n');put('HUMAN.md','staged\n');ok('git',['add','--','.gitignore','HUMAN.md']);put('HUMAN.md','staged\nunstaged\n');
 ok(process.execPath,[cli,'init','--target',root,'--agents','cursor,codex','--yes','--json']);
 // On a marked filesystem, put both synthetic attributes on the first
 // removal. Otherwise keep testing a refusal later in the plan.
 const marked = initialProvenance(join(root, '.cursor/agents/architect.md'));
 let target = marked ? '.cursor/agents/architect.md' : '.cursor/commands/review-delivery.md';
 const direct=join(root,'.pbai4devs/scripts/sync-agents/SCRIPT.mjs');
 if(mode==='sync-force'){
  const source='.pbai4devs/commands/fixture-removal/COMMAND.md';
  target = marked ? '.codex/commands/fixture-removal/COMMAND.md' : '.cursor/commands/fixture-removal.md';
  put(source,'---\ndescription: Synthetic command.\n---\n\n# Verify\n\nCheck it.\n');ok(process.execPath,[direct,'--root',root]);assert.ok(existsSync(join(root,target)));const derived=JSON.parse(readFileSync(join(root,'.pbai4devs/state/derived.json')));assert.equal(derived.files[target],sha(readFileSync(join(root,target))));rmSync(join(root,source));
 }else{const state=JSON.parse(readFileSync(join(root,'.pbai4devs/state/agentdevkit.json')));assert.equal(state.files[target],sha(readFileSync(join(root,target))));}
 const file=join(root,target);for(let i=0;i<attrs.length;i++){const set=run('/usr/bin/xattr',['-w',attrs[i],`synthetic-${i}`,file]);if(set.status!==0){if(process.env.ADK_STRICT_RECOVERY_TEST==='1')assert.fail('the xattr prerequisite is unavailable');t.skip('the filesystem did not allow a synthetic xattr');return;}}
 const checkValues = () => attrs.forEach((name, i) => {
  assert.equal(ok('/usr/bin/xattr', ['-s', '-p', name, file]).stdout, `synthetic-${i}\n`);
 });
 checkValues();
 const names=()=>{const r=ok('/usr/bin/xattr',['-s','--',file]);return r.stdout.split('\n').filter(Boolean).sort();};const beforeNames=names();assert.ok(attrs.every(a=>beforeNames.includes(a)),'both attributes must be present');const namesDigest=sha(JSON.stringify(beforeNames)),before=snapshot(root),staged=sha(ok('git',['diff','--cached','--binary','--no-ext-diff','--no-textconv']).stdout);
 if(mode==='sync-force'){
  const js = `
    const { inspectSyncEffects } = await import(process.argv[1]);
    const { logicalEffects, xattrBlockers, exitCode } = inspectSyncEffects({ root: process.argv[2], force: true, output() {} });
    process.stdout.write(JSON.stringify({ operations: logicalEffects.operations, xattrBlockers, exitCode }));
  `;
  const preview = JSON.parse(ok(process.execPath, ['--input-type=module', '-e', js, pathToFileURL(direct).href, root]).stdout);
  assert.ok(preview.operations.some(operation => operation.path === target && operation.action === 'remove'));
  assert.ok(preview.xattrBlockers.includes(target));
  assert.equal(preview.exitCode, 1);
 } else {
  const args = ['agents', 'codex', '--target', root, '--yes', '--json', ...(mode === 'agents-force' ? ['--force'] : [])];
  const previewRun = run(process.execPath, [cli, ...args, '--dry-run']);
  assert.equal(previewRun.status, 1);
  const preview = JSON.parse(previewRun.stdout);
  assert.ok(preview.plan.some(operation => operation.path === target && operation.action === 'remove'));
  assert.ok(preview.issues.some(issue => issue.path === target && issue.code === 'xattr-present'));
  assert.equal(preview.error.code, 'E_PROTECTED_METADATA');
  assert.ok(attrs.every(name => !previewRun.stdout.includes(name) && !previewRun.stderr.includes(name)));
 }
 checkValues();
 assert.deepEqual(snapshot(root),before,'the query does not change the fixture');assert.equal(sha(JSON.stringify(names())),namesDigest);
 const r=mode==='sync-force'?run(process.execPath,[direct,'--root',root,'--force']):run(process.execPath,[cli,'agents','codex','--target',root,'--yes','--json',...(mode==='agents-force'?['--force']:[])]);
 assert.ok(r.status>0,'the operation must refuse');assert.ok(attrs.every(a=>!r.stdout.includes(a)&&!r.stderr.includes(a)),'the attribute name must not be disclosed');
 if(mode==='sync-force')assert.equal(r.stderr.split(/\r?\n/)[0],`E_PROTECTED_METADATA: ${target}`);else{const j=JSON.parse(r.stdout);assert.equal(j.ok,false);assert.equal(j.error?.code,'E_PROTECTED_METADATA');assert.equal(j.error?.path,target);assert.equal(j.error?.metadataReason,'xattr-present');}
 checkValues();
 assert.equal(sha(JSON.stringify(names())),namesDigest,'synthetic names preserved');assert.deepEqual(snapshot(root),before,'tree, bytes, index, and Git configuration preserved');assert.equal(sha(ok('git',['diff','--cached','--binary','--no-ext-diff','--no-textconv']).stdout),staged);
 assert.deepEqual(snapshot(root),before,'the final query also preserves the observed tree');
});
