#!/usr/bin/env node
/* global setTimeout, performance, indexedDB */
// (Platform 39) What a page's and its graphics process's memory is made of, by Chromium's own account (memory-infra: every
// allocator's word on what it holds), in a BUILT game.
//   tools/turn.sh gpu node tools/memory-parts.mjs --dist <dir> --scene angler-late | --save <record.json> [--phone] [--at 2,30] [--deep]
// What the allocators tell is what was ASKED for; what macOS says is really touched (`footprint`, the number a phone closes a page by) is
// printed first. (src/core/rest.ts asks for 64 MB buffers it never touches: hundreds of MB in the allocators' list, none in the other.)
// --who: whose the array buffers are: the page's and each worker's before and after a collection, and the page's largest by what holds them.
// --at: so many seconds after the loader went. --deep: the largest single things too.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? 5491), dist = path.resolve(ROOT, String(flags.dist ?? 'dist')), home = `http://127.0.0.1:${port}`, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', [path.join(ROOT, 'node_modules/.bin/vite'), 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(1000);
const browser = await launchBrowser(), cdp = await browser.newBrowserCDPSession();
const ctx = await browser.newContext(flags.phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 2560, height: 1440 } });
const page = await ctx.newPage();
await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
if (flags.save) {
  await page.goto(`${home}/__save`);
  await page.evaluate((json) => {
    const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
    rec.saved = Date.now();
    return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => (o.result.close(), ok()); t.onerror = () => no(t.error); }; });
  }, fs.readFileSync(String(flags.save), 'utf8'));
}
const MB = (n) => (n / 1048576).toFixed(0).padStart(5);
/** One dump: every process's allocators. */
async function dump(what) {
  const events = [], take = (e) => events.push(...e.value);
  cdp.on('Tracing.dataCollected', take);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra', '__metadata'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.end');
  await done;
  cdp.off('Tracing.dataCollected', take);
  const names = new Map(events.filter((e) => e.name === 'process_name').map((e) => [e.pid, e.args.name]));
  const by = new Map();
  for (const e of events) if (e.ph === 'v' || e.ph === 'V') {
    const p = by.get(e.pid) ?? by.set(e.pid, { all: {}, tot: null }).get(e.pid), d = e.args.dumps;
    Object.assign(p.all, d.allocators ?? {});
    if (d.process_totals) p.tot = d.process_totals;
  }
  console.log(`\n== ${what}`);
  for (const [pid, { all, tot }] of by) {
    const name = names.get(pid) ?? '?', size = (a) => parseInt(a?.attrs?.size?.value ?? '0', 16);
    if (!/Renderer|GPU/.test(name)) continue;
    const roots = new Map();
    for (const [k, a] of Object.entries(all)) {
      const parts = k.split('/'), s = size(a);
      // (An allocator tells its whole at the top, or only in its parts.)
      for (let d = 1; d <= 3; d++) if (parts.length === d) (roots.get(d) ?? roots.set(d, new Map()).get(d)).set(k, s);
    }
    const under = (k) => {
      const own = size(all[k]);
      if (own) return own;
      const kids = Object.keys(all).filter((q) => q.startsWith(`${k}/`) && q.split('/').length === k.split('/').length + 1);
      return kids.reduce((n, q) => n + under(q), 0);
    };
    const tops = [...new Set(Object.keys(all).map((k) => k.split('/')[0]))].filter((k) => k !== 'global').map((k) => [k, under(k)]).filter(([, s]) => s > 2e6).sort((a, b) => b[1] - a[1]);
    if (!tops.length) continue;
    console.log(`${name} ${pid}: private ${MB(parseInt(tot?.private_footprint_bytes ?? '0', 16)).trim()} MB, resident ${MB(parseInt(tot?.resident_set_bytes ?? '0', 16)).trim()} MB`);
    let real;
    try { real = execFileSync('footprint', [String(pid)], { maxBuffer: 1 << 26 }).toString(); } catch (e) { real = String(e.stdout ?? e); }
    console.log('  really touched (macOS):');
    const unit = { B: 1 / 1048576, KB: 1 / 1024, MB: 1, GB: 1024 };
    const rows = real.split('\n').map((l) => /^\s*([\d.]+) (B|KB|MB|GB)\s+([\d.]+) (B|KB|MB|GB)\s+([\d.]+) (B|KB|MB|GB)\s+(\d+)\s+(.+?)\s*$/.exec(l)).filter(Boolean).map((m) => [Number(m[1]) * unit[m[2]], m[8], m[7]]).sort((a, b) => b[0] - a[0]);
    for (const [mb, what, n] of rows.filter(([mb]) => mb > 4)) console.log(`  ${mb.toFixed(0).padStart(5)} ${what} (${n})`);
    if (!rows.length) console.log(real.slice(0, 600));
    console.log("  asked for, by allocator:");
    for (const [k, s] of tops) {
      console.log(`  ${MB(s)} ${k}`);
      const kids = [...new Set(Object.keys(all).filter((q) => q.startsWith(`${k}/`)).map((q) => q.split('/').slice(0, 2).join('/')))].map((q) => [q, under(q)]).filter(([, n]) => n > 4e6).sort((a, b) => b[1] - a[1]).slice(0, flags.deep ? 14 : 6);
      for (const [q, n] of kids) {
        console.log(`        ${MB(n)} ${q}`);
        if (!flags.deep) continue;
        const kk = [...new Set(Object.keys(all).filter((z) => z.startsWith(`${q}/`)).map((z) => z.split('/').slice(0, 3).join('/')))].map((z) => [z, under(z)]).filter(([, y]) => y > 4e6).sort((a, b) => b[1] - a[1]).slice(0, 14);
        for (const [z, y] of kk) console.log(`              ${MB(y)} ${z}`);
      }
    }
  }
}
/** Whose the arrays are: each script world's (the page, every worker), as it is and collected. */
const own = await ctx.newCDPSession(page), worlds = new Map();
let asked = 0;
const waits = new Map();
const tell = (sessionId, method, params = {}) => new Promise((r) => {
  const id = ++asked;
  waits.set(id, r);
  void own.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params }) }).catch(() => r(null));
  setTimeout(() => r(null), 8000);
});
if (flags.who) {
  own.on('Target.attachedToTarget', (e) => worlds.set(e.sessionId, e.targetInfo.url.split('/').pop()));
  own.on('Target.detachedFromTarget', (e) => worlds.delete(e.sessionId));
  own.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); waits.get(m.id)?.(m.result); waits.delete(m.id); });
  await own.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
}
async function who() {
  const line = (n, u) => `${MB(u?.usedSize ?? 0)} heap ${MB(u?.backingStorageSize ?? 0)} arrays  ${n}`;
  for (const when of ['as it is', 'collected']) {
    console.log(`  -- ${when}`);
    if (when === 'collected') { await own.send('HeapProfiler.collectGarbage'); await Promise.all([...worlds.keys()].map((k) => tell(k, 'HeapProfiler.collectGarbage'))); }
    console.log(`  ${line('the page', await own.send('Runtime.getHeapUsage'))}`);
    for (const [k, n] of worlds) console.log(`  ${line(n, await tell(k, 'Runtime.getHeapUsage'))}`);
  }
  // The page's largest arrays by the way to them.
  const chunks = [], add = (e) => chunks.push(e.chunk);
  own.on('HeapProfiler.addHeapSnapshotChunk', add);
  await own.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  own.off('HeapProfiler.addHeapSnapshotChunk', add);
  const h = JSON.parse(chunks.join('')), m = h.snapshot.meta, nf = m.node_fields, ef = m.edge_fields, N = nf.length, E = ef.length, types = m.node_types[0], et = m.edge_types[0];
  const [nT, nN, nS, nE] = ['type', 'name', 'self_size', 'edge_count'].map((f) => nf.indexOf(f)), [eT, eN, eTo] = ['type', 'name_or_index', 'to_node'].map((f) => ef.indexOf(f));
  const up = new Map();
  for (let i = 0, e = 0; i < h.nodes.length; i += N) for (let k = 0; k < h.nodes[i + nE]; k++, e += E) {
    const t = et[h.edges[e + eT]];
    if (t === 'weak') continue;
    const to = h.edges[e + eTo], l = up.get(to) ?? up.set(to, []).get(to);
    if (l.length < 40) l.push([i, t === 'element' || t === 'hidden' ? '[]' : h.strings[h.edges[e + eN]], t]);
  }
  const name = (i) => h.strings[h.nodes[i + nN]], sums = new Map();
  let all = 0;
  for (let i = 0; i < h.nodes.length; i += N) {
    const big = h.nodes[i + nS];
    if (!/ArrayBufferData|backing_store/i.test(name(i)) ) continue;
    all += big;
    const seen = new Set([i]), way = [];
    for (let at = i, d = 0; d < 9; d++) {
      const l = (up.get(at) ?? []).filter(([n, , t]) => !seen.has(n) && t !== 'shortcut');
      const best = l.find(([, n, t]) => (t === 'property' || t === 'context') && !/^(buffer|__proto__)$/.test(n)) ?? l.find(([n]) => /Array$/.test(name(n))) ?? l[0];
      if (!best) break;
      const [n, by, t] = best;
      seen.add(n);
      if ((t === 'property' || t === 'context') && by !== 'buffer') way.push(`${name(n).slice(0, 24) || types[h.nodes[n + nT]]}.${by}`);
      else if (by === '[]' && way.length) way.push('[]');
      if (way.filter((w) => w !== '[]').length >= 4) break;
      at = n;
    }
    const key = way.filter((w, j) => w !== way[j - 1]).reverse().join(' > ') || '(nothing names it)', o = sums.get(key) ?? { n: 0, s: 0 };
    o.n++;
    o.s += big;
    sums.set(key, o);
  }
  // And its objects: by kind, each with what it is itself (its maps' tables and lists by the way to them).
  const kinds = new Map();
  let heap = 0;
  for (let i = 0; i < h.nodes.length; i += N) {
    const t = types[h.nodes[i + nT]], size = h.nodes[i + nS];
    if (/ArrayBufferData|backing_store/i.test(name(i)) || t === 'native') continue;
    heap += size;
    let k = `${t} ${t === 'string' || t === 'concatenated string' || t === 'sliced string' ? '' : name(i).slice(0, 60)}`;
    if (t === 'array' || t === 'object shape' || name(i) === '' || /^system \/ (FixedArray|PropertyArray)/.test(name(i))) {
      const l = up.get(i) ?? [], [n, by] = l.find(([, x]) => !/^(\[\])$/.test(x)) ?? l[0] ?? [];
      k = `${t} of ${n === undefined ? '?' : name(n).slice(0, 30)}.${by}`;
      if (n !== undefined && /^(Map|Set|Array|system)/.test(name(n))) { const [m, y] = (up.get(n) ?? []).find(([, , q]) => q === 'property' || q === 'context') ?? []; if (m !== undefined) k += ` < ${name(m).slice(0, 30)}.${y}`; }
    }
    const o = kinds.get(k) ?? { n: 0, s: 0 };
    o.n++;
    o.s += size;
    kinds.set(k, o);
  }
  console.log(`  -- the page's objects, ${MB(heap).trim()} MB, by kind`);
  for (const [k, o] of [...kinds].sort((a, b) => b[1].s - a[1].s).slice(0, Number(flags.top ?? 45))) console.log(`  ${(o.s / 1048576).toFixed(1).padStart(6)} MB in ${String(o.n).padStart(7)}  ${k}`);
  console.log(`  -- the page's arrays, ${MB(all).trim()} MB, by what holds them`);
  for (const [k, o] of [...sums].sort((a, b) => b[1].s - a[1].s).slice(0, Number(flags.top ?? 45))) console.log(`  ${(o.s / 1048576).toFixed(1).padStart(6)} MB in ${String(o.n).padStart(4)}  ${k}`);
}
await page.goto(`${home}/?${flags.scene ? `empire=new&seed=7&ready=${flags.scene}` : 'empire=1'}${flags.phone ? '' : `&graphics=${flags.graphics ?? 'high'}`}`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.__lc?.lights && performance.getEntriesByName('lc:loader').length > 0, null, { timeout: 90000, polling: 50 });
const gone = performance.now();
for (const s of String(flags.at ?? '1,30').split(',').map(Number)) {
  await wait(Math.max(0, s * 1000 - (performance.now() - gone)));
  await dump(`${flags.scene ?? 'the late town'}${flags.phone ? ', phone size' : ''}, ${s} s after the loader`);
  if (flags.who) await who();
}
await browser.close();
server.kill();
