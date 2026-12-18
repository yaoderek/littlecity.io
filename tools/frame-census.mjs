#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, MutationObserver, WebGL2RenderingContext, CanvasRenderingContext2D, HTMLElement, Element, Node */
// (Platform 31) The frame census: on the BUILT game, everything that runs each frame, with its cost and its count, in
// the five states a player is in most: idle at home, building at home, sailing at the helm, the map zoomed out, fly mode.
// Through tools/turn.sh gpu only, after `npx vite build --minify false --outDir <dist>`:
//
//   tools/turn.sh gpu node tools/frame-census.mjs --dist .context/p31/dist-before [--port 5393] [--label before]
//        [--states home,build,helm,map,fly] [--seconds 8] [--settle 6] [--dpr 1] [--out .context/p31/census]
//        (states also: far, the builder's view zoomed out; farpan, the same panned across; sweep, the wheel out and in)
//        [--scene dock-fleet]   (the home scene: a built town with a fleet in the bay)
//        [--shots dir]   (the screen at the end of each window, <dir>/<label>-<state>.png)
//        [--passes]   (each render pass's time on the card, the view's profileLive: each waited for, so read for the split)
//        [--profile]   (a CPU profile of each window, saved as <out>/<label>-<state>.cpuprofile; tools/profile-tree.mjs)
//
// What is counted, each frame of the window (the page's hooks are only installed when `window.__lcCensus` is set, by
// this tool; the game does nothing otherwise):
//   - the frame's parts in src/app/main.ts (`census(name)`: rules, sea, towns, ships, life, render, ui, …), ms;
//   - every life system's update (src/life/runtime.ts), ms; "awake" = the frames it took over 0.02 ms;
//   - every WebGL draw call, by the render target it drew into (a pass: its size and how many draws), the bytes sent to
//     the card (buffers; textures from arrays; textures from a canvas or image: a repaint going up), shaders compiled;
//   - every 2D canvas paint call, by canvas (its size and class);
//   - every DOM change (MutationObserver), by the element's class;
//   - every timer, interval and animation-frame callback that ran, by where it was set (the function's name);
//   - every worker message, each way.
// Printed as tables (and written as markdown under --out): per frame, the mean count / ms and the share of frames.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const label = String(flags.label ?? 'now');
const seconds = Number(flags.seconds ?? 8);
const settle = Number(flags.settle ?? 6);
const homeScene = String(flags.scene ?? 'dock-fleet');
const out = path.resolve(ROOT, String(flags.out ?? '.context/p31/census'));
fs.mkdirSync(out, { recursive: true });
const states = String(flags.states ?? 'home,build,helm,map,fly').split(',');
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);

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

/** Installed in the page before anything runs. */
function hooks() {
  const w = window;
  try {
    w.localStorage.setItem('lc:welcomed', '1');
  } catch {
    // no storage
  }
  const C = (w.__census = { on: false, frames: [], cur: null, t: -1, done: 0 });
  const zero = () => ({ t: 0, gap: 0, gpu: -1, js: 0, parts: {}, sys: {}, passes: {}, draws: 0, buf: 0, tex: 0, texSrc: 0, texSrcN: 0, compiles: 0, paints: {}, dom: {}, timers: {}, rafs: {}, workerOut: {}, workerIn: {}, ups: {}, same: {}, waits: {}, flips: {} });
  C.cur = zero();
  const add = (o, k, v = 1) => (o[k] = (o[k] ?? 0) + v);
  w.__lcCensus = {
    part: (name, ms) => C.on && add(C.cur.parts, name, ms),
    sys: (id, ms) => C.on && add(C.cur.sys, id, ms),
  };
  // Where a callback was set: the first named function in the stack outside this script.
  const where = (fn) => {
    if (fn.__censusAt) return fn.__censusAt;
    const st = String(new Error().stack ?? '').split('\n').slice(3);
    let at = fn.name || '';
    for (const line of st) {
      const m = /at (?:async )?([^\s(]+)[^/]*\/([^/:)]+):(\d+)/.exec(line);
      if (m) {
        at = `${fn.name || '(anon)'} set in ${m[1]} ${m[2].replace(/-[A-Za-z0-9_]{8}\.js/, '.js')}:${m[3]}`;
        break;
      }
    }
    try {
      Object.defineProperty(fn, '__censusAt', { value: at || '(anon)' });
    } catch {
      // frozen
    }
    return at || '(anon)';
  };
  const timed = (bucket, fn, at) =>
    function (...a) {
      if (!C.on) return fn.apply(this, a);
      const t0 = performance.now();
      try {
        return fn.apply(this, a);
      } finally {
        const k = at;
        const b = C.cur[bucket];
        b[k] = b[k] ?? [0, 0];
        b[k][0]++;
        b[k][1] += performance.now() - t0;
      }
    };
  const st = w.setTimeout, si = w.setInterval;
  w.setTimeout = function (fn, ms, ...rest) {
    if (typeof fn !== 'function') return st(fn, ms, ...rest);
    return st(timed('timers', fn, `timeout ${where(fn)}`), ms, ...rest);
  };
  w.setInterval = function (fn, ms, ...rest) {
    if (typeof fn !== 'function') return si(fn, ms, ...rest);
    return si(timed('timers', fn, `interval(${ms}) ${where(fn)}`), ms, ...rest);
  };
  const raf = w.requestAnimationFrame.bind(w);
  // The card's time for each frame's GL work (EXT_disjoint_timer_query_webgl2, when the browser gives it).
  const G = { gl: null, ext: null, q: null, pending: [] };
  const flush = (t) => {
    if (C.on && C.t >= 0) {
      C.cur.t = t;
      C.cur.gap = t - C.t;
      C.frames.push(C.cur);
    }
    const gl = G.gl, ext = G.ext;
    if (gl && ext) {
      if (G.q) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        G.pending.push([G.q, C.on ? C.cur : null]);
        G.q = null;
      }
      while (G.pending.length && gl.getQueryParameter(G.pending[0][0], gl.QUERY_RESULT_AVAILABLE)) {
        const [q, f] = G.pending.shift();
        if (f && !gl.getParameter(ext.GPU_DISJOINT_EXT)) f.gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
      }
      if (G.pending.length < 8) {
        G.q = gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, G.q);
      }
    }
    C.cur = zero();
    C.t = t;
  };
  const getContext = w.HTMLCanvasElement.prototype.getContext;
  w.HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const c = getContext.call(this, kind, ...rest);
    if (c && kind === 'webgl2' && !G.gl) {
      G.gl = c;
      G.ext = c.getExtension('EXT_disjoint_timer_query_webgl2');
    }
    return c;
  };
  w.requestAnimationFrame = (cb) => {
    const at = where(cb);
    return raf((t) => {
      if (t !== C.t) flush(t);
      const a = performance.now();
      try {
        cb(t);
      } finally {
        const ms = performance.now() - a;
        C.cur.js += ms;
        if (C.on) {
          const b = C.cur.rafs;
          b[at] = b[at] ?? [0, 0];
          b[at][0]++;
          b[at][1] += ms;
        }
      }
    });
  };
  // WebGL: draws by render target (a pass), uploads, compiles.
  const P = WebGL2RenderingContext.prototype;
  const wrap = (o, name, count) => {
    const f = o[name];
    if (typeof f !== 'function') return;
    o[name] = function (...a) {
      if (C.on) count.call(this, a);
      return f.apply(this, a);
    };
  };
  const fbIds = new WeakMap();
  let fbNext = 1, fbNow = 'canvas', vp = '';
  const bindFb = P.bindFramebuffer;
  P.bindFramebuffer = function (target, fb) {
    if (target === 0x8d40 || target === 0x8ca9) {
      if (!fb) fbNow = 'canvas';
      else {
        if (!fbIds.has(fb)) fbIds.set(fb, fbNext++);
        fbNow = `target#${fbIds.get(fb)}`;
      }
    }
    return bindFb.call(this, target, fb);
  };
  wrap(P, 'viewport', (a) => (vp = `${a[2]}x${a[3]}`));
  const draw = () => {
    C.cur.draws++;
    add(C.cur.passes, `${fbNow} ${vp}`);
  };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) wrap(P, n, draw);
  const bytesOf = (v) => (v && typeof v === 'object' && 'byteLength' in v ? v.byteLength : 0);
  wrap(P, 'bufferData', (a) => (C.cur.buf += typeof a[1] === 'number' ? 0 : bytesOf(a[1])));
  wrap(P, 'bufferSubData', (a) => {
    const v = a[2];
    const per = v && v.BYTES_PER_ELEMENT ? v.BYTES_PER_ELEMENT : 1;
    C.cur.buf += a.length >= 5 && a[4] > 0 ? a[4] * per : a.length >= 4 ? bytesOf(v) - (a[3] ?? 0) * per : bytesOf(v);
  });
  // Where each texture upload came from (the first few named functions of its stack), bytes a frame.
  const upStack = () =>
    String(new Error().stack ?? '')
      .split('\n')
      .slice(3)
      .map((l) => {
        const m = /at (?:async )?([^\s(]+)(?:.*\/([^/:]+):(\d+))?/.exec(l);
        return m && (m[2] ? `${m[1].replace(/^Object\./, '')} ${m[2].replace(/-[A-Za-z0-9_]{8}\.js/, '')}:${m[3]}` : m[1]);
      })
      .filter((n) => n && !/^(Object$|WebGL|wrap|texImage|texSubImage|uploadTexture|setTexture|safeSetTexture|HTML\w*Element\.set|Element\.set|Node\.set|set |<anonymous>)/.test(n))
      .slice(0, 4)
      .join(' < ');
  const texCount = (a) => {
    const src = a[a.length - 1];
    let b;
    if (src && typeof src === 'object' && !('byteLength' in src) && 'width' in src) {
      b = (src.width || 0) * (src.height || 0) * 4;
      C.cur.texSrc += b;
      C.cur.texSrcN++;
    } else {
      // An array source: the rectangle sent (texSubImage2D(t, l, x, y, w, h, f, type, src, offset) passes the whole
      // array with an offset; three's update ranges send one row at a time), four channels of the array's element.
      const arr = a.find((x) => x && typeof x === 'object' && 'byteLength' in x);
      const sub = a.length >= 9 && typeof a[4] === 'number';
      const w = sub ? a[4] : a[3], h = sub ? a[5] : a[4];
      b = arr ? (typeof w === 'number' && typeof h === 'number' ? Math.min(arr.byteLength, w * h * 4 * (arr.BYTES_PER_ELEMENT ?? 1)) : arr.byteLength) : 0;
      C.cur.tex += b;
    }
    if (b >= 4096) add(C.cur.ups, `${a.length >= 9 && typeof a[4] === 'number' ? `sub ${a[4]}x${a[5]}` : `${a[3]}x${a[4]}`} ${upStack()}`, b);
  };
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) wrap(P, n, texCount);
  wrap(P, 'compileShader', () => C.cur.compiles++);
  // GL calls that make the page wait for the card (a link not finished, a read back): any over 4 ms, by where.
  for (const n of ['getProgramParameter', 'getShaderParameter', 'getActiveAttrib', 'getActiveUniform', 'getUniformLocation', 'getAttribLocation', 'readPixels', 'finish', 'getError', 'clientWaitSync', 'getBufferSubData', 'linkProgram']) {
    const f = P[n];
    if (typeof f !== 'function') continue;
    P[n] = function (...a) {
      if (!C.on) return f.apply(this, a);
      const t0 = performance.now();
      const r = f.apply(this, a);
      const ms = performance.now() - t0;
      if (ms > 4) {
        const k = `${n} ${upStack()}`;
        const b = C.cur.waits;
        b[k] = b[k] ?? [0, 0];
        b[k][0]++;
        b[k][1] += ms;
      }
      return r;
    };
  }
  // 2D canvases: paint calls, by canvas.
  const X = CanvasRenderingContext2D.prototype;
  const nameOf = (cv) => {
    if (!cv) return '?';
    if (cv.__censusName) return cv.__censusName;
    const n = `${cv.className || cv.id || (cv.parentElement?.className ?? '').split(' ')[0] || (cv.isConnected ? 'canvas' : 'offscreen')} ${cv.width}x${cv.height}`;
    return n;
  };
  for (const n of ['fillRect', 'clearRect', 'strokeRect', 'drawImage', 'putImageData', 'fillText', 'strokeText', 'fill', 'stroke']) wrap(X, n, function () { add(C.cur.paints, nameOf(this.canvas)); });
  if (w.OffscreenCanvasRenderingContext2D) {
    const O = w.OffscreenCanvasRenderingContext2D.prototype;
    for (const n of ['fillRect', 'clearRect', 'drawImage', 'putImageData', 'fillText', 'fill', 'stroke']) wrap(O, n, function () { add(C.cur.paints, `offscreen ${this.canvas.width}x${this.canvas.height}`); });
  }
  // Workers: messages each way.
  const W = w.Worker;
  if (W) {
    w.Worker = function (url, opts) {
      const wk = new W(url, opts);
      const name = String(url).split('/').pop().replace(/-[A-Za-z0-9_]{8}\.js/, '.js').split('?')[0];
      const post = wk.postMessage.bind(wk);
      wk.postMessage = (...a) => {
        if (C.on) add(C.cur.workerOut, name);
        return post(...a);
      };
      wk.addEventListener('message', () => C.on && add(C.cur.workerIn, name));
      return wk;
    };
    w.Worker.prototype = W.prototype;
  }
  // Same-value DOM writes (a write that changes nothing still costs a mutation and a style check): by where.
  const sameAt = (what) => add(C.cur.same, `${what} ${upStack()}`);
  const hid = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
  Object.defineProperty(HTMLElement.prototype, 'hidden', { ...hid, set(v) { if (C.on && !!v === this.hidden) sameAt('hidden'); hid.set.call(this, v); } });
  const cn = Object.getOwnPropertyDescriptor(Element.prototype, 'className');
  Object.defineProperty(Element.prototype, 'className', { ...cn, set(v) { if (C.on && v === this.className) sameAt('className'); else if (C.on) add(C.cur.flips, `className ${String(this.className).split(' ').slice(0, 2).join('.')} → ${String(v).split(' ').slice(0, 3).join('.')} ${upStack()}`); cn.set.call(this, v); } });
  const sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (k, v) { if (C.on && this.getAttribute(k) === String(v)) sameAt(`@${k}`); else if (C.on && k === 'class') add(C.cur.flips, `@class → ${String(v).split(' ').slice(0, 3).join('.')} ${upStack()}`); return sa.call(this, k, v); };
  // Class changes that did change something, by where (a class flipped every frame is a repaint every frame).
  const TL = w.DOMTokenList.prototype;
  for (const n of ['add', 'remove', 'toggle', 'replace']) {
    const f = TL[n];
    TL[n] = function (...a) {
      const before = C.on ? this.value : null;
      const r = f.apply(this, a);
      if (C.on && this.value !== before) add(C.cur.flips, `classList.${n}(${a[0]}) ${upStack()}`);
      // (add and remove write the attribute even when nothing changed: a mutation and a style check each time)
      else if (C.on && (n === 'add' || n === 'remove')) sameAt(`classList.${n}(${a[0]})`);
      return r;
    };
  }
  const tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  Object.defineProperty(Node.prototype, 'textContent', { ...tc, set(v) { if (C.on && String(v) === this.textContent) sameAt('textContent'); tc.set.call(this, v); } });
  // DOM: every change, by the element's class.
  const cls = (n) => {
    const el = n.nodeType === 1 ? n : n.parentElement;
    if (!el) return '?';
    let e = el;
    for (let i = 0; i < 4 && e; i++, e = e.parentElement) {
      const c = typeof e.className === 'string' ? e.className.split(' ').filter(Boolean)[0] : '';
      if (c) return `${c}${e === el ? '' : ' (inside)'}`;
    }
    return el.tagName.toLowerCase();
  };
  const startDom = () => {
    new MutationObserver((recs) => {
      if (!C.on) return;
      for (const r of recs) add(C.cur.dom, `${cls(r.target)} ${r.type === 'attributes' ? `@${r.attributeName}` : r.type}`);
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  };
  if (document.documentElement) startDom();
  else document.addEventListener('DOMContentLoaded', startDom);
  const watch = () => {
    const el = document.querySelector('.lc-loading');
    if (!el) return false;
    new MutationObserver(() => {
      if (el.dataset.state === 'done' && !C.done) C.done = performance.now();
    }).observe(el, { attributes: true });
    return true;
  };
  if (!watch()) document.addEventListener('DOMContentLoaded', watch);
}

/** Sets the page into a state; returns when the window may start. */
async function enter(page, state) {
  if (state === 'helm') {
    await page.evaluate(() => {
      const lc = window.__lc;
      lc.sea?.takeHelm();
      const b = lc.sea.voyage.boat;
      const a = (b.heading * Math.PI) / 180;
      lc.sea?.sail({ id: 'census', kind: 'shoal', x: b.x - Math.sin(a) * 400, z: b.z - Math.cos(a) * 400 });
    });
    await page.waitForTimeout(2000);
  } else if (state === 'map') {
    await page.mouse.move(720, 450);
    await page.keyboard.press('m');
    await page.waitForTimeout(1500);
    for (let i = 0; i < 20; i++) {
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(2000);
  } else if (state === 'far' || state === 'farpan') {
    // The builder's view zoomed out (no map): six notches of the wheel, about zoom 0.43.
    await page.mouse.move(720, 450);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(2500);
    if (state === 'farpan')
      await page.evaluate(() => {
        const view = window.__lc.view;
        let last = performance.now();
        const push = (t) => {
          const dt = Math.min(0.1, (t - last) / 1000);
          last = t;
          view.pan(-400 * dt, -140 * dt);
          window.requestAnimationFrame(push);
        };
        window.requestAnimationFrame(push);
      });
  } else if (state === 'fly') {
    await page.waitForFunction(() => window.__lc?.ui?.fly?.phase === 'flying', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => window.__lc.ui.fly.testKey?.('KeyW', true));
    await page.waitForTimeout(1500);
  }
}

/** While the window runs (build: a house a second round her fire). */
async function during(page, state) {
  if (state === 'sweep') {
    // The wheel out 20 notches from the builder's view (through the zoomed-out world into the map) and back in.
    await page.mouse.move(720, 450);
    const t0 = Date.now();
    while (Date.now() - t0 < seconds * 1000)
      for (const dir of [1, -1])
        for (let i = 0; i < 20; i++) {
          await page.mouse.wheel(0, 240 * dir);
          await page.waitForTimeout(100);
        }
    return;
  }
  if (state !== 'build') return page.waitForTimeout(seconds * 1000);
  const t0 = Date.now();
  let n = 0, built = 0;
  while (Date.now() - t0 < seconds * 1000) {
    const ok = await page
      .evaluate((n) => {
        const lc = window.__lc;
        const home = lc.nations?.home ?? lc.sea?.voyage?.boat ?? null;
        if (!home) return false;
        const t = lc.terrain();
        const size = Math.round(Math.sqrt(t.height.length));
        const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x & 0xc0) << 12) | ((z & 0xc0) << 14) | ((x & 0x100) << 14) | ((z & 0x100) << 15) | ((x & 0x200) << 15) | ((z & 0x200) << 16);
        for (let r = 2, k = 0; r < 14; r++)
          for (let dz = -r; dz <= r; dz++)
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
              const x = Math.round(home.x) + dx, z = Math.round(home.z) + dz;
              const h = t.height[x + z * size];
              if (!h || lc.world().blocks.has(key(x, h, z))) continue;
              if (k++ < n) continue;
              return lc.edit({ type: 'placeBlock', cell: key(x, h, z), kind: 'house', color: 'auto', from: null });
            }
        return false;
      }, n++)
      .catch(() => false);
    if (ok) built++;
    await page.waitForTimeout(1000);
  }
  console.log(`  (built ${built} houses)`);
}

const SCENE_OF = { home: homeScene, build: homeScene, helm: 'open-sea', map: homeScene, far: homeScene, farpan: homeScene, sweep: homeScene, fly: null };

function table(title, rows, cols) {
  const lines = [`| ${title} | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---:').join('|')}|`];
  for (const r of rows) lines.push(`| ${r[0]} | ${r.slice(1).join(' | ')} |`);
  return lines.join('\n');
}

function report(state, all, extra) {
  // (The window's first frame carries the tool's own start: left out.)
  const frames = all.slice(1);
  const n = frames.length || 1;
  const gpu = frames.map((f) => f.gpu).filter((x) => x >= 0);
  const gaps = frames.map((f) => f.gap), js = frames.map((f) => f.js);
  const md = [];
  md.push(`### ${label} · ${state} (${frames.length} frames${extra ? `, ${extra}` : ''})`);
  md.push(
    `Frame gap median ${pct(gaps, 0.5).toFixed(1)} p95 ${pct(gaps, 0.95).toFixed(1)} worst ${Math.max(...gaps).toFixed(0)} ms, over 25: ${gaps.filter((x) => x > 25).length}, over 33: ${gaps.filter((x) => x > 33).length}. ` +
      `Worst gaps at ${[...frames].sort((a, b) => b.gap - a.gap).slice(0, 4).map((f) => `${f.gap.toFixed(0)}@${((f.t - frames[0].t) / 1000).toFixed(1)}s`).join(' ')}. ` +
      `JS a frame median ${pct(js, 0.5).toFixed(2)} p95 ${pct(js, 0.95).toFixed(2)} worst ${Math.max(...js).toFixed(1)} ms. ` +
      (gpu.length ? `Card a frame median ${pct(gpu, 0.5).toFixed(1)} p95 ${pct(gpu, 0.95).toFixed(1)} worst ${Math.max(...gpu).toFixed(1)} ms. ` : 'Card time: not given. ') +
      `Draws a frame ${(frames.reduce((a, f) => a + f.draws, 0) / n).toFixed(1)}, buffers ${(frames.reduce((a, f) => a + f.buf, 0) / n / 1024).toFixed(1)} KB, array textures ${(frames.reduce((a, f) => a + f.tex, 0) / n / 1024).toFixed(1)} KB, canvas/image textures ${(frames.reduce((a, f) => a + f.texSrcN, 0) / n).toFixed(2)} (${(frames.reduce((a, f) => a + f.texSrc, 0) / n / 1024).toFixed(0)} KB), shader compiles ${frames.reduce((a, f) => a + f.compiles, 0)}.`,
  );
  const agg = (key, awake = 0.02) => {
    const m = new Map();
    for (const f of frames)
      for (const [k, v] of Object.entries(f[key])) {
        const e = m.get(k) ?? { ms: 0, n: 0, on: 0, max: 0 };
        const ms = Array.isArray(v) ? v[1] : v, c = Array.isArray(v) ? v[0] : v;
        e.ms += ms;
        e.n += c;
        if ((Array.isArray(v) ? c > 0 : ms > awake)) e.on++;
        e.max = Math.max(e.max, ms);
        m.set(k, e);
      }
    return [...m].sort((a, b) => b[1].ms - a[1].ms);
  };
  const parts = agg('parts');
  md.push(table('frame part (main.ts)', parts.map(([k, e]) => [k, (e.ms / n).toFixed(3), e.max.toFixed(1), `${Math.round((100 * e.on) / n)}%`]), ['ms a frame', 'worst ms', 'frames > 0.02 ms']));
  // The top parts over time (ms a frame, in 2 s steps): what settles and what never does.
  if (frames.length) {
    const t0 = frames[0].t, steps = Math.ceil((frames[frames.length - 1].t - t0 + 1) / 2000);
    const top = parts.slice(0, 5).map(([k]) => k);
    const rows = top.map((k) => {
      const cells = [];
      for (let i = 0; i < steps; i++) {
        const fs_ = frames.filter((f) => f.t - t0 >= i * 2000 && f.t - t0 < (i + 1) * 2000);
        cells.push(fs_.length ? (fs_.reduce((a, f) => a + (f.parts[k] ?? 0), 0) / fs_.length).toFixed(1) : '-');
      }
      return [k, ...cells];
    });
    md.push(table('part over time (ms a frame)', rows, Array.from({ length: steps }, (_, i) => `${i * 2}s`)));
  }
  const sys = agg('sys');
  md.push(table('life system', sys.map(([k, e]) => [k, (e.ms / n).toFixed(3), e.max.toFixed(1), `${Math.round((100 * e.on) / n)}%`]), ['ms a frame', 'worst ms', 'frames awake (> 0.02 ms)']));
  const counts = (key) => {
    const m = new Map();
    for (const f of frames) for (const [k, v] of Object.entries(f[key])) {
      const e = m.get(k) ?? { c: 0, on: 0 };
      e.c += v;
      e.on++;
      m.set(k, e);
    }
    return [...m].sort((a, b) => b[1].c - a[1].c);
  };
  md.push(table('render target (pass) · viewport', counts('passes').map(([k, e]) => [k, (e.c / n).toFixed(1), `${Math.round((100 * e.on) / n)}%`]), ['draws a frame', 'frames drawn']));
  md.push(table('texture upload from', counts('ups').map(([k, e]) => [k, (e.c / n / 1024).toFixed(1), `${Math.round((100 * e.on) / n)}%`]), ['KB a frame', 'frames']));
  md.push(table('DOM write that changed nothing, from', counts('same').slice(0, 20).map(([k, e]) => [k, (e.c / n).toFixed(2), `${Math.round((100 * e.on) / n)}%`]), ['writes a frame', 'frames']));
  md.push(table('class changed, from', counts('flips').slice(0, 12).map(([k, e]) => [k, (e.c / n).toFixed(2), `${Math.round((100 * e.on) / n)}%`]), ['changes a frame', 'frames']));
  md.push(table('2D canvas painted', counts('paints').map(([k, e]) => [k, (e.c / n).toFixed(1), `${Math.round((100 * e.on) / n)}%`]), ['paint calls a frame', 'frames painted']));
  md.push(table('DOM change', counts('dom').slice(0, 30).map(([k, e]) => [k, (e.c / n).toFixed(2), `${Math.round((100 * e.on) / n)}%`]), ['changes a frame', 'frames changed']));
  const cbs = (key) => agg(key).map(([k, e]) => [k.replace(/\|/g, '/'), (e.n / n).toFixed(2), (e.ms / n).toFixed(3), `${Math.round((100 * e.on) / n)}%`]);
  md.push(table('animation-frame callback', cbs('rafs'), ['calls a frame', 'ms a frame', 'frames']));
  md.push(table('timer / interval fired', cbs('timers'), ['calls a frame', 'ms a frame', 'frames']));
  md.push(table('GL call that waited for the card (> 4 ms)', agg('waits').map(([k, e]) => [k.replace(/\|/g, '/'), e.n, e.ms.toFixed(0), e.max.toFixed(0)]), ['calls', 'ms in all', 'worst ms']));
  md.push(table('worker message', [...counts('workerOut').map(([k, e]) => [`→ ${k}`, (e.c / n).toFixed(2), `${Math.round((100 * e.on) / n)}%`]), ...counts('workerIn').map(([k, e]) => [`← ${k}`, (e.c / n).toFixed(2), `${Math.round((100 * e.on) / n)}%`])], ['messages a frame', 'frames']));
  return md.join('\n\n');
}

const browser = await launchBrowser();
const all = [];
try {
  for (const state of states) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flags.dpr ?? 1) });
    await ctx.addInitScript(hooks);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const q = SCENE_OF[state] === null ? '?empire=new&survey=1&seed=7' : `?empire=new&ready=${SCENE_OF[state]}&seed=7`;
    await page.goto(`http://127.0.0.1:${port}/${q}&quality=0`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__census.done > 0, null, { timeout: 90000, polling: 100 }).catch((e) => {
      throw new Error(`${state}: the loader never went (${errors.join(' | ') || e.message})`);
    });
    await page.waitForTimeout(settle * 1000);
    await enter(page, state);
    let cdp = null;
    if (flags.profile) {
      cdp = await ctx.newCDPSession(page);
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
      await cdp.send('Profiler.start');
    }
    await page.evaluate(() => {
      window.__census.frames = [];
      window.__census.on = true;
    });
    if (flags.passes) await page.evaluate(() => window.__lc.view.profileLive?.(true));
    await during(page, state);
    const passes = flags.passes ? await page.evaluate(() => window.__lc.view.profileLive?.(false)) : null;
    if (passes) console.log(`  passes on the card (ms a frame, each waited for: read for the split): ${Object.entries(passes).filter(([k]) => !k.endsWith('#')).map(([k, v]) => `${k} ${(v / Math.max(1, passes['frames#'] ?? 1)).toFixed(2)}`).join(' | ')}`);
    if (cdp) {
      const { profile } = await cdp.send('Profiler.stop');
      fs.writeFileSync(path.join(out, `${label}-${state}.cpuprofile`), JSON.stringify(profile));
    }
    const frames = await page.evaluate(() => {
      window.__census.on = false;
      return window.__census.frames;
    });
    // The view's own count: draw calls and triangles of the last frame, and the vertices on the card by kind.
    const stats = await page.evaluate(() => {
      const s = window.__lc?.view?.stats?.();
      if (!s) return '';
      const by = s.gpu?.by ?? {};
      const k = (x) => `${(x / 1000).toFixed(0)}k`;
      const kinds = Object.entries(by).filter(([n]) => /^pool:\w+:used$/.test(n)).map(([n, v]) => `${n.split(':')[1]} ${k(v)}`).join(', ');
      const entries = Object.entries(by).filter(([n]) => !n.startsWith('pool:') && !n.startsWith('stream:')).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, v]) => `${n} ${k(v)}`).join(', ');
      const drawn = Object.entries(by).filter(([n]) => /^pool:\w+:drawn$/.test(n)).map(([n, v]) => `${n.split(':')[1]} ${k(v)}`).join(', ');
      return `View: ${s.drawCalls} draw calls, ${(s.triangles / 1e6).toFixed(2)} M triangles; vertices drawn by pool: ${drawn}; pools shown ${by['pool:shown']} veiled ${by['pool:veiled']}; vertices by pool: ${kinds}; by entry: ${entries}.`;
    });
    if (flags.shots) {
      const dir = path.resolve(ROOT, String(flags.shots));
      fs.mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, `${label}-${state}.png`) });
    }
    const md = report(state, frames, errors.length ? `errors ${errors.length}: ${errors[0]}` : '') + (stats ? `\n\n${stats}` : '');
    console.log(md + '\n');
    all.push(md);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
fs.writeFileSync(path.join(out, `${label}.md`), all.join('\n\n---\n\n') + '\n');
console.log(`written ${path.relative(ROOT, path.join(out, `${label}.md`))}`);
