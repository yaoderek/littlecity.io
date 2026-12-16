#!/usr/bin/env node
// node tools/heap-paths.mjs [--seconds 8] [--props structureAt+world,props+actors] [--chains 6] [--tail 14] [--query "..."]
// node tools/heap-paths.mjs --file snap.heapsnapshot [--props …] [--top 25] [--retained 25] [--holders 3]
//
// What holds on to old plans. Opens the game as a first visit (a town grows by itself: an edit a
// tick), waits, takes a heap snapshot, and for every object with a property of the given names (a
// ShapePlan has `structureAt`) prints how many are alive and the shortest chain of references from
// the page's roots to the oldest few. One live plan is the town on screen; the rest are being kept.
//
// (Platform 22) Any size of snapshot: it goes to a file and is read back into typed arrays (./lib/heap-snapshot.mjs);
// the Empire's highlands made one too big for a string. `--file` reads a snapshot saved before (tools/low-memory.mjs
// --snapshot, or DevTools) instead of opening the game. `--top n`: the n constructors holding most (self size, count);
// `--retained n`: the n objects that would free most (dominator tree), with the shortest chain to each; for each object
// matched by --props, also its retained size and `--holders n` of the objects pointing at it. `--buffers n`: the array
// buffers' backing stores (outside the heap's own count) grouped by the chain that holds them. `--tree`: the dominator
// tree, every node retaining over `--min` MB to `--depth` levels. `--heap-only`: retained sizes without array buffers'
// backing stores (what counts against the JS heap's cap).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readSnapshot, saveSnapshot } from './lib/heap-snapshot.mjs';

const { parseArgs } = await import('./lib/vite.mjs');
const { flags } = parseArgs(process.argv.slice(2));
const seconds = Number(flags.seconds ?? 8);
const wanted = flags.props ? String(flags.props).split(',') : flags.file ? [] : ['structureAt'];
const MB = (b) => `${(b / 1048576).toFixed(1)} MB`;

let file = flags.file ? path.resolve(String(flags.file)) : null;
if (!file) {
  const { chromium } = await import('playwright');
  const { startServer } = await import('./lib/vite.mjs');
  const server = await startServer();
  const browser = await chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal', '--enable-unsafe-swiftshader'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${server.url}/index.html${flags.query ? `?${flags.query}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc !== undefined, null, { timeout: 120_000 });
    await page.waitForTimeout(seconds * 1000);
    const blocks = await page.evaluate(() => window.__lc.world().blocks.size);
    console.log(`\nfirst visit, ${seconds} s: ${blocks} blocks`);
    file = path.join(os.tmpdir(), `heap-paths-${process.pid}.heapsnapshot`);
    await saveSnapshot(await ctx.newCDPSession(page), file);
  } finally {
    await browser.close();
    await server.close();
  }
}

const snap = readSnapshot(file);
if (!flags.file) fs.rmSync(file, { force: true });
const { count, firstEdge } = snap;
let total = 0;
for (let i = 0; i < count; i++) total += snap.self(i);
console.log(`${MB(total)} held in ${count} objects`);

// The shortest chain from the roots to each object (weak references do not hold anything).
const parent = new Int32Array(count).fill(-1);
const via = new Int32Array(count).fill(-1);
{
  const queue = new Uint32Array(count);
  let head = 0, tail = 0;
  queue[tail++] = 0;
  parent[0] = 0;
  while (head < tail) {
    const i = queue[head++];
    for (let e = firstEdge[i]; e < firstEdge[i + 1]; e++) {
      if (!snap.strong(e)) continue;
      const to = snap.edgeTo(e);
      if (parent[to] !== -1) continue;
      parent[to] = i;
      via[to] = e;
      queue[tail++] = to;
    }
  }
}
const nameOf = (i) => `${snap.type(i)} ${String(snap.name(i)).slice(0, 60)}`;
const chainOf = (o) => {
  const steps = [];
  for (let i = o; i !== 0 && parent[i] !== -1; i = parent[i]) steps.push(`${nameOf(parent[i])} ${snap.edgeName(via[i])}`);
  // Without the numbers that differ from one object to the next, and without the way in from the roots.
  const clean = steps.reverse().map((s) => s.replace(/\[\d+\]/g, '[n]').replace(/@\d+/g, '').replace(/ \.\d+ \/ part of key.*/, ' (a WeakMap value)').replace(/^array {2}\.\d+$/, 'array [n]'));
  const from = clean.findIndex((s) => s.includes('JSGlobalObject'));
  return clean.slice(from + 1).slice(-Number(flags.tail ?? 14)).join('\n      -> ');
};

if (flags.top) {
  const by = new Map();
  for (let i = 0; i < count; i++) {
    const k = `${snap.type(i)} ${String(snap.name(i)).slice(0, 50)}`;
    const v = by.get(k) ?? [0, 0];
    v[0] += snap.self(i);
    v[1]++;
    by.set(k, v);
  }
  console.log(`\nthe ${flags.top} biggest by self size (type name: size, count):`);
  for (const [k, [s, n]] of [...by].sort((a, b) => b[1][0] - a[1][0]).slice(0, Number(flags.top))) console.log(`  ${MB(s).padStart(9)}  ${String(n).padStart(8)}  ${k}`);
}

if (flags.buffers) {
  // ArrayBuffers' backing stores (outside the JS heap's own count), grouped by the chain that holds them.
  const groups = new Map();
  let all = 0;
  for (let i = 0; i < count; i++) {
    if (snap.name(i) !== 'system / JSArrayBufferData') continue;
    const s = snap.self(i);
    all += s;
    const key = chainOf(i);
    const g = groups.get(key) ?? { size: 0, n: 0, sizes: new Map() };
    g.size += s;
    g.n++;
    g.sizes.set(s, (g.sizes.get(s) ?? 0) + 1);
    groups.set(key, g);
  }
  console.log(`\narray buffers' backing stores: ${MB(all)}; the ${flags.buffers} chains holding most:`);
  for (const [k, g] of [...groups].sort((a, b) => b[1].size - a[1].size).slice(0, Number(flags.buffers))) {
    const common = [...g.sizes].sort((a, b) => b[0] * b[1] - a[0] * a[1]).slice(0, 3).map(([s, n]) => `${n} × ${MB(s)}`).join(', ');
    console.log(`  ${MB(g.size).padStart(9)} in ${g.n} (${common})\n      -> ${k}`);
  }
}

const sizes = flags.retained || flags.tree || wanted.length ? snap.retainedSizes(!!flags['heap-only']) : null;
if (flags.retained) {
  // The biggest retainers that are objects or arrays the game made (not the roots, not the system's own).
  const skip = new Set(['synthetic', 'hidden', 'code']);
  const idx = [];
  for (let i = 1; i < count; i++) if (!skip.has(snap.type(i)) && sizes[i] > 1048576) idx.push(i);
  idx.sort((a, b) => sizes[b] - sizes[a]);
  console.log(`\nthe ${flags.retained} objects that would free most:`);
  for (const i of idx.slice(0, Number(flags.retained))) console.log(`  ${MB(sizes[i]).padStart(9)}  ${nameOf(i)} @${snap.id(i)} {${snap.props(i).slice(0, 8).join(',')}}\n      -> ${chainOf(i)}`);
}

if (flags.tree) {
  // The dominator tree from the root, every node retaining over `--min` MB (1), to `--depth` levels (12); the edge
  // by which its dominator reaches it where there is one.
  const min = Number(flags.min ?? 1) * 1048576, depth = Number(flags.depth ?? 12);
  const kids = new Map();
  for (let i = 1; i < count; i++) {
    if (sizes[i] < min) continue;
    const d = snap.dominator(i);
    if (d < 0) continue;
    if (!kids.has(d)) kids.set(d, []);
    kids.get(d).push(i);
  }
  const edgeFrom = (d, i) => {
    for (let e = firstEdge[d]; e < firstEdge[d + 1]; e++) if (snap.edgeTo(e) === i) return snap.edgeName(e);
    return '~';
  };
  const show = (d, level) => {
    for (const i of (kids.get(d) ?? []).sort((a, b) => sizes[b] - sizes[a])) {
      const t = snap.type(i);
      // Skip the system's own wrappers in the print but not in the walk.
      console.log(`${'  '.repeat(level)}${MB(sizes[i]).padStart(9)} ${edgeFrom(d, i)} ${t} ${String(snap.name(i)).slice(0, 40)} {${snap.props(i).slice(0, 6).join(',')}}`);
      if (level < depth) show(i, level + 1);
    }
  };
  console.log(`\nthe dominator tree (over ${MB(min)}):`);
  show(0, 0);
}

for (const prop of wanted) {
  const owners = [];
  const need0 = prop.split('+');
  for (let i = 0; i < count; i++) {
    if (snap.type(i) !== 'object') continue;
    const need = new Set(need0);
    for (let e = firstEdge[i]; e < firstEdge[i + 1] && need.size; e++) if (snap.edgeType(e) === 'property') need.delete(snap.edgeName(e).slice(1));
    if (need.size === 0) owners.push(i);
  }
  owners.sort((a, b) => snap.id(a) - snap.id(b));
  console.log(`\n${owners.length} live objects with the properties '${prop}'`);
  if (flags.file) {
    // Each one: its retained size, and who points at it.
    const holders = Number(flags.holders ?? 3);
    const into = new Map(owners.map((o) => [o, []]));
    for (let i = 0; i < count && holders; i++)
      for (let e = firstEdge[i]; e < firstEdge[i + 1]; e++) {
        const to = snap.edgeTo(e);
        const list = into.get(to);
        if (list && list.length < 40) list.push(`${snap.strong(e) ? '' : '(weak) '}${nameOf(i)} @${snap.id(i)} ${snap.edgeName(e)}`);
      }
    for (const o of owners.slice(0, Number(flags.each ?? 12))) {
      console.log(`  @${snap.id(o)} retains ${MB(sizes[o])}; held by ${into.get(o).length}:`);
      for (const h of into.get(o).slice(0, holders)) console.log(`      <- ${h}`);
    }
  }
  // The distinct chains, with how many objects hang from each.
  const chains = new Map();
  for (const o of owners) {
    const key = chainOf(o);
    chains.set(key, (chains.get(key) ?? 0) + 1);
  }
  for (const [chain, n] of [...chains].sort((a, b) => b[1] - a[1]).slice(0, Number(flags.chains ?? 6))) console.log(`  ${n} held by:\n      -> ${chain}`);
}
