#!/usr/bin/env node
/* global performance, setTimeout, requestAnimationFrame, localStorage */
// (Platform 39) Is a square of far sea or land ever missing? Counts, frame by frame, the far tiles drawn though not built
// (src/render/tiles/quadtree.ts `holes`), in a BUILT game, and takes a picture of the first ones.
//   tools/turn.sh gpu node tools/sea-holes.mjs --dist <dir> --scene plane-fortress [--do sail|fly|still] [--cpu 1] [--seconds 25] [--phone] [--shots dir [--most 3] [--after ms]]
import { spawn } from 'node:child_process';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), port = Number(flags.port ?? 5505), wait = (ms) => new Promise((r) => setTimeout(r, ms)), act = String(flags.do ?? 'still');
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(String(flags.dist)), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(900);
const browser = await launchBrowser();
const ctx = await browser.newContext(flags.phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
if (flags.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) });
await page.addInitScript(() => {
  localStorage.setItem('lc:welcomed', '1');
  const h = (window.__holes = { was: null, runs: [], now: 0, open: null, frames: 0 });
  const look = () => {
    requestAnimationFrame(look);
    const lc = window.__lc;
    if (!lc || document.querySelector('.lc-loading')) return;
    h.open ??= performance.now();
    h.frames++;
    const by = lc.view.stats().tiles ?? {}, of = lc.view.stats(), find = (o, d) => { for (const k in o) if (k === 'tiles:holes') return o; else if (d < 3 && o[k] && typeof o[k] === 'object') { const r = find(o[k], d + 1); if (r) return r; } return null; };
    const s = find(of, 0) ?? by, all = s['tiles:holes'] ?? 0, cuts = s['tiles:cuts'] ?? 0;
    // (The count adds up over the cuts: between two cuts the same tiles stay missing.)
    if (h.was !== null && (all !== h.was || cuts !== h.cuts)) h.now = all - h.was;
    h.was = all; h.cuts = cuts;
    const t = Math.round(performance.now() - h.open), last = h.runs.at(-1);
    if (h.now > 0) { if (last && last.on) { last.to = t; last.most = Math.max(last.most, h.now); last.frames++; } else h.runs.push({ from: t, to: t, most: h.now, frames: 1, on: true }); } else if (last) last.on = false;
  };
  requestAnimationFrame(look);
});
await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&opening=0&ready=${flags.scene ?? 'plane-fortress'}`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.__holes?.open, null, { timeout: 110000, polling: 50 });
if (act === 'sail') { await page.evaluate(() => window.__lc.sea?.takeHelm()); await page.keyboard.down('w'); await page.keyboard.down('Shift'); }
if (act === 'fly') { await wait(1500); await page.keyboard.press('k'); await wait(600); await page.keyboard.down('w'); await page.keyboard.down('Shift'); }
const until = Date.now() + Number(flags.seconds ?? 25) * 1000;
let shots = 0, air = 0, all = 0, way = 0, last = null;
while (Date.now() < until) {
  const p = await page.evaluate(() => { const p = window.__lc.sea?.debug?.()?.plane; return p ? { x: p.x ?? p.p?.x, z: p.z ?? p.p?.z } : null; });
  all++; if (p) { air++; if (last) way += Math.hypot(p.x - last.x, p.z - last.z); last = p; }
  if (flags.shots && shots < Number(flags.most ?? 3) && (await page.evaluate((after) => (performance.now() - window.__holes.open > after ? window.__holes.now : 0), Number(flags.after ?? 0))) > 0) await page.screenshot({ path: path.join(String(flags.shots), `holes-${flags.scene ?? 'plane-fortress'}-${act}-${shots++}.png`), timeout: 60000 }).catch(() => {});
  await wait(60);
}
const h = await page.evaluate(() => ({ ...window.__holes, }));
console.log(`${flags.scene ?? 'plane-fortress'} ${act}${flags.cpu ? `, processor ${flags.cpu} times slower` : ''}${flags.phone ? ', phone' : ''}: ${h.frames} frames, ${h.runs.reduce((n, r) => n + r.frames, 0)} with tiles missing; ${act === 'fly' ? `in her plane ${air} of ${all} looks, ${Math.round(way)} columns flown${last ? '' : ' (NEVER)'}` : ''}; ends with ${h.now}`);
for (const r of h.runs.slice(0, 12)) console.log(`   from ${r.from} to ${r.to} ms after the loader: up to ${r.most} tiles, ${r.frames} frames`);
await browser.close(); server.kill(); process.exit(0);
