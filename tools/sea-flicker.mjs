#!/usr/bin/env node
/* global requestAnimationFrame, performance, setTimeout, Buffer */
// Does the one world flicker, with the clock running? Plays the page in real time and reads back every
// frame it draws, 90 in a row, while the camera holds perfectly still (four zooms, close to wide) and
// while it pans and zooms slowly. Per pixel it counts blinks: a pixel that goes A B A B over four frames
// in a row (back exactly where it was two frames before, by a clear step each frame), which nothing that
// moves smoothly does (a sail crossing a pixel goes A B C, not A B A B) and a flicker, a z-fight, a
// popping line or a strobing pattern does. A slow pan is moved a whole number of device pixels a frame
// and every frame compared with the last ones shifted by as much, so anything that crawls, pops or
// blinks as the view moves shows the same way. It also counts reversals (the change turning back on
// itself four times or more in the window), shown in the heat map in red: that includes real movement
// (people walking, a flag), so it is for looking, not for passing.
//
// (An earlier check froze the game's clock and compared frames: what flickers in real time, it never saw.)
//
//   tools/turn.sh gpu node tools/sea-flicker.mjs [--label before] [--only still-near] [--frames 90]
//                                               [--ratios 1,2] [--levels sharp,rough] [--time day]
//                                               [--weather rain] [--q "size=256&seed=5&towns=4&mist=1"] [--check]
//                                               [--js "<code run in the page first>"] [--ship]
// --ship looks at the first big ship lying at or coming to a berth (a visiting ship's hull).
//
// Levels (src/render/quality.ts): sharp (the first: super-sampled twice at 1x), ss15 (super-sampled
// one and a half times, where a big 1x screen starts), half (the half-resolution ink), rough (the
// first of the rough levels, fewer pixels than the screen).
//
// Writes, under .context/empire-calm/<label>/: a heat map per case (the frame dimmed; red where the
// change kept reversing, blue where a pixel blinked), a strip of eight consecutive crops of the worst
// spot at 4x, the first frame, and scores.json. --check fails (exit 1) when a case is over its threshold.
//
// The score: of the pixels that are sea or mist in the first frame (the water's blue, the mist's grey), how
// many a million blinked at least once (A B A B, each step at least STEP levels of brightness, the returns
// within SAME). The whole picture's count, the town's own life included, is printed beside it.

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const label = String(flags.label ?? 'run');
const frames = Number(flags.frames ?? 90);
const ratios = String(flags.ratios ?? '1,2').split(',').map(Number);
const levels = String(flags.levels ?? 'sharp,rough').split(',');
const time = flags.time ? String(flags.time) : 'day';
// The weather held (it otherwise changes on its own: rain over the island is not the sea flickering).
const weather = String(flags.weather ?? 'clear');
const outDir = path.join(ROOT, '.context/empire-calm', label);
const WIDTH = 1440, HEIGHT = 900;
/** Levels of brightness (of 255) a change must have to count; a pixel flickers at this many reversals. */
const STEP = 10, SAME = 3, REVERSALS = 4;
/**
 * Thresholds per case kind, sea-and-mist pixels blinking a million (docs/lights/requests/look.md has the
 * runs). Not zero yet: what still blinks there on 2026-12-09 is the town's own life crossing the water
 * (chimney smoke drifting out over it, rowing boats' oars, gulls) and, while panning, the shore's pencil.
 * The sea's surface and the mist themselves blink nowhere. Lower these as those are calmed.
 */
const LIMIT = { still: 300, pan: 2500, zoom: 10000 };
const q = String(flags.q ?? 'size=256&seed=5&towns=4&mist=1');
// The camera's target: the view's own first middle (the first town), or --target x,z.
const T = flags.target ? String(flags.target).split(',').map(Number) : null;
let T2 = null;
const cases = [];
for (const ratio of ratios) {
  for (const level of levels) {
    if (level === 'ss15' && ratio !== 1) continue;
    const at = `${ratio}x-${level}`;
    for (const [name, zoom] of [['close', 5], ['near', 2], ['two', 1], ['wide', 0.5]]) cases.push({ name: `still-${name}-${at}`, kind: 'still', ratio, level, pose: { zoom, target: T } });
    cases.push({ name: `pan-near-${at}`, kind: 'pan', ratio, level, pose: { zoom: 2, target: T }, px: 2 });
    cases.push({ name: `pan-wide-${at}`, kind: 'pan', ratio, level, pose: { zoom: 0.7, target: T }, px: 2 });
    cases.push({ name: `zoom-in-${at}`, kind: 'zoom', ratio, level, pose: { zoom: 1.2, target: T }, rate: 1.0006 });
  }
}
let wanted = cases;
if (flags.only) wanted = wanted.filter((c) => String(flags.only).split(',').some((o) => c.name.includes(o)));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
fs.mkdirSync(outDir, { recursive: true });

/** In the page: reads `n` consecutive frames as the game draws them and keeps the statistics. */
async function capture(page, c, n, crop) {
  return page.evaluate(
    async ({ c, n, crop, STEP, SAME, REVERSALS }) => {
      const lc = window.__lc;
      const canvas = lc.view.canvas;
      const gl = canvas.getContext('webgl2');
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
      const N = W * H;
      const rgba = new Uint8Array(N * 4);
      // This frame and the three before it, each kept lined up with this frame's pixels (-1: not seen).
      let cur = new Int16Array(N), p1 = new Int16Array(N).fill(-1), p2 = new Int16Array(N).fill(-1), p3 = new Int16Array(N).fill(-1);
      const sign = new Int8Array(N), rev = new Uint8Array(N), moved = new Uint8Array(N), blink = new Uint8Array(N);
      let first = null;
      const crops = [];
      const cam = lc.view.getCamera();
      const base = { ...cam, target: [...cam.target] };
      // The screen's right in the world (orbit camera: yaw about y), and device pixels per column.
      const yaw = (cam.yaw * Math.PI) / 180;
      const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
      const devPerCol = (H * cam.zoom) / 48;
      const shiftCols = ((c.px ?? 0) * (c.dir ?? 1)) / devPerCol;
      let shift = 0;
      const gaps = [];
      let last = performance.now();
      await new Promise((done) => {
        let k = 0;
        const step = () => {
          const now = performance.now();
          gaps.push(now - last);
          last = now;
          const fb = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
          gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
          for (let i = 0; i < N; i++) cur[i] = (rgba[i * 4] * 77 + rgba[i * 4 + 1] * 150 + rgba[i * 4 + 2] * 29) >> 8;
          if (!first) first = rgba.slice();
          if (crop && crops.length < 8) {
            const out = new Uint8ClampedArray(crop.w * crop.h * 4);
            for (let y = 0; y < crop.h; y++) for (let x = 0; x < crop.w; x++) {
              const s = ((H - 1 - (crop.y + y)) * W + crop.x + x) * 4, d = (y * crop.w + x) * 4;
              out[d] = rgba[s]; out[d + 1] = rgba[s + 1]; out[d + 2] = rgba[s + 2]; out[d + 3] = 255;
            }
            crops.push(out);
          }
          {
            // A pan: this frame's pixel x shows what was at x + shift last frame (the picture moved by
            // -shift). Each pixel's history moves with the picture first, so it follows the same point.
            const sh = shift;
            if (sh !== 0) {
              for (const arr of [sign, rev, moved, blink, p1, p2, p3]) {
                const blank = arr === p1 || arr === p2 || arr === p3 ? -1 : 0;
                for (let y = 0; y < H; y++) {
                  const row = y * W;
                  if (sh > 0) {
                    arr.copyWithin(row, row + sh, row + W);
                    arr.fill(blank, row + W - sh, row + W);
                  } else {
                    arr.copyWithin(row - sh, row, row + W + sh);
                    arr.fill(blank, row, row - sh);
                  }
                }
              }
            }
            for (let i = 0; i < N; i++) {
              const a = p1[i];
              if (a < 0) continue;
              const d = cur[i] - a;
              if (d >= STEP || d <= -STEP) {
                const s = d > 0 ? 1 : -1;
                if (moved[i] < 255) moved[i]++;
                if (sign[i] !== 0 && sign[i] !== s && rev[i] < 255) rev[i]++;
                sign[i] = s;
                // A B A B: back where it was two frames ago, and the frame before was where three were.
                const b = p2[i], c3 = p3[i];
                if (b >= 0 && c3 >= 0 && Math.abs(cur[i] - b) <= SAME && Math.abs(a - c3) <= SAME && Math.abs(a - b) >= STEP && blink[i] < 255) blink[i]++;
              }
            }
          }
          // The history moves on: the oldest array is reused for the next frame.
          const old = p3;
          p3 = p2;
          p2 = p1;
          p1 = cur;
          cur = old;
          k++;
          if (k >= n) return done();
          // The camera for the next frame.
          if (c.kind === 'pan') {
            const d = shiftCols * k;
            lc.view.setCamera({ target: [base.target[0] + right[0] * d, base.target[1], base.target[2] + right[2] * d] });
            shift = c.px * (c.dir ?? 1);
          } else if (c.kind === 'zoom') {
            lc.view.setCamera({ zoom: base.zoom * c.rate ** k });
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      // The sea and the mist: pixels of the first frame that are the water's blue or the mist's grey
      // (what the score is for; the town's own life, people, sails and smoke, is counted apart).
      let flick = 0, moving = 0, blinked = 0, seaPx = 0, seaBlinked = 0, hot = { v: -1, x: 0, y: 0 };
      for (let i = 0; i < N; i++) {
        if (rev[i] >= REVERSALS) flick++;
        if (moved[i] > 0) moving++;
        if (blink[i] > 0) blinked++;
        const r = first[i * 4], g = first[i * 4 + 1], b = first[i * 4 + 2];
        const sea = (b > r + 25 && b >= g) || (Math.max(r, g, b) - Math.min(r, g, b) < 22 && r > 150);
        if (sea) {
          seaPx++;
          if (blink[i] > 0) seaBlinked++;
        }
      }
      // The worst spot: the block (a tenth of the picture's height, square) with the most blinks, then reversals.
      const B = Math.max(24, Math.round(H / 10));
      for (let by = 0; by + B <= H; by += B / 2) for (let bx = 0; bx + B <= W; bx += B / 2) {
        let s = 0;
        for (let y = by; y < by + B; y += 2) for (let x = bx; x < bx + B; x += 2) s += rev[y * W + x] + 50 * blink[y * W + x];
        if (s > hot.v) hot = { v: s, x: bx, y: H - by - B, w: B, h: B };
      }
      // The heat map: the first frame dimmed, every flickering pixel red (brighter the more), yellow past 10.
      const make = (w, h, fill) => {
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        const img = ctx.createImageData(w, h);
        fill(img.data);
        ctx.putImageData(img, 0, 0);
        return cv;
      };
      const heat = make(W, H, (d) => {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const s = ((H - 1 - y) * W + x), o = (y * W + x) * 4;
          const r = rev[s];
          const g = (first[s * 4] * 77 + first[s * 4 + 1] * 150 + first[s * 4 + 2] * 29) >> 8;
          const dim = 40 + g * 0.45;
          if (blink[s] > 0) { d[o] = 40; d[o + 1] = 140; d[o + 2] = 255; }
          else if (r >= REVERSALS) { d[o] = 255; d[o + 1] = r >= 10 ? 230 : 40; d[o + 2] = 30; }
          else if (r >= 2) { d[o] = dim + 70; d[o + 1] = dim; d[o + 2] = dim; }
          else { d[o] = dim; d[o + 1] = dim; d[o + 2] = dim; }
          d[o + 3] = 255;
        }
      });
      const shot = make(W, H, (d) => {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const s = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4;
          d[o] = first[s]; d[o + 1] = first[s + 1]; d[o + 2] = first[s + 2]; d[o + 3] = 255;
        }
      });
      let strip = null;
      if (crops.length) {
        const k4 = 4, w = crop.w * k4, h = crop.h * k4;
        const cv = document.createElement('canvas');
        cv.width = (w + 4) * crops.length; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.imageSmoothingEnabled = false;
        crops.forEach((px, i) => {
          const one = make(crop.w, crop.h, (d) => d.set(px));
          ctx.drawImage(one, i * (w + 4), 0, w, h);
        });
        strip = cv.toDataURL('image/png');
      }
      gaps.shift();
      gaps.sort((a, b) => a - b);
      lc.view.setCamera(base);
      return {
        W, H,
        perMille: (flick / N) * 1000,
        blinkPpm: (blinked / N) * 1e6,
        seaBlinkPpm: (seaBlinked / Math.max(1, seaPx)) * 1e6,
        seaShare: seaPx / N,
        moving: (moving / N) * 1000,
        hot,
        frameMs: gaps[gaps.length >> 1],
        heat: heat.toDataURL('image/png'),
        shot: shot.toDataURL('image/png'),
        strip,
      };
    },
    { c, n, crop, STEP, SAME, REVERSALS },
  );
}

const server = await startServer();
const browser = await launchBrowser();
const rows = [];
let failed = false;
try {
  for (const ratio of ratios) {
    const mine = wanted.filter((c) => c.ratio === ratio);
    if (!mine.length) continue;
    const { page, errors } = await openPage(browser, `${server.url}/?${q}`, { width: WIDTH, height: HEIGHT, scale: ratio });
    await page.waitForFunction(() => window.__lc?.game?.shape && window.__lc.view, null, { timeout: 180_000 });
    await wait(3000);
    // --js: code run in the page first (place a lighthouse, call a ship…).
    if (flags.js) await page.evaluate(String(flags.js));
    // --ship: look at a big ship lying at or coming to a berth (the first there is, waiting up to a minute).
    if (flags.ship) {
      const at = await page.evaluate(async () => {
        const { shipsAt } = await import('/src/life/ships/visit.ts');
        for (let i = 0; i < 120; i++) {
          const s = shipsAt(window.__lc.view.stage);
          if (s.length) return [s[0].x, s[0].z];
          await new Promise((r) => setTimeout(r, 500));
        }
        return null;
      });
      console.log(at ? `a ship at ${at.map((v) => v.toFixed(1)).join(', ')}` : 'no ship came');
      if (at) T2 = at;
    }
    // The sea by the first town: 22 columns off the view's first middle, the way with the most open water.
    const home = T2 ? [T2[0], 0, T2[1]] : T ? [T[0], 0, T[1]] : await page.evaluate(() => {
      const [cx, , cz] = window.__lc.view.getCamera().target;
      const h = window.__lc.terrain().height, n = Math.round(Math.sqrt(h.length));
      let best = [cx, 0, cz], most = -1;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, x = cx + Math.cos(a) * 22, z = cz + Math.sin(a) * 22;
        let wet = 0;
        for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
          const xx = Math.floor(x + dx), zz = Math.floor(z + dz);
          if (xx >= 0 && zz >= 0 && xx < n && zz < n && h[xx + zz * n] === 0) wet++;
        }
        if (wet > most) [most, best] = [wet, [x, 0, z]];
      }
      return best;
    });
    console.log(`looking at ${home.map((v) => v.toFixed(1)).join(', ')}`);
    // (An empire ignores the URL's weather: its own clock and weather run. Both are held here.)
    const held = { time, weather };
    await page.evaluate(({ time, weather }) => {
      const s = window.__lc.signals;
      s.hold(time);
      s.holdWeather(weather);
      s.settleWeather();
      window.__lc.view.setCamera({ yaw: 45, pitch: 35 });
    }, held);
    const paperAmt = await page.evaluate(async () => (await import('/src/style/look.ts')).LOOK.paper);
    let level = null;
    for (const c of mine) {
      if (c.level !== level) {
        level = c.level;
        // The level's index for this screen (quality.ts qualityLevels).
        const got = await page.evaluate((want) => {
          const all = window.__lc.view.quality().levels;
          const i = want === 'sharp' ? 0 : want === 'ss15' ? all.findIndex((q) => q.superSample === 1.5) : want === 'half' ? all.findIndex((q) => q.halfInk) : all.findIndex((q) => q.rough);
          window.__lc.view.setQuality(i);
          return { i, q: all[i] };
        }, level);
        console.log(`level ${level}: ${JSON.stringify(got)}`);
        await wait(1000);
      }
      await page.evaluate((pose) => window.__lc.view.setCamera(pose), { ...c.pose, target: home });
      await wait(2000);
      // While panning, the paper's tooth (fixed to the screen, as the page is) is held off: the pan's
      // comparison follows the world, and the tooth standing still under it would read as a flicker.
      if (c.kind === 'pan') await page.evaluate(async () => ((await import('/src/style/look.ts')).LOOK.paper = 0));
      const a = await capture(page, c, frames, null);
      // Again, for eight consecutive frames of the worst spot, a quarter of a block across.
      const side = Math.max(32, Math.round(a.hot.w / 2));
      const crop = { x: a.hot.x + Math.round((a.hot.w - side) / 2), y: a.hot.y + Math.round((a.hot.h - side) / 2), w: side, h: side };
      const b = await capture(page, c, 8, crop);
      if (c.kind === 'pan') await page.evaluate(async (v) => ((await import('/src/style/look.ts')).LOOK.paper = v), paperAmt);
      save(path.join(outDir, `${c.name}-heat.png`), a.heat);
      save(path.join(outDir, `${c.name}-frame.png`), a.shot);
      if (b.strip) save(path.join(outDir, `${c.name}-strip.png`), b.strip);
      const limit = LIMIT[c.kind];
      const ok = a.seaBlinkPpm <= limit;
      if (!ok) failed = true;
      rows.push({ name: c.name, kind: c.kind, level: c.level, ratio: c.ratio, seaBlinkPpm: Math.round(a.seaBlinkPpm), seaShare: +a.seaShare.toFixed(2), blinkPpm: Math.round(a.blinkPpm), limit, ok, reversingPerMille: +a.perMille.toFixed(3), moving: +a.moving.toFixed(1), frameMs: +a.frameMs.toFixed(1), hot: a.hot, size: [a.W, a.H] });
      console.log(`${c.name.padEnd(26)} sea and mist blinking ${String(Math.round(a.seaBlinkPpm)).padStart(5)} ppm of ${(a.seaShare * 100).toFixed(0)}% (limit ${limit})  ${ok ? 'ok  ' : 'FAIL'}  whole picture ${String(Math.round(a.blinkPpm)).padStart(6)} ppm  reversing ${a.perMille.toFixed(2).padStart(6)} ‰  changing ${a.moving.toFixed(0).padStart(4)} ‰  frame ${a.frameMs.toFixed(1)} ms  worst at ${a.hot.x},${a.hot.y}`);
    }
    if (errors.length) console.log(`page errors: ${errors.slice(0, 3).join(' | ')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}
fs.writeFileSync(path.join(outDir, 'scores.json'), JSON.stringify(rows, null, 2));
console.log(`\n${outDir}`);
if (flags.check && failed) process.exit(1);
