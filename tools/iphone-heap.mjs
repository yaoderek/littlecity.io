#!/usr/bin/env node
// Who holds the page's memory in Safari's engine: reads a snapshot of tools/iphone-memory.mjs --heap.
//
//   node tools/iphone-heap.mjs out.json [--least 2] [--deep 14] [--class Name] [--big KB]
//
// Prints the sizes by class, and the tree of holders (dominators) whose share is at least --least MB.
// --big: every object of at least so many KB, and the shortest way to it.
// --class: for one class, the holders of its objects, by the names on the way to them.

import fs from 'node:fs';
import { parseArgs } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const file = positional?.[0] ?? process.argv[2], least = Number(flags.least ?? 2) * 1048576, deep = Number(flags.deep ?? 14);
const s = JSON.parse(fs.readFileSync(file, 'utf8'));
const MB = (n) => (n / 1048576).toFixed(1);
const step = s.type === 'GCDebugging' ? 7 : 4, n = s.nodes.length / step;
const at = new Map(), size = new Float64Array(n), cls = new Int32Array(n);
for (let i = 0; i < n; i++) { at.set(s.nodes[i * step], i); size[i] = s.nodes[i * step + 1]; cls[i] = s.nodes[i * step + 2]; }
const m = s.edges.length / 4, from = new Int32Array(m), to = new Int32Array(m), out = new Int32Array(n + 1);
for (let e = 0; e < m; e++) { from[e] = at.get(s.edges[e * 4]) ?? 0; to[e] = at.get(s.edges[e * 4 + 1]) ?? 0; out[from[e] + 1]++; }
for (let i = 0; i < n; i++) out[i + 1] += out[i];
const fill = out.slice(), eOf = new Int32Array(m);
for (let e = 0; e < m; e++) eOf[fill[from[e]]++] = e;
const nameOf = (e) => { const t = s.edgeTypes[s.edges[e * 4 + 2]], d = s.edges[e * 4 + 3]; return t === 'Internal' ? '~' : t === 'Index' ? '[]' : `${t === 'Variable' ? '$' : '.'}${s.edgeNames[d]}`; };
const sum = new Map();
let all = 0;
for (let i = 0; i < n; i++) { const c = s.nodeClassNames[cls[i]], r = sum.get(c) ?? [0, 0]; r[0] += size[i]; r[1]++; sum.set(c, r); all += size[i]; }
console.log(`${MB(all)} MB in ${n} objects, ${m} links`);
for (const [c, [b, k]] of [...sum].sort((a, b) => b[1][0] - a[1][0]).slice(0, 28)) console.log(`${MB(b).padStart(8)}  ${String(k).padStart(8)}  ${c}`);

// Dominators (Cooper, Harvey, Kennedy). Whatever nothing links to hangs on node 0, the root.
const order = [], post = new Int32Array(n).fill(-1), via = new Int32Array(n).fill(-1), seen = new Uint8Array(n);
const linked = new Uint8Array(n);
for (let e = 0; e < m; e++) linked[to[e]] = 1;
const roots = [];
for (let i = 1; i < n; i++) if (!linked[i]) roots.push(i);
const walk = (r) => {
  if (seen[r]) return;
  seen[r] = 1;
  const st = [r], pos = [out[r]];
  while (st.length) {
    const u = st[st.length - 1];
    if (pos[pos.length - 1] < out[u + 1]) {
      const e = eOf[pos[pos.length - 1]++], v = to[e];
      if (!seen[v]) { seen[v] = 1; via[v] = e; st.push(v); pos.push(out[v]); }
    } else { post[u] = order.length; order.push(u); st.pop(); pos.pop(); }
  }
};
seen[0] = 1;
for (let k = out[0]; k < out[1]; k++) if (!seen[to[eOf[k]]]) { via[to[eOf[k]]] = eOf[k]; walk(to[eOf[k]]); }
for (const r of roots) walk(r);
for (let i = 1; i < n; i++) if (!seen[i]) { roots.push(i); walk(i); }
post[0] = order.length; order.push(0);
// The shortest way to each object from a root, breadth first: links with a name before the engine's own.
const near = new Int32Array(n).fill(-1);
{
  const got = new Uint8Array(n);
  let now = [0, ...roots];
  for (const r of now) got[r] = 1;
  while (now.length) {
    const next = [];
    for (const named of [true, false]) for (const u of now) for (let k = out[u]; k < out[u + 1]; k++) {
      const e = eOf[k], v = to[e];
      if (!got[v] && (s.edgeTypes[s.edges[e * 4 + 2]] !== 'Internal') === named) { got[v] = 1; near[v] = e; next.push(v); }
    }
    now = next;
  }
}
const into = new Int32Array(n + 1);
for (let e = 0; e < m; e++) into[to[e] + 1]++;
for (let i = 0; i < n; i++) into[i + 1] += into[i];
const f2 = into.slice(), pre = new Int32Array(m);
for (let e = 0; e < m; e++) pre[f2[to[e]]++] = from[e];
const isRoot = new Uint8Array(n);
for (const r of roots) isRoot[r] = 1;
const dom = new Int32Array(n).fill(-1);
dom[0] = 0;
for (let again = true; again;) {
  again = false;
  for (let k = order.length - 2; k >= 0; k--) {
    const u = order[k];
    let d = isRoot[u] ? 0 : -1;
    for (let j = into[u]; j < into[u + 1]; j++) {
      let p = pre[j];
      if (dom[p] < 0) continue;
      if (d < 0) { d = p; continue; }
      while (p !== d) { while (post[p] < post[d]) p = dom[p]; while (post[d] < post[p]) d = dom[d]; }
    }
    if (d >= 0 && dom[u] !== d) { dom[u] = d; again = true; }
  }
}
const held = size.slice(), kids = new Map();
for (const u of order) if (u !== 0) held[dom[u]] += held[u];
const label = (u) => {
  let name = '';
  for (let k = out[dom[u]]; k < out[dom[u] + 1]; k++) if (to[eOf[k]] === u) { const x = nameOf(eOf[k]); if (!name || name === '~') name = x; }
  if (!name) name = `(${via[u] >= 0 ? nameOf(via[u]) : 'root'})`;
  return `${name} ${s.nodeClassNames[cls[u]]}`;
};
for (let u = 1; u < n; u++) if (held[u] >= least / 40) { const l = kids.get(dom[u]); if (l) l.push(u); else kids.set(dom[u], [u]); }
const say = (u, d) => {
  if (d > deep) return;
  const by = new Map();
  for (const k of kids.get(u) ?? []) { const l = label(k), g = by.get(l) ?? { b: 0, k: 0, top: k }; g.b += held[k]; g.k++; if (held[k] > held[g.top]) g.top = k; by.set(l, g); }
  for (const [l, g] of [...by].sort((a, b) => b[1].b - a[1].b)) if (g.b >= least) { console.log(`${MB(g.b).padStart(8)} ${'  '.repeat(d)}${l}${g.k > 1 ? ` x${g.k}` : ''} (own ${MB(size[g.top])})`); say(g.top, d + 1); }
};
if (flags.big) {
  for (const u of [...size.keys()].filter((u) => size[u] >= Number(flags.big) * 1024).sort((a, b) => size[b] - size[a])) {
    let way = '';
    for (let v = u, k = 0; near[v] >= 0 && k < 12; k++) { way += ` ${nameOf(near[v])} < ${s.nodeClassNames[cls[from[near[v]]]]}`; v = from[near[v]]; }
    console.log(`${MB(size[u]).padStart(6)} ${s.nodeClassNames[cls[u]]}${way}`);
  }
} else if (flags.class) {
  const by = new Map();
  for (let u = 0; u < n; u++) if (s.nodeClassNames[cls[u]] === flags.class) {
    const way = [];
    for (let v = u, k = 0; near[v] >= 0 && k < 9; k++) { way.push(`${nameOf(near[v])}`); v = from[near[v]]; if (k < 8 && near[v] >= 0) way.push(s.nodeClassNames[cls[v]]); }
    const l = way.join(' < '), g = by.get(l) ?? [0, 0];
    g[0] += size[u]; g[1]++; by.set(l, g);
  }
  for (const [l, [b, k]] of [...by].sort((a, b) => b[1][0] - a[1][0]).slice(0, 40)) console.log(`${MB(b).padStart(8)} x${k}  ${l}`);
} else { console.log('Held:'); say(0, 0); }
