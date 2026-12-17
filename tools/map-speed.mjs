#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, requestAnimationFrame, MutationObserver */
// (Platform 25) The map (M) held still at each zoom, out to the whole chart, in the BUILT game: steady frames, not the
// switch. For each stage: frame gaps (median, p95, worst), the main thread's JS per frame from a CPU profile (median, p95,
// worst, and what the frames' time went to), draw calls and triangles of the last frame, and with --gpu the passes'
// time on the card (the view's profileLive: each pass waited for, so read for the split only).
//
//   tools/turn.sh gpu node tools/map-speed.mjs --dist .context/p25/dist [--port 5393] [--scene voyage] [--dpr 1]
//        [--stages 0,3,6,9,12] [--seconds 3] [--label now] [--shots dir] [--gpu] [--top 12] [--wheel] [--sweep n]
//
// Stage n: n wheel notches out after M (each 240 px of wheel). 12 reaches the whole chart.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const label = flags.label ?? 'now';
const scene = String(flags.scene ?? 'voyage');
const seconds = Number(flags.seconds ?? 3);
const stages = String(flags.stages ?? '0,3,6,9,12').split(',').map(Number);
const top = Number(flags.top ?? 12);
const shots = flags.shots ? path.resolve(ROOT, String(flags.shots)) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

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

const sorted = (xs) => [...xs].sort((a, b) => a - b);
const pct = (xs, p) => (xs.length ? sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * p))] : NaN);

const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: Number(flags.width ?? 1440), height: Number(flags.height ?? 900) }, deviceScaleFactor: Number(flags.dpr ?? 1) });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
    const w = window;
    w.__ms = { done: 0, frames: [] };
    const watch = () => {
      const el = document.querySelector('.lc-loading');
      if (!el) return false;
      new MutationObserver(() => {
        if (el.dataset.state === 'done' && !w.__ms.done) w.__ms.done = performance.now();
      }).observe(el, { attributes: true });
      return true;
    };
    if (!watch()) document.addEventListener('DOMContentLoaded', watch);
    let last = 0;
    const tick = (t) => {
      if (last) w.__ms.frames.push([t, t - last]);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=7&quality=${flags.quality ?? '0'}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ms.done > 0, null, { timeout: 90000, polling: 100 });
  await page.waitForTimeout(Number(flags.settle ?? 8) * 1000);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await page.mouse.move(720, 450);
  // --wheel: no M; the wheel alone from the builder's view, out through the zoomed-out 3D world into the map.
  if (!flags.wheel) {
    await page.keyboard.press('m');
    await page.waitForTimeout(1500);
  }
  let notches = 0;
  let worstAt = '';
  // --sweep n: the wheel out n notches and back in, a notch every 100 ms, measured as one window (zooming, not held).
  if (flags.sweep) {
    const n = Number(flags.sweep === true ? 20 : flags.sweep);
    const t0 = await page.evaluate(() => performance.now());
    await cdp.send('Profiler.start');
    if (flags.gpu) await page.evaluate(() => window.__lc.view.profileLive?.(true));
    for (const dir of [1, -1])
      for (let i = 0; i < n; i++) {
        await page.mouse.wheel(0, 240 * dir);
        await page.waitForTimeout(100);
      }
    await page.waitForTimeout(800);
    const gpu = flags.gpu ? await page.evaluate(() => window.__lc.view.profileLive?.(false)) : null;
    const { profile } = await cdp.send('Profiler.stop');
    if (flags['save-profile']) {
      const dir = path.resolve(ROOT, String(flags['save-profile']));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${label}-sweep.cpuprofile`), JSON.stringify(profile));
    }
    const g = await page.evaluate((a) => window.__ms.frames.filter((f) => f[0] >= a).map((f) => [f[1], f[0] - a]), t0).then((x) => { worstAt = [...x].sort((p, q) => q[0] - p[0]).slice(0, 6).map(([d, at]) => `${d.toFixed(0)}@${(at / 1000).toFixed(1)}s`).join(' '); return x.map((f) => f[0]); });
    const js = framesOf(profile);
    console.log(`[${label}] sweep out ${n} and back: ${g.length} frames, gap median ${pct(g, 0.5).toFixed(1)} p95 ${pct(g, 0.95).toFixed(1)} worst ${Math.max(...g).toFixed(0)} ms, over 25: ${g.filter((x) => x > 25).length}, over 50: ${g.filter((x) => x > 50).length} (worst: ${worstAt}) | JS a frame median ${pct(js.ms, 0.5).toFixed(1)} p95 ${pct(js.ms, 0.95).toFixed(1)} worst ${Math.max(0, ...js.ms).toFixed(0)} ms`);
    console.log(`      JS by function (inclusive, ms a frame): ${js.top.slice(0, top).map(([k, us]) => `${k} ${(us / 1000 / Math.max(1, js.ms.length)).toFixed(2)}`).join(' | ')}`);
    if (gpu) console.log(`      passes (ms, waited for): ${Object.entries(gpu).filter(([k]) => !k.endsWith('#')).map(([k, v]) => `${k} ${(v / Math.max(1, gpu['frames#'] ?? 1)).toFixed(2)}`).join(' | ')}`);
    stages.length = 0;
  }
  for (const n of stages) {
    for (; notches < n; notches++) {
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(1200);
    const t0 = await page.evaluate(() => performance.now());
    await cdp.send('Profiler.start');
    if (flags.gpu) await page.evaluate(() => window.__lc.view.profileLive?.(true));
    await page.waitForTimeout(seconds * 1000);
    const gpu = flags.gpu ? await page.evaluate(() => window.__lc.view.profileLive?.(false)) : null;
    const { profile } = await cdp.send('Profiler.stop');
    const r = await page.evaluate((a) => {
      const v = window.__lc.view;
      const s = v.stats();
      const m = v.nav?.map?.();
      return { veiled: s.gpu?.by?.['pool:veiled'], shown: s.gpu?.by?.['pool:shown'], gaps: window.__ms.frames.filter((f) => f[0] >= a).map((f) => f[1]), draw: s.drawCalls, tri: s.triangles, zoom: v.getCamera().zoom, map: m, mem: window.__lcRenderer?.info?.memory };
    }, t0);
    const js = framesOf(profile);
    const g = r.gaps;
    console.log(
      `[${label}] stage ${String(n).padStart(2)} (zoom ${r.zoom.toFixed(3)}, map ${r.map?.on ? 'on' : 'off'} k ${r.map?.k?.toFixed(2)}): ${g.length} frames, gap median ${pct(g, 0.5).toFixed(1)} p95 ${pct(g, 0.95).toFixed(1)} worst ${Math.max(...g).toFixed(0)} ms` +
        ` | JS a frame median ${pct(js.ms, 0.5).toFixed(1)} p95 ${pct(js.ms, 0.95).toFixed(1)} worst ${Math.max(0, ...js.ms).toFixed(0)} ms | draw calls ${r.draw}, triangles ${r.tri}, pools shown ${r.shown} veiled ${r.veiled}`,
    );
    console.log(`      JS by function (inclusive, ms a frame): ${js.top.slice(0, top).map(([k, us]) => `${k} ${(us / 1000 / Math.max(1, js.ms.length)).toFixed(2)}`).join(' | ')}`);
    if (gpu) console.log(`      passes (ms, waited for): ${Object.entries(gpu).filter(([k]) => !k.endsWith('#')).map(([k, v]) => `${k} ${(v / Math.max(1, gpu['frames#'] ?? 1)).toFixed(2)}`).join(' | ')}`);
    if (shots) await page.screenshot({ path: path.join(shots, `${label}-map-${n}.png`) });
  }
  if (errors.length) console.log(`  page errors ${errors.length}: ${errors[0]}`);
} finally {
  await browser.close();
  server.kill();
}

/** The profile's frames (runs of samples under `frame`, the game's animation frame): each one's JS, and the time by function. */
function framesOf(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const nm = (id) => byId.get(id).callFrame.functionName || '(anon)';
  const ms = [];
  const by = new Map();
  let cur = 0;
  let inFrame = false;
  for (let i = 0; i < profile.samples.length; i++) {
    const id = profile.samples[i];
    const us = profile.timeDeltas[i + 1] ?? 0;
    const name = nm(id);
    if (name === '(idle)' || name === '(program)') {
      if (inFrame) ms.push(cur / 1000);
      cur = 0;
      inFrame = false;
      continue;
    }
    if (name !== '(garbage collector)') {
      let f = false;
      for (let q = id; q !== undefined; q = parent.get(q)) if (nm(q) === 'frame') f = true;
      if (!f && !inFrame) continue;
    }
    inFrame = true;
    cur += us;
    const seen = new Set();
    for (let q = id; q !== undefined; q = parent.get(q)) {
      const k = nm(q);
      if (seen.has(k) || /^\((root|anon)\)$|^frame$/.test(k)) continue;
      seen.add(k);
      by.set(k, (by.get(k) ?? 0) + us);
    }
  }
  if (inFrame) ms.push(cur / 1000);
  return { ms, top: [...by].sort((a, b) => b[1] - a[1]) };
}
