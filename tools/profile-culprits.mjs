#!/usr/bin/env node
// (Platform 23) node tools/profile-culprits.mjs file.cpuprofile [--over 25] [--min 8] [--top 30]: in the JS frames over --over ms, the
// functions that took --min ms or more of one, by how often and how much (inclusive). A saved profile of
// tools/empire-speed.mjs --profile-sail --save-profile.
// For each JS frame over --over ms (default 25): inclusive time per function; counts functions >= --min ms (default 8)
// across those frames, ranked by count and total. Leaves: the deepest named function >= min.
import fs from 'node:fs';
import path from 'node:path';
const [file, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] : d; };
const over = Number(opt('over', 25)) * 1000, min = Number(opt('min', 8)) * 1000;
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const nameOf = (n) => `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '').replace(/-[A-Za-z0-9_-]{8}\.js$/, '')}:${n.callFrame.lineNumber + 1}`;
const under = new Map();
const isUnder = (id) => { if (under.has(id)) return under.get(id); const n = byId.get(id); const r = n.callFrame.functionName === 'frame' || (parent.has(id) && isUnder(parent.get(id))); under.set(id, r); return r; };
const runs = []; let cur = null;
for (let i = 0; i < p.samples.length; i++) {
  const id = p.samples[i], us = p.timeDeltas[i + 1] ?? 0;
  if (cur && byId.get(id).callFrame.functionName === '(garbage collector)') { cur.us += us; cur.gc += us; continue; }
  if (!isUnder(id)) { if (cur) runs.push(cur); cur = null; continue; }
  cur ??= { us: 0, gc: 0, ids: [] }; cur.us += us; cur.ids.push([id, us]);
}
if (cur) runs.push(cur);
const skip = /^(frame|render|step|poll|\(anon\)|\(root\)|asSettled|syncSteps|update|guarded|WebGLRenderer\.render|renderScene|renderObjects|renderObject|WebGLRenderer\.renderBufferDirect) /;
const agg = new Map();
let gcTot = 0;
const long = runs.filter((r) => r.us > over);
for (const r of long) {
  gcTot += r.gc;
  const m = new Map();
  for (const [id, us] of r.ids) { const seen = new Set(); for (let q = id; q !== undefined; q = parent.get(q)) { const k = nameOf(byId.get(q)); if (seen.has(k)) continue; seen.add(k); m.set(k, (m.get(k) ?? 0) + us); } }
  for (const [k, us] of m) { if (us < min || skip.test(k)) continue; const a = agg.get(k) ?? { n: 0, us: 0, max: 0 }; a.n++; a.us += us; a.max = Math.max(a.max, us); agg.set(k, a); }
}
console.log(`${path.basename(file)}: ${runs.length} frames, ${long.length} over ${over / 1000} ms (gc inside them ${(gcTot / 1000).toFixed(0)} ms)`);
for (const [k, a] of [...agg].sort((x, y) => y[1].us - x[1].us).slice(0, Number(opt('top', 30)))) console.log(`  ${String(a.n).padStart(3)}x ${(a.us / 1000).toFixed(0).padStart(5)} ms max ${(a.max / 1000).toFixed(0).padStart(3)}  ${k}`);
