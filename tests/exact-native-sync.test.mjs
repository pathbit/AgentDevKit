import '../.pbai4devs/scripts/lib/test-git-environment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,chmodSync,statSync,unlinkSync,rmSync,realpathSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {synchronize,inspectSyncEffects} from '../.pbai4devs/scripts/sync-agents/SCRIPT.mjs';
import { reconcileNativeOutputs } from '../src/installation/native-outputs.mjs';
// Reuse the isolated Git configuration installed by test-git-environment.
const env={...process.env};
const target='.codex/skills/demo/SKILL.md';
// The pointer as written now and as earlier versions wrote it.
const current={marker:'<!-- generated: sync-agents -->',reference:'Read and follow [source]'};
const earlier={marker:'<!-- gerado: sincronizar-agentes -->',reference:'Leia e siga [origem]'};
const pointer=words=>`---\nname: demo\ndescription: Synthetic example.\n---\n\n# Demo\n\n${words.marker}\n${words.reference}(../../../.pbai4devs/skills/project/demo/SKILL.md).\n`;
const expected=pointer(current);
const h=b=>createHash('sha256').update(b).digest('hex');
function fixture(t,content=expected){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'adk-pointer-case-')));
 t.after(() => rmSync(root,{recursive:true,force:true}));
 const put=(p,v)=>{const f=join(root,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,v)};
 put('.pbai4devs/templates/gitignore/agents.ignore','# Cache\n/*\n!/.gitignore\n{{ALLOWLIST}}\n');
 put('.pbai4devs/templates/gitignore/clients.json','{}\n');
 put('.pbai4devs/templates/gitignore/shared.ignore','# State\n');
 put('.pbai4devs/mirrors.conf','agent|.codex|flat\n');
 put('.pbai4devs/skills/project/demo/SKILL.md','---\nname: demo\ndescription: Synthetic example.\n---\n\n# Demo\n');
 put(target,content);chmodSync(join(root,target),0o640);
 const git=(...args)=>{const r=spawnSync('git',['-c','core.fsmonitor=false',...args],{cwd:root,encoding:'utf8',env});assert.equal(r.status,0,r.stderr);return r.stdout};
 git('init','--quiet');git('add','--',target);
 const index=()=>h(readFileSync(join(root,'.git/index')));
 const run=options=>synchronize({root,localIgnores:false,generateEntrypoints:false,output() {},...options});
 const plan=()=>inspectSyncEffects({root,localIgnores:false,generateEntrypoints:false,output() {}});
 return {root,put,git,index,run,plan};
}
function state(root){return JSON.parse(readFileSync(join(root,'.pbai4devs/state/derived.json'),'utf8'))}
test('Claude agent CRLF preserves matching bytes and blocks duplicate links to stale or edited prompts', t => {
  const f = fixture(t), index = f.index();
  const installed = { schemaVersion: 1, files: {}, blocks: {} };
  const stateFile = '.pbai4devs/state/agentdevkit.json';
  const desired = new Map(), before = new Map(), conflicts = [];
  f.put('.pbai4devs/mirrors.conf', 'agent|.claude|flat\n');
  for (const name of ['same', 'older', 'edited', 'copied', 'owned']) {
    const path = `.claude/agents/${name}.md`, source = `.pbai4devs/agents/${name}/AGENT.md`;
    const header = `---\nname: ${name}\ndescription: Check code.\ntools: Read\n---\n\n# Check\n\n`;
    const role = 'Review the supplied files without changing them.\n\n';
    const link = `${current.marker}\n${current.reference}(../../${source}).\n`;
    const prior = header + link, next = header + role + link;
    f.put(source, header + role);
    desired.set(path, Buffer.from(next));
    const original = name === 'same' || name === 'edited' ? next : prior;
    if (name !== 'copied') installed.files[path] = h(original);
    const local = name === 'edited' ? original.replace('Check code.', 'My private review.') : original;
    const bytes = Buffer.from(name === 'owned' ? local : local.replaceAll('\n', '\r\n'));
    f.put(path, bytes); before.set(path, bytes);
    if (name !== 'same' && name !== 'owned') conflicts.push(path);
  }
  f.put(stateFile, JSON.stringify(installed));
  const direct = f.plan();
  assert.deepEqual(direct.conflictPaths, conflicts.sort());
  assert.deepEqual(direct.logicalEffects.operations.filter(op => before.has(op.path)).map(op => op.path), ['.claude/agents/owned.md']);
  assert.throws(() => f.run({ force: true }), /resolve the collision/);

  const plan = reconcileNativeOutputs({
    target: f.root, stage: f.root, desired, previous: installed, installedState: installed,
    derived: { entries: {}, outputs: {}, blocks: {}, files: {}, catalogs: {}, removedBlocks: [], removedFiles: {} },
    unknownRemovedFiles: new Set(), synchronized: {}, stageDependencies: new Map(), preservedHub: new Set(),
    preserved: new Map(), observeNative() {}, recordPreserved() {}, blockHash() {}, satisfiedReferences: new Set(),
    mixedPaths: new Set(), keptRecords: new Map(), originals: new Map(),
  });
  assert.deepEqual(plan.projectionConflicts.sort(), conflicts);
  assert.deepEqual([...desired.keys()], ['.claude/agents/owned.md']);
  assert.equal(f.index(), index);
  assert.equal(readFileSync(join(f.root, stateFile), 'utf8'), JSON.stringify(installed));
  for (const [path, bytes] of before) assert.deepEqual(readFileSync(join(f.root, path)), bytes);
});
for (const [age,words] of [['current',current],['earlier',earlier]]) test(`an identical staged reference in the ${age} wording stays unadopted in repeated sync and check`,(t)=>{
 const expected=pointer(words),f=fixture(t,expected),before=f.index(),diff=f.git('diff','--cached','--binary','--no-ext-diff','--no-textconv');
 let p=f.plan();assert.equal(p.preserved.find(x=>x.path===target)?.reason,'existing-reference-satisfied');
 assert.ok(!p.logicalEffects.operations.some(x=>x.path===target));
 for(let i=0;i<2;i++){assert.equal(f.run().exitCode,0);assert.equal(readFileSync(join(f.root,target),'utf8'),expected);if (process.platform !== 'win32') assert.equal(statSync(join(f.root,target)).mode&0o777,0o640);assert.equal(f.index(),before);let s=state(f.root);assert.ok(!Object.hasOwn(s.files??{},target));assert.ok(!Object.hasOwn(s.blocks??{},target));}
 p=f.plan();assert.equal(p.exitCode,0);assert.equal(p.preserved.find(x=>x.path===target)?.reason,'existing-reference-satisfied');
 assert.equal(f.git('diff','--cached','--binary','--no-ext-diff','--no-textconv'),diff);assert.equal(f.index(),before);
});
test("different human text or metadata do not count as equivalent",(t)=>{
 for(const variant of [expected+'Human note.\n',expected.replace('description: Synthetic example.','description: Human description.')]){
  const f=fixture(t);f.put(target,variant);const p=f.plan();assert.notEqual(p.preserved.find(x=>x.path===target)?.reason,'existing-reference-satisfied');
  assert.equal(readFileSync(join(f.root,target),'utf8'),variant);
  const before=f.index(); assert.throws(()=>f.run(),/Git index/);
  assert.equal(readFileSync(join(f.root,target),'utf8'),variant);assert.equal(f.index(),before);
 }
});
test("a reference with an earlier ownership hash does not count as equivalent",(t)=>{
 const f=fixture(t);f.put('.pbai4devs/state/agentdevkit.json',JSON.stringify({schemaVersion:1,files:{[target]:h(Buffer.from(expected))},blocks:{}}));
 const p=f.plan();assert.notEqual(p.preserved.find(x=>x.path===target)?.reason,'existing-reference-satisfied');assert.equal(readFileSync(join(f.root,target),'utf8'),expected);
});
test("a previously registered block does not count as equivalent",(t)=>{
 const f=fixture(t),block='<!-- BEGIN AGENTDEVKIT -->\nRead and follow [source](../../../.pbai4devs/skills/project/demo/SKILL.md).\n<!-- END AGENTDEVKIT -->';
 f.put(target,expected+'\n'+block+'\n');f.put('.pbai4devs/state/agentdevkit.json',JSON.stringify({schemaVersion:1,files:{},blocks:{[target]:h(Buffer.from(block))}}));
 const p=f.plan();assert.notEqual(p.preserved.find(x=>x.path===target)?.reason,'existing-reference-satisfied');assert.ok(readFileSync(join(f.root,target),'utf8').includes(block));
});
test("raw tombstones do not take the equivalence path",(t)=>{
 for (const kind of ['file','block']) {
  const f=fixture(t), old=h(Buffer.from(expected));
  f.put('.pbai4devs/state/derived.json',JSON.stringify({schemaVersion:1,entries:{},...(kind==='file'?{removedFiles:{[target]:old}}:{removedBlocks:[target]})}));
  const before=f.index(), p=f.plan();
  assert.notEqual(p.preserved.find(x=>x.path===target)?.reason,'existing-reference-satisfied');
  assert.equal(readFileSync(join(f.root,target),'utf8'),expected);assert.equal(f.index(),before);
 }
});
test("Copilot keeps an identical native rule without taking ownership",(t)=>{
 const f=fixture(t),rule='.github/instructions/demo.instructions.md';
 f.put('.pbai4devs/mirrors.conf','agent|.github|grouped\nformat|.github|rules|instructions\n');
 f.put('.pbai4devs/rules/demo/RULE.md','---\ntrigger: always_on\ndescription: Synthetic rule.\n---\n\n# Demo rule\n');
 const content='---\napplyTo: "**"\n---\n\n# Demo rule\n\n<!-- generated: sync-agents -->\nRead and follow [source](../../.pbai4devs/rules/demo/RULE.md).\n';
 f.put(rule,content);chmodSync(join(f.root,rule),0o640);f.git('add','--',rule);const before=f.index();
 const p=f.plan();assert.equal(p.preserved.find(x=>x.path===rule)?.reason,'existing-reference-satisfied');assert.ok(!p.logicalEffects.operations.some(x=>x.path===rule));
 for(let n=0;n<2;n++){assert.equal(f.run().exitCode,0);assert.equal(readFileSync(join(f.root,rule),'utf8'),content);if (process.platform !== 'win32') assert.equal(statSync(join(f.root,rule)).mode&0o777,0o640);assert.equal(f.index(),before);let s=state(f.root);assert.ok(!Object.hasOwn(s.files??{},rule));assert.ok(!Object.hasOwn(s.blocks??{},rule));}
 assert.equal(f.plan().exitCode,0);
});
test("Copilot requires identical full scope with native glob and sidecar",(t)=>{
 for (const sidecar of [false,true]) for (const matches of [false,true]) {
  const f=fixture(t),rule='.github/instructions/demo.instructions.md';
  const source='.pbai4devs/rules/demo/RULE.md',metadata='.pbai4devs/rules/demo/copilot.yaml';
  const glob='frontend/**/*.ts';
  f.put(source,`---\ntrigger: glob\nglobs: "${glob}"\ndescription: Synthetic rule.\n---\n\n# Demo rule\n`);
  const explicit=sidecar?`native|${rule}|${source}|${metadata}\n`:'';
  f.put('.pbai4devs/mirrors.conf',`agent|.github|grouped\nformat|.github|rules|instructions\n${explicit}`);
  if(sidecar)f.put(metadata,`---\napplyTo: "${glob}"\n---\n`);
  const scope=matches?glob:'other/**/*.ts';
  const content=`---\napplyTo: "${scope}"\n---\n\n# Demo rule\n\n<!-- generated: sync-agents -->\nRead and follow [source](../../.pbai4devs/rules/demo/RULE.md).\n`;
  f.put(rule,content);f.git('add','--',rule);const index=f.index(),p=f.plan();
  assert.equal(p.preserved.find(x=>x.path===rule)?.reason==='existing-reference-satisfied',matches);
  assert.equal(readFileSync(join(f.root,rule),'utf8'),content);assert.equal(f.index(),index);
  if(matches){
   assert.equal(f.run().exitCode,0);assert.equal(readFileSync(join(f.root,rule),'utf8'),content);
   for(const key of ['files','blocks'])assert.ok(!Object.hasOwn(state(f.root)[key]??{},rule));
   assert.equal(f.index(),index);
  } else {
   assert.equal(p.preserved.find(x=>x.path===rule)?.reason,'copilot-scope-preserved');
   assert.ok(p.conflictPaths.includes(rule));assert.ok(!p.logicalEffects.operations.some(x=>x.path===rule));
   const statePath=join(f.root,'.pbai4devs/state/derived.json');
   const beforeState=existsSync(statePath)?readFileSync(statePath):null;
   for(const force of [false,true]){
    assert.throws(()=>f.run({force}),/collision/);
    assert.equal(readFileSync(join(f.root,rule),'utf8'),content);assert.equal(f.index(),index);
    assert.deepEqual(existsSync(statePath)?readFileSync(statePath):null,beforeState);
   }
  }
 }
});
test("a Claude native rule stays protected even with an identical pointer",(t)=>{
 const f=fixture(t),rule='.claude/rules/demo/RULE.md';
 f.put('.pbai4devs/mirrors.conf','agent|.claude|grouped\nformat|.claude|rules|grouped\n');
 f.put('.pbai4devs/rules/demo/RULE.md','---\ntrigger: always_on\ndescription: Synthetic rule.\n---\n\n# Demo rule\n');
 const content='---\ndescription: "Synthetic rule."\n---\n\n# Demo rule\n\n<!-- generated: sync-agents -->\nRead and follow [source](../../../.pbai4devs/rules/demo/RULE.md).\n';
 f.put(rule,content);f.git('add','--',rule);const before=f.index(),p=f.plan();
 assert.equal(p.preserved.find(x=>x.path===rule)?.reason,'claude-scope-preserved');assert.ok(p.conflictPaths.includes(rule));
 for(const force of [false,true])assert.throws(()=>f.run({force}),/collision/);
 assert.equal(readFileSync(join(f.root,rule),'utf8'),content);assert.equal(f.index(),before);
});
