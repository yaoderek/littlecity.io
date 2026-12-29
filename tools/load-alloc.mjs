#!/usr/bin/env node
/* global setTimeout, indexedDB, localStorage, Worker */
// (Platform 39) Who allocates while an Empire loads: everything a BUILT page (npx vite build --minify false) made in its first seconds, let go or not.
//   tools/turn.sh gpu node tools/load-alloc.mjs --dist <dir> --scene harpooner-pack | --save <record.json> [--phone] [--seconds 15] [--arrays] [--top 30] [--under fn,fn]
// Without --arrays: script objects (V8's sampler, those collected since counted too), by the function that made them, by all under a
// function, and by source file. With --arrays: array buffers instead (the sampler does not see them), counted as they are constructed or
// sliced, by the first frames of the stack; and what came in messages from the workers. The page is slower for the counting.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), port = Number(flags.port ?? 5499), top = Number(flags.top ?? 30), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(String(flags.dist)), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(900);
const browser = await launchBrowser(), base = `http://127.0.0.1:${port}/`, MB = (n) => (n / 1048576).toFixed(1).padStart(7);
const ctx = await browser.newContext(flags.phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 2560, height: 1440 } });
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
await page.addInitScript(() => localStorage.setItem('lc:welcomed', '1'));
if (flags.save) {
  await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(`${base}__save`);
  await page.evaluate((json) => {
    const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
    rec.saved = Date.now();
    return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => { o.result.close(); ok(); }; t.onerror = () => no(t.error); }; o.onerror = () => no(o.error); });
  }, fs.readFileSync(String(flags.save), 'utf8'));
}
if (flags.arrays) await page.addInitScript(() => {
  const by = (window.__made = new Map()), PHANTOM = 64 * 1048576;
  Error.stackTraceLimit = 12;
  let odd = 0;
  const note = (bytes, what) => {
    // (Small ones: one in 32 of them, for all.)
    let w = 1;
    if (bytes < 4096) { if (++odd % 32) return; w = 32; }
    const at = bytes >= PHANTOM ? 'asked for and never touched (rest.ts)' : (new Error().stack ?? '').split('\n').slice(3).filter((l) => !l.includes('__playwright')).map((l) => /at (?:new )?([^\s(]+)/.exec(l)?.[1].replace(/^.*\//, '') ?? '?').slice(0, 8).join(' < ');
    const e = by.get(at) ?? [0, 0, what]; e[0] += bytes * w; e[1] += w; by.set(at, e);
  };
  const T = Object.getPrototypeOf(Uint8Array), C0 = ArrayBuffer;
  for (const n of ['Uint8Array', 'Int8Array', 'Uint8ClampedArray', 'Uint16Array', 'Int16Array', 'Uint32Array', 'Int32Array', 'Float32Array', 'Float64Array', 'ArrayBuffer']) {
    const C = window[n], isView = n !== 'ArrayBuffer';
    window[n] = new Proxy(C, { construct(t, a, nt) { const r = Reflect.construct(t, a, nt === window[n] ? t : nt); if (!isView || !(a[0] instanceof C0)) note(r.byteLength, n); return r; } });
  }
  const slice = T.prototype.slice;
  T.prototype.slice = function (...a) { const r = slice.apply(this, a); note(r.byteLength, 'slice'); return r; };
  const on = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage'), size = (v, seen) => { if (!v || typeof v !== 'object' || seen.has(v)) return 0; seen.add(v); if (ArrayBuffer.isView(v)) { if (seen.has(v.buffer)) return 0; seen.add(v.buffer); return v.buffer.byteLength; } if (v instanceof C0) return v.byteLength; let s = 0; for (const x of v instanceof Map ? v.values() : Array.isArray(v) ? v : Object.values(v)) s += size(x, seen); return s; };
  window.__came = {};
  const count = (e) => { const k = String(e.data?.kind ?? e.data?.t ?? Object.keys(e.data ?? {}).slice(0, 3)); const c = (window.__came[k] ??= [0, 0]); c[0] += size(e.data, new Set()); c[1]++; };
  Object.defineProperty(Worker.prototype, 'onmessage', { ...on, set(f) { this.addEventListener('message', count); on.set.call(this, f); } });
});
await cdp.send('HeapProfiler.enable');
if (!flags.arrays) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
await page.goto(`${base}?${flags.save ? 'empire=1' : `empire=new&seed=7&opening=0&ready=${flags.scene}`}`, { waitUntil: 'commit' });
await wait(Number(flags.seconds ?? 15) * 1000);
console.log(`${flags.save ? 'the saved town' : flags.scene}, ${flags.phone ? 'phone' : 'desktop'} size, the first ${flags.seconds ?? 15} s: ${flags.arrays ? 'arrays' : 'objects'}; loader ${await page.evaluate(() => document.querySelector('.lc-loading')?.dataset.state ?? 'gone')}`);
if (flags.arrays) {
  const { made, came } = await page.evaluate(() => ({ made: [...window.__made], came: window.__came }));
  const all = made.sort((a, b) => b[1][0] - a[1][0]);
  console.log(`  ${MB(all.reduce((s, e) => s + e[1][0], 0))} MB in all`);
  for (const [at, [b, n, w]] of all.slice(0, top)) console.log(`  ${MB(b)} MB in ${String(n).padStart(7)}  ${w}  ${at}`);
  console.log('  -- came from the workers');
  for (const [k, [b, n]] of Object.entries(came).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12)) console.log(`  ${MB(b)} MB in ${String(n).padStart(6)}  ${k}`);
} else {
  const { profile } = await cdp.send('HeapProfiler.stopSampling'), self = new Map(), under = new Map(), file = new Map(), add = (m, k, n) => m.set(k, (m.get(k) ?? 0) + n);
  let total = 0;
  if (flags.keep) fs.writeFileSync(String(flags.keep), JSON.stringify(profile));
  const walk = (n, stack) => {
    const f = n.callFrame, k = `${f.functionName || '(anon)'} ${path.basename(f.url || '')}:${f.lineNumber + 1}`, st = stack.includes(k) ? stack : [...stack, k];
    total += n.selfSize; add(self, k, n.selfSize); add(file, path.basename(f.url || '(native)'), n.selfSize);
    for (const s of st) add(under, s, n.selfSize);
    for (const c of n.children) walk(c, st);
  };
  walk(profile.head, []);
  const show = (m, what) => { console.log(`  -- ${what}`); for (const [k, b] of [...m].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`  ${MB(b)} MB  ${k}`); };
  console.log(`  ${MB(total)} MB in all`);
  show(self, 'made in'); show(under, 'made in and under'); show(file, 'by chunk');
}
await browser.close(); server.kill(); process.exit(0);
