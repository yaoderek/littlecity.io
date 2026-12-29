#!/usr/bin/env node
/* global setTimeout, indexedDB, localStorage */
// (Platform 39) A long stretch of play, from a save: does what the page holds level off? In a BUILT game, headless Chromium.
//   tools/turn.sh gpu node tools/memory-long.mjs --dist <dir> --save <record.json> [--minutes 15] [--sail | --helm | --rounds n [--stay 9] [--away 220] [--snap file]] [--phone] [--port n]
// Every minute the two processes' footprints (macOS's own number); every fifth, after a collection, what lives: script objects, their
// arrays, nodes and listeners, and the card by the view's own count. --sail: she sails all the while, turning now and then; --helm: she lies still.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), port = Number(flags.port ?? 5498), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(String(flags.dist)), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(900);
const footprint = (pid) => {
  try {
    const m = /phys_footprint: ([\d.]+) (KB|MB|GB)/.exec(execFileSync('footprint', ['-p', String(pid)], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
    return Math.round(Number(m[1]) * { KB: 1 / 1024, MB: 1, GB: 1024 }[m[2]]);
  } catch { return NaN; }
};
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(flags.phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 2560, height: 1440 } });
  const page = await ctx.newPage(), base = `http://127.0.0.1:${port}/`;
  let threw = 0;
  page.on('pageerror', (e) => threw++ < 5 && console.log('  THREW', String(e).slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem('lc:welcomed', '1'));
  await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(`${base}__save`);
  await page.evaluate((json) => {
    const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
    rec.saved = Date.now();
    return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => { o.result.close(); ok(); }; t.onerror = () => no(t.error); }; o.onerror = () => no(o.error); });
  }, fs.readFileSync(String(flags.save), 'utf8'));
  await page.goto(`${base}?empire=1`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && window.__lc.costs().length > 30 && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 90000, polling: 100 });
  const cdp = await ctx.newCDPSession(page), procs = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo;
  const gpu = procs.find((p) => p.type === 'GPU').id, web = () => Math.max(...procs.filter((p) => p.type === 'renderer').map((p) => footprint(p.id)));
  await cdp.send('Performance.enable');
  const where = () => page.evaluate(() => { const b = window.__lc.sea?.voyage?.boat; return b ? [Math.round(b.x), Math.round(b.z)] : null; });
  const live = async () => {
    for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
    const u = await cdp.send('Runtime.getHeapUsage'), m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    return `lives: ${Math.round(u.usedSize / 1048576)} objects, ${Math.round((u.backingStorageSize ?? 0) / 1048576)} arrays, ${m.Nodes} nodes, ${m.JSEventListeners} listeners`;
  };
  if (flags.rounds) {
    // The same four places of open water, again and again: what lives after each round, back where it began. Places visited level off; a leak goes on.
    await page.evaluate(() => window.__lc.sea?.takeHelm());
    await wait(4000);
    const places = await page.evaluate((away) => {
      const b = window.__lc.sea.voyage.boat, h = window.__lc.game.terrain.height, n = Math.sqrt(h.length), out = [[b.x, b.z]];
      const open = (x, z) => { if (x < 40 || z < 40 || x > n - 40 || z > n - 40) return false; for (let i = -14; i <= 14; i += 2) for (let j = -14; j <= 14; j += 2) if (h[Math.round(x + i) + Math.round(z + j) * n] > 0) return false; return true; };
      for (let a = 0; a < 72 && out.length < 5; a++) for (const d of [away, away * 0.8, away * 1.2]) { const x = b.x + Math.cos((a * Math.PI) / 36) * d, z = b.z + Math.sin((a * Math.PI) / 36) * d; if (open(x, z) && out.every(([p, q]) => Math.hypot(p - x, q - z) > away * 0.7)) { out.push([x, z]); break; } }
      return out;
    }, Number(flags.away ?? 220));
    console.log('places', JSON.stringify(places.map((q) => q.map(Math.round))));
    for (let k = 0; k <= Number(flags.rounds); k++) {
      if (k) for (const at of [...places.slice(1), places[0]]) { await page.evaluate(([x, z]) => { const b = window.__lc.sea.voyage.boat; b.x = x; b.z = z; }, at); await wait(Number(flags.stay ?? 9) * 1000); }
      console.log(`round ${k}  page ${web()}  card ${footprint(gpu)}  ${await live()}  at ${JSON.stringify(await where())}`);
      if (flags.snap && (k === 2 || k === Number(flags.rounds))) {
        const out = fs.openSync(`${flags.snap}-${k}.heapsnapshot`, 'w'), take = ({ chunk }) => fs.writeSync(out, chunk);
        cdp.on('HeapProfiler.addHeapSnapshotChunk', take); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', take); fs.closeSync(out);
      }
    }
    await browser.close(); server.kill(); process.exit(0);
  }
  const minutes = Number(flags.minutes ?? 15);
  if (flags.helm) { await page.evaluate(() => window.__lc.sea?.takeHelm()); await wait(4000); }
  if (flags.sail) { await page.evaluate(() => window.__lc.sea?.takeHelm()); await wait(4000); await page.keyboard.down('w'); }
  for (let k = 0; k <= minutes; k++) {
    console.log(`${String(k).padStart(3)} min  page ${web()}  card ${footprint(gpu)}  ${k % Number(flags.every ?? 5) === 0 || k === minutes ? await live() : ''}  ${flags.sail ? JSON.stringify(await where()) : ''}`);
    if (k === minutes) break;
    for (let s = 0; s < 4; s++) {
      if (flags.sail) { const turn = (k + s) % 3 ? 'd' : 'a'; await page.keyboard.down(turn); await wait(900 + 400 * (s % 3)); await page.keyboard.up(turn); }
      await wait(flags.sail ? 13500 : 15000);
    }
  }
  if (flags.sail) await page.keyboard.up('w');
  await page.screenshot({ path: path.join(ROOT, `.context/p39/long-${flags.sail ? 'sail' : 'town'}.png`), timeout: 60000 }).catch(() => {});
  if (threw) console.log('threw', threw);
} finally { await browser.close().catch(() => {}); server.kill(); }
process.exit(0);
