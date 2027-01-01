#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, requestAnimationFrame, MutationObserver, PerformanceObserver */
// (Platform 19) The land tools' Dig (or Raise) in the BUILT game: clicks, then a drag, from a point of the screen on
// her land (`--at`, default beside the fire in a new game) to another (`--to`), with the frames counted and a CPU
// profile taken (read it with tools/profile-tree.mjs). Through tools/turn.sh gpu only, after
// `npx vite build --minify false --outDir <dist>`:
//
//   tools/turn.sh gpu node tools/dig-speed.mjs [--dist dist] [--port 5393] [--scene ?empire=new&seed=7]
//        [--item dig|raise] [--clicks 3] [--at x,y] [--to x,y] [--shift] [--settle 8] [--save-profile dir]
//        [--label now] [--shots dir] [--probe name]
//
// Prints, for the clicks and for the drag: the frame gaps (median, p95, worst, over 50 ms), the long tasks, and the
// ground changed. Free game: `--scene ?seed=7` (the Nature drawer holds the land tools there). (Platform 19b) `--probe
// name`: prints the page's global `name` at the end (a value a build under study leaves there).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const scene = String(flags.scene ?? '?empire=new&seed=7');
const item = String(flags.item ?? 'dig');
const clicks = Number(flags.clicks ?? 3);

const settle = Number(flags.settle ?? 8);
const label = flags.label ?? 'now';
const save = flags['save-profile'] ? path.resolve(ROOT, String(flags['save-profile'])) : null;
const shots = flags.shots ? path.resolve(ROOT, String(flags.shots)) : null;
if (save) fs.mkdirSync(save, { recursive: true });
if (shots) fs.mkdirSync(shots, { recursive: true });

const sorted = (xs) => [...xs].sort((a, b) => a - b);
const pct = (xs, p) => (xs.length ? sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * p))] : NaN);

const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(port))) {
      clearTimeout(t);
      resolve();
    }
  });
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});

const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
    const w = window;
    w.__dig = { done: 0, frames: [], longTasks: [] };
    const watch = () => {
      const el = document.querySelector('.lc-loading');
      if (!el) return false;
      new MutationObserver(() => {
        if (el.dataset.state === 'done' && !w.__dig.done) w.__dig.done = performance.now();
      }).observe(el, { attributes: true });
      return true;
    };
    if (!watch()) document.addEventListener('DOMContentLoaded', watch);
    let last = 0;
    const tick = (t) => {
      if (last) w.__dig.frames.push([t, t - last]);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__dig.longTasks.push([e.startTime, e.duration]);
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      // none
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  const sep = scene.includes('?') ? '&' : '?';
  await page.goto(`http://127.0.0.1:${port}/${scene}${sep}quality=0`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__dig.done > 0 || (window.__lc && window.__lc.ui && !document.querySelector('.lc-loading')), null, { timeout: 90000, polling: 100 });
  await page.waitForTimeout(settle * 1000);
  // The land tool in hand, as its button would (in a new Empire its drawer may not be on the tray yet).
  await page.evaluate((item) => window.__lc.ui.tray.select(item), item);
  if ((await page.evaluate(() => window.__lc.ui.debug().item)) !== item) throw new Error(`${item} not in hand`);
  // The column under a point of the screen (`--at x,y`, default on her plateau beside the fire in a new game), and the
  // drag's end (`--to x,y`). The ray meets the ground where a level's plane lands on a column of that height.
  const [ax, ay] = String(flags.at ?? '700,650').split(',').map(Number);
  const [bx, by] = String(flags.to ?? '420,690').split(',').map(Number);
  const find = () => page.evaluate(([ax, ay, bx, by]) => {
    const lc = window.__lc;
    const t = lc.terrain();
    const n = Math.round(Math.sqrt(t.height.length));
    const under = (px, py) => {
      const ray = lc.view.screenToRay(px, py);
      for (let lv = 10; lv >= 0; lv--) {
        const k = (lv * 0.8 - ray.origin[1]) / ray.dir[1];
        const x = Math.floor(ray.origin[0] + ray.dir[0] * k), z = Math.floor(ray.origin[2] + ray.dir[2] * k);
        if (t.height[x + z * n] === lv) return [x, z, lv];
      }
      return null;
    };
    return { n, a: under(ax, ay), b: under(bx, by) };
  }, [ax, ay, bx, by]);
  let spot = await find();
  for (let i = 0; i < 5 && !spot.a; i++) {
    await page.waitForTimeout(1000);
    spot = await find();
  }
  if (!spot.a) throw new Error('no ground under the point');
  spot.from = [ax, ay];
  spot.to = [bx, by];
  console.log(`[${label}] ${scene} ${item} at column ${spot.a} → ${spot.b}`);
  // The ground's heights in a box round both ends: how many columns changed, and by how much in all.
  const box = [Math.min(spot.a[0], spot.b?.[0] ?? spot.a[0]) - 8, Math.min(spot.a[1], spot.b?.[1] ?? spot.a[1]) - 8, Math.max(spot.a[0], spot.b?.[0] ?? spot.a[0]) + 8, Math.max(spot.a[1], spot.b?.[1] ?? spot.a[1]) + 8];
  const heights = () => page.evaluate(({ box, n }) => {
    const t = window.__lc.terrain();
    const out = [];
    for (let z = box[1]; z <= box[3]; z++) for (let x = box[0]; x <= box[2]; x++) out.push(t.height[x + z * n]);
    return out;
  }, { box, n: spot.n });
  const diff = (p, q) => `${p.filter((v, i) => v !== q[i]).length} columns, ${q.reduce((s, v, i) => s + v - p[i], 0)} levels`;
  const before = await heights();
  await page.mouse.move(spot.from[0], spot.from[1]);
  await page.waitForTimeout(800);
  let cdp = null;
  if (save || flags.profile) {
    cdp = await ctx.newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
    await cdp.send('Profiler.start');
  }
  if (flags.cpu) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) });
  const mark = () => page.evaluate(() => performance.now());
  const clickFrom = await mark();
  for (let i = 0; i < clicks; i++) {
    await page.mouse.click(spot.from[0], spot.from[1] + i * 0.5);
    await page.waitForTimeout(1200);
  }
  const clickTo = await mark();
  const afterClicks = await heights();
  // The drag: pressed, moved to `--to` over about 1.5 s, let go (`--shift`: Shift held, the Free game's stroke).
  await page.mouse.move(spot.from[0], spot.from[1]);
  const dragFrom = await mark();
  if (flags.shift) await page.keyboard.down('Shift');
  await page.mouse.down();
  const steps = 45;
  for (let s = 1; s <= steps; s++) {
    const f = s / steps;
    await page.mouse.move(spot.from[0] + (spot.to[0] - spot.from[0]) * f, spot.from[1] + (spot.to[1] - spot.from[1]) * f);
    await page.waitForTimeout(33);
  }
  await page.mouse.up();
  if (flags.shift) await page.keyboard.up('Shift');
  await page.waitForTimeout(1500);
  const dragTo = await mark();
  const afterDrag = await heights();
  if (cdp) {
    const { profile } = await cdp.send('Profiler.stop');
    if (save) fs.writeFileSync(path.join(save, `${label}.cpuprofile`), JSON.stringify(profile));
  }
  const r = await page.evaluate(() => ({ frames: window.__dig.frames, longTasks: window.__dig.longTasks }));
  const report = (name, from, to) => {
    const gs = r.frames.filter((f) => f[0] >= from && f[0] <= to).map((f) => f[1]);
    const lt = r.longTasks.filter((x) => x[0] >= from && x[0] <= to);
    console.log(
      `  ${name.padEnd(7)} ${gs.length} frames, median ${pct(gs, 0.5).toFixed(1)} p95 ${pct(gs, 0.95).toFixed(1)} worst ${Math.max(...gs).toFixed(0)} ms, over 50: ${gs.filter((x) => x > 50).length}` +
        ` | long tasks ${lt.length}: ${lt.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, d]) => `${Math.round(d)}@${((t - from) / 1000).toFixed(1)}s`).join(' ')}`,
    );
  };
  report('clicks', clickFrom, clickTo);
  report('drag', dragFrom, dragTo);
  console.log(`  ground: clicks changed ${diff(before, afterClicks)}; the drag ${diff(afterClicks, afterDrag)}${errors.length ? ` | errors ${errors.length}: ${errors[0]}` : ''}`);
  if (flags.probe) console.log('  probe', JSON.stringify(await page.evaluate((e) => globalThis[e], String(flags.probe))));
  if (shots) await page.screenshot({ path: path.join(shots, `${label}.png`) });
  await ctx.close();
} finally {
  await browser.close();
  server.kill();
}
