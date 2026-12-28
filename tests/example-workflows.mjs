#!/usr/bin/env node
// Reproducible sample products. Generated projects and execution reports are ignored.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findNpmCli } from '../.pbai4devs/scripts/lib/npm.mjs';
import { environment } from './oss-compatibility.mjs';
import { createExampleOutput } from '../.pbai4devs/scripts/test-maturity/SCRIPT.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const value = flag => { const index = args.indexOf(flag); if (index < 0) return undefined; assert.ok(args[index + 1] && !args[index + 1].startsWith('--'), `${flag} requires a value.`); return args[index + 1]; };
const version = (args[0] && !args[0].startsWith('--') ? args[0] : undefined) || JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
assert.match(version, /^\d+\.\d+\.\d+$/);
const tarball = value('--tarball');
const outputArgument = value('--output');
const options = args.filter((item, index) => index > 0 || item.startsWith('--'));
for (let index = 0; index < options.length; index += 2) assert.ok(['--tarball', '--output'].includes(options[index]) && options[index + 1] && !options[index + 1].startsWith('--'), 'Use [version] [--tarball file] [--output new-folder].');
assert.equal(new Set(options.filter((_, index) => index % 2 === 0)).size, options.length / 2, 'Duplicate option.');
const { outputRoot: output, verifyOutput } = createExampleOutput({ sourceRoot: root, outputRoot: outputArgument, prefix: 'agentdevkit-workflows-' });
verifyOutput();
const env = environment(output);
verifyOutput(join(output, 'npm-work'));
if (tarball) env.npm_config_offline = 'true';
const packageSpec = tarball ? `--package=file:${resolve(tarball)}` : `--package=@pathbit/agentdevkit@${version}`;
const npmWork = join(output, 'npm-work');
const npm = findNpmCli();
assert.ok(npm, 'Node.js 24+ and npm are required.');
assert.ok(Number(process.versions.node.split('.')[0]) >= 24);
const write = (directory, path, value) => { const file = join(directory, path); verifyOutput(file); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, value); verifyOutput(file); };
const md = (title, text) => `---\ndescription: Teaching example generated locally.\n---\n\n# ${title}\n\n${text}\n`;
const report = { version, status: 'running', output, examples: [] };
const save = () => write(output, 'REPORT.json', JSON.stringify(report, null, 2) + '\n');
function run(directory, command, args) {
  verifyOutput(directory);
  const result = spawnSync(command, args, { cwd: directory, env, encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
  verifyOutput(directory);
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${result.error?.message || result.stderr || result.stdout}`);
  return result.stdout;
}

const api = [
  {
    name: 'API health', criterion: 'GET /health answers 200 with status ok.',
    source: `import { createServer } from 'node:http';\nexport function app() { return createServer((req, res) => {\n  res.setHeader('content-type', 'application/json');\n  if (req.method === 'GET' && req.url === '/health') return res.end(JSON.stringify({ status: 'ok' }));\n  res.writeHead(404).end();\n}); }\n`,
    test: `import { test } from 'node:test'; import assert from 'node:assert/strict'; import { app } from '../src/app.mjs';\nexport async function withServer(fn) { const s=app(); await new Promise(r=>s.listen(0,'127.0.0.1',r)); try { await fn('http://127.0.0.1:'+s.address().port); } finally { await new Promise(r=>s.close(r)); } }\ntest('health',async()=>withServer(async url=>{ const r=await fetch(url+'/health'); assert.equal(r.status,200); assert.deepEqual(await r.json(),{status:'ok'}); }));\n`,
  },
  {
    name: 'Create tasks', criterion: 'POST /items creates a task and rejects an empty name.',
    source: `import { createServer } from 'node:http';\nexport function app() { const items=[]; return createServer(async (req,res)=>{\n  res.setHeader('content-type','application/json');\n  if(req.method==='GET' && req.url==='/health') return res.end(JSON.stringify({status:'ok'}));\n  if(req.method==='POST' && req.url==='/items') { let raw=''; for await(const part of req) raw+=part; let body; try { body=JSON.parse(raw); } catch { return res.writeHead(400).end(); }\n    if(typeof body?.name!=='string' || !body.name.trim()) return res.writeHead(400).end();\n    const item={id:items.length+1,name:body.name.trim()}; items.push(item); return res.writeHead(201).end(JSON.stringify(item)); }\n  res.writeHead(404).end();\n}); }\n`,
    test: `import { test } from 'node:test'; import assert from 'node:assert/strict'; import { withServer } from './01-health.test.mjs';\ntest('create and validate',async()=>withServer(async url=>{ const post=name=>fetch(url+'/items',{method:'POST',body:JSON.stringify({name})}); const ok=await post('a'); assert.equal(ok.status,201); assert.deepEqual(await ok.json(),{id:1,name:'a'}); assert.equal((await post('')).status,400); }));\n`,
  },
  {
    name: 'List tasks', criterion: 'GET /items lists the tasks created in memory.',
    source: null,
    test: `import { test } from 'node:test'; import assert from 'node:assert/strict'; import { withServer } from './01-health.test.mjs';\ntest('list',async()=>withServer(async url=>{ await fetch(url+'/items',{method:'POST',body:JSON.stringify({name:'a'})}); const r=await fetch(url+'/items'); assert.equal(r.status,200); assert.deepEqual(await r.json(),[{id:1,name:'a'}]); }));\n`,
  },
];
api[2].source = api[1].source.replace("  if(req.method==='POST'", "  if(req.method==='GET' && req.url==='/items') return res.end(JSON.stringify(items));\n  if(req.method==='POST'");
const cli = [
  { name: 'Add numbers', criterion: 'The CLI adds numeric arguments.', source: `const numbers=process.argv.slice(3).map(Number);\nconsole.log(numbers.reduce((a,b)=>a+b,0));\n`, test: `import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';\ntest('sum',()=>{const r=spawnSync(process.execPath,['src/calc.mjs','sum','2','3'],{encoding:'utf8'}); assert.equal(r.status,0); assert.equal(r.stdout.trim(),'5');});\n` },
  { name: 'Compute the mean', criterion: 'The CLI also computes the mean.', source: `const numbers=process.argv.slice(3).map(Number);\nconst sum=numbers.reduce((a,b)=>a+b,0);\nconsole.log(process.argv[2]==='mean' ? sum/numbers.length : sum);\n`, test: `import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';\ntest('mean',()=>{const r=spawnSync(process.execPath,['src/calc.mjs','mean','2','4'],{encoding:'utf8'}); assert.equal(r.status,0); assert.equal(r.stdout.trim(),'3');});\n` },
  { name: 'Validate inputs', criterion: 'The CLI rejects an unknown operation, an empty list and invalid values.', source: `const operation=process.argv[2], values=process.argv.slice(3);\nif(!['sum','mean'].includes(operation) || !values.length || values.some(v=>!v.trim() || !Number.isFinite(Number(v)))) { console.error('Invalid input'); process.exit(1); }\nconst numbers=values.map(Number), sum=numbers.reduce((a,b)=>a+b,0);\nconsole.log(operation==='mean' ? sum/numbers.length : sum);\n`, test: `import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';\ntest('invalid input',()=>{for(const args of [['sum'],['bad','1'],['sum','abc']]) assert.equal(spawnSync(process.execPath,['src/calc.mjs',...args]).status,1);});\n` },
];

try {
  const actualVersion = JSON.parse(run(npmWork, process.execPath, [npm, 'exec', '--yes', '--ignore-scripts', packageSpec, '--', 'agentdevkit', '--version', '--json']));
  assert.equal(actualVersion.version, version, 'The package version must match the requested version.');
  for (const sample of [
    { id: 'api-tasks', purpose: 'Create and list in-memory tasks over HTTP.', stages: api, source: 'src/app.mjs' },
    { id: 'cli-calculator', purpose: 'Add numbers and compute their mean on the command line.', stages: cli, source: 'src/calc.mjs' },
  ]) {
    const directory = join(output, sample.id); verifyOutput(directory); mkdirSync(directory); verifyOutput(directory);
    run(directory, 'git', ['init', '--quiet', '--template=']);
    run(npmWork, process.execPath, [npm, 'exec', '--yes', '--ignore-scripts', packageSpec, '--', 'agentdevkit', 'init', '--target', directory, '--agents', 'codex,claude,copilot', '--lang', 'en', '--yes']);
    write(directory, 'docs/PRD.md', md('PRD — example', `Problem and goal: ${sample.purpose}\n\nUser: a developer. Teaching scope: only the three increments of the roadmap. Approval: simulated for this example.`));
    write(directory, 'docs/UX.md', md('UX — example', 'There is no visual interface; the experience uses HTTP or the terminal. Simulated decision for the exercise.'));
    write(directory, 'docs/DESIGN.md', md('Design — example', 'Node.js, ECMAScript modules and native tests. No database, authentication or external dependencies. Simulated decision.'));
    write(directory, 'docs/ROADMAP.md', md('Roadmap — example', sample.stages.map((stage, index) => `${index + 1}. ${stage.name}.`).join('\n')));
    const current = { id: sample.id, directory, stages: [] }; report.examples.push(current); save();
    for (let index = 0; index < sample.stages.length; index++) {
      const stage = sample.stages[index], number = String(index + 1).padStart(2, '0');
      write(directory, `docs/specs/${number}/SPEC.md`, md(`Spec ${number} — ${stage.name}`, `Scope: ${stage.name}.\n\nAcceptance criterion AC-001: ${stage.criterion}\n\nApproval and review: simulated for the example; they do not stand for a human review.`));
      write(directory, sample.source, stage.source);
      write(directory, `tests/${number}-${sample.id === 'api-tasks' && index === 0 ? 'health' : 'stage'}.test.mjs`, stage.test);
      const testFiles = Array.from({ length: index + 1 }, (_, i) => `tests/${String(i + 1).padStart(2, '0')}-${sample.id === 'api-tasks' && i === 0 ? 'health' : 'stage'}.test.mjs`);
      const result = run(directory, process.execPath, ['--test', ...testFiles]);
      write(directory, `.agent-tests/spec-${number}.log`, result);
      current.stages.push({ spec: `docs/specs/${number}/SPEC.md`, criterion: stage.criterion, status: 'passed', evidence: `.agent-tests/spec-${number}.log` }); save();
      console.log(`${sample.id}: spec ${number} passed the tests`);
    }
    run(npmWork, process.execPath, [npm, 'exec', '--yes', '--ignore-scripts', packageSpec, '--', 'agentdevkit', 'doctor', '--target', directory]);
  }
  report.status = 'passed'; save(); console.log(JSON.stringify({ status: report.status, report: join(output, 'REPORT.json') }));
} catch (error) { report.status = 'failed'; report.error = error.message; save(); console.error(error.message); process.exitCode = 1; }
