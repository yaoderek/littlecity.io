#!/usr/bin/env node
/* global setTimeout, clearTimeout, PerformanceObserver, performance, requestAnimationFrame, MutationObserver, HTMLCanvasElement, WebGL2RenderingContext, CanvasRenderingContext2D */
// Empire's speed in the BUILT game (Platform 14): how long until the first playable frame, and how steady the
// frames are after, at home, at the helm in open sea and at a wonder. Through tools/turn.sh gpu only, after a
// `npx vite build` into the folder named:
//
//   tools/turn.sh gpu node tools/empire-speed.mjs [--dist dist] [--port 5391] [--scenes home,open-sea,colossus]
//        [--seconds 10] [--shots dir] [--label now] [--profile] [--profile-after s] [--quality auto|0]
//        [--width 1440 --height 900] [--sail x,z [--fast v] [--settle s] [--profile-sail]] [--watch fn,fn]
//        [--throttle rate,s] [--pan v[,zoom]] [--save-profile dir] [--memory] [--map s] [--warm] [--alloc]
//        [--dpr 2]   (Platform 23: the screen's pixel ratio, 1 by default)
//        [--gc]      (Platform 25: each garbage collection pause in the window, from a trace; tools/lib/gc-trace.mjs)
//        [--turn v]  (Platform 28: the mouse swept left and right at v px/s while she sails: the helm's mouse-look)
//        [--cpu]     (Platform 28: each thread's own processor time in the window, from a trace)
//        [--gl [--gl-json dir]]  (Platform 28: each moving frame's JS, card time, draw calls, uploads, compiles, 2D paints)
//
// (Platform 17b) --memory: after the run, a collection, then the page's JS heap and its array buffers' backing
// stores (the world map's buffer is one). --map s: then M pressed and s seconds waited, and with --shots the
// map's picture as <label>-<scene>-map.png.
//
// (Platform 14d) --throttle 4,6: the processor slowed four times from the page's start until 6 s after the loader
// went (a start full of long frames, as on a shared or slower machine), to see what the governor does with it.
//
// For each scene, at 1440 × 900 and 1x (Derek's screen): the page's load, the loader gone (the first frame
// drawn), then `seconds` of frame gaps (median, 95th, worst, frames over 50 ms) with the governor running
// (?quality=auto), and the level it settled on (0 the sharpest; a level marked rough is fewer pixels than the
// screen, the blur). --profile takes a CPU profile of the start (navigation to the loader gone) and prints
// the functions the time went to (build with `--minify false` for their names).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { cpuSummary, startCpuTrace } from './lib/cpu-trace.mjs';
import { gcSummary, startGcTrace } from './lib/gc-trace.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5391);
const seconds = Number(flags.seconds ?? 10);
const label = flags.label ?? 'now';
const quality = flags.quality ?? 'auto';
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
const shots = flags.shots ? path.resolve(ROOT, flags.shots) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const SCENES = {
  home: '?empire=new&seed=7',
  'open-sea': '?empire=new&ready=open-sea&seed=7',
  // (Platform 26) A town at work: its places, people and goods carried (the frame's life at home).
  town: '?empire=new&ready=town&seed=7',
  colossus: '?empire=new&ready=colossus&seed=7',
  // (2026-12-15) The survey: no mist, flying high over the whole chart. With --fly, W held (fly mode's own keys).
  survey: '?empire=new&survey=1&seed=7',
  // (Platform 18) The Free game's opening, a fresh island (no Empire).
  free: '?seed=7',
};
const names = String(flags.scenes ?? 'home,open-sea,colossus').split(',');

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
  for (const name of names) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flags.dpr ?? 1) });
    if (flags.gl) await ctx.addInitScript(() => (window.__glOn = true));
    await ctx.addInitScript(() => {
      try {
        window.localStorage.setItem('lc:welcomed', '1');
      } catch {
        // no storage
      }
      const w = window;
      w.__speed = { done: 0, gaps: [], frames: [], longTasks: [], levelAt: [], lastLevel: -1 };
      const watch = () => {
        const el = document.querySelector('.lc-loading');
        if (!el) return false;
        const mo = new MutationObserver(() => {
          if (el.dataset.state === 'done' && !w.__speed.done) w.__speed.done = performance.now();
        });
        mo.observe(el, { attributes: true });
        return true;
      };
      if (!watch()) document.addEventListener('DOMContentLoaded', watch);
      // (Platform 28) --gl: each frame's JS in animation-frame callbacks, its GL draw calls, bytes sent to the card
      // (buffers, textures; a texture from a canvas or image counted apart: a repaint going up), shaders compiled,
      // programs linked, 2D canvas paints (drawImage, putImageData pixels), and the card's time for the frame's GL
      // work (EXT_disjoint_timer_query_webgl2, when the browser gives it). Read by `glSummary` below.
      if (w.__glOn) {
        const zero = () => ({ js: 0, draws: 0, buf: 0, tex: 0, texSrc: 0, texSrcN: 0, compiles: 0, links: 0, put: 0, img: 0, cbs: 0 });
        const g = (w.__gl = { frames: [], cur: zero(), t: -1, gl: null, ext: null, q: null, pending: [], at: 0 });
        const flush = (t) => {
          const f = g.cur;
          if (g.t >= 0) g.frames.push([g.t, f.js, f.draws, f.buf, f.tex, f.texSrc, f.texSrcN, f.compiles, f.links, f.put, f.img, -1]);
          g.cur = zero();
          g.t = t;
          const gl = g.gl, ext = g.ext;
          if (gl && ext) {
            if (g.q) {
              gl.endQuery(ext.TIME_ELAPSED_EXT);
              g.pending.push([g.q, g.frames.length - 1]);
              g.q = null;
            }
            while (g.pending.length && gl.getQueryParameter(g.pending[0][0], gl.QUERY_RESULT_AVAILABLE)) {
              const [q, i] = g.pending.shift();
              const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
              const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
              if (i >= 0 && !disjoint) g.frames[i][11] = ns / 1e6;
              gl.deleteQuery(q);
            }
            if (g.pending.length < 8) {
              g.q = gl.createQuery();
              gl.beginQuery(ext.TIME_ELAPSED_EXT, g.q);
            }
          }
        };
        const raf = w.requestAnimationFrame.bind(w);
        w.requestAnimationFrame = (cb) =>
          raf((t) => {
            if (t !== g.t) flush(t);
            const a = performance.now();
            try {
              cb(t);
            } finally {
              g.cur.js += performance.now() - a;
              g.cur.cbs++;
            }
          });
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          const c = getContext.call(this, kind, ...rest);
          if (c && kind === 'webgl2' && !g.gl) {
            g.gl = c;
            g.ext = c.getExtension('EXT_disjoint_timer_query_webgl2');
          }
          return c;
        };
        const P = WebGL2RenderingContext.prototype;
        const wrap = (o, name, count) => {
          const f = o[name];
          if (typeof f !== 'function') return;
          o[name] = function (...a) {
            count(a);
            return f.apply(this, a);
          };
        };
        const bytesOf = (v) => (v && typeof v === 'object' && 'byteLength' in v ? v.byteLength : 0);
        for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) wrap(P, n, () => g.cur.draws++);
        wrap(P, 'bufferData', (a) => (g.cur.buf += typeof a[1] === 'number' ? 0 : bytesOf(a[1])));
        wrap(P, 'bufferSubData', (a) => {
          const v = a[2];
          const per = v && v.BYTES_PER_ELEMENT ? v.BYTES_PER_ELEMENT : 1;
          g.cur.buf += a.length >= 5 && a[4] > 0 ? a[4] * per : a.length >= 4 ? bytesOf(v) - (a[3] ?? 0) * per : bytesOf(v);
        });
        const texCount = (a) => {
          const src = a[a.length - 1];
          if (src && typeof src === 'object' && !('byteLength' in src) && 'width' in src) {
            g.cur.texSrc += (src.width || 0) * (src.height || 0) * 4;
            g.cur.texSrcN++;
          } else {
            g.cur.tex += bytesOf(a.find((x) => x && typeof x === 'object' && 'byteLength' in x));
          }
        };
        for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) wrap(P, n, texCount);
        wrap(P, 'compileShader', () => g.cur.compiles++);
        wrap(P, 'linkProgram', () => g.cur.links++);
        const C = CanvasRenderingContext2D.prototype;
        wrap(C, 'putImageData', (a) => (g.cur.put += (a[0]?.width ?? 0) * (a[0]?.height ?? 0)));
        wrap(C, 'drawImage', () => g.cur.img++);
      }
      // (Platform 28) How late each mouse movement reached the page (its queueing behind long frames), for --turn.
      w.__speed.input = [];
      window.addEventListener('pointermove', (e) => w.__speed.input.push([performance.now(), performance.now() - e.timeStamp]), true);
      let last = 0;
      const tick = (t) => {
        if (w.__speed.done && last) {
          w.__speed.gaps.push(t - last);
          w.__speed.frames.push([t, t - last]);
        }
        const q = w.__lc?.quality?.();
        if (q && q.level !== w.__speed.lastLevel) {
          w.__speed.lastLevel = q.level;
          w.__speed.levelAt.push([Math.round(t), q.level]);
        }
        last = t;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) w.__speed.longTasks.push([Math.round(e.startTime), Math.round(e.duration)]);
        }).observe({ type: 'longtask', buffered: true });
      } catch {
        // no long tasks here
      }
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    // (Platform 16) Any other name is a prepared scene: `?empire=new&ready=<name>&seed=7`.
    const url = `http://127.0.0.1:${port}/${SCENES[name] ?? `?empire=new&ready=${name}&seed=7`}&quality=${quality}`;
    if (flags.warm) {
      // (Platform 17b) --warm: the page opened once before in the same browser (what it keeps, such as the near sea,
      // kept), then measured on the second opening, as a returning player's.
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__speed.done > 0, null, { timeout: 90000, polling: 100 });
      await page.waitForTimeout(2000);
    }
    let cdp = null;
    if (flags.profile) {
      cdp = await ctx.newCDPSession(page);
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
      await cdp.send('Profiler.start');
    }
    const throttle = flags.throttle ? String(flags.throttle).split(',').map(Number) : null;
    const slow = throttle ? await ctx.newCDPSession(page) : null;
    if (slow) await slow.send('Emulation.setCPUThrottlingRate', { rate: throttle[0] });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__speed.done > 0, null, { timeout: 90000, polling: 100 });
    if (slow) {
      await page.waitForTimeout((throttle[1] ?? 0) * 1000);
      await slow.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    }
    if (cdp) {
      const { profile } = await cdp.send('Profiler.stop');
      // (Platform 17) --save-profile dir: the start's profile kept as <label>-<scene>.cpuprofile (tools/profile-tree.mjs reads it).
      if (flags['save-profile']) {
        const dir = path.resolve(ROOT, String(flags['save-profile']));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${label}-${name}.cpuprofile`), JSON.stringify(profile));
      }
      summarize(profile);
    }
    const start = await page.evaluate(() => ({ done: window.__speed.done, nav: performance.getEntriesByType('navigation')[0]?.loadEventEnd ?? 0 }));
    if (flags['profile-after']) {
      // The first seconds after the loader went (the stream and the dressing coming in): where the long frames go.
      // (Fighting 57) --profile-from n: from n seconds on instead, the world all there: what a long fight costs.
      if (flags['profile-from']) await page.waitForTimeout(Number(flags['profile-from']) * 1000);
      const after = await ctx.newCDPSession(page);
      await after.send('Profiler.enable');
      await after.send('Profiler.setSamplingInterval', { interval: 200 });
      await after.send('Profiler.start');
      await page.waitForTimeout(Number(flags['profile-after']) * 1000);
      const { profile } = await after.send('Profiler.stop');
      if (flags['save-profile']) {
        const dir = path.resolve(ROOT, String(flags['save-profile']));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${label}-${name}-after.cpuprofile`), JSON.stringify(profile));
      }
      summarize(profile);
    }
    if (flags.busy) {
      // (Fighting 57) --busy rate,from,settle: from `from` seconds on (and `settle` more, slowed, for the graphics level to find itself: --quality auto), no profiler (it doubles the work), the processor slowed `rate` times (1: not):
      // the main thread's own work in --seconds of play, and the frames that came of it.
      const [rate, from, settle] = String(flags.busy).split(',').map(Number);
      const c = await ctx.newCDPSession(page);
      await c.send('Performance.enable');
      await page.waitForTimeout((from || 0) * 1000);
      if (rate > 1) await c.send('Emulation.setCPUThrottlingRate', { rate });
      await page.waitForTimeout((settle || 1) * 1000);
      const read = async () => {
        const m = Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map((q) => [q.name, q.value]));
        return { t: m.Timestamp, task: m.TaskDuration, js: m.ScriptDuration, n: await page.evaluate(() => window.__speed.gaps.length) };
      };
      const a = await read();
      await page.waitForTimeout(seconds * 1000);
      // (and, with --save-profile, another such stretch under the profiler, to see what it goes to)
      const b = await read(), T = b.t - a.t, n = b.n - a.n;
      const gaps = await page.evaluate((k) => window.__speed.gaps.slice(k), a.n);
      if (flags['save-profile']) {
        await c.send('Profiler.enable');
        await c.send('Profiler.setSamplingInterval', { interval: 500 });
        await c.send('Profiler.start');
        await page.waitForTimeout(seconds * 1000);
        const { profile } = await c.send('Profiler.stop');
        fs.mkdirSync(path.resolve(ROOT, String(flags['save-profile'])), { recursive: true });
        fs.writeFileSync(path.join(path.resolve(ROOT, String(flags['save-profile'])), `${label}-${name}-busy.cpuprofile`), JSON.stringify(profile));
      }
      if (rate > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      console.log(`  [${label}] ${name} busy x${rate}: ${(((b.task - a.task) / T) * 1000).toFixed(0)} ms/s, ${(((b.task - a.task) / n) * 1000).toFixed(2)} ms a frame (script ${(((b.js - a.js) / n) * 1000).toFixed(2)}), ${(n / T).toFixed(1)} frames a second, p95 ${pct(gaps, 0.95).toFixed(0)}, over 50: ${gaps.filter((x) => x > 50).length}, over 100: ${gaps.filter((x) => x > 100).length}, graphics ${await page.evaluate(() => window.__lc?.graphics?.now?.() ?? '?')}`);
    }
    let sailFrom = 0;
    let sailProf = null;
    if (flags.fly) {
      // (2026-12-15) `--fly [yaw,pitch,scale]`: in the survey, flying on with W held from where it starts (the
      // frames counted from then on, as a sail's are; --profile-sail profiles them too).
      await page.waitForFunction(() => window.__lc?.ui?.fly?.phase === 'flying', null, { timeout: 60000 });
      if (flags.settle) await page.waitForTimeout(Number(flags.settle) * 1000);
      if (flags['profile-sail']) {
        sailProf = await ctx.newCDPSession(page);
        await sailProf.send('Profiler.enable');
        await sailProf.send('Profiler.setSamplingInterval', { interval: 200 });
        await sailProf.send('Profiler.start');
      }
      const [yaw, pitch, scale] = flags.fly === true || flags.fly === 'true' ? [] : String(flags.fly).split(',').map((s) => (s.trim() === '' ? NaN : Number(s)));
      sailFrom = await page.evaluate(([yaw, pitch, scale]) => {
        const fly = window.__lc.ui.fly;
        const d = fly.debug();
        if (Number.isFinite(yaw)) fly.testPlace(d.eye, yaw, Number.isFinite(pitch) ? pitch : d.pitch);
        if (Number.isFinite(scale)) for (let i = 0; i < 40; i++) fly.el.dispatchEvent(new window.WheelEvent('wheel', { deltaY: fly.debug().scale < scale ? -100 : 100, cancelable: true }));
        fly.testKey('KeyW', true);
        window.__speed.sailing = performance.now();
        window.__speed.sailOk = true;
        return window.__speed.sailing;
      }, [yaw, pitch, scale]);
    }
    if (flags.pan) {
      // (Platform 17) `--pan v[,zoom]`: the builder's camera dragged across at v CSS pixels a second (a player panning
      // the map with the mouse), from home out over the sea, at the zoom given (the view's own when not). The frames
      // counted from then on, as a sail's are (--profile-sail profiles them too).
      if (flags.settle) await page.waitForTimeout(Number(flags.settle) * 1000);
      if (flags['profile-sail']) {
        sailProf = await ctx.newCDPSession(page);
        await sailProf.send('Profiler.enable');
        await sailProf.send('Profiler.setSamplingInterval', { interval: 200 });
        await sailProf.send('Profiler.start');
      }
      const [v, zoom] = String(flags.pan).split(',').map(Number);
      sailFrom = await page.evaluate(([v, zoom]) => {
        const view = window.__lc.view;
        if (Number.isFinite(zoom)) view.setCamera({ zoom });
        let last = performance.now();
        const push = (t) => {
          const dt = Math.min(0.1, (t - last) / 1000);
          last = t;
          view.pan(-v * dt, -v * dt * 0.35);
          requestAnimationFrame(push);
        };
        requestAnimationFrame(push);
        window.__speed.sailing = performance.now();
        window.__speed.sailOk = true;
        return window.__speed.sailing;
      }, [v || 400, zoom]);
    }
    if (flags.sail) {
      if (flags.settle) await page.waitForTimeout(Number(flags.settle) * 1000);
      if (flags['profile-sail']) {
        sailProf = await ctx.newCDPSession(page);
        await sailProf.send('Profiler.enable');
        await sailProf.send('Profiler.setSamplingInterval', { interval: 200 });
        await sailProf.send('Profiler.start');
      }
      // (Platform 14b) Sailing at full speed: her course set for a far point (`--sail x,z`), the frames counted
      // from then on (the stutter of districts coming near). `--fast v` instead glides her straight there at v columns
      // a second (her top is about 2.6; the helm's course may stop short in the mist).
      // (Platform 16) `--sail ahead,d`: d columns along her bow, whatever the scene (default 400).
      const ahead = String(flags.sail).startsWith('ahead');
      const [sx, sz] = ahead ? [Number(String(flags.sail).split(',')[1] ?? 400), NaN] : String(flags.sail).split(',').map(Number);
      sailFrom = await page.evaluate(([x0, z0, fast, ahead]) => {
        const lc = window.__lc;
        lc.sea?.takeHelm();
        let x = x0, z = z0;
        if (ahead) {
          const b = lc.sea.voyage.boat;
          const a = (b.heading * Math.PI) / 180; // degrees, the bow at (−sin, −cos) (sailing.ts headingOf)
          x = b.x - Math.sin(a) * x0;
          z = b.z - Math.cos(a) * x0;
        }
        const ok = lc.sea?.sail({ id: 'speed', kind: 'shoal', x, z });
        if (fast > 0) {
          // A stress: she glides straight for (x, z) at `fast` columns a second, whatever the helm would do.
          const v = lc.sea.voyage;
          let last = performance.now();
          const push = (t) => {
            const dt = Math.min(0.1, (t - last) / 1000);
            last = t;
            const b = v.boat;
            if (Math.hypot(x - b.x, z - b.z) > 2) {
              // (Platform 16) Never through land: the straight line first, else the nearest turn off it whose next
              // few columns are open water (a hull pushed into land makes the voyage search for clear water on every
              // change of the world, a cost no player's helm meets).
              const tx = x - b.x, tz = z - b.z, tl = Math.hypot(tx, tz);
              const open = (dx, dz) => [1, 2, 3, 4].every((k) => !v.solid?.(b.x + dx * k, b.z + dz * k));
              for (const deg of [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 130, -130]) {
                const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
                const dx = (tx / tl) * c - (tz / tl) * s, dz = (tx / tl) * s + (tz / tl) * c;
                if (!open(dx, dz)) continue;
                b.x += dx * fast * dt;
                b.z += dz * fast * dt;
                b.heading = (((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
                break;
              }
            }
            requestAnimationFrame(push);
          };
          requestAnimationFrame(push);
        }
        window.__speed.sailing = performance.now();
        window.__speed.sailOk = ok;
        return window.__speed.sailing;
      }, [sx, sz, Number(flags.fast ?? 0), ahead]);
    }
    // (Platform 17b) --alloc: what the moving window allocates, by function (V8's sampling heap profiler: bytes
    // allocated and not yet collected when sampled, a fair picture of the garbage made).
    let alloc = null;
    if (flags.alloc) {
      alloc = await ctx.newCDPSession(page);
      await alloc.send('HeapProfiler.enable');
      await alloc.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    }
    // (Platform 25) --gc: every garbage collection pause on the page's main thread in the moving window (a trace).
    const gcTrace = flags.gc ? await startGcTrace(await ctx.newCDPSession(page)) : null;
    // (Platform 28) --cpu: each thread's own processor time in the window (tools/lib/cpu-trace.mjs).
    const cpuTrace = flags.cpu ? await startCpuTrace(await ctx.newCDPSession(page)) : null;
    if (flags.turn) {
      // (Platform 28) `--turn v`: while she sails, the mouse swept left and right across the screen at v CSS pixels a
      // second (no button: at the helm the view follows the mouse), 1200 pixels each way (180° at the helm's 0.15° a
      // pixel), as real input events from outside the page, each sent when the last was taken.
      const v = Number(flags.turn) > 0 ? Number(flags.turn) : 600;
      const x0 = (width - 1200) / 2, y = height / 2;
      await page.mouse.move(x0, y);
      const t0 = Date.now();
      while (Date.now() - t0 < seconds * 1000) {
        const d = (((Date.now() - t0) / 1000) * v) % 2400;
        await page.mouse.move(x0 + (d < 1200 ? d : 2400 - d), y + Math.sin((Date.now() - t0) / 900) * 60);
        await new Promise((r) => setTimeout(r, 4));
      }
    } else await page.waitForTimeout(seconds * 1000);
    if (gcTrace) console.log('  ' + gcSummary(await gcTrace.stop()));
    if (cpuTrace) console.log('  ' + cpuSummary(await cpuTrace.stop()));
    if (alloc) {
      const { profile } = await alloc.send('HeapProfiler.stopSampling');
      // (Platform 25) --save-profile dir: the allocation profile kept too (<label>-<scene>.heapprofile, tools/alloc-callers.mjs reads it).
      if (flags['save-profile']) {
        const dir = path.resolve(ROOT, String(flags['save-profile']));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${label}-${name}.heapprofile`), JSON.stringify(profile));
      }
      const by = new Map();
      let total = 0;
      const walk = (n) => {
        const k = `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '')}:${n.callFrame.lineNumber + 1}`;
        by.set(k, (by.get(k) ?? 0) + n.selfSize);
        total += n.selfSize;
        for (const c of n.children ?? []) walk(c);
      };
      walk(profile.head);
      console.log(`  allocated while moving: ${(total / 1048576).toFixed(0)} MB sampled; top 30 by function:\n` + [...by].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, b]) => `    ${(b / 1048576).toFixed(1).padStart(7)} MB  ${k}`).join('\n'));
    }
    if (sailProf) {
      const { profile } = await sailProf.send('Profiler.stop');
      if (flags['save-profile']) {
        const dir = path.resolve(ROOT, String(flags['save-profile']));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${label}-${name}-moving.cpuprofile`), JSON.stringify(profile));
      }
      summarize(profile);
    }
    const r = await page.evaluate(() => {
      const q = window.__lc?.quality?.();
      const c = window.__lc?.costs?.() ?? [];
      const b = window.__lc?.sea?.voyage?.boat;
      const fe = window.__lc?.ui?.fly?.active ? window.__lc.ui.fly.debug().eye : null;
      return { boat: fe ? `eye ${fe.map(Math.round).join(',')}` : b ? [Math.round(b.x), Math.round(b.z)] : null, sailOk: window.__speed.sailOk, levelAt: window.__speed.levelAt, gaps: window.__speed.gaps, longTasks: window.__speed.longTasks, level: q?.level ?? null, levels: q?.levels ?? [], costs: c };
    });
    // The steady part: the last two thirds of the window (the first third is the stream and the dressing arriving).
    const g = r.gaps;
    const steady = g.slice(Math.floor(g.length / 3));
    const lv = r.levels[r.level] ?? {};
    const lvName = r.level === null ? '?' : `${r.level}${lv.rough ? ' ROUGH' : ''} (ratio ${lv.pixelRatio}, ss ${lv.superSample}${lv.halfInk ? ', half ink' : ''})`;
    const life = pct(r.costs.map((x) => x[0]), 0.5), draw = pct(r.costs.map((x) => x[1]), 0.5);
    const firstLong = r.longTasks.filter((x) => x[0] < start.done + 50).reduce((a, x) => a + x[1], 0);
    console.log(
      `[${label}] ${name.padEnd(9)} first frame ${(start.done / 1000).toFixed(2)} s (load event ${(start.nav / 1000).toFixed(2)} s, long tasks before ${(firstLong / 1000).toFixed(2)} s)` +
        `  | after: ${g.length} frames, median ${pct(g, 0.5).toFixed(1)} p95 ${pct(g, 0.95).toFixed(1)} worst ${Math.max(...g).toFixed(0)} ms, over 50: ${g.filter((x) => x > 50).length}` +
        `  | steady median ${pct(steady, 0.5).toFixed(1)} p95 ${pct(steady, 0.95).toFixed(1)} ms` +
        `  | js life ${life?.toFixed(1)} draw ${draw?.toFixed(1)} ms | level ${lvName}` +
        ` | levels ${r.levelAt.map(([t, l]) => `${(t / 1000).toFixed(1)}s:${l}`).join(' ')}` +
        ` | long tasks after: ${r.longTasks.filter((x) => x[0] >= start.done).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, d]) => `${d} ms at +${((t - start.done) / 1000).toFixed(1)}s`).join(', ')}` +
        (errors.length ? `  | errors ${errors.length}: ${errors[0]}` : ''),
    );
    if (sailFrom) {
      // Every frame gap since she set sail, the worst ten with when.
      const sail = await page.evaluate((from) => window.__speed.frames.filter((f) => f[0] >= from), sailFrom);
      const gs = sail.map((f) => f[1]);
      console.log(
        `  sailing (${r.sailOk ? 'course set' : 'NO COURSE'}, now at ${r.boat}): ${gs.length} frames, median ${pct(gs, 0.5).toFixed(1)} p95 ${pct(gs, 0.95).toFixed(1)} p99 ${pct(gs, 0.99).toFixed(1)} worst ${Math.max(...gs).toFixed(0)} ms, over 25: ${gs.filter((x) => x > 25).length}, over 50: ${gs.filter((x) => x > 50).length}` +
          ` | worst: ${[...sail].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t, d]) => `${d.toFixed(0)}@${((t - sailFrom) / 1000).toFixed(1)}s`).join(' ')}`,
      );
      if (flags.gl) {
        const { frames: fs_, input } = await page.evaluate((from) => ({ frames: window.__gl.frames.filter((f) => f[0] >= from), input: window.__speed.input.filter((x) => x[0] >= from).map((x) => x[1]) }), sailFrom);
        const col = (i) => fs_.map((f) => f[i]);
        const sum = (xs) => xs.reduce((a, b) => a + b, 0);
        const MB = (b) => (b / 1048576).toFixed(1);
        const js = col(1), gpu = col(11).filter((x) => x >= 0);
        const n = fs_.length || 1;
        console.log(
          `  frame work (${fs_.length} frames): js median ${pct(js, 0.5).toFixed(1)} p95 ${pct(js, 0.95).toFixed(1)} worst ${Math.max(...js).toFixed(0)} ms, over 16: ${js.filter((x) => x > 16).length}, over 25: ${js.filter((x) => x > 25).length}` +
            ` | gpu ${gpu.length ? `median ${pct(gpu, 0.5).toFixed(2)} p95 ${pct(gpu, 0.95).toFixed(2)} worst ${Math.max(...gpu).toFixed(1)} ms (${gpu.length} timed)` : 'not timed'}` +
            ` | draws median ${pct(col(2), 0.5)} p95 ${pct(col(2), 0.95)}` +
            ` | buffers ${MB(sum(col(3)) / n)} MB/frame (${MB(sum(col(3)))} MB)` +
            ` | textures ${MB(sum(col(4)) / n)} MB/frame, from canvas/image ${sum(col(6))} (${MB(sum(col(5)))} MB, in ${col(6).filter((x) => x > 0).length} frames)` +
            ` | compiles ${sum(col(7))} links ${sum(col(8))} (in ${col(8).filter((x) => x > 0).length} frames)` +
            ` | 2d putImageData ${(sum(col(9)) / 1e6).toFixed(2)} Mpx, drawImage ${sum(col(10))}` +
            ` | mouse late: ${input.length ? `median ${pct(input, 0.5).toFixed(1)} p95 ${pct(input, 0.95).toFixed(1)} worst ${Math.max(...input).toFixed(0)} ms (${input.length})` : 'none'}`,
        );
        if (flags['gl-json']) {
          const dir = path.resolve(ROOT, String(flags['gl-json']));
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, `${label}-${name}.json`), JSON.stringify({ frames: fs_, input, from: sailFrom }));
        }
      }
    }
    if (shots) await page.screenshot({ path: path.join(shots, `${label}-${name}.png`) });
    if (flags.memory) {
      const mem = await ctx.newCDPSession(page);
      await mem.send('HeapProfiler.enable');
      await mem.send('HeapProfiler.collectGarbage');
      const u = await mem.send('Runtime.getHeapUsage');
      const mb = (b) => (b === undefined ? '?' : `${(b / 1048576).toFixed(0)} MB`);
      // The processes' resident memory (the renderer holds the page's buffers; the GPU process its textures).
      let rss = '';
      try {
        const bs = await browser.newBrowserCDPSession();
        const { processInfo } = await bs.send('SystemInfo.getProcessInfo');
        const { execFileSync } = await import('node:child_process');
        const by = new Map();
        for (const p of processInfo) {
          const kb = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)], { encoding: 'utf8' }).trim() || 0);
          by.set(p.type, (by.get(p.type) ?? 0) + kb);
        }
        rss = ' | resident ' + [...by].map(([k, kb]) => `${k} ${(kb / 1024).toFixed(0)} MB`).join(', ');
      } catch (e) {
        rss = ` | resident ? (${String(e).slice(0, 80)})`;
      }
      console.log(`  memory: js heap ${mb(u.usedSize)} (of ${mb(u.totalSize)}), backing stores ${mb(u.backingStorageSize)}, embedder ${mb(u.embedderHeapUsedSize)}${rss}`);
    }
    if (flags.map) {
      await page.keyboard.press('m');
      await page.waitForTimeout(Number(flags.map) * 1000);
      if (shots) await page.screenshot({ path: path.join(shots, `${label}-${name}-map.png`) });
      // And close up: the map at about its nearest (M's zoom × 2.3; at × 2.5 it gives way to the 3D view).
      await page.evaluate(() => {
        const v = window.__lc.view;
        v.setCamera({ zoom: v.getCamera().zoom * 2.3 });
      });
      await page.waitForTimeout(2000);
      if (shots) await page.screenshot({ path: path.join(shots, `${label}-${name}-map-near.png`) });
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}

/** Self time by function (top 25), and time under a few named functions (inclusive). */
function summarize(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const self = new Map();
  const dt = profile.timeDeltas;
  const counts = new Map();
  for (let i = 0; i < profile.samples.length; i++) counts.set(profile.samples[i], (counts.get(profile.samples[i]) ?? 0) + (dt[i] ?? 0));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const nameOf = (n) => `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '')}:${n.callFrame.lineNumber + 1}`;
  const incl = new Map();
  for (const [id, us] of counts) {
    const n = byId.get(id);
    const k = nameOf(n);
    self.set(k, (self.get(k) ?? 0) + us);
    // inclusive: every distinct function on the stack
    const seen = new Set();
    for (let p = id; p !== undefined; p = parent.get(p)) {
      const kk = nameOf(byId.get(p));
      if (seen.has(kk)) continue;
      seen.add(kk);
      incl.set(kk, (incl.get(kk) ?? 0) + us);
    }
  }
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => `    ${(us / 1000).toFixed(0).padStart(6)} ms  ${k}`).join('\n');
  console.log('  self time, top 25:\n' + top(self, 25));
  // (Platform 14b) The long stretches of work (no idle between samples for over 30 ms): the time inside them by
  // function (inclusive), and the five longest, each with its own top.
  const runs = [];
  let cur = null;
  for (let i = 0; i < profile.samples.length; i++) {
    const id = profile.samples[i];
    const us = dt[i + 1] ?? 0;
    const idle = byId.get(id).callFrame.functionName === '(idle)';
    if (idle) {
      if (cur && cur.us > 30000) runs.push(cur);
      cur = null;
      continue;
    }
    cur ??= { us: 0, ids: [] };
    cur.us += us;
    cur.ids.push([id, us]);
  }
  if (cur && cur.us > 30000) runs.push(cur);
  const inclOf = (ids) => {
    const m = new Map();
    for (const [id, us] of ids) {
      const seen = new Set();
      for (let p = id; p !== undefined; p = parent.get(p)) {
        const kk = nameOf(byId.get(p));
        if (seen.has(kk)) continue;
        seen.add(kk);
        m.set(kk, (m.get(kk) ?? 0) + us);
      }
    }
    return m;
  };
  if (runs.length) {
    console.log(`  long stretches: ${runs.length}, ${(runs.reduce((a, r) => a + r.us, 0) / 1000).toFixed(0)} ms in all; inside them, top 40:\n` + top(inclOf(runs.flatMap((r) => r.ids)), 40));
    for (const r of [...runs].sort((a, b) => b.us - a.us).slice(0, 4)) console.log(`  one of ${(r.us / 1000).toFixed(0)} ms:\n` + top(inclOf(r.ids), 22));
  }
  console.log('  inclusive, top 45:\n' + top(incl, 45));
  // (Platform 14c) --watch a,b: the whole run's time under functions of these names (inclusive), however small.
  if (flags.watch) {
    const names = String(flags.watch).split(',');
    const hit = new Map([...incl].filter(([k]) => names.includes(k.split(' ')[0])));
    console.log('  watched, inclusive:\n' + (top(hit, 40) || '    (none sampled)'));
  }
}
