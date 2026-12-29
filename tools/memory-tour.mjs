#!/usr/bin/env node
/* global performance, setTimeout, indexedDB, localStorage, document */
// (Platform 39) Does it come back down? What a BUILT page holds at a place, once she has left it, back at it, gone again (--turns times).
//   tools/turn.sh gpu node tools/memory-tour.mjs --dist <dir> --scenes angler-late,sirens-last [--save <save .json>, scene `late`] [--turns 3] [--away 330] [--there 10] [--gone 14]
//        [--phone] [--width 2560 --height 1440] [--heap dir]
// heap: what scripts hold after a collection. arrays: their buffers. card: what the view has on the graphics card, by its own count.
// page, gpu: the two processes' footprints (macOS's own number, what a phone would be closed by). peak: the page's highest so far.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), port = Number(flags.port ?? 5497), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(String(flags.dist)), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(900);
/** The footprint and its peak, MB, of a process. */
const footprint = (pid) => {
  try {
    const s = execFileSync('footprint', ['-p', String(pid)], { stdio: ['ignore', 'pipe', 'ignore'] }).toString(), mb = (m) => (m ? Number(m[1]) * { KB: 1 / 1024, MB: 1, GB: 1024 }[m[2]] : NaN);
    return [mb(/phys_footprint: ([\d.]+) (KB|MB|GB)/.exec(s)), mb(/phys_footprint_peak: ([\d.]+) (KB|MB|GB)/.exec(s))];
  } catch { return [NaN, NaN]; }
};
for (const scene of String(flags.scenes ?? 'angler-late').split(',')) {
  const browser = await launchBrowser();
  try {
    const ctx = await browser.newContext(flags.phone ? { viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: Number(flags.width ?? 2560), height: Number(flags.height ?? 1440) } });
    const page = await ctx.newPage(), base = `http://127.0.0.1:${port}/`, late = scene === 'late';
    page.on('pageerror', (e) => console.log('  THREW', String(e).slice(0, 200)));
    await page.addInitScript(() => localStorage.setItem('lc:welcomed', '1'));
    if (late) {
      await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
      await page.goto(`${base}__save`);
      await page.evaluate((json) => {
        const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
        rec.saved = Date.now();
        return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => (o.result.close(), ok()); t.onerror = () => no(t.error); }; });
      }, fs.readFileSync(String(flags.save), 'utf8'));
    }
    const cdp = await ctx.newCDPSession(page), pids = async () => { const l = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo; return { page: l.filter((p) => p.type === 'renderer').map((p) => p.id), gpu: l.filter((p) => p.type === 'GPU').map((p) => p.id) }; };
    await cdp.send('Performance.enable');
    await page.goto(`${base}?${late ? 'empire=1' : `empire=new&seed=7&opening=0&ready=${scene}`}${flags.phone ? '&quality=auto' : '&graphics=high'}`, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__lc?.lights && window.__lc.costs().length > 30 && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 90000, polling: 100 });
    const look = async (what) => {
      const p = await pids(), [now, peak] = p.page.map(footprint).sort((a, b) => b[0] - a[0])[0], [gpu, gpuPeak] = footprint(p.gpu[0]);
      await cdp.send('HeapProfiler.collectGarbage');
      await wait(250);
      const u = await cdp.send('Runtime.getHeapUsage'), v = await page.evaluate(() => { const s = window.__lc.view.stats(), b = window.__lc.sea?.voyage?.boat; return { card: s.gpu?.bytes ?? 0, at: b && [Math.round(b.x), Math.round(b.z)], dom: document.getElementsByTagName('*').length }; });
      const mb = (b) => (b / 1048576).toFixed(0);
      console.log(`  ${what.padEnd(12)} heap ${mb(u.usedSize).padStart(4)}  arrays ${mb(u.backingStorageSize ?? 0).padStart(4)}  card ${mb(v.card).padStart(4)}  page ${now?.toFixed(0)} (peak ${peak?.toFixed(0)})  gpu ${gpu.toFixed(0)} (peak ${gpuPeak.toFixed(0)})  nodes ${v.dom}  at ${v.at}`);
      if (flags.heap) { fs.mkdirSync(String(flags.heap), { recursive: true }); const parts = []; cdp.on('HeapProfiler.addHeapSnapshotChunk', ({ chunk }) => parts.push(chunk)); await cdp.send('HeapProfiler.takeHeapSnapshot'); fs.writeFileSync(path.join(String(flags.heap), `${scene}-${what.replace(/\W/g, '')}.heapsnapshot`), parts.join('')); cdp.removeAllListeners('HeapProfiler.addHeapSnapshotChunk'); }
    };
    console.log(`\n${scene}${flags.phone ? ', phone' : ''}`);
    await wait(6000);
    await look('start');
    await page.evaluate(() => window.__lc.sea?.takeHelm());
    await wait(Number(flags.there ?? 10) * 1000);
    await look('there');
    const from = await page.evaluate((away) => { const b = window.__lc.sea.voyage.boat, h = window.__lc.game.terrain.height, n = Math.sqrt(h.length), was = [b.x, b.z]; let best = null;
      // (Open water about so far off: no land within 14 columns.)
      for (let a = 0; a < 72; a++) for (const d of [away, away * 0.85, away * 1.15]) { const x = b.x + Math.cos((a * Math.PI) / 36) * d, z = b.z + Math.sin((a * Math.PI) / 36) * d; if (x < 40 || z < 40 || x > n - 40 || z > n - 40) continue; let ok = 0; for (let i = -14; i <= 14; i += 2) for (let j = -14; j <= 14; j += 2) ok += h[Math.floor(x + i) + Math.floor(z + j) * n] === 0 ? 1 : 0; if (!best || ok > best.ok) best = { ok, x, z }; }
      return { was, away: best && [best.x, best.z] }; }, Number(flags.away ?? 330));
    const put = (at) => page.evaluate(([x, z]) => { const b = window.__lc.sea.voyage.boat; b.x = x; b.z = z; }, at);
    for (let i = 1; i <= Number(flags.turns ?? 3); i++) {
      await put(from.away);
      await wait(Number(flags.gone ?? 14) * 1000);
      await look(`gone ${i}`);
      if (i === Number(flags.turns ?? 3)) break;
      await put(from.was);
      await wait(Number(flags.there ?? 10) * 1000);
      await look(`back ${i}`);
    }
  } catch (e) { console.log('  did not run', String(e).split('\n')[0].slice(0, 300)); } finally { await browser.close(); }
}
server.kill();
process.exit(0);
