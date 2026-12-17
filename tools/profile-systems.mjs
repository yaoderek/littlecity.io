#!/usr/bin/env node
// (Platform 27) A saved CPU profile (tools/empire-speed.mjs --save-profile) read by life system: the time each
// system's update took in all (ms, and ms a second of the profile), found as the calls made by the life runtime's
// `update` (src/life/runtime.ts). Built with `--minify false`, a system shows as its update's name and place in the
// bundle (people's is `Object.update` in the chunk that holds src/life/people/people.system.ts).
//
//   node tools/profile-systems.mjs file.cpuprofile [--top 25] [--name update] [--file pointer-]
import fs from 'node:fs';
import path from 'node:path';

const [file, ...rest] = process.argv.slice(2);
const opt = (k, d) => {
  const i = rest.indexOf(`--${k}`);
  return i >= 0 ? rest[i + 1] : d;
};
const top = Number(opt('top', 25));
const dispatcher = opt('name', 'update');
const inFile = opt('file', 'pointer-');
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const label = (n) => `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '')}:${n.callFrame.lineNumber + 1}`;
const isDispatch = (n) => n.callFrame.functionName.endsWith(dispatcher) && path.basename(n.callFrame.url || '').startsWith(inFile);
const by = new Map();
let life = 0;
const span = (p.endTime - p.startTime) / 1e6;
for (let i = 0; i < p.samples.length; i++) {
  const us = p.timeDeltas[i + 1] ?? 0;
  // Up from the sample to the dispatcher: the node just below it is the system.
  let below = null;
  for (let q = p.samples[i]; q !== undefined; q = parent.get(q)) {
    const n = byId.get(q);
    if (isDispatch(n)) {
      if (below !== null) {
        const k = label(byId.get(below));
        by.set(k, (by.get(k) ?? 0) + us);
        life += us;
      }
      break;
    }
    below = q;
  }
}
console.log(`${path.basename(file)}: ${span.toFixed(1)} s profiled, life systems ${(life / 1000).toFixed(0)} ms (${(life / 1000 / span).toFixed(1)} ms/s)`);
for (const [k, us] of [...by].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`${(us / 1000).toFixed(1).padStart(9)} ms ${(us / 1000 / span).toFixed(2).padStart(7)} ms/s  ${k}`);
