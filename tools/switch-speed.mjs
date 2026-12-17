#!/usr/bin/env node
/* global setTimeout, clearTimeout, PerformanceObserver, performance, requestAnimationFrame, MutationObserver */
// (Platform 24) The view switches in the BUILT game, one after another in one page, as a player makes them: taking the
// helm, leaving it with Escape back to the builder's view, Escape's glide back to the whole island, the map (M) zoomed
// out to the whole chart and back, fly mode on and off; then sailing at speed into waters never seen and back over the
// same waters. Each switch twice (`--rounds`), so the first of the session and a later one are both read.
//
//   tools/turn.sh gpu node tools/switch-speed.mjs --dist .context/p24/dist-before [--port 5393] [--scene voyage]
//        [--dpr 1] [--rounds 2] [--label before] [--save-profile dir] [--sail-seconds 12] [--fast 4] [--shots dir]
//        [--only helm,leave,…] [--quality 0] [--gc]   (Platform 25: each window's garbage collection pauses)
//        [--upload-stacks] [--elsewhere [x,y]]   (Platform 25: where each big upload came from; the wheel in from the
//        whole chart over another place, at the screen point x,y)
//
// For each switch: its window's frame gaps (worst, over 50, over 100), the longest JS stretches from a CPU profile of
// that window (no idle between samples), each with the functions it went to. A stretch is what one frame (or one
// key's handling) cost the main thread: the number to read on a Mac whose graphics card other sessions share.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { gcSummary, startGcTrace } from './lib/gc-trace.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const label = flags.label ?? 'now';
const rounds = Number(flags.rounds ?? 2);
const scene = String(flags.scene ?? 'voyage');
const quality = flags.quality ?? '0';
const sailSeconds = Number(flags['sail-seconds'] ?? 12);
const fast = Number(flags.fast ?? 4);
const only = flags.only ? new Set(String(flags.only).split(',')) : null;
const saveDir = flags['save-profile'] ? path.resolve(ROOT, String(flags['save-profile'])) : null;
if (saveDir) fs.mkdirSync(saveDir, { recursive: true });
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

const browser = await launchBrowser();
const results = [];
try {
  const ctx = await browser.newContext({ viewport: { width: Number(flags.width ?? 1440), height: Number(flags.height ?? 900) }, deviceScaleFactor: Number(flags.dpr ?? 1) });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
    const w = window;
    w.__sw = { done: 0, frames: [], longTasks: [], focus: [] };
    const watch = () => {
      const el = document.querySelector('.lc-loading');
      if (!el) return false;
      new MutationObserver(() => {
        if (el.dataset.state === 'done' && !w.__sw.done) w.__sw.done = performance.now();
      }).observe(el, { attributes: true });
      return true;
    };
    if (!watch()) document.addEventListener('DOMContentLoaded', watch);
    let last = 0;
    const tick = (t) => {
      if (last) w.__sw.frames.push([t, t - last]);
      // Where the stream centres each frame (a jump of it builds every chunk near at once).
      const f = w.__lc?.view?.streamFocus?.();
      if (f) w.__sw.focus.push([t, f[0], f[1]]);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // Every shader program linked, and how long the page waited on it (three's first use asks for its log, which
    // waits for the driver to finish compiling): [name, link time, waited ms].
    w.__sw.programs = [];
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C) continue;
      const P = C.prototype;
      const shaderSrc = P.shaderSource, link = P.linkProgram, log = P.getProgramInfoLog;
      P.shaderSource = function (sh, src) {
        sh.__name = (/#define SHADER_NAME (\S+)/.exec(src) || [])[1] || `${src.length}ch[${[...src.matchAll(/uniform\s+\w+\s+(\w+)/g)].slice(0, 3).map((m) => m[1]).join(',')}]`;
        sh.__defs = (src.match(/#define [A-Za-z_0-9]+/g) || []).map((d) => d.slice(8)).filter((d) => !/^(SHADER_|HIGH_PRECISION|PRECISION)/.test(d)).join('+') || '-';
        return shaderSrc.call(this, sh, src);
      };
      const attach = P.attachShader;
      P.attachShader = function (pr, sh) {
        (pr.__sh ??= []).push(sh);
        return attach.call(this, pr, sh);
      };
      // Buffer uploads that took long or were big: [when, bytes, ms].
      w.__sw.uploads ??= [];
      for (const fn of ['bufferSubData', 'bufferData']) {
        const real = P[fn];
        P[fn] = function (...a) {
          const t0 = performance.now();
          const r = real.apply(this, a);
          const ms = performance.now() - t0;
          const src = a[fn === 'bufferData' ? 1 : 2];
          const bytes = typeof src === 'number' ? src : src?.byteLength ?? 0;
          const len = fn === 'bufferSubData' && a.length > 4 ? a[4] * (src?.BYTES_PER_ELEMENT ?? 1) : bytes;
          // (Platform 25) With the stack it came from (three's frames left out), to tell which pool went up whole.
          if (ms > 8 || len > 4e6) w.__sw.uploads.push([t0, len, ms, fn, (new Error().stack ?? '').split('\n').slice(2).map((l) => l.trim().replace(/^at /, '').replace(/ \(.*$/, '')).filter((l) => !/^(WebGL|P\.|update|get|three|Object\.|Array\.|(new )?Promise)/.test(l)).slice(0, 7).join(' < ')]);
          return r;
        };
      }
      P.linkProgram = function (pr) {
        pr.__at = performance.now();
        return link.call(this, pr);
      };
      P.getProgramInfoLog = function (pr) {
        const t0 = performance.now();
        const r = log.call(this, pr);
        if (pr.__at && !pr.__logged) {
          pr.__logged = true;
          const sh = pr.__sh?.[0];
          w.__sw.programs.push([sh?.__name ?? '?', Math.round(t0), Math.round(performance.now() - t0), sh?.__defs ?? 0]);
        }
        return r;
      };
    }
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__sw.longTasks.push([e.startTime, e.duration]);
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      // no long tasks
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const url = `http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=7&quality=${quality}`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sw.done > 0, null, { timeout: 90000, polling: 100 });
  // The start's stream and dressing settle (the switches are what is measured, not the start).
  await page.waitForTimeout(Number(flags.settle ?? 8) * 1000);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });

  const now = () => page.evaluate(() => performance.now());
  /** Runs one switch: `act` in the page, then `seconds` of frames, profiled. */
  const step = async (name, act, seconds) => {
    if (only && !only.has(name.replace(/-\d+$/, ''))) return;
    const counts = () => page.evaluate(() => {
      const by = window.__lc.view.stats?.().gpu?.by ?? {};
      return [by['stream:in'] ?? 0, by['stream:back'] ?? 0, by['stream:snap'] ?? 0, by['stream:jumps'] ?? 0];
    });
    const c0 = await counts();
    // (Platform 25) --gc: the garbage collection pauses of the window, from a trace of it.
    const gc = flags.gc ? await startGcTrace(await ctx.newCDPSession(page)) : null;
    await cdp.send('Profiler.start');
    const t0 = await now();
    await act();
    await page.waitForTimeout(seconds * 1000);
    const t1 = await now();
    const { profile } = await cdp.send('Profiler.stop');
    const gcEvents = gc ? await gc.stop() : null;
    // The picture at the end of the first of each (taken after the window, so it costs the frames nothing).
    if (shots && /-1$|^sail-new$/.test(name)) await page.screenshot({ path: path.join(shots, `${label}-${name.replace(/-1$/, '')}.png`) });
    if (saveDir) fs.writeFileSync(path.join(saveDir, `${label}-${name}.cpuprofile`), JSON.stringify(profile));
    const c1 = await counts();
    const progs = await page.evaluate(([a, b]) => window.__sw.programs.filter((p) => p[1] >= a - 5 && p[1] <= b), [t0, t1]);
    const ups = await page.evaluate(([a, b]) => window.__sw.uploads.filter((p) => p[0] >= a - 5 && p[0] <= b), [t0, t1]);
    const r = await page.evaluate(([a, b]) => ({ focus: (() => { const f = window.__sw.focus.filter((x) => x[0] >= a && x[0] <= b); let jump = 0; for (let i = 1; i < f.length; i++) jump = Math.max(jump, Math.hypot(f[i][1] - f[i - 1][1], f[i][2] - f[i - 1][2])); return { jump, from: f[0]?.slice(1).map(Math.round), to: f.at(-1)?.slice(1).map(Math.round) }; })(), frames: window.__sw.frames.filter((f) => f[0] >= a && f[0] <= b + 50).map((f) => f[1]), long: window.__sw.longTasks.filter((x) => x[0] >= a - 5 && x[0] <= b).map((x) => Math.round(x[1])), longAt: window.__sw.longTasks.filter((x) => x[0] >= a - 5 && x[0] <= b && x[1] > 50).map((x) => [x[0] - a, x[1]]) }), [t0, t1]);
    const g = r.frames;
    const stretches = stretchesOf(profile);
    const res = { name, frames: g.length, worst: Math.max(0, ...g), over50: g.filter((x) => x > 50).length, over100: g.filter((x) => x > 100).length, long: r.long, js: stretches };
    results.push(res);
    console.log(
      `[${label}] ${name.padEnd(12)} ${String(g.length).padStart(4)} frames, worst gap ${res.worst.toFixed(0).padStart(4)} ms, over 50: ${res.over50}, over 100: ${res.over100}` +
        ` | stream in ${c1[0] - c0[0]} back ${c1[1] - c0[1]} snap ${c1[2] - c0[2]} jumps ${c1[3] - c0[3]}, focus ${r.focus.from}→${r.focus.to} biggest step ${r.focus.jump.toFixed(0)}` +
        ` | long tasks ${r.long.sort((a, b) => b - a).slice(0, 5).join(', ') || '-'} | JS stretches over 30: ${stretches.filter((s) => s.ms > 30).length}, worst ${(stretches[0]?.ms ?? 0).toFixed(0)} ms`,
    );
    if (gcEvents) console.log(`      ${gcSummary(gcEvents)}`);
    if (ups.length) console.log(`      uploads ${ups.length}: ${ups.map((u) => `${u[3]} ${(u[1] / 1048576).toFixed(1)} MB ${u[2].toFixed(0)} ms @${((u[0] - t0) / 1000).toFixed(2)}s`).join(', ')}`);
    if (ups.length && flags['upload-stacks']) for (const u of ups) console.log(`        ${(u[1] / 1048576).toFixed(1)} MB: ${u[4]}`);
    if (progs.length) console.log(`      programs linked ${progs.length}, waited ${progs.reduce((a, p) => a + p[2], 0)} ms: ${progs.map((p) => `${p[0]}(${p[3]}) ${p[2]}`).join(', ')}`);
    // Each long task over 50 ms: what the profile sampled in it (the browser's own work as `(program)`).
    if (flags.tasks) for (const [at, d] of r.longAt) console.log(`      task ${Math.round(d)} ms @${(at / 1000).toFixed(2)}s: ${windowOf(profile, at, at + d)}`);
    for (const s of stretches.slice(0, Number(flags.show ?? 3))) if (s.ms > 25) console.log(`      ${s.ms.toFixed(0).padStart(4)} ms @${s.at.toFixed(2)}s: ${s.top}`);
  };

  const key = (k) => async () => {
    await page.keyboard.press(k);
  };
  for (let round = 1; round <= rounds; round++) {
    // Taking the helm (the boat at her berth).
    await step(`helm-${round}`, () => page.evaluate(() => void window.__lc.sea?.takeHelm()), 3);
    // Escape: leaves the helm, the view glides back up to the builder's.
    await step(`leave-${round}`, key('Escape'), 3);
    // The builder's view moved off a way (a drag's worth), then Escape: the glide back to the whole island.
    await page.evaluate(() => window.__lc.view.nav?.move?.(60, 0, 40));
    await page.waitForTimeout(800);
    await step(`reset-${round}`, key('Escape'), 2.5);
    // M: the flat map.
    await page.mouse.move(720, 450);
    await step(`map-${round}`, key('m'), 2.5);
    // The wheel: out to the whole chart.
    await step(
      `mapout-${round}`,
      async () => {
        for (let i = 0; i < 12; i++) {
          await page.mouse.wheel(0, 240);
          await page.waitForTimeout(120);
        }
      },
      2.5,
    );
    // M again: back down to the 3D view.
    await step(`unmap-${round}`, key('m'), 3);
    // (Platform 25) `--elsewhere`: the map again, out to the whole chart, then the wheel in over another part of it
    // (a place not built) until the 3D view comes back there.
    if (flags.elsewhere) {
      await page.keyboard.press('m');
      await page.waitForTimeout(1200);
      for (let i = 0; i < 12; i++) {
        await page.mouse.wheel(0, 240);
        await page.waitForTimeout(100);
      }
      await page.waitForTimeout(1500);
      const [ex, ey] = String(flags.elsewhere === true ? '980,330' : flags.elsewhere).split(',').map(Number);
      await page.mouse.move(ex, ey);
      await step(
        `elsewhere-${round}`,
        async () => {
          for (let i = 0; i < 40; i++) {
            await page.mouse.wheel(0, -240);
            await page.waitForTimeout(90);
            if (await page.evaluate(() => !window.__lc.view.nav.map().on)) break;
          }
        },
        5,
      );
    }
    // F: fly mode, a little flying with W, then Escape lands.
    await step(`fly-${round}`, key('f'), 3);
    await step(
      `flying-${round}`,
      async () => {
        await page.keyboard.down('w');
      },
      2.5,
    );
    await page.keyboard.up('w');
    await step(`land-${round}`, key('Escape'), 3.5);
  }

  // Sailing at speed into waters never seen, then back over them (known), the same seconds each way.
  if (!only || only.has('sail')) {
    await page.evaluate(() => void window.__lc.sea?.takeHelm());
    await page.waitForTimeout(3000);
    const glide = (back) =>
      page.evaluate(
        ([fast, back]) => {
          const lc = window.__lc;
          const v = lc.sea.voyage;
          const b = v.boat;
          window.__swGlide?.stop();
          // Out toward the chart's middle (waters never seen), and back the way she came.
          window.__swFrom ??= [b.x, b.z];
          const [x, z] = back ? window.__swFrom : [b.x + (512 - b.x) * 2, b.z + (512 - b.z) * 2];
          let last = performance.now(), live = true;
          const push = (t) => {
            if (!live) return;
            const dt = Math.min(0.1, (t - last) / 1000);
            last = t;
            const tx = x - b.x, tz = z - b.z, tl = Math.hypot(tx, tz);
            const open = (dx, dz) => [1, 2, 3, 4].every((k) => !v.solid?.(b.x + dx * k, b.z + dz * k));
            for (const deg of [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 130, -130]) {
              const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
              const dx = (tx / tl) * c - (tz / tl) * s, dz = (tx / tl) * s + (tz / tl) * c;
              if (!open(dx, dz)) continue;
              b.x += dx * fast * dt;
              b.z += dz * fast * dt;
              b.heading = ((((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360) + 360) % 360;
              break;
            }
            requestAnimationFrame(push);
          };
          requestAnimationFrame(push);
          window.__swGlide = { stop: () => (live = false) };
        },
        [fast, back],
      );
    const where = () => page.evaluate(() => [Math.round(window.__lc.sea.voyage.boat.x), Math.round(window.__lc.sea.voyage.boat.z)]);
    const from = await where();
    await step('sail-new', () => glide(false), sailSeconds);
    const mid = await where();
    await step('sail-known', () => glide(true), sailSeconds);
    await page.evaluate(() => window.__swGlide?.stop());
    console.log(`  sailed ${from} → ${mid} → ${await where()}`);
  }
  if (shots) await page.screenshot({ path: path.join(shots, `${label}-${scene}-end.png`) });
  if (errors.length) console.log(`  page errors ${errors.length}: ${errors[0]}`);
} finally {
  await browser.close();
  server.kill();
}
if (flags.json) fs.writeFileSync(path.resolve(ROOT, String(flags.json)), JSON.stringify(results, null, 1));

/** The profile's stretches of work (no idle sample between), longest first, each with what it went to. */
function stretchesOf(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const nm = (n) => n.callFrame.functionName || '(anon)';
  const skip = /^(\(anon\)|\(root\)|\(program\)|frame|render|step|poll|update|guarded|asSettled|syncSteps|WebGLRenderer\.render|renderScene|renderObjects|renderObject|get|value|call|apply|runMicrotasks|dispatch|\(idle\))$/;
  const runs = [];
  let cur = null, t = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    t += profile.timeDeltas[i] ?? 0;
    const id = profile.samples[i];
    const us = profile.timeDeltas[i + 1] ?? 0;
    // A stretch ends at idle, or at the browser's own work between two tasks (a frame's painting, `(program)`).
    if (nm(byId.get(id)) === '(idle)' || nm(byId.get(id)) === '(program)') {
      if (cur) runs.push(cur);
      cur = null;
      continue;
    }
    cur ??= { us: 0, ids: [], at: t };
    cur.us += us;
    cur.ids.push([id, us]);
  }
  if (cur) runs.push(cur);
  return runs
    .sort((a, b) => b.us - a.us)
    .slice(0, 8)
    .map((r) => {
      const m = new Map();
      for (const [id, us] of r.ids) {
        const seen = new Set();
        for (let q = id; q !== undefined; q = parent.get(q)) {
          const k = nm(byId.get(q));
          if (seen.has(k) || skip.test(k)) continue;
          seen.add(k);
          m.set(k, (m.get(k) ?? 0) + us);
        }
      }
      const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, us]) => `${k} ${(us / 1000).toFixed(0)}`).join(' | ');
      return { ms: r.us / 1000, at: r.at / 1e6, top };
    });
}

/** What the profile sampled between `a` and `b` ms after its start (inclusive by function, the top ten). */
function windowOf(profile, a, b) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const nm = (n) => n.callFrame.functionName || '(anon)';
  const m = new Map();
  let t = 0, total = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    t += profile.timeDeltas[i] ?? 0;
    const ms = t / 1000;
    if (ms < a || ms > b) continue;
    const us = profile.timeDeltas[i + 1] ?? 0;
    total += us;
    const seen = new Set();
    for (let q = profile.samples[i]; q !== undefined; q = parent.get(q)) {
      const k = nm(byId.get(q));
      if (seen.has(k) || k === '(root)' || k === '(anon)') continue;
      seen.add(k);
      m.set(k, (m.get(k) ?? 0) + us);
    }
  }
  return `sampled ${(total / 1000).toFixed(0)} ms: ` + [...m].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([k, us]) => `${k} ${(us / 1000).toFixed(0)}`).join(' | ');
}
