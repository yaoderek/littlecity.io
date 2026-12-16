#!/usr/bin/env node
// (Platform 23) node tools/profile-frames.mjs file.cpuprofile [--over 25]: each JS frame (under `frame`) over --over ms, with
// its parts (what main.ts's frame called, two levels, dispatchers skipped). Read with tools/profile-culprits.mjs.
// Each JS frame over --over ms: its total and the top-level parts of `frame` (children of frame, merged by name, and
// for render/poll/step one level more).
import fs from 'node:fs';
import path from 'node:path';
const [file, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] : d; };
const over = Number(opt('over', 25)) * 1000;
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const nm = (id) => byId.get(id).callFrame.functionName || '(anon)';
const chain = (id) => { const c = []; for (let q = id; q !== undefined; q = parent.get(q)) c.push(q); return c.reverse(); };
const runs = []; let cur = null;
let t = 0; const times = p.timeDeltas.map((d) => (t += d));
for (let i = 0; i < p.samples.length; i++) {
  const id = p.samples[i], us = p.timeDeltas[i + 1] ?? 0;
  const ch = chain(id);
  const fi = ch.findIndex((q) => nm(q) === 'frame');
  if (cur && nm(id) === '(garbage collector)') { cur.us += us; cur.parts.set('GC', (cur.parts.get('GC') ?? 0) + us); continue; }
  if (fi < 0) { if (cur) runs.push(cur); cur = null; continue; }
  cur ??= { us: 0, parts: new Map(), at: times[i] };
  cur.us += us;
  // part: frame's child, and two more levels where they are dispatchers
  const names = ch.slice(fi + 1).map(nm).filter((n) => !/^(render|step|poll|asSettled|syncSteps|update|guarded|\(anon\)|frame|WebGLRenderer\.render|renderScene|renderObjects|renderObject|withScanBox|get|fact|facts\.get)$/.test(n));
  const k = names.slice(0, 2).join('>') || ch.slice(fi + 1).map(nm).slice(0, 2).join('>') || 'self';
  cur.parts.set(k, (cur.parts.get(k) ?? 0) + us);
}
if (cur) runs.push(cur);
const long = runs.filter((r) => r.us > over);
console.log(`${path.basename(file)}: ${runs.length} frames, ${long.length} over ${over / 1000}`);
for (const r of long) console.log(`${((r.at - times[0]) / 1e6).toFixed(1).padStart(5)}s ${(r.us / 1000).toFixed(0).padStart(3)} ms: ` + [...r.parts].sort((a, b) => b[1] - a[1]).filter(([, us]) => us >= 1500).map(([k, us]) => `${k} ${(us / 1000).toFixed(0)}`).join(' | '));
