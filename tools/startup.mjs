#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, PerformanceObserver, MutationObserver, WebGL2RenderingContext */
// (Platform 31, Derek's performance notes, 2026-12-18) The start, measured as he asks: from navigation to the WORLD
// VISIBLE (the first WebGL draw call, and the game's first frame) and to the FIRST RESPONSIVE ACTION (in the survey: the
// eye steers on W; in build mode: a valid house placed and the next frame drawn), cold (no cache) and on a repeat visit,
// on the BUILT game. Through tools/turn.sh gpu only, after `npx vite build --outDir <dist>` (minified: what players get).
//
//   tools/turn.sh gpu node tools/startup.mjs --dist .context/p31/dist-min [--port 5393] [--scenes survey,opening,free]
//        [--width 1280 --height 793] [--throttle 4] [--label now] [--timeout 30] [--shots dir] [--json file]
//
// For each scene and visit: the game's own marks (lc:main, lc:empire-code, lc:world, lc:view, lc:first-frame, lc:loader,
// src/app/main.ts), the first draw call, the loader gone, the responsive action and how long that input waited; the
// main thread's long tasks (over 50 ms) before it (the three longest and their total); the shaders compiled and the
// time the page spent in GL calls that wait for programs (compile, link, status, logs) and in uploads before the first
// draw; the JS files fetched before the first draw (their count, decoded bytes, and gzip bytes as served compressed).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const label = String(flags.label ?? 'now');
const width = Number(flags.width ?? 1280), height = Number(flags.height ?? 793);
const limit = Number(flags.timeout ?? 30) * 1000;
const SCENES = { survey: '?empire=new&survey=1&seed=7', opening: '?empire=new&seed=7', free: '?seed=7', home: '?empire=new&ready=dock-fleet&seed=7' };
const names = String(flags.scenes ?? 'survey,opening').split(',');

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

const gz = new Map();
const gzipOf = (url) => {
  const p = path.join(dist, new URL(url).pathname);
  if (!gz.has(p)) gz.set(p, fs.existsSync(p) ? zlib.gzipSync(fs.readFileSync(p), { level: 9 }).length : 0);
  return gz.get(p);
};

function hooks() {
  const w = window;
  try {
    w.localStorage.setItem('lc:welcomed', '1');
  } catch {
    // no storage
  }
  const S = (w.__start = { draw: 0, loader: 0, long: [], gl: { compiles: 0, links: 0, waitMs: 0, uploadMs: 0, uploadBytes: 0 }, frames: [] });
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) S.long.push([e.startTime, e.duration]);
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    // none
  }
  const P = WebGL2RenderingContext.prototype;
  const timed = (name, onDone) => {
    const f = P[name];
    P[name] = function (...a) {
      if (S.draw) return f.apply(this, a);
      const t0 = performance.now();
      const r = f.apply(this, a);
      onDone(performance.now() - t0, a);
      return r;
    };
  };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const f = P[n];
    P[n] = function (...a) {
      if (!S.draw) S.draw = performance.now();
      return f.apply(this, a);
    };
  }
  timed('compileShader', (ms) => {
    S.gl.compiles++;
    S.gl.waitMs += ms;
  });
  timed('linkProgram', (ms) => {
    S.gl.links++;
    S.gl.waitMs += ms;
  });
  for (const n of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveAttrib', 'getActiveUniform', 'getUniformLocation']) timed(n, (ms) => (S.gl.waitMs += ms));
  for (const n of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texStorage2D'])
    timed(n, (ms, a) => {
      S.gl.uploadMs += ms;
      const v = a.find((x) => x && typeof x === 'object' && 'byteLength' in x);
      if (v) S.gl.uploadBytes += v.byteLength;
    });
  const watch = () => {
    const el = document.querySelector('.lc-loading');
    if (!el) return false;
    new MutationObserver(() => {
      if (el.dataset.state === 'done' && !S.loader) S.loader = performance.now();
    }).observe(el, { attributes: true });
    return true;
  };
  if (!watch()) document.addEventListener('DOMContentLoaded', watch);
  let last = 0;
  const tick = (t) => {
    if (S.draw && last) S.frames.push([t, t - last]);
    last = t;
    w.requestAnimationFrame(tick);
  };
  w.requestAnimationFrame(tick);
}

/** In the survey: once flying, W pressed; the time the eye moved, and how long after the press. */
async function steer(page) {
  const t0 = Date.now();
  while (Date.now() - t0 < limit) {
    const flying = await page.evaluate(() => window.__lc?.ui?.fly?.phase === 'flying').catch(() => false);
    if (flying) break;
    await page.waitForTimeout(25);
  }
  const before = await page.evaluate(() => ({ eye: window.__lc.ui.fly.debug().eye.slice(), at: performance.now() })).catch(() => null);
  if (!before) return null;
  await page.keyboard.down('w');
  const pressed = await page.evaluate(() => performance.now());
  const moved = await page
    .evaluate(
      ([eye, limit]) =>
        new Promise((resolve) => {
          const t0 = performance.now();
          const look = () => {
            const e = window.__lc.ui.fly.debug().eye;
            if (Math.hypot(e[0] - eye[0], e[2] - eye[2]) > 0.05) return resolve(performance.now());
            if (performance.now() - t0 > limit) return resolve(null);
            window.requestAnimationFrame(look);
          };
          window.requestAnimationFrame(look);
        }),
      [before.eye, limit],
    )
    .catch(() => null);
  await page.keyboard.up('w');
  return moved ? { at: moved, waited: moved - pressed } : null;
}

/** In build mode: a house placed round her fire (or the island's middle) as soon as the game takes one, and the next frame drawn. */
async function place(page) {
  const t0 = Date.now();
  while (Date.now() - t0 < limit) {
    const r = await page
      .evaluate(
        () =>
          new Promise((resolve) => {
            const lc = window.__lc;
            if (!lc?.edit || !lc.terrain) return resolve(null);
            const t = lc.terrain();
            const size = Math.round(Math.sqrt(t.height.length));
            const home = lc.nations?.home ?? lc.sea?.voyage?.boat ?? { x: size / 2, z: size / 2 };
            const key =
              size > 48
                ? (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x & 0xc0) << 12) | ((z & 0xc0) << 14) | ((x & 0x100) << 14) | ((z & 0x100) << 15) | ((x & 0x200) << 15) | ((z & 0x200) << 16)
                : (x, y, z) => x | (z << 6) | (y << 12);
            const asked = performance.now();
            for (let r = 2; r < 14; r++)
              for (let dz = -r; dz <= r; dz++)
                for (let dx = -r; dx <= r; dx++) {
                  if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                  const x = Math.round(home.x) + dx, z = Math.round(home.z) + dz;
                  if (x < 0 || z < 0 || x >= size || z >= size) continue;
                  const h = t.height[x + z * size];
                  if (!h || lc.world().blocks.has(key(x, h, z))) continue;
                  if (!lc.edit({ type: 'placeBlock', cell: key(x, h, z), kind: 'house', color: 'auto', from: null })) continue;
                  const edited = performance.now();
                  window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve({ asked, edited, drawn: performance.now() })));
                  return;
                }
            resolve(null);
          }),
      )
      .catch(() => null);
    if (r) return { at: r.drawn, waited: r.drawn - r.asked, edit: r.edited - r.asked };
    await page.waitForTimeout(50);
  }
  return null;
}

const ms = (x) => (x == null ? '—' : `${(x / 1000).toFixed(2)} s`);
const browser = await launchBrowser();
const rows = [];
try {
  for (const name of names) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await ctx.addInitScript(hooks);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    if (flags.throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.throttle) });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    for (const visit of ['cold', 'repeat']) {
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: visit === 'cold' });
      if (visit === 'cold') await cdp.send('Network.clearBrowserCache');
      await page.goto(`http://127.0.0.1:${port}/${SCENES[name] ?? name}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__start.draw > 0, null, { timeout: limit, polling: 20 }).catch(() => {});
      // --shots dir: the screen just after the first draw and once settled (the cold visit only).
      const shotDir = flags.shots && visit === 'cold' ? path.resolve(ROOT, String(flags.shots)) : null;
      if (shotDir) {
        fs.mkdirSync(shotDir, { recursive: true });
        await page.screenshot({ path: path.join(shotDir, `${label}-${name}-first.png`) });
      }
      const act = name === 'survey' ? await steer(page) : await place(page);
      await page.waitForTimeout(500);
      if (shotDir) {
        await page.waitForTimeout(1500);
        await page.screenshot({ path: path.join(shotDir, `${label}-${name}-settled.png`) });
      }
      const r = await page.evaluate(() => {
        const S = window.__start;
        const marks = Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('lc:')).map((m) => [m.name.slice(3), m.startTime]));
        const js = performance.getEntriesByType('resource').filter((e) => /\.m?js(\?|$)/.test(e.name) && e.responseEnd <= S.draw).map((e) => [e.name, e.decodedBodySize, e.transferSize]);
        return { draw: S.draw, loader: S.loader, long: S.long, gl: S.gl, marks, js };
      });
      const until = act?.at ?? Infinity;
      const long = r.long.filter(([t]) => t < until).sort((a, b) => b[1] - a[1]);
      const gzip = r.js.reduce((a, [u]) => a + gzipOf(u), 0);
      const row = {
        scene: name,
        visit,
        draw: r.draw,
        frame: r.marks['first-frame'],
        loader: r.loader || r.marks.loader,
        act: act?.at ?? null,
        waited: act?.waited ?? null,
        edit: act?.edit ?? null,
        long: long.slice(0, 3).map((x) => Math.round(x[1])),
        longTotal: Math.round(long.reduce((a, x) => a + x[1], 0)),
        js: r.js.length,
        jsKB: Math.round(r.js.reduce((a, x) => a + x[1], 0) / 1024),
        gzKB: Math.round(gzip / 1024),
        gl: r.gl,
        marks: r.marks,
        files: r.js.map(([u, b]) => [new URL(u).pathname.split('/').pop(), b]),
      };
      rows.push(row);
      console.log(
        `[${label}] ${name} ${visit}: visible (first draw) ${ms(row.draw)}, first frame ${ms(row.frame)}, loader ${ms(row.loader)}, ` +
          `responsive ${ms(row.act)} (${name === 'survey' ? 'steered' : 'house placed'}${row.waited != null ? `, the input took ${row.waited.toFixed(0)} ms${row.edit != null ? `, the edit ${row.edit.toFixed(0)}` : ''}` : ''}) | ` +
          `long tasks before: ${row.long.join(', ')} ms (all ${row.longTotal} ms) | JS before the draw: ${row.js} files, ${row.jsKB} KB, ${row.gzKB} KB gzip | ` +
          `GL before the draw: ${row.gl.compiles} shaders, ${row.gl.links} programs, ${row.gl.waitMs.toFixed(0)} ms in compile/link/status, uploads ${(row.gl.uploadBytes / 1048576).toFixed(1)} MB in ${row.gl.uploadMs.toFixed(0)} ms | ` +
          `marks: ${Object.entries(row.marks).map(([k, v]) => `${k} ${(v / 1000).toFixed(2)}`).join(', ')}` +
          (errors.length ? ` | errors: ${errors[0]}` : ''),
      );
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
if (flags.json) fs.writeFileSync(path.resolve(ROOT, String(flags.json)), JSON.stringify(rows, null, 1));
