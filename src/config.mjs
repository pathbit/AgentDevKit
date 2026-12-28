import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const packageInfo = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));
export const statePath = '.pbai4devs/state/agentdevkit.json';
// legacy-name: the state folder of earlier versions.
export const legacyStatePath = '.pbai4devs/estado/agentdevkit.json';
export const entryNames = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'];
export const begin = '<!-- BEGIN AGENTDEVKIT -->';
export const end = '<!-- END AGENTDEVKIT -->';
const registry = packageInfo.publishConfig?.registry || 'https://registry.npmjs.org';
const registryOption = new URL(registry).hostname === 'registry.npmjs.org' ? '' : ` --registry=${registry}`;
export const releaseCommandFor = version => `npx --yes --ignore-scripts${registryOption} --package=${packageInfo.name}@${version} agentdevkit`;
export const releaseCommand = releaseCommandFor(packageInfo.version);
