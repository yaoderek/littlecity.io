#!/usr/bin/env node
// (Platform 18) What the Free game loads before it runs: every module reached from the page's entry by static
// imports and eager `import.meta.glob`s (a dynamic `import()` or a lazy glob is a door it does not open). Lists the
// Empire modules among them (src/empire, src/life/lights, src/world/big, src/ui/lights, src/app/lights*; the SEAMS
// below aside), each with the chain of imports that pulls it in. tools/free-graph.test.ts holds it at none.
//
//   node tools/free-graph.mjs [--entry src/app/main.ts] [--all]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The seams: small files under the Empire's folders that Free build's own code reads on purpose, each a hook that
 * stays empty in Free build (its header says so) and imports nothing but types. Nothing else may join this list
 * without a reason written beside it.
 */
export const SEAMS = [
  'src/life/lights/empire.ts', // empireOf(stage): null in Free build (window light at dusk)
  'src/life/lights/work/hooks.ts', // shut, big days and still mills: never set in Free build
  'src/life/lights/ships/hooks.ts', // the yard's paid-for keels: never set in Free build
  'src/world/big/chart.ts', // the wonder slots' boxes: constants the mist's renderer reads
];

/** Is this source file Empire code (never part of the Free game's first load, a seam aside)? */
export function isEmpireFile(rel) {
  return (/^src\/(empire|life\/lights|world\/big|ui\/lights)\//.test(rel) || /^src\/app\/lights[^/]*\.ts$/.test(rel)) && !SEAMS.includes(rel);
}

const EXT = ['', '.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.js'];
function resolveSpec(spec, fromAbs) {
  let base;
  if (spec.startsWith('@/')) base = path.join(ROOT, 'src', spec.slice(2));
  else if (spec.startsWith('/')) base = path.join(ROOT, spec);
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromAbs), spec);
  else return null; // a package
  for (const e of EXT) {
    const f = base + e;
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}

/** A glob pattern (vite's, absolute from the root or relative) as a RegExp over root-relative paths. */
function globRe(pattern, fromAbs) {
  const abs = pattern.startsWith('/') ? pattern.slice(1) : path.relative(ROOT, path.resolve(path.dirname(fromAbs), pattern));
  let re = '';
  for (let i = 0; i < abs.length; i++) {
    const c = abs[i];
    if (c === '*' && abs[i + 1] === '*') {
      re += abs[i + 2] === '/' ? '(?:.*/)?' : '.*';
      i += abs[i + 2] === '/' ? 2 : 1;
    } else if (c === '*') re += '[^/]*';
    else re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

let allFiles = null;
function srcFiles() {
  if (allFiles) return allFiles;
  allFiles = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|js|mjs)$/.test(e.name)) allFiles.push(path.relative(ROOT, p));
    }
  };
  for (const d of ['src', 'scenarios']) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));
  return allFiles;
}

/** The modules a file loads at once: static value imports and re-exports, side-effect imports, eager globs. */
export function staticDeps(fileAbs) {
  const text = fs.readFileSync(fileAbs, 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//gm, '').replace(/^\s*\/\/.*$/gm, '');
  const out = new Set();
  const add = (spec) => {
    const r = resolveSpec(spec, fileAbs);
    if (r) out.add(r);
  };
  // import x from '…', import { … } from '…', export { … } from '…', export * from '…' (not `import type` / `export type`).
  for (const m of text.matchAll(/(?:^|[;\n])\s*(import|export)\s+(type\s+)?([^'";]*?)\s+from\s+['"]([^'"]+)['"]/g)) {
    if (m[2]) continue;
    const what = m[3].trim();
    // import { type A, type B } from '…' is erased too.
    if (/^\{[^}]*\}$/.test(what) && what.slice(1, -1).split(',').every((s) => !s.trim() || /^type\s/.test(s.trim()))) continue;
    add(m[4]);
  }
  for (const m of text.matchAll(/(?:^|[;\n])\s*import\s+['"]([^'"]+)['"]/g)) add(m[1]);
  for (const m of text.matchAll(/import\.meta\.glob(?:<[^>]*>)?\(\s*(\[[^\]]*\]|['"][^'"]+['"])\s*(,\s*\{[^}]*\})?\s*\)/g)) {
    if (!m[2] || !/eager\s*:\s*true/.test(m[2])) continue;
    const pats = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
    const res = pats.filter((p) => !p.startsWith('!')).map((p) => globRe(p, fileAbs));
    const not = pats.filter((p) => p.startsWith('!')).map((p) => globRe(p.slice(1), fileAbs));
    for (const f of srcFiles()) if (res.some((r) => r.test(f)) && !not.some((r) => r.test(f))) out.add(path.join(ROOT, f));
  }
  return [...out];
}

/** Every module the entry loads at once, each with the file that first pulled it in. */
export function freeGraph(entry = 'src/app/main.ts') {
  const start = path.join(ROOT, entry);
  const from = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const f = queue.shift();
    for (const d of staticDeps(f)) {
      if (from.has(d)) continue;
      from.set(d, f);
      queue.push(d);
    }
  }
  const rel = (f) => path.relative(ROOT, f);
  const chain = (f) => {
    const c = [];
    for (let x = f; x; x = from.get(x)) c.push(rel(x));
    return c.reverse();
  };
  const files = [...from.keys()].map(rel);
  const empire = [...from.keys()].filter((f) => isEmpireFile(rel(f))).map((f) => ({ file: rel(f), chain: chain(f) }));
  return { files, empire };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const entry = args.includes('--entry') ? args[args.indexOf('--entry') + 1] : 'src/app/main.ts';
  const { files, empire } = freeGraph(entry);
  console.log(`${entry}: ${files.length} modules at once, ${empire.length} of them Empire code`);
  // The first link into Empire code of each chain, and how many Empire modules come in through it.
  const doors = new Map();
  for (const e of empire) {
    const i = e.chain.findIndex((f) => isEmpireFile(f));
    const k = `${e.chain[i - 1]} -> ${e.chain[i]}`;
    doors.set(k, (doors.get(k) ?? 0) + 1);
  }
  for (const [k, n] of [...doors].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
  if (args.includes('--all')) for (const e of empire) console.log(`  ${e.chain.join(' > ')}`);
}
