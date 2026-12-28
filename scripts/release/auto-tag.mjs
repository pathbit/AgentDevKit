#!/usr/bin/env node
import { sameDistributionInputs } from './distribution-inputs.mjs';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { githubRequest } from './publish.mjs';
import { stableVersion, versionLessThan } from './versions.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const invalid = message => { throw new Error(message); };
const shaPattern = /^[a-f0-9]{40}$/;
const expectedName = '@pathbit/agentdevkit';
const ciPath = '.github/workflows/ci.yml';

function checkedPackage(pkg) {
  if (pkg?.name !== expectedName || !stableVersion.test(pkg.version || '')) invalid('Invalid package name or version.');
  return pkg.version;
}

function trustedRun(run, { repository, branch, sha, id, attempt }) {
  return run?.id === id && run.run_attempt === attempt && run.head_sha === sha && run.head_branch === branch
    && run.event === 'push' && run.path === ciPath && run.status === 'completed' && run.conclusion === 'success'
    && run.repository?.full_name === repository && run.head_repository?.full_name === repository;
}

function checkedContext(event, env, checkoutCommit) {
  const repository = env.GITHUB_REPOSITORY;
  const branch = event?.repository?.default_branch;
  const run = event?.workflow_run;
  const sha = run?.head_sha, id = run?.id, attempt = run?.run_attempt;
  if (env.GITHUB_EVENT_NAME !== 'workflow_run' || event?.action !== 'completed'
    || !/^[\w.-]+\/[\w.-]+$/.test(repository || '') || event?.repository?.full_name !== repository
    || !['master', 'main'].includes(branch) || !shaPattern.test(sha || '') || checkoutCommit !== sha
    || !Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(attempt) || attempt < 1
    || !trustedRun(run, { repository, branch, sha, id, attempt })) invalid('Untrusted event, CI, branch or checkout.');
  return { repository, branch, sha, id, attempt };
}

function previousPackage(response) {
  if (!response || response.encoding !== 'base64' || typeof response.content !== 'string') invalid('The previous version is not available; no tag will be created.');
  try {
    return JSON.parse(Buffer.from(response.content.replace(/\s/g, ''), 'base64').toString('utf8'));
  } catch { return invalid('Invalid previous version; no tag will be created.'); }
}

async function commitForRef(ref, repository, request) {
  let object = ref?.object;
  for (let depth = 0; object?.type === 'tag' && depth < 5; depth++) {
    if (!shaPattern.test(object.sha || '')) invalid('Invalid tag object.');
    object = (await request('GET', `/repos/${repository}/git/tags/${object.sha}`))?.object;
  }
  if (object?.type !== 'commit' || !shaPattern.test(object.sha || '')) invalid('The existing tag does not point to a valid commit.');
  return object.sha;
}

async function ensureNotOlderThanTags(prefix, version, request) {
  const refs = await request('GET', `${prefix}/git/matching-refs/tags/v`);
  if (!Array.isArray(refs)) invalid('Could not check the versions already tagged.');
  for (const entry of refs) {
    const candidate = typeof entry?.ref === 'string' && entry.ref.startsWith('refs/tags/v') ? entry.ref.slice(11) : '';
    if (stableVersion.test(candidate) && versionLessThan(version, candidate)) invalid('A version lower than an existing tag is not published automatically.');
  }
}

// The completed CI and its exact artifact are revalidated before any writes.
// Never wait for the dispatched release from this workflow.
export async function autoTagRelease({ event, environment = process.env, checkoutCommit, packageInfo, lock, request, sleep = pause, sourcesMatch = () => false }) {
  const context = checkedContext(event, environment, checkoutCommit);
  const { repository, branch, sha, id, attempt } = context;
  if (typeof request !== 'function') invalid('Missing GitHub API client.');
  const version = checkedPackage(packageInfo);
  if (lock?.name !== expectedName || lock.version !== version || lock.packages?.['']?.name !== expectedName
    || lock.packages?.['']?.version !== version || !Number.isInteger(lock.lockfileVersion)) invalid('package-lock.json differs from the package.');
  const tag = `v${version}`, prefix = `/repos/${repository}`;
  const ciRun = await request('GET', `${prefix}/actions/runs/${id}`);
  if (!trustedRun(ciRun, context)) invalid('The source CI run is not completed and passed for this commit.');
  const artifacts = await request('GET', `${prefix}/actions/runs/${id}/artifacts?per_page=100`);
  const expectedArtifact = `agentdevkit-${sha}-${attempt}`;
  if (!Array.isArray(artifacts?.artifacts) || !artifacts.artifacts.some(item => item.name === expectedArtifact && item.expired === false && Number.isSafeInteger(item.id) && item.id > 0)) invalid('The approved CI artifact is missing or expired.');
  const branchRef = await request('GET', `${prefix}/git/ref/heads/${encodeURIComponent(branch)}`);
  if (branchRef?.object?.type !== 'commit' || !shaPattern.test(branchRef.object.sha || '')) invalid('Invalid remote branch HEAD.');
  if (branchRef.object.sha !== sha && !sourcesMatch(sha, branchRef.object.sha)) return { status: 'skipped', reason: 'branch-advanced', tag, sourceCommit: sha };
  const commit = await request('GET', `${prefix}/commits/${sha}`);
  const parent = commit?.parents?.[0]?.sha;
  if (commit?.sha !== sha || !shaPattern.test(parent || '')) invalid('The previous commit is not available; no tag will be created.');
  const beforeResponse = await request('GET', `${prefix}/contents/package.json?ref=${parent}`);
  const priorVersion = checkedPackage(previousPackage(beforeResponse));
  if (versionLessThan(version, priorVersion)) invalid('A version lower than the previous one is not published automatically; use a pinned version to roll back.');
  const tagRefPath = `${prefix}/git/ref/tags/${encodeURIComponent(tag)}`;
  let tagRef = await request('GET', tagRefPath);
  let created = false;
  if (tagRef) {
    const existing = await commitForRef(tagRef, repository, request);
    if (existing !== sha) {
      if (priorVersion !== version) invalid('The version already has a tag on another commit; it will not be moved.');
      const release = await request('GET', `${prefix}/releases/tags/${encodeURIComponent(tag)}`);
      if (!release || release.tag_name !== tag || release.draft !== false) invalid('The version already has a tag on another commit with no published release; recover that publication.');
      return { status: 'skipped', reason: 'version-already-released', tag, sourceCommit: existing };
    }
  } else {
    await ensureNotOlderThanTags(prefix, version, request);
    try {
      await request('POST', `${prefix}/git/refs`, { ref: `refs/tags/${tag}`, sha });
      created = true;
    } catch (error) {
      if (!/HTTP (?:409|422)\.?$/.test(error?.message || '')) throw error;
      tagRef = await request('GET', tagRefPath);
      if (!tagRef || await commitForRef(tagRef, repository, request) !== sha) throw error;
    }
  }
  let finalRef = await request('GET', tagRefPath);
  // A successful creation can precede visibility of the ref on a read replica.
  for (const delay of [1000, 2000, 4000, 8000, 16000]) {
    if (!created || finalRef !== null) break;
    await sleep(delay);
    finalRef = await request('GET', tagRefPath);
  }
  if (created && finalRef === null) invalid('The GitHub API does not show the new tag yet. Run the automation again.');
  if (!finalRef || await commitForRef(finalRef, repository, request) !== sha) invalid('The tag changed before publication.');
  const release = await request('GET', `${prefix}/releases/tags/${encodeURIComponent(tag)}`);
  if (release) {
    if (release.tag_name !== tag || release.draft !== false) invalid('The existing release is incomplete; recover it before publishing.');
    return { status: 'skipped', reason: 'release-exists', tag, sourceCommit: sha, created };
  }
  if (!created) await ensureNotOlderThanTags(prefix, version, request);
  const runs = await request('GET', `${prefix}/actions/workflows/release.yml/runs?head_sha=${sha}&per_page=100`);
  if (!runs || !Array.isArray(runs.workflow_runs)) invalid('Could not check publications in progress.');
  if (runs.workflow_runs.some(run => run.head_sha === sha && run.head_branch === tag
    && run.repository?.full_name === repository && run.head_repository?.full_name === repository
    && run.path === '.github/workflows/release.yml' && run.status !== 'completed')) {
    return { status: 'skipped', reason: 'release-in-progress', tag, sourceCommit: sha, created };
  }
  await request('POST', `${prefix}/actions/workflows/release.yml/dispatches`, { ref: tag, inputs: { tag, expected_commit: sha } });
  return { status: 'dispatched', tag, sourceCommit: sha, created };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (Number(process.versions.node.split('.')[0]) < 24) invalid('Use Node.js 24+.');
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const packageInfo = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
    const checkoutCommit = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const request = githubRequest({ token: process.env.GH_TOKEN || process.env.GITHUB_TOKEN });
    console.log(JSON.stringify(await autoTagRelease({ event, checkoutCommit, packageInfo, lock, request,
      sourcesMatch: (approved, current) => sameDistributionInputs(root, approved, current),
    })));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
