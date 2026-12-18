#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, requestAnimationFrame, PerformanceObserver, WebGL2RenderingContext, HTMLCanvasElement, MutationObserver */
// (Home 16) The opening's film in the BUILT game, frame by frame: each frame's gap, its JS (animation-frame callbacks),
// the card's time for its GL work (EXT_disjoint_timer_query_webgl2), shaders compiled and programs linked, all keyed to
// the film's own clock (`__lcOpening.t`), from the page's start to `seconds` after the loader went. Through
// tools/turn.sh gpu only, after a `npx vite build` into the folder named:
//
//   tools/turn.sh gpu node tools/opening-speed.mjs --dist dir [--port 5391] [--dpr 1|2] [--seconds 18]
//        [--url '?empire=new&seed=7'] [--label now] [--slow 4] [--cap 256] [--json file] [--width 1440 --height 900]
//
// --slow r: the processor slowed r times for the whole run (CDP; the GPU cannot be slowed). --cap mb: the page's JS heap
// capped (a small laptop's tab). Prints, for the film (its clock past 0 and before the hand-over): frame gaps (median, p95,
// worst, over 33/50/100 ms), JS and GPU per frame, and the worst ten frames with when in the film; then the page's
// startup (loader gone, compiles before), the JS heap's peak (performance.memory, sampled each frame) and the processes'
// resident memory at the end; and the film's quality level (`__lcOpening.lod`, Home 16) as it changed.

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5391);
const dpr = Number(flags.dpr ?? 1);
const seconds = Number(flags.seconds ?? 18);
const label = flags.label ?? 'now';
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
const query = String(flags.url ?? '?empire=new&seed=7');

const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
// (the preview's whole group goes with this script, however it ends: npx leaves vite behind otherwise)
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    // gone
  }
};
process.on('exit', stop);
process.on('SIGTERM', () => process.exit(143));
process.on('SIGINT', () => process.exit(130));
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

const ANGLE = process.platform === 'darwin' ? 'metal' : 'swiftshader';
const args = ['--ignore-gpu-blocklist', '--enable-gpu', `--use-angle=${ANGLE}`, '--enable-unsafe-swiftshader', '--enable-precise-memory-info'];
if (flags.cap) args.push(`--js-flags=--max-old-space-size=${Number(flags.cap)}`);
const browser = await chromium.launch({ headless: true, args });
const sorted = (xs) => [...xs].sort((a, b) => a - b);
const pct = (xs, p) => (xs.length ? sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * p))] : NaN);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '?');
let crashed = false;
try {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
    const w = window;
    const s = (w.__film = { done: 0, frames: [], longTasks: [], lod: [], heapPeak: 0, compiles: 0, links: 0, gl: null, ext: null, q: null, pending: [] });
    const watch = () => {
      const el = document.querySelector('.lc-loading');
      if (!el) return false;
      new MutationObserver(() => {
        if (el.dataset.state === 'done' && !s.done) s.done = performance.now();
      }).observe(el, { attributes: true });
      return true;
    };
    if (!watch()) document.addEventListener('DOMContentLoaded', watch);
    // frames: [t, gap, js, gpu, compiles, links, filmT, heapMB]
    let cur = null;
    const flush = (t) => {
      const gl = s.gl, ext = s.ext;
      if (cur) s.frames.push(cur);
      if (gl && ext) {
        if (s.q) {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
          s.pending.push([s.q, s.frames.length - 1]);
          s.q = null;
        }
        while (s.pending.length && gl.getQueryParameter(s.pending[0][0], gl.QUERY_RESULT_AVAILABLE)) {
          const [q, i] = s.pending.shift();
          const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
          const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
          if (i >= 0 && !disjoint) s.frames[i][3] = ns / 1e6;
          gl.deleteQuery(q);
        }
        if (s.pending.length < 8) {
          s.q = gl.createQuery();
          gl.beginQuery(ext.TIME_ELAPSED_EXT, s.q);
        }
      }
      const heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0;
      if (heap > s.heapPeak) s.heapPeak = heap;
      const op = w.__lcOpening;
      // the view's draw calls and triangles, every 20th frame
      if (s.frames.length % 20 === 0 && op && !op.over && w.__lc?.view?.stats) {
        try {
          const st = w.__lc.view.stats();
          (s.draws ??= []).push([op.t, st.drawCalls, st.triangles]);
        } catch {
          // none
        }
      }
      const last = s.frames.length ? s.frames[s.frames.length - 1][0] : t;
      cur = [t, t - last, 0, -1, 0, 0, op && !op.over ? op.t : -1, heap];
      if (op && op.lod !== undefined && op.lod !== s.lastLod) {
        s.lastLod = op.lod;
        s.lod.push([op.t, op.lod]);
      }
    };
    const raf = w.requestAnimationFrame.bind(w);
    let lastT = -1;
    w.requestAnimationFrame = (cb) =>
      raf((t) => {
        if (t !== lastT) {
          lastT = t;
          flush(t);
        }
        const a = performance.now();
        try {
          cb(t);
        } finally {
          if (cur) cur[2] += performance.now() - a;
        }
      });
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      const c = getContext.call(this, kind, ...rest);
      if (c && kind === 'webgl2' && !s.gl) {
        s.gl = c;
        s.ext = c.getExtension('EXT_disjoint_timer_query_webgl2');
      }
      return c;
    };
    const P = WebGL2RenderingContext.prototype;
    for (const [n, i] of [['compileShader', 4], ['linkProgram', 5]]) {
      const f = P[n];
      P[n] = function (...a) {
        if (cur) cur[i]++;
        else s[n === 'compileShader' ? 'compiles' : 'links']++;
        return f.apply(this, a);
      };
    }
    // which shaders were compiled when (their defines), and how long linking took to be known
    s.shaders = [];
    const src = P.shaderSource;
    P.shaderSource = function (sh, text) {
      const defs = (String(text).match(/#define [A-Z_]+/g) ?? []).map((d) => d.slice(8)).filter((d) => !/^(SHADER_NAME|PRECISION|HIGH_PRECISION|GAMMA_FACTOR|PI|RECIPROCAL_PI|EPSILON|saturate|whiteComplement|LOG2|PI2|PI_HALF|DITHERING|USE_|NUM_|OPAQUE|VERSION)/.test(d));
      const name = (String(text).match(/#define SHADER_NAME (\S+)/) ?? [])[1] ?? '';
      s.shaders.push([performance.now(), w.__lcOpening?.t ?? -1, name + ' ' + defs.slice(0, 8).join(',')]);
      return src.call(this, sh, text);
    };
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) s.longTasks.push([Math.round(e.startTime), Math.round(e.duration)]);
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      // none
    }
    // keep the frame loop alive even when the game's own loop sleeps
    const tick = () => raf(tick);
    raf(tick);
  });
  // --lod 0|1: the film held at its whole or its cheap drawing (storm.system.ts SLOW), whatever the frames.
  if (flags.lod !== undefined) await ctx.addInitScript((l) => (window.__lcOpeningLod = l), Number(flags.lod));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('crash', () => (crashed = true));
  if (flags.slow) {
    const c = await ctx.newCDPSession(page);
    await c.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.slow) });
  }
  const url = `http://127.0.0.1:${port}/${query}`;
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__film.done > 0, null, { timeout: 120000, polling: 100 });
  // --profile file: a CPU profile of the film (from the loader gone); --alloc file: what it allocates (sampled).
  const prof = flags.profile ? await ctx.newCDPSession(page) : null;
  if (prof) {
    await prof.send('Profiler.enable');
    await prof.send('Profiler.setSamplingInterval', { interval: 200 });
    await prof.send('Profiler.start');
  }
  const alloc = flags.alloc ? await ctx.newCDPSession(page) : null;
  if (alloc) {
    await alloc.send('HeapProfiler.enable');
    await alloc.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: !!flags.collected, includeObjectsCollectedByMinorGC: !!flags.collected });
  }
  // --passes a,b: the drawing split between the passes from film second a to b (each pass waited for: slower than real).
  if (flags.passes) {
    const [a, b] = String(flags.passes).split(',').map(Number);
    const got = await page.evaluate(
      ([a, b]) =>
        new Promise((resolve) => {
          const view = window.__lc?.view;
          if (!view?.profileLive) return resolve(null);
          let on = false;
          const tick = () => {
            const t = window.__lcOpening?.t ?? 0;
            if (!on && t >= a) {
              view.profileLive(true);
              on = true;
            }
            if (on && (t >= b || window.__lcOpening?.over)) return resolve(view.profileLive(false));
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      [a, b],
    );
    if (got) {
      const n = got['frames#'] || 1;
      console.log(`  passes ${a}-${b} s (${n} frames, ms a frame): ` + Object.entries(got).filter(([k]) => !k.endsWith('#')).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(' | '));
    }
  }
  const t0 = Date.now();
  while (Date.now() - t0 < seconds * 1000 && !crashed) {
    await page.waitForTimeout(1000);
    const over = await page.evaluate(() => window.__lcOpening?.over).catch(() => null);
    if (over && Date.now() - t0 > 4000) break;
  }
  if (crashed) throw new Error('page crashed');
  if (prof) fs.writeFileSync(path.resolve(ROOT, String(flags.profile)), JSON.stringify((await prof.send('Profiler.stop')).profile));
  if (alloc) {
    const { profile } = await alloc.send('HeapProfiler.stopSampling');
    fs.writeFileSync(path.resolve(ROOT, String(flags.alloc)), JSON.stringify(profile));
    // live at the end, by function and its caller
    const by = new Map();
    const walk = (n, up) => {
      const k = `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber + 1} < ${up}`;
      by.set(k, (by.get(k) ?? 0) + n.selfSize);
      for (const c of n.children ?? []) walk(c, n.callFrame.functionName || '(anon)');
    };
    walk(profile.head, '');
    console.log('  live sampled at end, top 20:\n' + [...by].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, b]) => `    ${(b / 1048576).toFixed(1).padStart(7)} MB  ${k}`).join('\n'));
  }
  const r = await page.evaluate(() => {
    const s = window.__film;
    return { draws: s.draws ?? [], shaders: s.shaders, done: s.done, frames: s.frames, longTasks: s.longTasks, lod: s.lod, heapPeak: s.heapPeak, compiles: s.compiles, links: s.links, gpuTimer: !!s.ext, film: { worst: window.__lcOpening?.worst, over: window.__lcOpening?.over } };
  });
  const film = flags.all ? r.frames.filter((f) => f[0] > r.done + 2000) : r.frames.filter((f) => f[6] >= 0.05);
  const first = film[0]?.[0] ?? 0;
  const before = r.frames.filter((f) => f[0] < first);
  const gaps = film.map((f) => f[1]), js = film.map((f) => f[2]), gpu = film.map((f) => f[3]).filter((x) => x >= 0);
  const comp = film.reduce((a, f) => a + f[4], 0), links = film.reduce((a, f) => a + f[5], 0);
  const lost = film.reduce((a, f) => a + Math.max(0, f[1] - 33.4), 0);
  console.log(
    `[${label}] film ×${dpr}${flags.slow ? ` cpu÷${flags.slow}` : ''}${flags.cap ? ` heap≤${flags.cap}MB` : ''}: ${film.length} frames over ${f1((film.at(-1)?.[0] - first) / 1000)} s (${f1(film.length / ((film.at(-1)?.[0] - first) / 1000))} fps)` +
      ` | gap median ${f1(pct(gaps, 0.5))} p95 ${f1(pct(gaps, 0.95))} worst ${f1(Math.max(...gaps))} ms, over 33: ${gaps.filter((x) => x > 33.4).length}, over 50: ${gaps.filter((x) => x > 50).length}, over 100: ${gaps.filter((x) => x > 100).length} (${(lost / 1000).toFixed(2)} s lost)` +
      ` | js median ${f1(pct(js, 0.5))} p95 ${f1(pct(js, 0.95))} worst ${f1(Math.max(...js))}` +
      ` | gpu ${gpu.length ? `median ${f1(pct(gpu, 0.5))} p95 ${f1(pct(gpu, 0.95))} worst ${f1(Math.max(...gpu))} (${gpu.length} timed)` : r.gpuTimer ? 'none timed' : 'no timer'}` +
      ` | compiles in film ${comp}, links ${links}`,
  );
  console.log(
    `  start: loader gone ${f1(r.done / 1000)} s, film began ${f1(first / 1000)} s; before the film: ${r.compiles + before.reduce((a, f) => a + f[4], 0)} compiles, ${r.links + before.reduce((a, f) => a + f[5], 0)} links, worst gap ${f1(Math.max(0, ...before.map((f) => f[1])))} ms` +
      ` | js heap peak ${r.heapPeak.toFixed(0)} MB | film's own worst ${f1(r.film.worst)} ms | lod ${r.lod.map(([t, l]) => `${f1(t)}s:${l}`).join(' ') || '-'}` +
      ` | long tasks ≥100 in film: ${r.longTasks.filter((x) => x[0] >= first && x[1] >= 100).map(([t, d]) => `${d}@${f1((t - first) / 1000)}`).join(' ') || 'none'}` +
      (errors.length ? ` | errors ${errors.length}: ${errors[0]}` : ''),
  );
  console.log('  draws (film s: calls/ktriangles): ' + r.draws.map(([t, c, tr]) => `${t.toFixed(1)}:${c}/${(tr / 1000).toFixed(0)}k`).join(' '));
  if (flags.shaders) console.log('  shaders: ' + r.shaders.filter((x) => x[0] > r.done - 500).map(([, t, d]) => `${t.toFixed(2)}s ${d}`).join('\n           '));
  const worst = [...film].sort((a, b) => b[1] - a[1]).slice(0, 10);
  console.log('  worst: ' + worst.map((f) => `${f1(f[1])}ms@${f[6].toFixed(2)}s(js ${f1(f[2])}${f[3] >= 0 ? ` gpu ${f1(f[3])}` : ''}${f[4] ? ` c${f[4]}` : ''})`).join(' '));
  // GPU by film second
  const bySec = new Map();
  for (const f of film) {
    if (f[3] < 0) continue;
    const k = Math.floor(f[6]);
    const a = bySec.get(k) ?? [];
    a.push(f[3]);
    bySec.set(k, a);
  }
  console.log('  gpu median by film second: ' + [...bySec].map(([k, a]) => `${k}:${f1(pct(a, 0.5))}`).join(' '));
  try {
    const bs = await browser.newBrowserCDPSession();
    const { processInfo } = await bs.send('SystemInfo.getProcessInfo');
    const by = new Map();
    for (const p of processInfo) {
      const kb = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)], { encoding: 'utf8' }).trim() || 0);
      by.set(p.type, (by.get(p.type) ?? 0) + kb);
    }
    console.log('  resident at end: ' + [...by].map(([k, kb]) => `${k} ${(kb / 1024).toFixed(0)} MB`).join(', '));
  } catch (e) {
    console.log(`  resident ? ${String(e).slice(0, 80)}`);
  }
  if (flags.json) fs.writeFileSync(path.resolve(ROOT, String(flags.json)), JSON.stringify(r));
} catch (e) {
  console.log(`[${label}] ${crashed ? 'CRASHED' : 'failed'}: ${String(e).slice(0, 300)}`);
} finally {
  await browser.close();
  stop();
}
