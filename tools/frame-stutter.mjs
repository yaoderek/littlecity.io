#!/usr/bin/env node
/* global performance, PerformanceObserver, MutationObserver, WebGL2RenderingContext, setInterval, setTimeout, clearTimeout */
// (Tiles 0) Stutter while zooming and panning the global view, in the BUILT game: four scripted scenarios, each on a
// fresh page (seed 7, no opening), at ×1 and ×2 device pixel ratio. Per frame: the gap between animation frames, the
// JS run inside animation-frame callbacks, WebGL draw calls and triangles, and uploads (buffer and texture data calls
// and their bytes), counted by wrapping the WebGL2 context. Per scenario: long tasks, the threads' own CPU time (Chrome
// trace), and the view's stream counters (window.__lc.view.stats(), sampled twice a second: chunks brought in, sent
// back, built at once, and the far silhouettes' vertices).
//
//   npx vite build --outDir <dir>
//   node tools/frame-stutter.mjs --dist <dir> [--port 5401] [--dpr 1,2] [--scenarios fly,builder,map,zoom]
//        [--settle 8] [--out file.json] [--profile] [--worst 8] [--gc] [--alloc] [--alloc-raw 1]
//
// Scenarios:
//   fly      the survey (survey=1): fly mode high over the chart; climb 3 s, look up to 10° down, then fly forward
//            turning (a circle), rising every other half second so the eye stays high.
//   builder  the builder's view zoomed out a notch at a time to the widest before the map, then panned in a square (keys).
//   map      M (the map), zoom out 10 notches, pan in a square, zoom in 6 notches and out again.
//   zoom     from the home close-up, 28 fast notches out to the whole archipelago (the map) and 28 back in.
//
// No GPU on a Linux VM: Chromium draws WebGL with SwiftShader on the CPU. Frame gaps and the GPU process's time are
// then inflated by software rendering; the JS a frame, long tasks, draw calls, triangles and uploads are not (the
// counts are the same as on a card). Measured 2026-12-18 on this VM: one frame of the home view took 1.5 to 6 s
// (the ground and town passes over 1.4 s each) whatever the quality level, so frame gaps say nothing there.
// Hence --nodraw, the default: every WebGL draw call is counted (draws, triangles) and then not made, so nothing is
// rasterised; uploads, programs, state changes and every line of the game's JS still run. Frame gaps are then the
// CPU's: the JS, the uploads, the GPU process's command handling and the browser's own work. --draw draws (for a
// machine with a card). Judge the CPU side with `js`, `longTasks`, `uploads` and the counts.
// --profile: a sampled CPU profile per scenario (function names need an unminified build: `--minify false`); the
// worst frames' JS by function is printed and kept in the JSON.
// --gc (Tiles 5): every garbage collection pause on the main thread in the window (tools/lib/gc-trace.mjs), with how
// much of each worst frame and of each animation frame's task was a pause. --alloc (Tiles 5): a sampled allocation
// profile over the window (bytes allocated by function, objects since collected included; unminified build for names).

// (Platform 33) --suite: the game's scenes on the real card (it draws), at 2560 × 1440 and ×1 as Derek plays, one line a
// scene: frame median, p95, p99, worst, frames late (over one refresh) and over 25 ms, JS a frame by part of the frame
// (src/app/main.ts census) and by life system, the card's ms by pass (the view's profileGpu, timer queries), draw calls,
// triangles, uploads and garbage a frame. `own` is the frames' JS in the main thread's own time (a Chrome trace), without
// the time other programs had the processor: the number to compare on a Mac that others share. --quality 0 (the sharpest) unless given; a frame counts as late over 20 ms (the
// headless clock jitters round 16.7).
//   tools/turn.sh gpu node tools/frame-stutter.mjs --suite --dist <dir> [--scenes still,pan,build,sail,turn,fight,kraken,serpent,
//        iron,storm,isles,colossus,cathedral,nave,raid,works,survey,map,lights] [--settle 0] [--label base] [--cpu 4] [--dpr 2] [--shots dir] [--out file.json] [--more] [--seconds 8] [--profile dir] [--alloc 30]
//   (--more: the parts, systems and passes in full. --settle: seconds from the loader's end to the window, 3 unless given; 0: how it opens.)

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { GC_CATEGORIES, gcSummary, isGcPause, mainThreadPauses } from './lib/gc-trace.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const suite = Boolean(flags.suite);
const dist = path.resolve(ROOT, String(flags.dist ?? 'dist'));
const port = Number(flags.port ?? 5401);
const dprs = String(flags.dpr ?? (suite ? '1' : '1,2')).split(',').map(Number);
const scenarios = String(flags.scenarios ?? 'fly,builder,map,zoom').split(',');
const settle = Number(flags.settle ?? (suite ? 3 : 8));
const worstN = Number(flags.worst ?? 8);
const W = Number(flags.width ?? (suite ? 2560 : 1280)), H = Number(flags.height ?? (suite ? 1440 : 793));
const OVER = 25;
/** No GPU here (SwiftShader): skip the rasterising so frames run at the CPU's pace (on by default; --draw to draw). */
const noDraw = !flags.draw && !suite;
if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`no build at ${dist} (npx vite build --outDir ${dist})`);

const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
process.on('uncaughtException', (e) => {
  console.error(e);
  process.exit(1);
});
process.on('unhandledRejection', (e) => {
  console.error(e);
  process.exit(1);
});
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

/**
 * A Chrome trace over the window: the main thread's animation-frame callbacks (FireAnimationFrame) with their own CPU
 * time (`tdur`: what the thread ran, not the time it waited on the GPU process: with SwiftShader a frame's wall time in
 * JS includes waits on software drawing), its tasks, and each thread's own time.
 */
async function startTrace(cdp, gc = false) {
  const threads = new Map(), procs = new Map(), events = [], pauses = [];
  // The page's clock against the trace's: console.timeStamp('fs-sync') at a known performance.now().
  let syncTs = null;
  cdp.on('Tracing.dataCollected', (e) => {
    for (const ev of e.value) {
      if (ev.ph === 'M' && ev.name === 'thread_name') threads.set(`${ev.pid}:${ev.tid}`, ev.args?.name);
      else if (ev.ph === 'M' && ev.name === 'process_name') procs.set(ev.pid, ev.args?.name);
      else if (ev.ph === 'X' && (ev.name === 'FireAnimationFrame' || ev.name === 'RunTask' || ev.name === 'ThreadControllerImpl::RunTask' || ev.name === 'ThreadPool_RunTask')) events.push(ev);
      else if (gc && isGcPause(ev)) pauses.push(ev);
      else if (ev.name === 'TimeStamp' && ev.args?.data?.message === 'fs-sync') syncTs = ev.ts / 1000;
    }
  });
  const cats = ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', '__metadata', ...(gc ? GC_CATEGORIES : [])];
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: [...new Set(cats)], recordMode: 'recordContinuously' }, transferMode: 'ReportEvents' });
  return {
    async stop() {
      const done = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end');
      await done;
      const name = (ev) => threads.get(`${ev.pid}:${ev.tid}`) ?? '?';
      const main = events.filter((ev) => name(ev) === 'CrRendererMain');
      // The renderer's main thread's animation frames: every callback of one frame runs inside one task, so the
      // callbacks are grouped by the task round them (each frame's JS: its callbacks' own CPU time, summed).
      const tasks = main.filter((ev) => ev.name !== 'FireAnimationFrame').sort((a, b) => a.ts - b.ts);
      const outer = [];
      for (const t of tasks) if (!outer.length || t.ts >= outer[outer.length - 1].ts + (outer[outer.length - 1].dur ?? 0)) outer.push(t);
      const groups = new Map();
      for (const ev of main) {
        if (ev.name !== 'FireAnimationFrame') continue;
        let lo = 0, hi = outer.length - 1, at = -1;
        while (lo <= hi) {
          const m = (lo + hi) >> 1;
          if (outer[m].ts <= ev.ts) {
            at = m;
            lo = m + 1;
          } else hi = m - 1;
        }
        const key = at >= 0 && ev.ts <= outer[at].ts + (outer[at].dur ?? 0) ? at : `x${ev.ts}`;
        const g = groups.get(key) ?? { ts: ev.ts / 1000, cpu: 0, wall: 0, task: typeof key === 'number' ? [outer[key].ts / 1000, (outer[key].ts + (outer[key].dur ?? 0)) / 1000] : [ev.ts / 1000, (ev.ts + (ev.dur ?? 0)) / 1000] };
        g.cpu += (ev.tdur ?? 0) / 1000;
        g.wall += (ev.dur ?? 0) / 1000;
        groups.set(key, g);
      }
      const raf = [...groups.values()].sort((a, b) => a.ts - b.ts);
      const by = new Map();
      let first = Infinity, last = -Infinity;
      for (const ev of events.sort((a, b) => a.ts - b.ts)) {
        if (ev.name === 'FireAnimationFrame') continue;
        const k = `${procs.get(ev.pid) ?? '?'}/${name(ev)}`;
        const b = by.get(k) ?? { cpu: 0, wall: 0, end: -1, long: 0 };
        if (ev.ts < b.end) continue;
        b.end = ev.ts + (ev.dur ?? 0);
        b.cpu += (ev.tdur ?? 0) / 1000;
        b.wall += (ev.dur ?? 0) / 1000;
        if ((ev.tdur ?? 0) > 25000) b.long++;
        by.set(k, b);
        first = Math.min(first, ev.ts);
        last = Math.max(last, b.end);
      }
      const span = Math.max(1e-3, (last - first) / 1e6);
      const threadsMsPerS = Object.fromEntries([...by].sort((a, b) => b[1].cpu - a[1].cpu).slice(0, 8).map(([k, b]) => [k, { cpu: Math.round(b.cpu / span), wall: Math.round(b.wall / span), tasksOver25: b.long }]));
      const gcPauses = gc ? mainThreadPauses(pauses, threads) : null;
      return { raf, threadsMsPerS, gcPauses, syncTs };
    },
  };
}

const sorted = (xs) => [...xs].sort((a, b) => a - b);
const pct = (xs, p) => (xs.length ? sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * p))] : null);
const r1 = (x) => (x === null || x === undefined || !Number.isFinite(x) ? x : Math.round(x * 10) / 10);

/** Installed in every page before the game: the frame recorder and the WebGL counters (window.__fs). */
function install(noDraw) {
  const fs = { on: false, frames: [], cur: null, long: [], samples: [], done: 0, gl: { draws: 0, tris: 0, up: 0, upBytes: 0, tex: 0, texBytes: 0, read: 0, sync: 0 } };
  window.__fs = fs;
  try {
    window.localStorage.setItem('lc:welcomed', '1');
  } catch {
    // no storage
  }
  const watch = () => {
    const el = document.querySelector('.lc-loading');
    if (!el) return false;
    new MutationObserver(() => {
      if (el.dataset.state === 'done' && !fs.done) fs.done = performance.now();
    }).observe(el, { attributes: true });
    return true;
  };
  if (!watch()) document.addEventListener('DOMContentLoaded', watch);
  // Long tasks (over 50 ms on the main thread, whatever ran them).
  try {
    new PerformanceObserver((l) => {
      if (!fs.on) return;
      for (const e of l.getEntries()) fs.long.push([e.startTime, e.duration]);
    }).observe({ type: 'longtask', buffered: false });
  } catch {
    // no long task timing
  }
  // The WebGL2 calls that draw, upload or wait.
  const P = WebGL2RenderingContext.prototype;
  const g = fs.gl;
  const tri = (mode, n, inst) => (mode === 4 ? Math.floor(n / 3) : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0) * inst;
  const wrap = (name, f, skip = false) => {
    const orig = P[name];
    if (typeof orig !== 'function') return;
    P[name] = function (...a) {
      f(a);
      return skip ? undefined : orig.apply(this, a);
    };
  };
  // --nodraw: the draw calls counted but not made (no rasterising: see the header).
  const draw = (name, f) => wrap(name, f, noDraw);
  draw('drawArrays', (a) => { g.draws++; g.tris += tri(a[0], a[2], 1); });
  draw('drawElements', (a) => { g.draws++; g.tris += tri(a[0], a[1], 1); });
  draw('drawArraysInstanced', (a) => { g.draws++; g.tris += tri(a[0], a[2], a[3]); });
  draw('drawElementsInstanced', (a) => { g.draws++; g.tris += tri(a[0], a[1], a[4]); });
  draw('drawRangeElements', (a) => { g.draws++; g.tris += tri(a[0], a[3], 1); });
  const bytesOf = (v, count) => (v && typeof v === 'object' && 'byteLength' in v ? (count ? count * (v.BYTES_PER_ELEMENT ?? 1) : v.byteLength) : typeof v === 'number' ? v : 0);
  // bufferData(target, size | data, usage, srcOffset?, length?); bufferSubData(target, offset, data, srcOffset?, length?)
  wrap('bufferData', (a) => { g.up++; g.upBytes += bytesOf(a[1], a[4]); });
  wrap('bufferSubData', (a) => { g.up++; g.upBytes += bytesOf(a[2], a[4]); });
  // Texture uploads by the region sent (width × height × bytes a texel), not the source's length (three sends a row
  // range of a big picture with the whole picture as the source). Kept by size, `texBy`, for the window.
  const per = (format, type) => {
    const c = format === 0x1908 || format === 0x8d99 ? 4 : format === 0x1907 || format === 0x8d98 ? 3 : format === 0x8227 || format === 0x8228 ? 2 : 1;
    return c * (type === 0x1406 ? 4 : type === 0x140b || type === 0x1403 || type === 0x1402 ? 2 : 1);
  };
  const tex = (w, h, d, format, type) => {
    const b = (w | 0) * (h | 0) * Math.max(1, d | 0) * per(format, type);
    g.tex++;
    g.texBytes += b;
    if (fs.on) {
      const k = `${w}x${h}${d > 1 ? `x${d}` : ''}`;
      const e = (fs.texBy[k] ??= { n: 0, kb: 0 });
      e.n++;
      e.kb += b / 1024;
    }
  };
  fs.texBy = {};
  wrap('texImage2D', (a) => (a.length >= 9 ? tex(a[3], a[4], 1, a[6], a[7]) : tex(a[5]?.width ?? 0, a[5]?.height ?? 0, 1, a[3], a[4])));
  wrap('texSubImage2D', (a) => (a.length >= 9 ? tex(a[4], a[5], 1, a[6], a[7]) : tex(a[6]?.width ?? 0, a[6]?.height ?? 0, 1, a[4], a[5])));
  wrap('texImage3D', (a) => tex(a[3], a[4], a[5], a[7], a[8]));
  wrap('texSubImage3D', (a) => tex(a[5], a[6], a[7], a[8], a[9]));
  wrap('readPixels', () => { g.read++; });
  for (const n of ['getError', 'getParameter', 'checkFramebufferStatus', 'getProgramParameter', 'getShaderParameter', 'clientWaitSync', 'getBufferSubData']) wrap(n, () => { g.sync++; });
  // Every animation-frame callback timed; the callbacks of one frame share its timestamp.
  const raf = window.requestAnimationFrame.bind(window);
  let lastT = 0;
  const close = () => {
    const c = fs.cur;
    if (!c) return;
    c.draws = g.draws; c.tris = g.tris; c.up = g.up; c.upBytes = g.upBytes; c.tex = g.tex; c.texBytes = g.texBytes; c.read = g.read; c.sync = g.sync;
    for (const k in g) g[k] = 0;
    if (fs.heap) {
      const h = fs.heap();
      c.grew = h - (fs.heapWas ?? h);
      fs.heapWas = h;
    }
    if (fs.on) fs.frames.push(c);
    fs.cur = null;
  };
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      if (t !== lastT) {
        close();
        fs.cur = { t, gap: lastT ? t - lastT : 0, js: 0 };
        lastT = t;
      }
      const a = performance.now();
      try {
        cb(t);
      } finally {
        if (fs.cur) fs.cur.js += performance.now() - a;
      }
    });
  // A frame that closes only when the next opens: closed on a timer as well, so the last one of a window counts.
  fs.close = close;
  // The view's stream counters, twice a second (stats() walks every pool: its own cost is recorded and is not in `js`).
  const sample = () => {
    if (!fs.on) return;
    const v = window.__lc?.view;
    if (!v) return;
    const a = performance.now();
    const s = v.stats();
    const by = s.gpu?.by ?? {};
    const cam = v.getCamera();
    const eye = v.getEyeCamera?.();
    fs.samples.push({
      t: a,
      cost: 0,
      in: by['stream:in'] ?? 0,
      back: by['stream:back'] ?? 0,
      snap: by['stream:snap'] ?? 0,
      jumps: by['stream:jumps'] ?? 0,
      far: by['pool:far:used'] ?? 0,
      farN: by['pool:far:n'] ?? 0,
      chunk: by['pool:chunk:used'] ?? 0,
      chunkN: by['pool:chunk:n'] ?? 0,
      // (Tiles 1) The far tiles: coarse pages' and blocks' vertices, tiles drawn, swaps, holes, the cut's own time.
      coarse: by['pool:coarse:used'] ?? 0,
      block: by['pool:block:used'] ?? 0,
      tilesDrawn: by['tiles:drawn'] ?? null,
      swaps: by['tiles:swaps'] ?? 0,
      cuts: by['tiles:cuts'] ?? 0,
      holes: by['tiles:holes'] ?? 0,
      built: by['tiles:built'] ?? 0,
      selectMs: by['tiles:selectMax'] ?? by['tiles:selectMs'] ?? null,
      buildMs: by['tiles:buildMax'] ?? null,
      // (Tiles 2) The workers: how many, jobs posted, out and waiting, results dropped, the longest frame's uploads (ms,
      // KB), the workers' own building since the last sample (ms), silhouettes built ahead, tiles built on the page's thread.
      workers: by['tiles:workers'] ?? 0,
      jobs: by['tiles:jobs'] ?? 0,
      out: by['tiles:out'] ?? 0,
      waiting: by['tiles:waiting'] ?? 0,
      dropped: by['tiles:dropped'] ?? 0,
      uploadMs: by['tiles:uploadMax'] ?? 0,
      uploadKB: by['tiles:uploadKBMax'] ?? 0,
      fitMs: by['tiles:fitMax'] ?? 0,
      postMs: by['tiles:postMax'] ?? 0,
      syncMs: by['tiles:syncMax'] ?? 0,
      workerMs: by['tiles:workerMs'] ?? 0,
      parked: by['tiles:parked'] ?? 0,
      syncBuilt: by['tiles:syncBuilt'] ?? 0,
      // (Tiles 3) Vector tiles' vertices, those built and traced, outlines simplified again, and the tiles drawn by level.
      vector: by['pool:vector:used'] ?? 0,
      vectorBuilt: by['tiles:vector'] ?? 0,
      traced: by['tiles:traced'] ?? 0,
      retried: by['tiles:retried'] ?? 0,
      drawnBy: [by['tiles:drawn0'] ?? 0, by['tiles:drawn2'] ?? 0, by['tiles:drawn3'] ?? 0, by['tiles:drawn4'] ?? 0],
      // (Tiles 4) mapTiles, the map's image tiles: held, waiting, uploaded, the longest frame's uploads (ms), let go; painted, quick, halved, sent, painting ms; the array's making and first upload (ms).
      mapTiles: [by['map:held'] ?? 0, by['map:queued'] ?? 0, by['map:uploads'] ?? 0, by['map:uploadMax'] ?? 0, by['map:evicted'] ?? 0, by['map:painted'] ?? 0, by['map:quick'] ?? 0, by['map:halved'] ?? 0, by['map:sent'] ?? 0, Math.round(by['map:paintMs'] ?? 0), by['map:firstMs'] ?? 0],
      shown: by['pool:shown'] ?? 0,
      veiled: by['pool:veiled'] ?? 0,
      pending: s.pending,
      zoom: cam.zoom,
      eyeY: eye ? eye.eye[1] : null,
      map: v.nav?.map?.().on ?? null,
    });
    fs.samples[fs.samples.length - 1].cost = performance.now() - a;
  };
  if (!fs.heap) setInterval(() => fs.heap ?? sample(), 500);
  fs.sample = sample;
}

/** Scenario drivers: each runs its moves and returns when done (the window is measured around it). */
const DRIVE = {
  async fly(page) {
    // Climb with Space for 3 s; raise the look to about 10° down (the survey starts 40° down, and flying forward
    // along that dives into the near world); then forward (W) turning right a little every frame, a wide circle, with
    // Space held half the time so the eye stays high.
    await page.evaluate(() => window.__lc.ui.fly.testKey('Space', true));
    await page.waitForTimeout(3000);
    await page.evaluate(() => window.__lc.ui.fly.testKey('Space', false));
    for (let i = 0; i < 40; i++) {
      const pitch = await page.evaluate(() => window.__lc.ui.fly.debug().pitch);
      if (pitch >= -12) break;
      await page.evaluate((dy) => window.__lc.ui.fly.testLook(0, dy), -Math.max(2, Math.min(40, (-10 - pitch) * 4)));
      await page.waitForTimeout(80);
    }
    await page.evaluate(() => {
      const f = window.__lc.ui.fly;
      f.testKey('KeyW', true);
      const raf = window.requestAnimationFrame;
      window.__turning = 0;
      const turn = () => {
        if (window.__turning < 0) return;
        f.testLook(6, 0);
        f.testKey('Space', (window.__turning++ >> 5) % 2 === 0);
        raf(turn);
      };
      raf(turn);
    });
    await page.waitForTimeout(10000);
    await page.evaluate(() => {
      window.__turning = -1;
      window.__lc.ui.fly.testKey('KeyW', false);
      window.__lc.ui.fly.testKey('Space', false);
    });
    await page.waitForTimeout(1000);
  },
  async builder(page) {
    // Out a notch at a time (wheel, 240 px a notch, at the middle) until the widest the 3D view goes before the map.
    for (let i = 0; i < 40; i++) {
      const s = await page.evaluate(() => {
        const v = window.__lc.view;
        return { zoom: v.getCamera().zoom, map: v.nav?.map?.().on ?? false, aspect: v.canvas.clientWidth / v.canvas.clientHeight };
      });
      // flatStart (src/render/sea/plan.ts): below it the map is one more notch away.
      const flatStart = (24 * Math.max(1, s.aspect)) / 72;
      if (s.map || s.zoom < flatStart) break;
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(1500);
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      await page.keyboard.down(key);
      await page.waitForTimeout(2500);
      await page.keyboard.up(key);
    }
    await page.waitForTimeout(1000);
  },
  async map(page) {
    await page.keyboard.press('m');
    await page.waitForTimeout(1500);
    for (let i = 0; i < 10; i++) {
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(800);
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      await page.keyboard.down(key);
      await page.waitForTimeout(1500);
      await page.keyboard.up(key);
    }
    for (const dir of [-1, 1])
      for (let i = 0; i < 6; i++) {
        await page.mouse.wheel(0, 240 * dir);
        await page.waitForTimeout(150);
      }
    await page.waitForTimeout(1000);
  },
  async zoom(page) {
    for (const dir of [1, -1]) {
      for (let i = 0; i < 28; i++) {
        await page.mouse.wheel(0, 240 * dir);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(dir > 0 ? 1500 : 3000);
    }
  },
};

/** (Platform 33) The suite's scenes: the address, what is done in the window (each about `seconds` long). */
const helm = (page) =>
  page.evaluate(() => {
    const lc = window.__lc;
    lc.sea?.takeHelm();
  });
/** The mouse swept left and right over the middle of the screen at `v` CSS pixels a second, for `ms`; a click every `click` ms. */
async function sweep(page, ms, v, click = 0) {
  const x0 = (W - 1200) / 2, y = H / 2, t0 = Date.now();
  let shot = 0;
  while (Date.now() - t0 < ms) {
    const d = (((Date.now() - t0) / 1000) * v) % 2400;
    await page.mouse.move(x0 + (d < 1200 ? d : 2400 - d), y + Math.sin((Date.now() - t0) / 900) * 60);
    if (click && Date.now() - t0 > shot * click) {
      shot++;
      await page.mouse.down();
      await page.mouse.up();
    }
    await new Promise((r) => setTimeout(r, 6));
  }
}
const SUITE = {
  still: { q: 'ready=harbour-full', run: (page, ms) => page.waitForTimeout(ms) },
  pan: {
    q: 'ready=harbour-full',
    async run(page, ms) {
      // Across and back at 700 px a second (half the window), then the wheel from close in to the widest and back.
      await page.evaluate((ms) => {
        const view = window.__lc.view, t0 = performance.now();
        let last = t0;
        const push = (t) => {
          const dt = Math.min(0.1, (t - last) / 1000), at = t - t0;
          last = t;
          if (at > ms / 2) return;
          const dir = at < ms / 4 ? -1 : 1;
          view.pan(dir * 700 * dt, dir * 250 * dt);
          window.requestAnimationFrame(push);
        };
        window.requestAnimationFrame(push);
      }, ms);
      await page.waitForTimeout(ms / 2 + 100);
      await page.mouse.move(W / 2, H / 2);
      const t0 = Date.now();
      let i = 0;
      while (Date.now() - t0 < ms / 2) {
        await page.mouse.wheel(0, i < 8 ? -240 : i < 22 ? 240 : -240);
        i++;
        await page.waitForTimeout(ms / 2 / 30);
      }
    },
  },
  build: {
    q: 'ready=harbour-full',
    async run(page, ms) {
      let built = 0;
      for (let n = 0; n < 20; n++) {
        const ok = await page.evaluate((n) => {
          const lc = window.__lc;
          const home = lc.nations?.home;
          if (!home) return false;
          const t = lc.terrain(), size = Math.round(Math.sqrt(t.height.length));
          const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x & 0xc0) << 12) | ((z & 0xc0) << 14) | ((x & 0x100) << 14) | ((z & 0x100) << 15) | ((x & 0x200) << 15) | ((z & 0x200) << 16);
          let k = 0;
          for (let r = 2; r < 20; r++)
            for (let dz = -r; dz <= r; dz++)
              for (let dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                const x = Math.round(home.x) + dx, z = Math.round(home.z) + dz, h = t.height[x + z * size];
                if (!h || lc.world().blocks.has(key(x, h, z))) continue;
                if (k++ < n) continue;
                if (lc.edit({ type: 'placeBlock', cell: key(x, h, z), kind: 'house', color: 'auto', from: null })) return true;
              }
          return false;
        }, n);
        if (ok) built++;
        await page.waitForTimeout(ms / 20);
      }
      return `${built} houses built`;
    },
  },
  sail: {
    q: 'ready=open-sea',
    async run(page, ms) {
      // At her own full speed for a third of the window, then glided on at 8 columns a second (districts coming near).
      await page.evaluate((ms) => {
        const lc = window.__lc;
        lc.sea?.takeHelm();
        const v = lc.sea.voyage, b = v.boat, a = (b.heading * Math.PI) / 180;
        const x = b.x - Math.sin(a) * 400, z = b.z - Math.cos(a) * 400;
        lc.sea?.sail({ id: 'suite', kind: 'shoal', x, z });
        const t0 = performance.now();
        let last = t0;
        const push = (t) => {
          const dt = Math.min(0.1, (t - last) / 1000);
          last = t;
          if (t - t0 > ms / 3) {
            const tx = x - b.x, tz = z - b.z, tl = Math.hypot(tx, tz) || 1;
            const open = (dx, dz) => [1, 2, 3, 4].every((k) => !v.solid?.(b.x + dx * k, b.z + dz * k));
            for (const deg of [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 130, -130]) {
              const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
              const dx = (tx / tl) * c - (tz / tl) * s, dz = (tx / tl) * s + (tz / tl) * c;
              if (!open(dx, dz)) continue;
              b.x += dx * 8 * dt;
              b.z += dz * 8 * dt;
              b.heading = (((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
              break;
            }
          }
          window.requestAnimationFrame(push);
        };
        window.requestAnimationFrame(push);
      }, ms);
      await page.waitForTimeout(ms);
    },
  },
  turn: { q: 'ready=open-sea', before: helm, run: (page, ms) => sweep(page, ms, 700) },
  fight: { q: 'ready=grey-patrol', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  kraken: { q: 'ready=kraken', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  serpent: { q: 'ready=serpent', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  harpooners: { q: 'ready=harpooner-pack', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  iron: { q: 'ready=iron-city', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  storm: { q: 'ready=storm', before: helm, run: (page, ms) => sweep(page, ms, 250) },
  isles: { q: 'ready=floating-isles-won', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  colossus: { q: 'ready=colossus-ankles', before: helm, run: (page, ms) => sweep(page, ms, 250, 1500) },
  cathedral: { q: 'ready=cathedral', before: helm, run: (page, ms) => sweep(page, ms, 250) },
  // (Into the drowned nave under her own sail, W held.)
  nave: {
    q: 'ready=cathedral-fight',
    before: helm,
    async run(page, ms) {
      await page.keyboard.down('w');
      await sweep(page, ms, 120);
      await page.keyboard.up('w');
    },
  },
  lights: { q: 'ready=light-map', run: (page, ms) => page.waitForTimeout(ms) },
  raid: { q: 'ready=raid-red', run: (page, ms) => page.waitForTimeout(ms) },
  works: { q: 'ready=block-works', run: (page, ms) => page.waitForTimeout(ms) },
  survey: {
    q: 'survey=1',
    async run(page, ms) {
      await page.evaluate(() => {
        const f = window.__lc.ui.fly;
        f.testKey('KeyW', true);
        window.__turning = 0;
        const turn = () => {
          if (window.__turning < 0) return;
          f.testLook(3, 0);
          f.testKey('Space', (window.__turning++ >> 5) % 2 === 0);
          window.requestAnimationFrame(turn);
        };
        window.requestAnimationFrame(turn);
      });
      await page.waitForTimeout(ms);
      await page.evaluate(() => {
        window.__turning = -1;
        window.__lc.ui.fly.testKey('KeyW', false);
        window.__lc.ui.fly.testKey('Space', false);
      });
    },
  },
  map: {
    q: 'ready=harbour-full',
    async run(page, ms) {
      await page.mouse.move(W / 2, H / 2);
      await page.keyboard.press('m');
      await page.waitForTimeout(ms * 0.3);
      for (const dir of [1, -1])
        for (let i = 0; i < 8; i++) {
          await page.mouse.wheel(0, 240 * dir);
          await page.waitForTimeout(ms * 0.02);
        }
      await page.waitForTimeout(ms * 0.15);
      await page.keyboard.press('m');
      await page.waitForTimeout(ms * 0.2);
    },
  },
};

/** (Platform 33) One scene of the suite, on a fresh page: its frames, their JS by part and system, the card by pass. */
async function runSuite(browser, name, dpr) {
  const scene = SUITE[name];
  if (!scene) throw new Error(`no scene ${name} (${Object.keys(SUITE).join(', ')})`);
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  await ctx.addInitScript(install, false);
  await ctx.addInitScript(() => {
    const f = window.__fs;
    window.__lcCensus = {
      part: (k, ms) => f.cur && (((f.cur.parts ??= {})[k] = (f.cur.parts[k] ?? 0) + ms)),
      sys: (k, ms) => f.cur && (((f.cur.sys ??= {})[k] = (f.cur.sys[k] ?? 0) + ms)),
    };
    // The heap at each frame's end: what each frame added (a frame with a collection in it counts nothing).
    f.heap = () => window.performance.memory?.usedJSHeapSize ?? 0;
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  // (A shader that does not compile says so here and nowhere else: its part of the picture is only gone.)
  page.on('console', (m) => m.type() === 'error' && /shader|webgl/i.test(m.text()) && errors.push(m.text().slice(0, 200)));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&opening=0&quality=${flags.quality ?? 0}&${scene.q}${flags.query ? `&${flags.query}` : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__fs.done > 0 && window.__lc?.view, null, { timeout: 60000, polling: 100 });
  if (name === 'survey') await page.waitForFunction(() => window.__lc.ui?.fly?.debug().phase === 'flying', null, { timeout: 30000, polling: 100 });
  if (scene.before) await scene.before(page);
  await page.waitForTimeout(settle * 1000);
  const cdp = await ctx.newCDPSession(page);
  if (flags.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) });
  if (flags.shots) {
    fs.mkdirSync(path.resolve(String(flags.shots)), { recursive: true });
    await page.screenshot({ path: path.join(path.resolve(String(flags.shots)), `${flags.label ?? 'now'}-${name}.png`) });
    await page.waitForTimeout(300);
  }
  if (flags.profile) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
    await cdp.send('Profiler.start');
  }
  if (flags.alloc) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const ms = Number(flags.seconds ?? 8) * 1000;
  await page.evaluate((gpu) => {
    const f = window.__fs;
    f.close();
    f.frames.length = 0;
    f.long.length = 0;
    f.on = true;
    if (gpu) window.__lc.view.profileGpu?.(true);
  }, flags.gpu !== '0');
  // (The frames' JS in the thread's own time: what it ran, not what it waited while other programs had the processor.)
  const trace = await startTrace(cdp);
  const note = await scene.run(page, ms);
  const own = (await trace.stop()).raf.map((g) => g.cpu);
  const got = await page.evaluate(() => {
    const f = window.__fs;
    f.on = false;
    f.close();
    return { frames: f.frames.slice(1), long: f.long, gpu: window.__lc.view.profileGpu?.(false) ?? null, quality: window.__lc.quality?.()?.level ?? null };
  });
  if (flags.profile) {
    const { profile } = await cdp.send('Profiler.stop');
    fs.mkdirSync(path.resolve(String(flags.profile)), { recursive: true });
    fs.writeFileSync(path.join(path.resolve(String(flags.profile)), `${flags.label ?? 'now'}-${name}.cpuprofile`), JSON.stringify(profile));
  }
  if (flags.alloc) {
    const a = allocTop((await cdp.send('HeapProfiler.stopSampling')).profile, got.frames.length);
    const line = (list) => list.slice(0, Number(flags.alloc) || 30).map(([k, kb]) => `${(kb / Math.max(1, got.frames.length)).toFixed(0)} ${k}`).join(', ');
    console.log(`[${flags.label ?? 'now'}] ${name} garbage and all, ${a.kbPerFrame} KB a frame\n    by itself: ${line(a.self)}\n    with callees: ${line(a.incl)}`);
  }
  await ctx.close();
  const fr = got.frames, gaps = fr.map((f) => f.gap), js = fr.map((f) => f.js), n = Math.max(1, fr.length);
  const by = (key) => {
    const m = new Map();
    for (const f of fr) for (const [k, v] of Object.entries(f[key] ?? {})) {
      const e = m.get(k) ?? { sum: 0, max: 0 };
      e.sum += v;
      e.max = Math.max(e.max, v);
      m.set(k, e);
    }
    return [...m].map(([k, e]) => [k, e.sum / n, e.max]).sort((a, b) => b[1] - a[1]);
  };
  // (Each query's time counts from the frame's first work on this card, so a pass is what it adds to those before it.)
  const gpu = (got.gpu ?? []).map((g) => {
    let was = 0;
    const o = {};
    for (const [k, v] of Object.entries(g)) {
      if (k === 'end') continue;
      o[k] = Math.max(0, v - was);
      was = Math.max(was, v);
    }
    return o;
  });
  const total = gpu.map((g) => Object.values(g).reduce((a, b) => a + b, 0));
  const passes = [...new Set(gpu.flatMap((g) => Object.keys(g)))].map((k) => [k, gpu.reduce((a, g) => a + (g[k] ?? 0), 0) / Math.max(1, gpu.length), gpu.filter((g) => k in g).length]).filter((p) => p[1] > 0.005).sort((a, b) => b[1] - a[1]);
  const grown = fr.map((f) => f.grew ?? 0).filter((x) => x > 0);
  const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-'), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '-');
  const r = {
    scene: name, dpr, cpu: Number(flags.cpu ?? 1), quality: got.quality, frames: fr.length,
    frame: { p50: pct(gaps, 0.5), p95: pct(gaps, 0.95), p99: pct(gaps, 0.99), max: Math.max(0, ...gaps), late: gaps.filter((x) => x > 20).length, over25: gaps.filter((x) => x > OVER).length },
    js: { p50: pct(js, 0.5), p95: pct(js, 0.95), p99: pct(js, 0.99), max: Math.max(0, ...js) },
    own: { p50: pct(own, 0.5), p95: pct(own, 0.95), p99: pct(own, 0.99), max: Math.max(0, ...own), over12: own.filter((x) => x > 12).length },
    gpu: { p50: pct(total, 0.5), p95: pct(total, 0.95), max: Math.max(0, ...total), n: total.length, passes },
    draws: pct(fr.map((f) => f.draws), 0.5), trisK: Math.round((pct(fr.map((f) => f.tris), 0.5) ?? 0) / 1000),
    upKB: fr.reduce((a, f) => a + f.upBytes + f.texBytes, 0) / n / 1024,
    allocKB: grown.length ? grown.reduce((a, b) => a + b, 0) / grown.length / 1024 : null,
    parts: by('parts'), sys: by('sys'), long: got.long.map((l) => Math.round(l[1])), errors, note,
  };
  console.log(
    `[${flags.label ?? 'now'}] ${name.padEnd(7)}${dpr !== 1 ? ` ×${dpr}` : ''}${flags.cpu ? ` cpu/${flags.cpu}` : ''} ${String(fr.length).padStart(4)} fr | frame ${f1(r.frame.p50)} p95 ${f1(r.frame.p95)} p99 ${f1(r.frame.p99)} max ${f1(r.frame.max)} late ${r.frame.late} >25 ${r.frame.over25}` +
      ` | js ${f1(r.js.p50)} p95 ${f1(r.js.p95)} p99 ${f1(r.js.p99)} max ${f1(r.js.max)} | own ${f1(r.own.p50)} p95 ${f1(r.own.p95)} p99 ${f1(r.own.p99)} max ${f1(r.own.max)} >12 ${r.own.over12} | card ${f1(r.gpu.p50)} p95 ${f1(r.gpu.p95)} (${passes.map(([k, v]) => `${k} ${f1(v)}`).join(', ')})` +
      ` | ${r.draws} draws ${r.trisK}k tris | up ${r.upKB.toFixed(0)} KB, garbage ${r.allocKB === null ? '-' : r.allocKB.toFixed(0)} KB${note ? ` | ${note}` : ''}${errors.length ? ` | ERRORS ${errors.length}: ${errors[0]}` : ''}`,
  );
  if (flags.more) {
    console.log(`    parts: ${r.parts.filter((p) => p[1] > 0.02 || p[2] > 3).map(([k, v, m]) => `${k} ${f2(v)}/${f1(m)}`).join(', ')}`);
    console.log(`    systems: ${r.sys.filter((p) => p[1] > 0.02 || p[2] > 2).slice(0, 24).map(([k, v, m]) => `${k} ${f2(v)}/${f1(m)}`).join(', ')}`);
    console.log(`    long tasks: ${r.long.join(', ') || 'none'}`);
  }
  return { ...r, raw: { gaps: gaps.map((x) => +x.toFixed(1)), js: js.map((x) => +x.toFixed(2)) } };
}

const results = [];
const browser = await launchBrowser(suite ? ['--enable-precise-memory-info'] : []);
if (suite) {
  try {
    for (const dpr of dprs) for (const name of String(flags.scenes ?? Object.keys(SUITE).join(',')).split(',')) results.push(await runSuite(browser, name, dpr));
  } finally {
    await browser.close();
    server.kill();
  }
  if (flags.out) {
    fs.mkdirSync(path.dirname(path.resolve(String(flags.out))), { recursive: true });
    fs.writeFileSync(path.resolve(String(flags.out)), JSON.stringify(results));
  }
  process.exit(0);
}
try {
  for (const dpr of dprs) {
    for (const name of scenarios) {
      const drive = DRIVE[name];
      console.error(`[frame-stutter] ${name} ×${dpr}: loading`);
      if (!drive) throw new Error(`no scenario ${name}`);
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
      await ctx.addInitScript(install, noDraw);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
      // Quality: the roughest level by default (software rendering at the sharpest is seconds a frame); --quality n.
      const level = flags.quality !== undefined ? String(flags.quality) : dpr < 1.5 ? '5' : '4';
      const q = `empire=new&seed=7&opening=0&quality=${level}${name === 'fly' ? '&survey=1' : ''}`;
      await page.goto(`http://127.0.0.1:${port}/?${q}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__fs.done > 0 && window.__lc?.view, null, { timeout: 180000, polling: 200 });
      await page.waitForTimeout(settle * 1000);
      if (name === 'fly') await page.waitForFunction(() => window.__lc.ui?.fly?.debug().phase === 'flying', null, { timeout: 30000, polling: 200 });
      await page.mouse.move(W / 2, H / 2);
      console.error(`[frame-stutter] ${name} ×${dpr}: measuring`);
      const cdp = await ctx.newCDPSession(page);
      if (flags.profile) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
        await cdp.send('Profiler.start');
      }
      if (flags.alloc) {
        await cdp.send('HeapProfiler.enable');
        await cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      }
      const trace = await startTrace(cdp, Boolean(flags.gc));
      await page.evaluate(() => {
        const f = window.__fs;
        f.syncAt = performance.now();
        console.timeStamp('fs-sync');
        f.close();
        f.frames.length = 0;
        f.long.length = 0;
        f.samples.length = 0;
        f.texBy = {};
        f.on = true;
        f.t0 = performance.now();
        f.sample();
      });
      await drive(page);
      const got = await page.evaluate(() => {
        const f = window.__fs;
        f.sample();
        f.on = false;
        f.close();
        return { t0: f.t0, syncAt: f.syncAt, frames: f.frames, long: f.long, samples: f.samples, texBy: f.texBy, quality: window.__lc.view.quality?.()?.level ?? null };
      });
      const tr = await trace.stop();
      const profile = flags.profile ? (await cdp.send('Profiler.stop')).profile : null;
      const alloc = flags.alloc ? (await cdp.send('HeapProfiler.stopSampling')).profile : null;
      await ctx.close();
      const r = summarise(name, dpr, got, tr, profile);
      if (alloc) r.alloc = allocTop(alloc, got.frames.filter((f) => f.gap > 0).length);
      // --alloc-raw: the whole sampled allocation tree beside --out, for a look below a function.
      if (alloc && flags['alloc-raw'] && flags.out) fs.writeFileSync(path.resolve(String(flags.out)).replace(/\.json$/, `.alloc-${name}-${dpr}.json`), JSON.stringify(alloc));
      if (r.gc) console.log(`[frame-stutter] ${name} ×${dpr} ${r.gc.line}`);
      if (r.alloc) console.log(`[frame-stutter] ${name} ×${dpr} alloc ${r.alloc.totalMB} MB, ${r.alloc.kbPerFrame} KB a frame; top: ${r.alloc.self.slice(0, 8).map(([k, kb]) => `${k} ${kb}`).join(', ')}`);
      r.errors = errors.slice(0, 3);
      results.push(r);
      console.log(JSON.stringify(r.summary));
    }
  }
} finally {
  await browser.close();
  server.kill();
}
const out = { at: new Date().toISOString(), dist, viewport: [W, H], settle, noDraw, results };
if (flags.out) {
  fs.mkdirSync(path.dirname(path.resolve(String(flags.out))), { recursive: true });
  fs.writeFileSync(path.resolve(String(flags.out)), JSON.stringify(out, null, 1));
}

function summarise(name, dpr, got, tr, profile) {
  const fr = got.frames.filter((f) => f.gap > 0);
  const gaps = fr.map((f) => f.gap), js = fr.map((f) => f.js);
  const sum = (k) => fr.reduce((a, f) => a + f[k], 0);
  const s0 = got.samples[0], s1 = got.samples[got.samples.length - 1];
  const d = (k) => (s0 && s1 ? s1[k] - s0[k] : null);
  // Stream activity per sample interval, to line up with the worst frames.
  const near = (t) => {
    for (let i = 1; i < got.samples.length; i++) if (got.samples[i].t >= t) return { in: got.samples[i].in - got.samples[i - 1].in, back: got.samples[i].back - got.samples[i - 1].back, snap: got.samples[i].snap - got.samples[i - 1].snap, far: got.samples[i].far - got.samples[i - 1].far, zoom: r1(got.samples[i].zoom * 1000) / 1000, map: got.samples[i].map };
    return null;
  };
  const row = (f) => ({
    at: r1((f.t - got.t0) / 1000),
    gap: r1(f.gap),
    js: r1(f.js),
    draws: f.draws,
    tris: f.tris,
    up: f.up,
    upKB: Math.round(f.upBytes / 1024),
    tex: f.tex,
    texKB: Math.round(f.texBytes / 1024),
    read: f.read,
    stream: near(f.t),
  });
  const worst = [...fr].sort((a, b) => b.gap - a.gap).slice(0, worstN).map(row);
  // The frames that sent the most to the card (buffers and textures).
  const heaviest = [...fr].sort((a, b) => b.upBytes + b.texBytes - (a.upBytes + a.texBytes)).slice(0, worstN).map(row);
  // The animation frames' own CPU time (trace), a frame per task (startTrace).
  const cpuFrames = tr.raf;
  const jsCpu = cpuFrames.map((f) => f.cpu);
  const summary = {
    scenario: name,
    dpr,
    frames: fr.length,
    seconds: r1(sum('gap') / 1000),
    frame: { p50: r1(pct(gaps, 0.5)), p95: r1(pct(gaps, 0.95)), max: r1(Math.max(0, ...gaps)) },
    over25: gaps.filter((x) => x > OVER).length,
    over33: gaps.filter((x) => x > 33.4).length,
    over50: gaps.filter((x) => x > 50).length,
    // js: the animation frames' JS as the main thread's own CPU time (trace); jsWall: wall time inside the callbacks
    // (includes waits on the GPU process, large under software rendering).
    js: { p50: r1(pct(jsCpu, 0.5)), p95: r1(pct(jsCpu, 0.95)), max: r1(Math.max(0, ...jsCpu)), over6: jsCpu.filter((x) => x > 6).length, frames: jsCpu.length },
    jsWall: { p50: r1(pct(js, 0.5)), p95: r1(pct(js, 0.95)), max: r1(Math.max(0, ...js)) },
    longTasks: { n: got.long.length, totalMs: Math.round(got.long.reduce((a, l) => a + l[1], 0)), max: r1(Math.max(0, ...got.long.map((l) => l[1]))) },
    perFrame: {
      draws: { p50: pct(fr.map((f) => f.draws), 0.5), max: Math.max(0, ...fr.map((f) => f.draws)) },
      trisK: { p50: Math.round(pct(fr.map((f) => f.tris), 0.5) / 1000), max: Math.round(Math.max(0, ...fr.map((f) => f.tris)) / 1000) },
      uploads: { p50: pct(fr.map((f) => f.up), 0.5), p95: pct(fr.map((f) => f.up), 0.95), max: Math.max(0, ...fr.map((f) => f.up)) },
      uploadKB: { p50: Math.round(pct(fr.map((f) => f.upBytes), 0.5) / 1024), p95: Math.round(pct(fr.map((f) => f.upBytes), 0.95) / 1024), max: Math.round(Math.max(0, ...fr.map((f) => f.upBytes)) / 1024), total: Math.round(sum('upBytes') / 1024) },
      tex: { total: sum('tex'), totalKB: Math.round(sum('texBytes') / 1024), max: Math.max(0, ...fr.map((f) => f.tex)) },
      readPixels: sum('read'),
      syncCalls: sum('sync'),
    },
    stream: { in: d('in'), back: d('back'), snap: d('snap'), jumps: d('jumps'), farVertsK: s1 ? Math.round(s1.far / 1000) : null, farPools: s1?.farN ?? null, chunkVertsK: s1 ? Math.round(s1.chunk / 1000) : null, chunkPools: s1?.chunkN ?? null, coarseVertsK: s1 ? Math.round((s1.coarse ?? 0) / 1000) : null, blockVertsK: s1 ? Math.round((s1.block ?? 0) / 1000) : null, vectorVertsK: s1 ? Math.round((s1.vector ?? 0) / 1000) : null, drawnBy: s1?.drawnBy ?? null, vectorBuilt: d('vectorBuilt'), traced: d('traced'), retried: d('retried'), tilesDrawn: s1?.tilesDrawn ?? null, swaps: d('swaps'), cuts: d('cuts'), holes: d('holes'), tilesBuilt: d('built'), selectMsMax: r1(Math.max(0, ...got.samples.map((x) => x.selectMs ?? 0))), selectMsP50: r1(pct(got.samples.map((x) => x.selectMs ?? 0), 0.5)), buildMsMax: r1(Math.max(0, ...got.samples.map((x) => x.buildMs ?? 0))), workers: { n: s1?.workers ?? 0, jobs: d('jobs'), dropped: d('dropped'), outMax: Math.max(0, ...got.samples.map((x) => x.out ?? 0)), waitingMax: Math.max(0, ...got.samples.map((x) => x.waiting ?? 0)), uploadMsMax: r1(Math.max(0, ...got.samples.map((x) => x.uploadMs ?? 0))), uploadKBMax: Math.max(0, ...got.samples.map((x) => x.uploadKB ?? 0)), fitMsMax: r1(Math.max(0, ...got.samples.map((x) => x.fitMs ?? 0))), postMsMax: r1(Math.max(0, ...got.samples.map((x) => x.postMs ?? 0))), uploadMsP50: r1(pct(got.samples.map((x) => x.uploadMs ?? 0), 0.5)), postMsP50: r1(pct(got.samples.map((x) => x.postMs ?? 0), 0.5)), syncMsMax: r1(Math.max(0, ...got.samples.map((x) => x.syncMs ?? 0))), workerMs: Math.round(got.samples.reduce((a, x) => a + (x.workerMs ?? 0), 0)), parkedMax: Math.max(0, ...got.samples.map((x) => x.parked ?? 0)), syncBuilt: d('syncBuilt') }, zoomEnd: s1 ? r1(s1.zoom * 1000) / 1000 : null, map: s1?.map ?? null, eyeY: s1?.eyeY ? r1(s1.eyeY) : null, statsCostMs: r1(Math.max(0, ...got.samples.map((x) => x.cost))) },
    threadsMsPerS: tr.threadsMsPerS,
    quality: got.quality,
  };
  const texBy = Object.fromEntries(Object.entries(got.texBy).sort((a, b) => b[1].kb - a[1].kb).slice(0, 8).map(([k, v]) => [k, { n: v.n, kb: Math.round(v.kb) }]));
  const r = { summary, worst, heaviest, texBy, samples: got.samples.map((x) => ({ ...x, t: r1((x.t - got.t0) / 1000), cost: r1(x.cost) })) };
  if (profile) r.profile = profileFrames(profile);
  if (tr.gcPauses) {
    const ps = tr.gcPauses;
    // Trace clock (ms) of a page time: the sync stamp's offset.
    const off = tr.syncTs !== null && got.syncAt !== undefined ? tr.syncTs - got.syncAt : null;
    const inside = (a, b) => ps.reduce((acc, p) => acc + Math.max(0, Math.min(b, p.at + p.ms) - Math.max(a, p.at)), 0);
    const total = ps.reduce((a, p) => a + p.ms, 0);
    // Pause time inside the animation frames' tasks, and in the worst frames by JS (trace) and by gap (page clock).
    const rafGc = cpuFrames.map((f) => inside(f.task[0], f.task[1]));
    const worstJs = cpuFrames.map((f, i) => ({ cpu: f.cpu, gc: rafGc[i] })).sort((a, b) => b.cpu - a.cpu).slice(0, worstN);
    const worstGap = off === null ? null : [...fr].sort((a, b) => b.gap - a.gap).slice(0, worstN).map((f) => ({ gap: r1(f.gap), gc: r1(inside(f.t - f.gap + off, f.t + off)) }));
    r.gc = {
      line: gcSummary(ps),
      n: ps.length,
      totalMs: r1(total),
      max: r1(Math.max(0, ...ps.map((p) => p.ms))),
      over10: ps.filter((p) => p.ms > 10).length,
      inRafMs: r1(rafGc.reduce((a, b) => a + b, 0)),
      rafWithGc: rafGc.filter((x) => x > 0).length,
      rafGcMax: r1(Math.max(0, ...rafGc)),
      worstJs: worstJs.map((w) => ({ cpu: r1(w.cpu), gc: r1(w.gc) })),
      worstGap,
      pauses: ps.map((p) => ({ name: p.name, at: r1(p.at - (tr.syncTs ?? ps[0]?.at ?? 0)), ms: r1(p.ms) })),
    };
    summary.gc = { n: r.gc.n, totalMs: r.gc.totalMs, max: r.gc.max, over10: r.gc.over10, inRafMs: r.gc.inRafMs, rafGcMax: r.gc.rafGcMax, worstGapGc: worstGap?.map((w) => w.gc) ?? null };
  }
  return r;
}

/** A sampled allocation profile: bytes allocated by function (self, and with callees), top 60, and the total. */
function allocTop(profile, frames) {
  const self = new Map(), incl = new Map();
  let total = 0;
  const nm = (c) => `${c.functionName || '(anon)'}${c.url ? `@${path.basename(c.url).replace(/-[\w-]{8}\.js$/, '')}:${c.lineNumber + 1}` : ''}`;
  const walk = (n, stack) => {
    const k = nm(n.callFrame);
    const size = n.selfSize ?? 0;
    total += size;
    self.set(k, (self.get(k) ?? 0) + size);
    const here = stack.includes(k) ? stack : [...stack, k];
    for (const s of here) incl.set(s, (incl.get(s) ?? 0) + size);
    for (const c of n.children ?? []) walk(c, here);
  };
  walk(profile.head, []);
  const top = (m) => [...m].filter(([k]) => !/^\((root|anon)\)$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, b]) => [k, Math.round(b / 1024)]);
  return { totalMB: r1(total / 1048576), kbPerFrame: Math.round(total / 1024 / Math.max(1, frames)), self: top(self), incl: top(incl) };
}

/**
 * The CPU profile's animation frames (runs of samples with the game's `frame` on the stack, as tools/map-speed.mjs):
 * each one's JS; the time by function over all frames, over the frames whose JS was over 6 ms, and over the spikes
 * (JS over three times the median frame's).
 */
function profileFrames(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const nm = (id) => {
    const c = byId.get(id).callFrame;
    return `${c.functionName || '(anon)'}${c.url ? `@${path.basename(c.url).replace(/-[\w-]{8}\.js$/, '')}:${c.lineNumber + 1}` : ''}`;
  };
  const frames = [];
  let cur = null;
  for (let i = 0; i < profile.samples.length; i++) {
    const id = profile.samples[i];
    const us = profile.timeDeltas[i + 1] ?? 0;
    const name = byId.get(id).callFrame.functionName;
    if (name === '(idle)' || name === '(program)') {
      if (cur) frames.push(cur);
      cur = null;
      continue;
    }
    let inFrame = name === '(garbage collector)' && cur !== null;
    for (let q = id; q !== undefined && !inFrame; q = parent.get(q)) if (byId.get(q).callFrame.functionName === 'frame') inFrame = true;
    if (!inFrame) continue;
    cur ??= { us: 0, by: new Map() };
    cur.us += us;
    const seen = new Set();
    for (let q = id; q !== undefined; q = parent.get(q)) {
      const k = nm(q);
      if (seen.has(k) || /^\((root|anon)\)/.test(k)) continue;
      seen.add(k);
      cur.by.set(k, (cur.by.get(k) ?? 0) + us);
    }
  }
  if (cur) frames.push(cur);
  const top = (list, n = 40) => {
    const by = new Map();
    for (const f of list) for (const [k, us] of f.by) by.set(k, (by.get(k) ?? 0) + us);
    return [...by].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => [k, r1(us / 1000 / Math.max(1, list.length))]);
  };
  // Over 6 ms (the goal), and the spikes: frames whose JS is over three times the median frame's.
  const heavy = frames.filter((f) => f.us > 6000);
  const med = [...frames].map((f) => f.us).sort((a, b) => a - b)[frames.length >> 1] ?? 0;
  const spikes = frames.filter((f) => f.us > 3 * med);
  return { frames: frames.length, heavy: heavy.length, medianMs: r1(med / 1000), spikes: spikes.length, all: top(frames, 200), heavyTop: top(heavy, 25), spikeTop: top(spikes, 60) };
}
