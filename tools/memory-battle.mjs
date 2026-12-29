#!/usr/bin/env node
/* global setTimeout, localStorage */
// (Platform 41) What one battle holds while it runs, in a BUILT game, headless Chromium: the footprints of the page and of the card's process (macOS's
// own number) every 15 s, the sound files fetched, and what lives at the end.
//   tools/turn.sh gpu node --import ./tools/lib/no-copies.mjs tools/memory-battle.mjs --scene last-drowned --dist <dir> [--secs 60] [--phone] [--snap file]
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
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
  await page.addInitScript(() => { const h = (window.__heard = {}), was = window.fetch; window.fetch = (...a) => { const f = /([\w-]+)\.mp3/.exec(String(a[0]))?.[1]; if (f) h[f] = (h[f] ?? 0) + 1; return was(...a); }; });
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&ready=${scene}&quality=auto`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 90000, polling: 100 });
  const cdp = await ctx.newCDPSession(page), procs = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo;
  const gpu = procs.find((p) => p.type === 'GPU').id, web = () => Math.max(...procs.filter((p) => p.type === 'renderer').map((p) => footprint(p.id))), seen = [];
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.click(width / 2, height / 2);
  await page.keyboard.down('w');
  for (let t = 0, n = 0; t < secs; t += 0.5, n++) {
    if (n % 8 === 0) await page.keyboard.down(n % 16 ? 'a' : 'd');
    if (n % 8 === 2) await page.keyboard.up(n % 16 > 8 ? 'a' : 'd');
    await page.mouse.click(width / 2 + ((n * 97) % 300) - 150, height * 0.42);
    if (n % 30 === 29) seen.push(`${Math.round(t)}s ${web()}+${footprint(gpu)}`);
    await wait(500);
  }
  await page.keyboard.up('w');
  for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
  const u = await cdp.send('Runtime.getHeapUsage'), h = await page.evaluate(() => window.__heard), files = Object.entries(h).sort((a, b) => b[1] - a[1]);
  console.log(`${scene}${flags.phone ? ' phone' : ''} ${path.basename(String(flags.dist))}: page+card MB ${seen.join(', ')}; live ${Math.round(u.usedSize / 1048576)} objects, ${Math.round((u.backingStorageSize ?? 0) / 1048576)} arrays; sound files fetched ${files.reduce((n, f) => n + f[1], 0)}, most: ${files.slice(0, 7).map((f) => f.join(' ')).join(', ')}`);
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
