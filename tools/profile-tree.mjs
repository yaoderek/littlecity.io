#!/usr/bin/env node
// (Platform 17) A saved CPU profile (tools/empire-speed.mjs --save-profile) as a call tree: every call path whose
// inclusive time is at least --min ms (default 20), indented, heaviest first. --root name starts at that function.
//
//   node tools/profile-tree.mjs file.cpuprofile [--min 20] [--root frame] [--depth 30]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const file = args[0];
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const min = Number(opt('min', 20)) * 1000;
const rootName = opt('root', null);
const depthMax = Number(opt('depth', 40));
const profile = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const selfUs = new Map();
for (let i = 0; i < profile.samples.length; i++) selfUs.set(profile.samples[i], (selfUs.get(profile.samples[i]) ?? 0) + (profile.timeDeltas[i + 1] ?? 0));
const incl = new Map();
const total = (id) => {
  if (incl.has(id)) return incl.get(id);
  const n = byId.get(id);
  let t = selfUs.get(id) ?? 0;
  for (const c of n.children ?? []) t += total(c);
  incl.set(id, t);
  return t;
};
const nameOf = (n) => `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '')}:${n.callFrame.lineNumber + 1}`;
const print = (id, depth) => {
  const n = byId.get(id);
  // Children of the same name merged.
  const kids = new Map();
  for (const c of n.children ?? []) {
    const k = nameOf(byId.get(c));
    const e = kids.get(k) ?? { ids: [], us: 0 };
    e.ids.push(c);
    e.us += total(c);
    kids.set(k, e);
  }
  for (const [k, e] of [...kids].sort((a, b) => b[1].us - a[1].us)) {
    if (e.us < min) continue;
    const self = e.ids.reduce((a, c) => a + (selfUs.get(c) ?? 0), 0);
    console.log(`${'  '.repeat(depth)}${(e.us / 1000).toFixed(0).padStart(5)} ms (self ${(self / 1000).toFixed(0)})  ${k}`);
    if (depth < depthMax) {
      // Merge grandchildren of the merged ids by printing each id's subtree under one heading.
      if (e.ids.length === 1) print(e.ids[0], depth + 1);
      else {
        const fake = { id: -1, callFrame: byId.get(e.ids[0]).callFrame, children: e.ids.flatMap((c) => byId.get(c).children ?? []) };
        byId.set(-1 - depth * 100000 - e.ids[0], fake);
        const fid = -1 - depth * 100000 - e.ids[0];
        byId.set(fid, fake);
        incl.delete(fid);
        print(fid, depth + 1);
      }
    }
  }
};
const root = profile.nodes[0].id;
if (args.includes("--frames")) { /* printed below */ } else
if (!rootName) print(root, 0);
else {
  for (const n of profile.nodes) if ((n.callFrame.functionName || '(anon)') === rootName) {
    console.log(`== ${nameOf(n)} ${(total(n.id) / 1000).toFixed(0)} ms`);
    print(n.id, 1);
  }
}

// --frames n: the n longest runs of samples under a function named --frame (default `frame`), each with its
// heaviest functions (inclusive) — one rAF frame's own JS, where the long frames go.
if (args.includes('--frames')) {
  const fname = opt('frame', 'frame');
  const nTop = Number(opt('frames', 8));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const under = new Map();
  const isUnder = (id) => {
    if (under.has(id)) return under.get(id);
    const n = byId.get(id);
    const r = (n.callFrame.functionName === fname) || (parent.has(id) && isUnder(parent.get(id)));
    under.set(id, r);
    return r;
  };
  const runs = [];
  let cur = null;
  for (let i = 0; i < profile.samples.length; i++) {
    const id = profile.samples[i], us = profile.timeDeltas[i + 1] ?? 0;
    // (A collection inside a frame is the frame's own time.)
    if (cur && byId.get(id).callFrame.functionName === '(garbage collector)') {
      cur.us += us;
      continue;
    }
    if (!isUnder(id)) {
      if (cur) runs.push(cur);
      cur = null;
      continue;
    }
    cur ??= { us: 0, ids: [], at: i };
    cur.us += us;
    cur.ids.push([id, us]);
  }
  if (cur) runs.push(cur);
  let t = 0;
  const times = profile.timeDeltas.map((d) => (t += d));
  const ms = runs.map((r) => r.us / 1000).sort((a, b) => a - b);
  console.log(`frames: ${runs.length}, JS median ${ms[Math.floor(ms.length / 2)]?.toFixed(1)} p95 ${ms[Math.floor(ms.length * 0.95)]?.toFixed(1)} worst ${ms[ms.length - 1]?.toFixed(1)} ms, over 25: ${ms.filter((x) => x > 25).length}, over 50: ${ms.filter((x) => x > 50).length}`);
  for (const r of [...runs].sort((a, b) => b.us - a.us).slice(0, nTop)) {
    const m = new Map();
    for (const [id, us] of r.ids) {
      const seen = new Set();
      for (let p = id; p !== undefined; p = parent.get(p)) {
        const k = nameOf(byId.get(p));
        if (seen.has(k)) continue;
        seen.add(k);
        m.set(k, (m.get(k) ?? 0) + us);
      }
    }
    const top = [...m].sort((a, b) => b[1] - a[1]).filter(([k]) => !k.startsWith('(root)') && !k.startsWith('(anon)')).slice(0, Number(opt('per', 14)));
    console.log(`== frame of ${(r.us / 1000).toFixed(0)} ms at ${((times[r.at] - times[0]) / 1e6).toFixed(2)} s\n` + top.map(([k, us]) => `   ${(us / 1000).toFixed(0).padStart(5)}  ${k}`).join('\n'));
  }
  process.exit(0);
}
