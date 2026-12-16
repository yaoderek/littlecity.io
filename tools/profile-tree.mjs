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
if (!rootName) print(root, 0);
else {
  for (const n of profile.nodes) if ((n.callFrame.functionName || '(anon)') === rootName) {
    console.log(`== ${nameOf(n)} ${(total(n.id) / 1000).toFixed(0)} ms`);
    print(n.id, 1);
  }
}
