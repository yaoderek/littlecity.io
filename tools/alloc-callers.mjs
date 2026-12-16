#!/usr/bin/env node
// (Platform 25) node tools/alloc-callers.mjs file.heapprofile [fn …] [--depth 4] [--top 25]: an allocation profile (V8's
// sampling heap profiler, saved by `tools/empire-speed.mjs --alloc --save-profile dir`) read by function. With no fn, the
// top functions by bytes allocated in them (self) and under them (inclusive). With fn, the call paths (callers, up to
// --depth frames) that allocated under each fn, by bytes.
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const depth = Number(opt('depth', 4)), top = Number(opt('top', 25));
const [file, ...fns] = args;
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const nm = (n) => `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '')}:${n.callFrame.lineNumber + 1}`;
const short = (n) => n.callFrame.functionName || '(anon)';
const self = new Map(), incl = new Map(), paths = new Map();
let total = 0;
const walk = (n, stack) => {
  const st = [...stack, n];
  const k = nm(n);
  self.set(k, (self.get(k) ?? 0) + n.selfSize);
  total += n.selfSize;
  // inclusive: every distinct function on the stack gets this node's self bytes
  const seen = new Set();
  for (const s of st) {
    const kk = nm(s);
    if (seen.has(kk)) continue;
    seen.add(kk);
    incl.set(kk, (incl.get(kk) ?? 0) + n.selfSize);
  }
  for (const fn of fns) {
    const i = st.findLastIndex((s) => short(s) === fn);
    if (i < 0 || !n.selfSize) continue;
    const pk = `${fn} ⇐ ` + st.slice(Math.max(0, i - depth), i).reverse().map(short).join(' ⇐ ') + `   [made in ${st.slice(i + 1).map(short).slice(-2).join(' > ') || 'itself'}]`;
    paths.set(pk, (paths.get(pk) ?? 0) + n.selfSize);
  }
  for (const c of n.children ?? []) walk(c, st);
};
walk(p.head, []);
const MB = (b) => `${(b / 1048576).toFixed(1).padStart(8)} MB`;
console.log(`${path.basename(file)}: ${(total / 1048576).toFixed(0)} MB sampled`);
if (!fns.length) {
  console.log('self:\n' + [...self].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, b]) => `${MB(b)}  ${k}`).join('\n'));
  console.log('inclusive:\n' + [...incl].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, b]) => `${MB(b)}  ${k}`).join('\n'));
} else console.log([...paths].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, b]) => `${MB(b)}  ${k}`).join('\n'));
