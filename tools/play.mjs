#!/usr/bin/env node
/* global performance, PerformanceObserver, setTimeout, clearTimeout */
// (Platform 33) What a player feels: the BUILT game played for about a minute without a stop, in real Google Chrome
// (headless, unless a window is asked for), with a real mouse's events (125 a second, not waiting for the page) and keys. The
// suite (tools/frame-stutter.mjs --suite) plays six seconds of one thing and calls the page's own functions; this
// clicks, drags, hovers and turns the wheel, so the preview under the pointer, the buttons' work and a click's delay
// are in it, and the sharpness governor is on as in play.
//
//   town     a grown town and a big fleet: build and remove quickly, pan, zoom, turn
//   voyage   from the town to the helm, a long way fast through new districts, and home
//   fight    her fleet against an outpost and its sloop: turn, fire, ships burning; then its walls and houses blown up
//   cards    the map and the cards, opened and closed
//   houses   the director's own check: 24 clicks for houses in the full harbour, one after another, then ten undos
//   towers, moor, piers   tall towers coming down; sailing in to moor; along the harbour's docks at the helm
//
// For each: frames (median, p95, p99, worst, over 20 ms, over two refreshes), what the worst frames held, the delay
// from an input to the first picture after it as Chrome itself counts it (EventLatency: the event's making to the
// picture on the glass), how far the ground trails the hand in a drag, the governor's levels, and memory.
//
//   VITE_FORUM_URL= VITE_POSTHOG_KEY= npx vite build --outDir <dir>
//   tools/turn.sh gpu node tools/play.mjs --dist <dir> [--port 5433] [--sessions town,voyage,fight,cards]
//        [--width 2560 --height 1440 --dpr 1] [--window [--native]] [--seconds 60] [--rounds 1] [--label l]
//        [--quality n] [--cpu 4] [--profile dir] [--shots dir] [--out file.json]
//   (No window is opened: Chrome's own headless, with the same graphics card and a clock of 60 a second whatever the screen.
//   --window: a real window, for what only this screen can show, 120 a second above all; it comes up in front of whoever is
//   at the Mac, so only when they said so. --native, with it: as large as this screen, at its own pixel ratio.
//   --rounds: the sessions again and again on the same page.
//   --quality: pins the level, the governor off. --cold: every shader new to this Mac, as after a publish that changed
//   them, and when each is first drawn. --inject file: a script put into the page before the game, to count what a
//   question needs counted; what its `__inject()` returns is in --out. --keep dir: the browser's
//   own folder, kept from run to run, as a player who was here before has it. --start: how the page opened too: its marks, its slow frames, what it drew first.
//   --stalls ms: for every longer gap between frames, what each thread of Chrome's was at.
//   --heap: what was made and thrown away, by who made it (it slows the page: not with timings). --page: what the browser itself does for the
//   page, by kind. --layouts [n]: which lines of the game make the page be laid out (or its styles worked out) in the
//   middle of a frame, by asking for a size or a place after something was written: with a build not made small
//   (vite build --minify false). --free: no clock, each
//   frame as soon as the last is done: how many a second there would be on a faster screen.)

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? 'dist'));
const port = Number(flags.port ?? 5433);
const windowed = Boolean(flags.window), native = Boolean(flags.native), dpr = Number(flags.dpr ?? 1);
let W = Number(flags.width ?? 2560), H = Number(flags.height ?? 1440);
const seconds = Number(flags.seconds ?? 60), rounds = Number(flags.rounds ?? 1);
const wanted = String(flags.sessions ?? 'town,voyage,fight,cards').split(',');
const label = String(flags.label ?? 'now');
if (native && !windowed) throw new Error('--native is a window on this screen: say --window too, when nobody is at the Mac');
if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`no build at ${dist}`);

const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
for (const bad of ['uncaughtException', 'unhandledRejection'])
  process.on(bad, (e) => {
    console.error(e);
    process.exit(1);
  });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(t), resolve()));
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});

/** What the fixed work of `install` takes on an M5 on its battery (Low Power Mode), ms: about twice what it takes on the mains. */
const SAME = 0.7;
/** In the page, before the game: every animation frame's start, JS and parts; long inputs; the governor's level. */
function install() {
  const rec = (window.__play = { on: false, done: 0, frames: [], events: [], cur: null, lags: [], drags: [], slow: [], drag: null, marks: [], built: [] });
  const raf = window.requestAnimationFrame.bind(window), now = () => performance.now();
  let queue = [], asked = false, last = 0;
  const run = (t) => {
    asked = false;
    const mine = queue;
    queue = [];
    const t0 = now();
    const f = (rec.cur = { at: t, gap: last ? t - last : 0, js: 0 });
    for (const [id, cb] of mine) if (id) cb(t);
    // (A refresh the pacer drew nothing at is not a frame: the next one's gap is from the last drawn.)
    if (!f.parts && window.__lc?.pacer?.on) {
      rec.cur = null;
      return;
    }
    last = t;
    f.js = now() - t0;
    rec.done++;
    if (!rec.on && f.gap > 34) rec.slow.push([t, f.gap, f.js]);
    if (rec.on) {
      f.level = window.__lc?.quality?.()?.level ?? 0;
      f.every = window.__lc?.pacer?.on ? window.__lc.pacer.every : 0;
      rec.frames.push(f);
      rec.after?.(f);
      if (rec.frames.length % 6 === 0) f.same = same();
    }
    rec.cur = null;
  };
  // A fixed piece of work, timed between frames: a Mac on its battery runs at half the speed of one on the mains, and
  // changes it from one run to the next. What the frames cost is told at one speed as well (`report`).
  const sheet = new Float64Array(2048).map((_, i) => i * 0.37);
  const same = () => {
    const t0 = now();
    let a = 0;
    for (let k = 0; k < 24; k++) for (let i = 0; i < 2048; i++) a += sheet[(i * 7 + k) & 2047] * 0.5 + ((a * 3) & 7);
    sheet[0] = a % 1;
    return now() - t0;
  };
  let next = 1;
  const live = new Map();
  window.requestAnimationFrame = (cb) => {
    const e = [next++, cb];
    live.set(e[0], e);
    queue.push(e);
    if (!asked) {
      asked = true;
      raf(run);
    }
    return e[0];
  };
  window.cancelAnimationFrame = (id) => {
    const e = live.get(id);
    if (e) e[0] = 0;
    live.delete(id);
  };
  window.setInterval(() => live.clear(), 5000);
  const add = (k) => (name, ms) => rec.cur && (((rec.cur[k] ??= {})[name] = (rec.cur[k][name] ?? 0) + ms));
  window.__lcCensus = { part: add('parts'), sys: add('sys') };
  new PerformanceObserver((l) => {
    if (rec.on) for (const e of l.getEntries()) rec.events.push({ name: e.name, at: e.startTime, wait: e.processingStart - e.startTime, work: e.processingEnd - e.processingStart, shown: e.duration });
  }).observe({ type: 'event', durationThreshold: 16, buffered: false });
}

/**
 * --cold: every shader as this Mac has never seen it (a number of this run's own in each), so neither Chrome's cache nor
 * the system's has it: the first visit after a publish that changed the shaders. And which program is first linked and
 * first drawn when.
 */
function coldShaders(salt) {
  const P = window.WebGL2RenderingContext.prototype, rec = window.__play, names = new WeakMap(), of = new WeakMap(), first = (rec.programs = []);
  const source = P.shaderSource, attach = P.attachShader, use = P.useProgram, bind = P.bindFramebuffer, on = P.enable, off = P.disable;
  P.shaderSource = function (sh, src) {
    // (Its name, or what tells it from the others: its length, its defines and its own uniforms' last names.)
    const defs = [...src.matchAll(/#define (\w+)/g)].map((m) => m[1]).filter((d) => !/^(varying|attribute|texture|SHADER_|gl_|in$|out$)/.test(d));
    names.set(sh, `${src.length} [${defs.slice(0, 6).join(' ')}] ${[...src.matchAll(/uniform \w+ (\w+)/g)].map((m) => m[1]).slice(-4).join(' ')}`);
    const frag = /gl_FragCoord|pc_fragColor|layout\s*\(\s*location\s*=\s*0\s*\)\s*out|out (highp |mediump )?vec4/.test(src) && !/gl_Position/.test(src);
    const at = src.search(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/);
    if (at < 0) return source.call(this, sh, src);
    const open = src.indexOf('{', at) + 1;
    const line = frag ? `\nif (gl_FragCoord.x < -${salt.toFixed(3)}) discard;\n` : `\ngl_Position = vec4(${salt.toFixed(3)});\n`;
    return source.call(this, sh, src.slice(0, open) + line + src.slice(open));
  };
  P.attachShader = function (p, sh) {
    of.set(p, `${of.get(p) ?? ''} / ${names.get(sh)}`);
    return attach.call(this, p, sh);
  };
  let program = null, target = null, blend = false;
  const seen = new WeakMap();
  P.useProgram = function (p) {
    program = p;
    return use.call(this, p);
  };
  P.bindFramebuffer = function (t, f) {
    target = f;
    return bind.call(this, t, f);
  };
  P.enable = function (c) {
    if (c === this.BLEND) blend = true;
    return on.call(this, c);
  };
  P.disable = function (c) {
    if (c === this.BLEND) blend = false;
    return off.call(this, c);
  };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
    const draw = P[k];
    P[k] = function (...a) {
      if (program) {
        let m = seen.get(program);
        if (!m) seen.set(program, (m = new Set()));
        const key = `${blend ? 'blend' : 'solid'} ${a[0]}`;
        if (!m.has(key)) {
          m.add(key);
          first.push([performance.now(), of.get(program) ?? '?', key, target ? 'target' : 'page']);
        }
      }
      return draw.apply(this, a);
    };
  }
}

/** In the page, after it: what the hands need to know (where there is room, where a cell is on the screen). */
function hands() {
  const lc = window.__lc, rec = window.__play;
  const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x & 0xc0) << 12) | ((z & 0xc0) << 14) | ((x & 0x100) << 14) | ((z & 0x100) << 15) | ((x & 0x200) << 15) | ((z & 0x200) << 16);
  const home = () => lc.nations.home;
  const size = Math.round(Math.sqrt(lc.terrain().height.length));
  const open = (x, z) => {
    const h = lc.terrain().height[x + z * size];
    return h && !lc.world().blocks.has(key(x, h, z)) ? h : 0;
  };
  /** A town grown by `n` houses round the fire, some of them two and three high, gaps left between. */
  rec.grow = async (n) => {
    let put = 0;
    for (let r = 3; r < 40 && put < n; r++)
      for (let dz = -r; dz <= r && put < n; dz++)
        for (let dx = -r; dx <= r && put < n; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || (dx + dz * 2) % 5 === 0 || dx % 4 === 0) continue;
          const x = Math.round(home().x) + dx, z = Math.round(home().z) + dz, h = open(x, z);
          if (!h) continue;
          for (let up = 0; up < 1 + ((x * 7 + z * 3) % 3); up++) {
            if (!lc.edit({ type: 'placeBlock', cell: key(x, h + up, z), kind: 'house', color: 'auto', from: null })) break;
            put++;
          }
          if (put % 8 === 0) await new Promise((r) => setTimeout(r, 30));
        }
    return put;
  };
  const bare = (x, y) => document.elementFromPoint(x, y)?.tagName === 'CANVAS';
  /** The nth free square of land near the middle of the picture, and where it is on the screen. */
  rec.spot = (n) => {
    const w = window.innerWidth, hh = window.innerHeight, seen = [];
    const hx = Math.round(home().x), hz = Math.round(home().z);
    for (let dz = -26; dz <= 26; dz++)
      for (let dx = -26; dx <= 26; dx++) {
        const h = open(hx + dx, hz + dz);
        if (!h) continue;
        const [x, y] = lc.view.worldToScreen([hx + dx + 0.5, h * 0.8, hz + dz + 0.5]);
        if (!(x > w * 0.15 && x < w * 0.85 && y > hh * 0.15 && y < hh * 0.75)) continue;
        seen.push({ x, y, d: Math.hypot(x - w / 2, y - hh / 2) });
      }
    seen.sort((a, b) => a.d - b.d);
    const from = seen.slice(n);
    return from.find((p) => bare(p.x, p.y)) ?? null;
  };
  /** The free lit square farthest from the fire in the `turn`th of eight ways round it, and where it is on the screen: a house there spreads the light. */
  rec.edge = (turn) => {
    const hx = Math.round(home().x), hz = Math.round(home().z), field = lc.field, at = ((turn % 8) * Math.PI) / 4;
    let best = null, far = 0;
    for (let dz = -60; dz <= 60; dz++)
      for (let dx = -60; dx <= 60; dx++) {
        const d = Math.hypot(dx, dz), off = Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - at), Math.cos(Math.atan2(dz, dx) - at)));
        if (d <= far || off > Math.PI / 8 || field.bytes[hx + dx + (hz + dz) * field.size] !== 2) continue;
        const h = open(hx + dx, hz + dz), cell = key(hx + dx, h, hz + dz);
        if (!h || !lc.game.can({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null }).ok) continue;
        const [x, y] = lc.view.worldToScreen([hx + dx + 0.5, h * 0.8, hz + dz + 0.5]);
        if (x < 60 || x > window.innerWidth - 60 || y < 60 || y > window.innerHeight - 140 || !bare(x, y)) continue;
        far = d;
        best = { x, y, cell, d: +d.toFixed(1) };
      }
    return best;
  };
  // A drag: the ground under the hand as it went down, and at every frame how far from the hand it is drawn.
  window.addEventListener('pointermove', (e) => (rec.hand = { x: e.clientX, y: e.clientY, at: e.timeStamp }), true);
  let world = lc.world(), press = 0;
  window.addEventListener('pointerup', (e) => (press = e.timeStamp), true);
  window.addEventListener('pointerdown', (e) => (rec.down = e.timeStamp), true);
  rec.after = (f) => {
    // The first frame that draws a changed town: from the finger's going up to that frame's own end.
    if (lc.world() !== world) {
      world = lc.world();
      if (press) rec.built.push(performance.now() - press);
      press = 0;
    }
    f.hand = rec.hand ? f.at - rec.hand.at : 0;
    if (rec.drag?.ground && rec.hand) {
      const [x, y] = lc.view.worldToScreen(rec.drag.ground);
      rec.lags.push(Math.hypot(x - rec.hand.x, y - rec.hand.y));
      rec.drag.lag.push(Math.round(rec.lags.at(-1)));
    }
  };
  /** A mortar's blast on the nearest thing still standing within 70 columns of her (an outpost's walls and houses). */
  rec.blast = () => {
    const b = lc.sea?.voyage?.boat, at = (k) => [(k & 63) | ((k >> 12) & 0xc0) | ((k >> 14) & 0x100) | ((k >> 15) & 0x200), (k >> 12) & 63, ((k >> 6) & 63) | ((k >> 14) & 0xc0) | ((k >> 15) & 0x100) | ((k >> 16) & 0x200)];
    let best = null, near = 70;
    for (const [k, v] of lc.world().blocks) {
      if (v.ruin) continue;
      const [x, y, z] = at(k), d = Math.hypot(x - b.x, z - b.z);
      if (d < near) {
        near = d;
        best = [x, y, z];
      }
    }
    if (best) lc.mischief.blastNow([best[0] + 0.5, (best[1] + 0.5) * 0.8, best[2] + 0.5], 1.4);
    return !!best;
  };
  /** A blast at the foot of the tallest tower still whole within 70 columns of her. */
  rec.fell = () => {
    const b = lc.sea?.voyage?.boat, at = (k) => [(k & 63) | ((k >> 12) & 0xc0) | ((k >> 14) & 0x100) | ((k >> 15) & 0x200), (k >> 12) & 63, ((k >> 6) & 63) | ((k >> 14) & 0xc0) | ((k >> 15) & 0x100) | ((k >> 16) & 0x200)];
    const cols = new Map();
    for (const [k, v] of lc.world().blocks) {
      if (v.kind !== 'tower' && v.kind !== 'lighthouse') continue;
      const [x, y, z] = at(k);
      if (Math.hypot(x - (b?.x ?? x), z - (b?.z ?? z)) > 70) continue;
      const c = cols.get(x + z * 1024) ?? { x, z, y, n: 0, ruin: false };
      cols.set(x + z * 1024, { ...c, y: Math.min(c.y, y), n: c.n + 1, ruin: c.ruin || !!v.ruin });
    }
    const best = [...cols.values()].filter((c) => !c.ruin).sort((p, q) => q.n - p.n)[0];
    if (best) lc.mischief.blastNow([best.x + 0.5, (best.y + 0.5) * 0.8, best.z + 0.5], 1.4);
    return best ? best.n : 0;
  };
  /** A drag begins: what is under the hand, and the ground there. */
  rec.grab = (x, y) => {
    const el = document.elementFromPoint(x, y);
    rec.drag = { ground: rec.ground(x, y), on: el ? `${el.tagName}.${String(el.className?.baseVal ?? el.className).slice(0, 40)}` : 'nothing', x, y, lag: [] };
    rec.drags.push(rec.drag);
  };
  /** The ground at a place on the screen (the water's height or the land's, near enough: the view's own ray at y). */
  rec.ground = (x, y) => {
    const { origin: o, dir: d } = lc.view.screenToRay(x, y), t = (0.8 - o[1]) / d[1];
    return [o[0] + d[0] * t, 0.8, o[2] + d[2] * t];
  };
}

const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

/** The mouse and keys, as the machine's own: moves go off on the clock, whether or not the page has answered. */
function driver(page, cdp) {
  let x = W / 2, y = H / 2, buttons = 0;
  const send = (type, more = {}) => cdp.send('Input.dispatchMouseEvent', { type, x, y, buttons, ...more }).catch(() => {});
  const names = { left: 1, right: 2 };
  // (A move says which button is held, as the machine's do: without it Chrome lets go of the page's hold on the pointer,
  // and whatever tag lies under the hand swallows the drag.)
  const held = () => (buttons & 1 ? 'left' : buttons & 2 ? 'right' : 'none');
  const d = {
    get at() {
      return { x, y };
    },
    async to(tx, ty, ms) {
      const sx = x, sy = y, t0 = performance.now();
      for (;;) {
        const k = Math.min(1, (performance.now() - t0) / Math.max(1, ms)), e = k * k * (3 - 2 * k);
        x = sx + (tx - sx) * e;
        y = sy + (ty - sy) * e;
        void send('mouseMoved', { button: held() });
        if (k >= 1) return;
        await wait(8);
      }
    },
    /** Evenly, as a hand in the middle of a drag. */
    async steady(vx, vy, ms) {
      const sx = x, sy = y, t0 = performance.now();
      for (;;) {
        const t = Math.min(ms, performance.now() - t0);
        x = sx + (vx * t) / 1000;
        y = sy + (vy * t) / 1000;
        void send('mouseMoved', { button: held() });
        if (t >= ms) return;
        await wait(8);
      }
    },
    async down(button = 'left') {
      buttons |= names[button];
      await send('mousePressed', { button, clickCount: 1 });
    },
    async up(button = 'left') {
      buttons &= ~names[button];
      await send('mouseReleased', { button, clickCount: 1 });
    },
    async click(button = 'left') {
      void d.down(button);
      await wait(60);
      void d.up(button);
    },
    async wheel(dy, n, every) {
      for (let i = 0; i < n; i++) {
        void send('mouseWheel', { deltaX: 0, deltaY: dy });
        await wait(every);
      }
    },
  };
  return d;
}

const mark = (page, name) => page.evaluate((name) => window.__play.marks.push([performance.now(), name]), name);
/** Runs `steps` round and round until `ms` have gone. */
async function round(ms, steps) {
  const t0 = performance.now();
  for (let i = 0; performance.now() - t0 < ms; i++) await steps[i % steps.length](i);
}
async function button(page, m, ui) {
  const box = await page.evaluate((ui) => {
    const b = [...document.querySelectorAll(`[data-ui="${ui}"]`)].map((e) => e.getBoundingClientRect()).find((r) => r.width > 0);
    return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null;
  }, ui);
  if (!box) return false;
  await m.to(box.x, box.y, 180);
  await m.click();
  return true;
}

/** At the helm W sails and A and D turn her; the mouse only looks and aims (Sea, 2026-12-23). */
async function turning(page, key, meanwhile) {
  await page.keyboard.down(key);
  await meanwhile();
  await page.keyboard.up(key);
}
const SESSIONS = {
  town: {
    q: 'ready=harbour-full&debug=1',
    async before(page) {
      const n = await page.evaluate(() => window.__play.grow(180));
      await page.evaluate(() => document.querySelector('[data-item="house"], .lc-house')?.click());
      await wait(3000);
      return `${n} houses put before`;
    },
    async run(page, m, ms) {
      const spots = [];
      const build = async (k) => {
        await mark(page, 'build');
        for (let i = 0; i < 9; i++) {
          const p = await page.evaluate((n) => window.__play.spot(n), (k * 5 + i * 3) % 40);
          if (!p) return;
          await m.to(p.x, p.y, 170);
          await m.click();
          spots.push(p);
          await wait(40);
        }
      };
      const remove = async () => {
        await mark(page, 'remove');
        for (const p of spots.splice(0).slice(-5)) {
          await m.to(p.x, p.y - 8, 170);
          await m.click('right');
          await wait(60);
        }
      };
      const pan = async (k) => {
        await mark(page, 'pan');
        for (const [vx, vy] of k % 2 ? [[1100, 200], [-1100, -200]] : [[-900, -350], [900, 350]]) {
          await m.to(W / 2 - vx * 0.35, H / 2 - vy * 0.35, 200);
          await m.down();
          await page.evaluate(({ x, y }) => window.__play.grab(x, y), m.at);
          await m.steady(vx, vy, 700);
          await page.evaluate(() => (window.__play.drag = null));
          await m.up();
          await wait(350);
        }
      };
      const zoom = async () => {
        await mark(page, 'zoom');
        await m.to(W / 2, H / 2, 150);
        await m.wheel(-120, 8, 45);
        await wait(300);
        await m.wheel(120, 16, 45);
        await wait(300);
        await m.wheel(-120, 8, 45);
        await wait(300);
      };
      const turn = async (k) => {
        await mark(page, 'turn');
        const s = k % 2 ? 1 : -1;
        await m.to(W / 2 - s * 300, H / 2, 150);
        await m.down('right');
        await m.steady(s * 700, 0, 900);
        await m.steady(-s * 700, 60, 900);
        await m.up('right');
        await wait(250);
      };
      const hover = async () => {
        await mark(page, 'hover');
        await m.to(W * 0.3, H * 0.4, 200);
        await m.to(W * 0.7, H * 0.6, 1200);
        await m.to(W * 0.35, H * 0.6, 900);
      };
      await round(ms, [build, hover, remove, pan, zoom, build, turn, pan]);
    },
  },
  // The full harbour as it opens; `ms` is how long the clicks and the undos may take, all told.
  houses: {
    q: 'ready=harbour-full&debug=1',
    async before(page) {
      await page.evaluate(() => document.querySelector('[data-item="house"], .lc-house')?.click());
      await wait(3000);
      return '';
    },
    async run(page, m, ms) {
      const each = ms / 34;
      await mark(page, 'build');
      for (let i = 0; i < 24; i++) {
        const t = performance.now(), p = await page.evaluate((n) => window.__play.spot(n), (i * 7) % 40);
        if (!p) continue;
        await m.to(p.x, p.y, each * 0.5);
        await m.click();
        await wait(Math.max(0, each - (performance.now() - t)));
      }
      await mark(page, 'undo');
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Meta+z');
        await wait(each);
      }
    },
  },
  voyage: {
    q: 'ready=harbour-full&debug=1',
    async before(page) {
      const n = await page.evaluate(() => window.__play.grow(120));
      await wait(3000);
      return `${n} houses put before`;
    },
    async run(page, m, ms) {
      await mark(page, 'helm');
      await page.evaluate(() => window.__lc.sea.takeHelm());
      await wait(ms * 0.05);
      await mark(page, 'sail');
      await page.keyboard.down('w');
      // Her own speed first; then on at 12 columns a second toward the far corner, as a fast ship with the wind.
      await page.evaluate(
        ({ from, till }) => {
          const lc = window.__lc, v = lc.sea.voyage, t0 = performance.now(), size = Math.round(Math.sqrt(lc.terrain().height.length));
          const goal = { x: v.boat.x < size / 2 ? size * 0.8 : size * 0.2, z: v.boat.z < size / 2 ? size * 0.8 : size * 0.2 };
          let last = t0;
          const push = (t) => {
            const dt = Math.min(0.05, (t - last) / 1000), b = v.boat;
            last = t;
            if (t - t0 > till) return;
            if (t - t0 > from) {
              const tx = goal.x - b.x, tz = goal.z - b.z, tl = Math.hypot(tx, tz) || 1;
              const open = (dx, dz) => [1, 2, 3, 4, 5].every((k) => !v.solid?.(b.x + dx * k, b.z + dz * k));
              for (const deg of [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 130, -130]) {
                const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
                const dx = (tx / tl) * c - (tz / tl) * s, dz = (tx / tl) * s + (tz / tl) * c;
                if (!open(dx, dz)) continue;
                b.x += dx * 12 * dt;
                b.z += dz * 12 * dt;
                b.heading = ((((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360) + 360) % 360;
                break;
              }
            }
            window.requestAnimationFrame(push);
          };
          window.requestAnimationFrame(push);
        },
        { from: ms * 0.15, till: ms * 0.7 },
      );
      await round(ms * 0.65, [
        () => turning(page, 'd', () => wait(600)),
        () => m.steady(300, 20, 900),
        () => turning(page, 'a', () => wait(600)),
        () => m.steady(-300, -20, 900),
      ]);
      await page.keyboard.up('w');
      await mark(page, 'home');
      await page.keyboard.press('Escape');
      await wait(ms * 0.05);
      await page.keyboard.press('h');
      await wait(ms * 0.1);
      await m.to(W / 2, H / 2, 200);
      await m.wheel(-120, 6, 60);
      await wait(ms * 0.08);
    },
  },
  fight: {
    q: 'ready=place-outpost&debug=1',
    async before(page) {
      await page.evaluate(() => window.__lc.sea?.takeHelm());
      await wait(2000);
      return '';
    },
    async run(page, m, ms) {
      await mark(page, 'close');
      await page.keyboard.down('w');
      await wait(ms * 0.12);
      await page.keyboard.up('w');
      await mark(page, 'fight');
      const until = performance.now() + ms * 0.5;
      let k = 0;
      while (performance.now() < until) {
        const s = k++ % 2 ? -1 : 1;
        await turning(page, s > 0 ? 'd' : 'a', () => m.steady(s * 420, 0, 900));
        await m.click();
        await wait(100);
      }
      // The place's walls and houses: a mortar's blast a second and a half apart, each where the last left some standing.
      await mark(page, 'blow up');
      const till = performance.now() + ms * 0.3;
      while (performance.now() < till) {
        await page.evaluate(() => window.__play.blast?.());
        await m.steady(200, 0, 400);
        await m.click();
        await m.steady(-200, 0, 400);
        await wait(200);
      }
    },
  },
  // A young town, houses put at the light's edge one after another: the light spreads from each, and the mist with it.
  edge: {
    q: 'ready=first-block&debug=1',
    async before(page) {
      await page.evaluate(() => document.querySelector('[data-item="house"], .lc-house')?.click());
      await wait(3000);
      return `${await page.evaluate(() => window.__lc.lights?.blocks)} Blocks`;
    },
    async run(page, m, ms) {
      const till = performance.now() + ms;
      for (let k = 0; performance.now() < till; k++) {
        const p = await page.evaluate((k) => window.__play.edge(k * 3), k);
        if (!p) continue;
        await mark(page, 'edge');
        await m.to(p.x, p.y, 200);
        await m.click();
        await wait(120);
      }
    },
  },
  // Tall towers coming down whole, one after another.
  towers: {
    q: 'ready=tower-falls&debug=1',
    async before(page) {
      await page.evaluate(() => window.__lc.sea?.takeHelm());
      await wait(2000);
      return '';
    },
    async run(page, m, ms) {
      const till = performance.now() + ms;
      while (performance.now() < till) {
        await mark(page, `falls ${await page.evaluate(() => window.__play.fell())}`);
        await m.steady(160, 0, 1500);
        await m.steady(-160, 0, 1500);
        await wait(800);
      }
    },
  },
  // At the helm off a dock of hers: E, and she sails in and ties up.
  moor: {
    q: 'ready=moor-in&debug=1',
    async before(page) {
      await page.evaluate(() => window.__lc.sea?.takeHelm());
      await wait(2000);
      return '';
    },
    async run(page, m, ms) {
      await mark(page, 'before');
      await wait(ms * 0.1);
      await mark(page, 'moors');
      await page.keyboard.press('e');
      await wait(ms * 0.9);
    },
  },
  // At the helm along the harbour's own docks, four columns off them, at a harbour's pace: the piers are always near.
  piers: {
    q: 'ready=harbour-full&debug=1',
    async before(page) {
      await page.evaluate(() => window.__lc.sea?.takeHelm());
      await wait(2000);
      return '';
    },
    async run(page, m, ms) {
      await mark(page, 'along the docks');
      const n = await page.evaluate((till) => {
        const lc = window.__lc, v = lc.sea.voyage, b = v.boat, R = 40, S = 2 * R + 1;
        const x0 = Math.floor(b.x), z0 = Math.floor(b.z), far = new Int16Array(S * S).fill(-1), q = [];
        for (let i = 0; i < S * S; i++) if (v.solid(x0 - R + (i % S) + 0.5, z0 - R + Math.floor(i / S) + 0.5)) far[i] = q.push(i) && 0;
        for (let k = 0; k < q.length; k++)
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const x = (q[k] % S) + dx, z = Math.floor(q[k] / S) + dz, j = x + z * S;
            if (x >= 0 && z >= 0 && x < S && z < S && far[j] < 0) far[j] = far[q[q.push(j) && k]] + 1;
          }
        // The water four columns off anything, the nearest next each time.
        const left = new Set(q.filter((i) => far[i] === 4)), way = [];
        let at = R + R * S;
        while (left.size && way.length < 140) {
          let best = -1, bd = 1e9;
          for (const i of left) {
            const d = Math.hypot((i % S) - (at % S), Math.floor(i / S) - Math.floor(at / S));
            if (d < bd) [best, bd] = [i, d];
          }
          left.delete(best);
          way.push([x0 - R + (best % S) + 0.5, z0 - R + Math.floor(best / S) + 0.5]);
          at = best;
        }
        const t0 = performance.now();
        const sail = (t) => {
          if (t - t0 > till) return;
          const along = Math.max(0, ((t - t0) / 1000) * 4) % (way.length - 1), i = Math.floor(along), [p, r] = [way[i], way[i + 1]];
          b.x = p[0] + (r[0] - p[0]) * (along - i);
          b.z = p[1] + (r[1] - p[1]) * (along - i);
          b.heading = ((((Math.atan2(-(r[0] - p[0]), -(r[1] - p[1])) * 180) / Math.PI) % 360) + 360) % 360;
          window.requestAnimationFrame(sail);
        };
        window.requestAnimationFrame(sail);
        return way.length;
      }, ms);
      await mark(page, `along the docks, ${n} columns of them`);
      await wait(ms);
    },
  },
  cards: {
    q: 'ready=harbour-full&debug=1',
    async before(page) {
      const n = await page.evaluate(() => window.__play.grow(120));
      await wait(3000);
      return `${n} houses put before`;
    },
    async run(page, m, ms) {
      const card = (ui) => async () => {
        await mark(page, ui);
        if (await button(page, m, ui)) {
          await wait(900);
          await page.keyboard.press('Escape');
          await wait(400);
        }
      };
      const map = async () => {
        await mark(page, 'map');
        await page.keyboard.press('m');
        await wait(1800);
        await m.to(W / 2, H / 2, 150);
        await m.wheel(-120, 6, 50);
        await m.down();
        await m.steady(-900, 200, 700);
        await m.up();
        await wait(300);
        await m.wheel(120, 8, 50);
        await wait(300);
        await page.keyboard.press('m');
        await wait(1500);
      };
      await round(ms, [map, card('almanac-open'), card('missions-open'), card('gold-open'), card('asks-open'), card('blocks-open')]);
    },
  },
};

const PAGE = new Set(['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'HitTest', 'IntersectionObserverController::computeIntersections', 'MinorGC', 'MajorGC', 'V8.GC_MC_INCREMENTAL', 'FunctionCall', 'FireAnimationFrame', 'EventDispatch', 'TimerFire', 'RunTask', 'UpdateLayerTree', 'CompositeLayers', 'HandlePostMessage', 'GPUTask', 'RasterTask', 'ImageDecodeTask']);
/** What only holds another event of the trace. */
const WRAPS = /^(ThreadController active|WorkerThread active|ThreadControllerImpl::RunTask|ProxyMain|WebFrameWidgetImpl|Blink\.Animate|PageAnimator|FrameRequestCallback|AsyncTask Run|v8\.callFunction|TimerBase::run|ScopedBlockingCall|TimerFire|HandlePostMessage)/;
/** (--stalls) For every gap between two animation frames over `most` ms: what each thread of Chrome's was at, the longest first. */
function stalls(beats, long, names, most) {
  beats.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (let i = 1; i < beats.length; i++) {
    const [from, who] = beats[i - 1], to = beats[i][0];
    if (to - from < most * 1000) continue;
    const by = new Map();
    for (const ev of long) {
      const in_ = Math.min(to, ev.ts + ev.dur) - Math.max(from, ev.ts);
      if (in_ < 700 || WRAPS.test(ev.name)) continue;
      const t = `${ev.pid}:${ev.tid}`, what = `${ev.name}${ev.args?.src_func ? ` ${ev.args.src_func}` : ''}`;
      if (!by.has(t)) by.set(t, new Map());
      const m = by.get(t), at = `${what} ${(in_ / 1000).toFixed(0)} from ${((ev.ts - from) / 1000).toFixed(0)}`;
      m.set(at, in_);
    }
    out.push({ at: (from - beats[0][0]) / 1e6, ms: (to - from) / 1000, who: [...by].map(([t, m]) => `${t === who ? 'THE PAGE' : `${names.get(Number(t.split(':')[0])) ?? ''} ${names.get(t) ?? t}`}: ${[...m].sort((a, b) => b[1] - a[1]).slice(0, t === who ? 24 : 5).map(([k]) => k).join(', ')}`) });
  }
  // (And the page's garbage collections, those that held it up: a small one is MinorGC, a full one's end MajorGC.)
  const page = beats[0]?.[1];
  const gc = long.filter((ev) => `${ev.pid}:${ev.tid}` === page && /^(MinorGC|MajorGC)$/.test(ev.name)).map((ev) => `${ev.name} ${(ev.dur / 1000).toFixed(0)} at ${((ev.ts - beats[0][0]) / 1e6).toFixed(1)} s (${((ev.args.usedHeapSizeBefore ?? 0) / 1048576).toFixed(0)} to ${((ev.args.usedHeapSizeAfter ?? 0) / 1048576).toFixed(0)} MB)`);
  if (gc.length) out.push({ at: 0, ms: 0, who: [`collections over 3 ms: ${gc.join(', ')}`] });
  return out;
}
/** Chrome's own account of every input (its making to its picture on the glass) and of every frame, from its trace. */
async function startTrace(cdp) {
  const live = new Map(), inputs = [], frames = {}, page = {}, long = [], beats = [], names = new Map(), forced = new Map(), turns = [], threads = new Map();
  const take = (e) => {
    for (const ev of e.value) {
      if (flags.stalls) {
        if (ev.name === 'FireAnimationFrame') beats.push([ev.ts, `${ev.pid}:${ev.tid}`]);
        else if (ev.ph === 'M' && (ev.name === 'thread_name' || ev.name === 'process_name')) names.set(ev.name === 'thread_name' ? `${ev.pid}:${ev.tid}` : ev.pid, ev.args.name);
        if (ev.ph === 'X' && ev.dur > (/^(V8|v8)/.test(ev.name) ? 700 : 3000)) long.push(ev);
      }
      // (--page: what the browser itself does for the page, which no script's time holds.)
      if (flags.page && ev.ph === 'M' && ev.name === 'thread_name') names.set(`${ev.pid}:${ev.tid}`, ev.args.name);
      // (And by thread: a worker's turns, in the processor's time.)
      if (flags.page && ev.ph === 'X' && /^(TimerFire|HandlePostMessage|FireAnimationFrame)$/.test(ev.name)) {
        const id = `${ev.pid}:${ev.tid}`, t = threads.get(id) ?? threads.set(id, [0, 0, new Map()]).get(id), ms = (ev.tdur ?? ev.dur ?? 0) / 1000, five = Math.floor(ev.ts / 5e6);
        t[0]++;
        t[1] += ms;
        t[2].set(five, (t[2].get(five) ?? 0) + ms);
      }
      if (ev.ph === 'X' && PAGE.has(ev.name)) {
        const p = (page[ev.name] ??= [0, 0, 0]);
        p[0]++;
        p[1] += (ev.dur ?? 0) / 1000;
        p[2] = Math.max(p[2], (ev.dur ?? 0) / 1000);
      }
      if (ev.ph === 'X' && ev.name === 'FireAnimationFrame' && ev.tdur !== undefined) turns.push([ev.ts, ev.dur / 1000, ev.tdur / 1000]);
      if (flags.layouts && ev.ph === 'X' && (ev.name === 'Layout' || ev.name === 'UpdateLayoutTree')) {
        const stack = ev.args?.beginData?.stackTrace ?? [];
        if (stack.length) {
          const at = stack.slice(0, 3).map((c) => `${c.functionName || '(anon)'} ${String(c.url).split('/').at(-1)}:${c.lineNumber}`).join(' < ');
          const f = forced.get(at) ?? forced.set(at, [0, 0, 0]).get(at);
          f[0]++;
          f[1] += (ev.dur ?? 0) / 1000;
          f[2] = Math.max(f[2], (ev.dur ?? 0) / 1000);
        }
      }
      if (ev.name === 'EventLatency') {
        const id = `${ev.pid}:${ev.id ?? ev.id2?.local ?? ev.id2?.global}`;
        if (ev.ph === 'b') live.set(id, ev);
        else if (ev.ph === 'e') {
          const b = live.get(id);
          live.delete(id);
          const type = b?.args?.event_latency?.event_type ?? ev.args?.event_latency?.event_type;
          if (b && type) inputs.push([type, (ev.ts - b.ts) / 1000]);
        }
      } else if (ev.name === 'PipelineReporter' && (ev.ph === 'b' || ev.ph === 'e')) {
        const s = ev.args?.chrome_frame_reporter?.state ?? ev.args?.frame_reporter?.state;
        if (s) frames[s] = (frames[s] ?? 0) + 1;
      }
    }
  };
  cdp.on('Tracing.dataCollected', take);
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['input', 'cc', 'benchmark', 'latency', ...(flags.page ? ['devtools.timeline'] : []), ...(flags.layouts ? ['devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] : []), ...(flags.stalls ? ['devtools.timeline', 'toplevel', 'gpu', 'viz', 'v8', 'blink', 'base', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.compile', 'disabled-by-default-v8.stack_trace'] : [])], excludedCategories: ['*'], recordMode: 'recordContinuously' }, transferMode: 'ReportEvents' });
  return async () => {
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.end');
    await done;
    cdp.off('Tracing.dataCollected', take);
    return { inputs, frames, page, forced, turns, threads: [...threads].map(([id, [n, ms, by]]) => [names.get(id) ?? id, n, ms, [...by].sort((a, b) => a[0] - b[0]).map(([, v]) => v)]), stalls: flags.stalls ? stalls(beats, long, names, Number(flags.stalls) || 30) : [] };
  };
}

const pct = (a, p) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
};
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-');
const spread = (a) => `p50 ${f1(pct(a, 0.5))} p95 ${f1(pct(a, 0.95))} p99 ${f1(pct(a, 0.99))} worst ${f1(Math.max(0, ...a))}`;
const top = (o, n) => Object.entries(o ?? {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' ');
const listed = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ');

// (Chrome's Energy Saver holds every page to 30 frames a second once the battery is at 20 percent: off here, unless
// --saver asks for it as a player on a low battery has it. 0 off, 1 below the threshold, 2 on battery.)
const profileDir = flags.keep ? path.resolve(String(flags.keep)) : fs.mkdtempSync(path.join(os.tmpdir(), 'lc-play-'));
fs.mkdirSync(profileDir, { recursive: true });
fs.writeFileSync(path.join(profileDir, 'Local State'), JSON.stringify({ performance_tuning: { battery_saver_mode: { state: flags.saver ? 2 : 0 } } }));
if (!flags.keep) process.on('exit', () => fs.rmSync(profileDir, { recursive: true, force: true }));
// (The browser itself at the page's pixel ratio too: on a 2x laptop a 2560 x 1440 page at 1x was put together at 5120 x 2880,
// 350 MB of pictures and eleven million pixels a frame that a 1x screen never sees.)
const launch = (view) => chromium.launchPersistentContext(profileDir, {
  ...view,
  channel: 'chrome',
  headless: !windowed,
  args: ['--disable-blink-features=AutomationControlled', '--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion', '--no-first-run', '--enable-precise-memory-info', ...(native ? ['--start-maximized'] : [`--force-device-scale-factor=${dpr}`]), ...(flags.free ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])],
});
const out = [];
for (const name of wanted) {
  const s = SESSIONS[name];
  if (!s) throw new Error(`no session ${name} (${Object.keys(SESSIONS).join(', ')})`);
  const ctx = await launch(native ? { viewport: null } : { viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  await ctx.addInitScript(install);
  if (flags.inject) await ctx.addInitScript({ path: path.resolve(String(flags.inject)) });
  if (flags.cold) await ctx.addInitScript(coldShaders, 1000 + Math.random() * 9000);
  // (The page takes this browser for a player's: nothing of it may leave the machine. Its analytics never hear of it.)
  await ctx.route((url) => url.hostname !== '127.0.0.1', (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`  page error: ${String(e).slice(0, 200)}`));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&opening=0&${s.q}${flags.quality !== undefined ? `&quality=${flags.quality}` : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__play.done > 0 && window.__lc?.view, null, { timeout: 60000, polling: 100 });
  if (flags.start) await wait(8000);
  if (native) [W, H] = await page.evaluate(() => [window.innerWidth, window.innerHeight]);
  await page.evaluate(hands);
  const started = await page.evaluate(() => {
    const p = window.__play;
    return { programs: [...(p.programs ?? [])], marks: performance.getEntriesByType('mark').map((m) => [m.name, m.startTime]), slow: [...p.slow] };
  });
  if (flags.start) {
    console.log(`\n[${label}] ${name}, from the page's opening: ${started.marks.map(([n, t]) => `${n} ${(t / 1000).toFixed(2)}`).join(', ')}`);
    console.log(`    frames over 34 ms (at, gap, js): ${started.slow.map(([t, g, j]) => `${(t / 1000).toFixed(2)} s ${g.toFixed(0)}/${j.toFixed(0)}`).join(', ')}`);
    for (const [at, prog, how, where] of started.programs) console.log(`    first drawn at ${(at / 1000).toFixed(2)} s: ${prog}, ${how}, ${where}`);
  }
  const note = await s.before(page);
  const cdp = await ctx.newCDPSession(page);
  const m = driver(page, cdp);
  if (flags.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) });
  await wait(3000);
  for (let r = 0; r < rounds; r++) {
    if (flags.profile) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
      await cdp.send('Profiler.start');
    }
    if (flags.heap) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const stop = await startTrace(cdp);
    const before = await worked(ctx);
    await page.evaluate(() => {
      const p = window.__play;
      for (const k of ['frames', 'events', 'lags', 'drags', 'marks', 'built']) p[k].length = 0;
      p.on = true;
    });
    await s.run(page, m, seconds * 1000);
    const got = await page.evaluate(() => {
      const p = window.__play;
      p.on = false;
      const g = window.__lc.view.stats?.();
      return { frames: p.frames, events: p.events, lags: p.lags, drags: p.drags, marks: p.marks, built: p.built, programs: p.programs ?? [], injected: window.__inject?.() ?? null, heap: performance.memory?.usedJSHeapSize ?? 0, blocks: window.__lc.world().blocks.size, card: g?.bytes ?? null, screen: [window.innerWidth, window.innerHeight, window.devicePixelRatio] };
    });
    const after = await worked(ctx);
    const trace = await stop();
    if (flags.profile) {
      const { profile } = await cdp.send('Profiler.stop');
      fs.mkdirSync(path.resolve(String(flags.profile)), { recursive: true });
      fs.writeFileSync(path.join(path.resolve(String(flags.profile)), `${label}-${name}${r || ''}.cpuprofile`), JSON.stringify(profile));
    }
    for (const g of trace.stalls) console.log(`  a gap of ${g.ms.toFixed(0)} ms at ${g.at.toFixed(1)} s\n      ${g.who.join('\n      ')}`);
    if (flags.page) console.log(`  the browser's own work for the page, a frame: ${Object.entries(trace.page).sort((a, b) => b[1][1] - a[1][1]).map(([k, [n, ms, most]]) => `${k} ${(ms / got.frames.length).toFixed(3)} ms (${(n / got.frames.length).toFixed(2)}, worst ${most.toFixed(1)})`).join(', ')}`);
    if (flags.page) console.log(`  by thread, the processor's time a frame: ${trace.threads.sort((a, b) => b[2] - a[2]).map(([who, n, ms, by]) => `${who} ${(ms / got.frames.length).toFixed(2)} ms (${n} turns; of every five seconds ${by.map((v) => (v / 1000).toFixed(2)).join(' ')})`).join(', ')}`);
    // (--page: a frame's script by the clock, and by the processor's own count of this thread: what lies between, it stood
    // waiting, for another thread or because the Mac had given its place to something else.)
    if (trace.turns.length) {
      const off = trace.turns.map(([, d, c]) => d - c), long = trace.turns.filter(([, d]) => d > 14).sort((a, b) => b[1] - a[1]);
      console.log(`  a frame's script stood still: ${spread(off)} ms, ${f1(off.reduce((a, b) => a + b, 0) / off.length)} on average; of the ${long.length} over 14 ms, ${long.filter(([, , c]) => c < 14).length} were under it by the processor's count; the longest (clock/processor) ${long.slice(0, 12).map(([, d, c]) => `${d.toFixed(0)}/${c.toFixed(0)}`).join(' ')}`);
    }
    if (flags.layouts) {
      const all = [...trace.forced].sort((a, b) => b[1][1] - a[1][1]);
      console.log(`  laid out in the middle of a frame: ${all.reduce((a, [, f]) => a + f[0], 0)} times in ${got.frames.length} frames, ${f1(all.reduce((a, [, f]) => a + f[1], 0))} ms in all`);
      for (const [at, [n, ms, most]] of all.slice(0, Number(flags.layouts) || 20)) console.log(`    ${f1(ms).padStart(7)} ms ${String(n).padStart(5)} times, worst ${f1(most).padStart(4)}  ${at}`);
    }
    if (flags.heap) thrown((await cdp.send('HeapProfiler.stopSampling')).profile, got.frames.length);
    if (flags.shots) {
      fs.mkdirSync(path.resolve(String(flags.shots)), { recursive: true });
      await page.screenshot({ path: path.join(path.resolve(String(flags.shots)), `${label}-${name}${r || ''}.png`) });
    }
    report(name, r, note, got, trace, after && before && { page: after.renderer - before.renderer, card: after.GPU - before.GPU });
  }
  await ctx.close();
}
if (flags.out) fs.writeFileSync(path.resolve(String(flags.out)), JSON.stringify(out));
process.exit(0);

/** The bytes a frame a heap profile saw made, whether kept or not: by the function that made them, and the one that asked it. */
function thrown(profile, frames) {
  const own = new Map(), all = new Map();
  const walk = (n, path) => {
    const f = n.callFrame, name = `${f.functionName || '(anon)'}:${f.lineNumber + 1}`;
    if (n.selfSize) {
      const who = [name, ...path.slice(0, 3)].join(' < ');
      own.set(who, (own.get(who) ?? 0) + n.selfSize);
      for (const p of new Set([name, ...path])) all.set(p, (all.get(p) ?? 0) + n.selfSize);
    }
    for (const c of n.children) walk(c, [name, ...path]);
  };
  walk(profile.head, []);
  const kb = (x) => (x / 1024 / frames).toFixed(2);
  const list = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `    ${kb(v)} KB a frame  ${k}`).join('\n');
  console.log(`  made a frame: ${kb([...own.values()].reduce((a, b) => a + b, 0))} KB; by who made it:\n${list(own, 45)}\n  and under whom:\n${list(all, 60)}`);
}

/**
 * What the page's processes and Chrome's graphics process have done so far: instructions carried out, as macOS
 * counts them for each process (`proc_pid_rusage`). Unlike any time, a count of instructions is the same whatever
 * else loads the machine. Null elsewhere.
 */
async function worked(ctx) {
  try {
    const { processInfo } = await (await ctx.browser().newBrowserCDPSession()).send('SystemInfo.getProcessInfo');
    const read = `import ctypes,struct,sys
lib=ctypes.CDLL('/usr/lib/libproc.dylib')
for p in sys.argv[1:]:
  b=ctypes.create_string_buffer(512)
  lib.proc_pid_rusage(int(p),4,b)
  print(struct.unpack_from('<34Q',b.raw,16)[29])`;
    return Object.fromEntries(
      ['renderer', 'GPU'].map((type) => {
        const ids = processInfo.filter((p) => p.type === type).map((p) => String(p.id));
        return [type, execFileSync('python3', ['-c', read, ...ids], { encoding: 'utf8' }).trim().split('\n').reduce((a, l) => a + Number(l), 0)];
      }),
    );
  } catch {
    return null;
  }
}

function report(name, r, note, got, trace, cpu) {
  const fr = got.frames.slice(1), gaps = fr.map((f) => f.gap), js = fr.map((f) => f.js), beat = Math.min(...fr.map((f) => (f.every ? 1 / f.every : 1))) * pct(gaps, 0.1);
  const phase = (at) => got.marks.filter((k) => k[0] <= at).at(-1)?.[1] ?? '';
  console.log(`\n[${label}] ${name}${rounds > 1 ? ` round ${r + 1}` : ''}: ${got.screen.join(' x ')}, ${fr.length} frames in ${f1(gaps.reduce((a, b) => a + b, 0) / 1000)} s = ${f1((fr.length * 1000) / gaps.reduce((a, b) => a + b, 0))} a second (the screen's beat ${f1(beat)} ms); ${got.blocks} blocks; ${note}`);
  console.log(`  frame ${spread(gaps)}; over 20 ms ${gaps.filter((g) => g > 20).length}, over 34 ms ${gaps.filter((g) => g > 34).length}; uneven (a beat or more from the last) ${gaps.filter((g, i) => i && Math.abs(g - gaps[i - 1]) > beat * 0.7).length}`);
  // (The mean: the page's clock tells tenths of a millisecond.)
  const same = fr.flatMap((f) => (f.same === undefined ? [] : [f.same])), pace = same.reduce((a, b) => a + b, 0) / same.length / SAME || 1;
  console.log(`  js    ${spread(js)}; at one speed of the processor (its fixed work took ${pace.toFixed(2)} of the usual) p50 ${f1(pct(js, 0.5) / pace)} p95 ${f1(pct(js, 0.95) / pace)}`);
  // (The figure another job on this machine moves least: the same build gives it again within three in a hundred, or a little over when badly held up.)
  if (cpu) console.log(`  work a frame (hardly moved by what else runs on this Mac): the page ${(cpu.page / fr.length / 1e6).toFixed(1)} million instructions, Chrome's graphics process ${(cpu.card / fr.length / 1e6).toFixed(1)}`);
  const mean = (k) => {
    const sum = {};
    for (const f of fr) for (const [n, ms] of Object.entries(f[k] ?? {})) sum[n] = (sum[n] ?? 0) + ms / fr.length;
    return sum;
  };
  const parts = mean('parts'), sys = mean('sys');
  console.log(`  mean a frame by the clock: ${listed(parts, 8)} | ${listed(sys, Number(flags.sys ?? 8))}`);
  // (What makes a frame long: each part's time in the slowest tenth of them, over what it is in the middle of them all.)
  const slow = fr.filter((f) => f.js >= pct(js, 0.9)), middle = [...fr].sort((x, y) => x.js - y.js).slice(Math.floor(fr.length * 0.3), Math.ceil(fr.length * 0.7));
  const over = (k) => {
    const sum = {};
    for (const [list, sign] of [[slow, 1], [middle, -1]]) for (const f of list) for (const [n, ms] of Object.entries(f[k] ?? {})) sum[n] = (sum[n] ?? 0) + (sign * ms) / list.length;
    return sum;
  };
  console.log(`  the slowest tenth, ${f1(slow.reduce((n, f) => n + f.js, 0) / slow.length)} ms each, over the middle's ${f1(middle.reduce((n, f) => n + f.js, 0) / middle.length)}: ${listed(over('parts'), 12)} | ${listed(over('sys'), 8)}`);
  const by = new Map();
  for (const f of fr) (by.get(phase(f.at)) ?? by.set(phase(f.at), []).get(phase(f.at))).push(f);
  for (const [k, list] of by) console.log(`    ${k.padEnd(14)} ${String(list.length).padStart(5)} frames, ${spread(list.map((f) => f.gap))}, over 20 ms ${list.filter((f) => f.gap > 20).length}; js ${spread(list.map((f) => f.js))}`);
  const kinds = new Map();
  for (const [t, ms] of trace.inputs) (kinds.get(t) ?? kinds.set(t, []).get(t)).push(ms);
  console.log(`  input to picture (Chrome's count): ${[...kinds].map(([k, a]) => `\n    ${k.padEnd(24)} ${String(a.length).padStart(5)}, ${spread(a)}`).join('') || 'none'}`);
  const press = got.events.filter((e) => /pointerdown|pointerup|contextmenu|^click$/.test(e.name));
  const kindsE = new Map();
  for (const e of press) (kindsE.get(e.name) ?? kindsE.set(e.name, []).get(e.name)).push(e);
  for (const [k, a] of kindsE) console.log(`    ${k.padEnd(14)} waited ${spread(a.map((e) => e.wait))}; its work ${spread(a.map((e) => e.work))}; shown ${spread(a.map((e) => e.shown))}`);
  if (got.built.length) console.log(`    a click to the end of the frame that draws the changed town: ${got.built.length}, ${spread(got.built)}`);
  if (got.lags.length) console.log(`    the ground trails the hand in a drag: ${spread(got.lags)} px`);
  for (const d of got.drags) if (Math.max(...d.lag) > 20) console.log(`      from ${Math.round(d.x)}, ${Math.round(d.y)} on ${d.on}: ${d.lag.filter((_, i) => i % 5 === 0).join(' ')}`);
  console.log(`  frames by Chrome: ${JSON.stringify(trace.frames)}`);
  const levels = [];
  for (const f of fr) if (levels.at(-1)?.[1] !== f.level || levels.at(-1)?.[2] !== f.every) levels.push([((f.at - fr[0].at) / 1000).toFixed(1), f.level, f.every]);
  console.log(`  sharpness level: ${levels.map(([t, l, e]) => `${l}${e ? ` every ${e}` : ''} from ${t} s`).join(', ')}; heap ${(got.heap / 1048576).toFixed(0)} MB`);
  // (The longest single turn each part and each of life's systems took, over 5 ms, and how many of its turns were.)
  const most = {};
  for (const f of fr) for (const o of [f.parts, f.sys]) for (const [k, v] of Object.entries(o ?? {})) if (v > 5) most[k] = [Math.max(most[k]?.[0] ?? 0, v), (most[k]?.[1] ?? 0) + 1];
  console.log(`  longest turns: ${Object.entries(most).sort((x, y) => y[1][0] - x[1][0]).slice(0, 16).map(([k, [v, n]]) => `${k} ${v.toFixed(0)} (${n})`).join(', ')}`);
  // (A frame is late for the one before it, whose work held it up: that one's work first, then its own.)
  const held = (f) => (f ? `js ${f1(f.js)}: ${top(f.parts, 5)} | ${top(f.sys, 4)}` : '');
  for (const [i, f] of [...fr.entries()].sort((a, b) => b[1].gap - a[1].gap).slice(0, Number(flags.worst ?? 8))) console.log(`    ${f1(f.gap)} ms at ${((f.at - fr[0].at) / 1000).toFixed(1)} s (${phase(f.at)}), after ${held(fr[i - 1])}; itself ${held(f)}`);
  for (const [at, prog, how, where] of got.programs) if (at > got.marks[0][0]) console.log(`    first drawn at ${((at - fr[0].at) / 1000).toFixed(2)} s (${phase(at)}): ${prog}, ${how}, ${where}`);
  out.push({ label, name, round: r, cpu, parts, sys, screen: got.screen, gaps, js, inputs: trace.inputs, chrome: trace.frames, built: got.built, lags: got.lags, levels, heap: got.heap, marks: got.marks, events: got.events, injected: got.injected });
}
