#!/usr/bin/env node
/* global setTimeout, localStorage */
// (Platform 41) What one battle holds while it runs, in a BUILT game, headless Chromium: the footprints of the page and of the card's process (macOS's
// own number) every 5 s, the sound files fetched, and what lives at the end.
//   tools/turn.sh gpu node --import ./tools/lib/no-copies.mjs tools/memory-battle.mjs --scene last-drowned --dist <dir> [--secs 60] [--phone] [--parts] [--rest 60] [--snap file]
// (A worker's "arrays" count the untouched 64 MB buffers of src/core/rest.ts too: they are no memory.)
// --parts: what the page's process is made of (./lib/page-parts.mjs) as the fight ends, and again after --rest seconds with no hand on the ship.
// --snap: a snapshot of the page's heap as the fight ends, for tools/heap-paths.mjs (it is memory of its own: not in a run whose numbers count).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { partsOf } from './lib/page-parts.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), scene = String(flags.scene ?? 'last-drowned'), port = Number(flags.port ?? 5497), secs = Number(flags.secs ?? 60), wait = (ms) => new Promise((r) => setTimeout(r, ms));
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
  const page = await ctx.newPage(), { width, height } = page.viewportSize();
  page.on('pageerror', (e) => console.log(`THREW ${String(e).slice(0, 200)}`));
  page.on('crash', () => { console.log('THE PAGE CRASHED'); process.exit(1); });
  await page.addInitScript(() => localStorage.setItem('lc:welcomed', '1'));
  await page.addInitScript(() => {
    const h = (window.__heard = { files: 0, mb: 0, by: {}, decoded: [] }), was = window.fetch, P = window.BaseAudioContext?.prototype, decode = P?.decodeAudioData;
    window.fetch = async (...a) => { const f = /([\w-]+)\.mp3/.exec(String(a[0]))?.[1], r = await was(...a); if (f) { h.files++; h.by[f] = (h.by[f] ?? 0) + 1; h.mb += Number(r.headers.get('content-length') ?? 0) / 1048576; } return r; };
    // (Every sound decoded, weakly: what of them is still here.)
    if (P) P.decodeAudioData = async function (...a) { const b = await decode.apply(this, a); h.decoded.push([new WeakRef(b), (b.length * b.numberOfChannels * 4) / 1048576]); return b; };
  });
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&ready=${scene}&quality=auto`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 90000, polling: 100 });
  const cdp = await ctx.newCDPSession(page), procs = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo;
  const gpu = procs.find((p) => p.type === 'GPU').id, web = () => Math.max(...procs.filter((p) => p.type === 'renderer').map((p) => footprint(p.id))), seen = [], top = [0, 0], parts = flags.parts ? await partsOf(browser, ctx, page, footprint) : null;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.click(width / 2, height / 2);
  await page.keyboard.down('w');
  for (let t = 0, n = 0; t < secs; t += 0.5, n++) {
    if (n % 8 === 0) await page.keyboard.down(n % 16 ? 'a' : 'd');
    if (n % 8 === 2) await page.keyboard.up(n % 16 > 8 ? 'a' : 'd');
    await page.mouse.click(width / 2 + ((n * 97) % 300) - 150, height * 0.42);
    if (n % 10 === 9) {
      const now = [web(), footprint(gpu)];
      now.forEach((v, i) => (top[i] = Math.max(top[i], v)));
      seen.push(`${Math.round(t)}s ${now.join('+')}`);
    }
    await wait(500);
  }
  const live = async () => {
    const a = await cdp.send('Runtime.getHeapUsage');
    for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
    const b = await cdp.send('Runtime.getHeapUsage'), mb = (v) => Math.round((v ?? 0) / 1048576), h = await page.evaluate(() => window.__heard.decoded.reduce(([n, m], [r, mb]) => (r.deref() ? [n + 1, m + mb] : [n, m]), [0, 0]));
    return `the page's scripts: ${mb(a.usedSize)} objects in ${mb(a.totalSize)}, ${mb(a.backingStorageSize)} arrays; collected ${mb(b.usedSize)} in ${mb(b.totalSize)}, ${mb(b.backingStorageSize)} arrays; ${h[0]} sounds decoded, ${h[1].toFixed(0)} MB; then page ${web()}, card ${footprint(gpu)}`;
  };
  const name = `${scene}${flags.phone ? ' phone' : ''} ${path.basename(String(flags.dist))}`;
  console.log(`${name}: page+card MB ${seen.join(', ')}; the most ${top.join('+')}`);
  if (parts) await parts();
  console.log(`       ${await live()}`);
  await page.keyboard.up('w');
  if (flags.rest) {
    for (const k of ['a', 'd']) await page.keyboard.up(k);
    await wait(Number(flags.rest) * 1000);
    console.log(`  ${flags.rest} s after: page+card ${web()}+${footprint(gpu)}`);
    if (parts) await parts();
    console.log(`       ${await live()}`);
  }
  const files = await page.evaluate(() => [window.__heard.files, window.__heard.by]);
  console.log(`  sound files fetched ${files[0]}, most: ${Object.entries(files[1]).sort((a, b) => b[1] - a[1]).slice(0, 7).map((f) => f.join(' ')).join(', ')}`);
  if (flags.snap) {
    const out = fs.openSync(String(flags.snap), 'w'), take = ({ chunk }) => fs.writeSync(out, chunk);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', take);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    fs.closeSync(out);
  }
} finally {
  await browser.close();
}
process.exit(0);
