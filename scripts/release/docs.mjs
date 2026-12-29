#!/usr/bin/env node
// Repository-only documentation checks: anchors of local links, the structure of
// the Portuguese and Spanish documents against their English source, and the
// translations of the kit's own documents.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectMarkdown, localLinks, translationLanguages, translationPath, translationSource } from '../../.pbai4devs/scripts/check-resources/SCRIPT.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

// A greater-than sign inside a quoted attribute does not end the tag.
function tagEnd(text, open) {
  let quote;
  for (let i = open + 1; i < text.length; i++) {
    if (quote) {
      if (text[i] === quote) quote = undefined;
    } else if (text[i] === '"' || text[i] === "'") quote = text[i];
    else if (text[i] === '>') return i;
  }
  return -1;
}

// Collect visible text for an anchor without reinterpreting the result as markup.
function headingText(text) {
  let plain = '', start = 0;
  for (const match of text.matchAll(/<!--|<\/?[a-z]/gi)) {
    if (match.index < start) continue;
    const comment = match[0] === '<!--';
    const close = comment ? text.indexOf('-->', match.index + 4) : tagEnd(text, match.index);
    if (close < 0) break;
    plain += text.slice(start, match.index);
    start = close + (comment ? 3 : 1);
  }
  return plain + text.slice(start);
}

// Headings (level and GitHub anchor) and fenced code blocks (language), in document order.
export function outline(text) {
  const items = [], seen = new Map();
  let fence;
  for (const line of text.split(/\r?\n/)) {
    const marker = line.match(/^\s{0,3}(`{3,}|~{3,})\s*(\S*)/);
    if (marker) {
      if (!fence) { fence = marker[1]; items.push({ kind: 'code', label: `code:${marker[2]}` }); }
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = undefined;
      continue;
    }
    const heading = fence ? null : /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (!heading) continue;
    const label = heading[2].replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/!?\[([^\]]*)\]\[[^\]]*\]/g, '$1');
    const plain = headingText(label).replace(/[`*]/g, '');
    const base = plain.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\p{Pc}\- ]/gu, '').replaceAll(' ', '-');
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    items.push({ kind: 'heading', label: `h${heading[1].length}`, anchor: count ? `${base}-${count}` : base });
  }
  return items;
}

export function anchorsOf(text) {
  const anchors = new Set(outline(text).filter(item => item.kind === 'heading').map(item => item.anchor));
  // Lower case, like the lookup in checkAnchors.
  for (const match of text.matchAll(/<[a-z][^>]*\s(?:id|name)=["']([^"']+)["']/gi)) anchors.add(match[1].toLowerCase());
  return anchors;
}

export function checkAnchors(root, files) {
  const problems = [], cache = new Map();
  let checked = 0;
  for (const file of files) {
    const label = relative(root, file).split(sep).join('/');
    for (const { file: target, anchor } of localLinks(readFileSync(file, 'utf8'))) {
      if (!anchor) continue;
      const destination = target ? resolve(dirname(file), target) : file;
      if (!/\.mdc?$/i.test(destination) || !existsSync(destination) || !statSync(destination).isFile()) continue;
      if (!cache.has(destination)) cache.set(destination, anchorsOf(readFileSync(destination, 'utf8')));
      checked += 1;
      if (!cache.get(destination).has(anchor.toLowerCase())) problems.push(`Missing anchor: ${label} -> ${target}#${anchor}`);
    }
  }
  return { checked, problems };
}

export function checkTranslations(root, files) {
  const problems = [];
  let compared = 0;
  const labels = text => outline(text).map(item => item.label);
  for (const file of files) {
    const label = relative(root, file).split(sep).join('/'), source = translationSource(label);
    if (!source) continue;
    if (!existsSync(join(root, source))) { problems.push(`Translation without source: ${label} -> ${source}`); continue; }
    const expected = labels(readFileSync(join(root, source), 'utf8')), actual = labels(readFileSync(file, 'utf8'));
    compared += 1;
    const index = expected.findIndex((item, position) => item !== actual[position]);
    const position = index >= 0 ? index : expected.length < actual.length ? expected.length : -1;
    if (position >= 0) {
      problems.push(`Structure differs from the source: ${label} vs ${source}; block ${position + 1}: `
        + `expected ${expected[position] ?? 'end'}, found ${actual[position] ?? 'end'} (headings and code blocks must be in the same order).`);
    }
  }
  return { compared, problems };
}

// The kit's documents are translated too. check-resources does not ask for this,
// because it also runs in installed projects.
function checkKitTranslations(root, files) {
  if (!existsSync(join(root, 'docs/maintainers/languages.md'))) return [];
  return files.map(file => relative(root, file).split(sep).join('/')).filter(label => label.startsWith('.pbai4devs/'))
    .flatMap(label => translationLanguages.map(language => ({ label, language, path: translationPath(label, language) })))
    .filter(({ path }) => !existsSync(join(root, path)))
    .map(({ label, language, path }) => `Missing ${language} documentation for ${label}: ${path}`);
}

export function checkDocumentation(root = repositoryRoot) {
  // Always the versioned sources: a local kit state in the checkout (after a
  // sync) would restrict the collection to the hub and skip docs/ in silence.
  const files = collectMarkdown(root, { agents: [], paths: [] }, { installed: null });
  const anchors = checkAnchors(root, files), translations = checkTranslations(root, files);
  const problems = [...checkKitTranslations(root, files), ...anchors.problems, ...translations.problems];
  if (problems.length) throw new Error(problems.join('\n'));
  return `anchors=${anchors.checked}; translations=${translations.compared}; documentation=passed`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(checkDocumentation()); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
