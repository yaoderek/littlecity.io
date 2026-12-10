/* global performance, requestAnimationFrame */
// Fly mode over the one world (The Lights), flown hard with real keys and mouse in a headless browser,
// checked every half second. Prints each failure and a count; exits 1 on any.
//
//   tools/turn.sh gpu node tools/fly-check.mjs [only…]       e.g. `… fly-check.mjs across reload`
//   (--q "size=256&seed=5&towns=4&mist=1" by default: the one world under its stand-in mist)
//
// Pictures go to .context/fly-check/. After every sample: the eye is a number, inside its box, above the
// water and the land, not inside a building, and the flat map never shows under the eye; no frame over a
// quarter of a second. After every landing: the builder's view is down (the tray back) over the world,
// above the flat map's zoom, and stays put. (The stitched sea's cases, regions, focus changes, sailing and
// the wall of mist round the known sea, went with the lattice.)
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags, positional: only } = parseArgs(process.argv.slice(2));
const Q = String(flags.q ?? 'size=256&seed=5&towns=4&mist=1');
const OUT = path.join(ROOT, '.context/fly-check');
fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(path.join(OUT, 'samples.jsonl'), { force: true });
const W = 1440, H = 900;

const failures = [];
const fail = (where, what) => {
  failures.push(`${where}: ${what}`);
  console.log(`  FAIL ${where}: ${what}`);
};

/** Installed in the page: samples and checks (window.__fc). */
function install() {
  const SOLID = new Set(['house', 'tower', 'lighthouse', 'marble', 'pillar', 'windmill', 'dock', 'wall']);
  const fc = {
    gap: 0,
    last: performance.now(),
    async init() {
      fc.key = (await import('/src/core/grid.ts')).key;
    },
    flatStart() {
      const c = window.__lc.view.canvas;
      return (24 * Math.max(1, c.clientWidth / c.clientHeight)) / (48 * 1.5);
    },
    size() {
      return Math.round(Math.sqrt(window.__lc.terrain().height.length));
    },
    sample() {
      const lc = window.__lc, d = lc.ui.fly.debug();
      const fails = [];
      const r = { phase: d.phase, eye: d.eye && d.eye.map((v) => +v.toFixed(2)), speed: +d.speed.toFixed(1), gap: Math.round(fc.gap) };
      fc.gap = 0;
      const e = d.eye;
      if (e) {
        if (!e.every(Number.isFinite) || !Number.isFinite(d.yaw) || !Number.isFinite(d.pitch)) fails.push(`eye not a number ${JSON.stringify(e)}`);
        if (d.phase === 'flying' && d.box) for (let a = 0; a < 3; a++) if (e[a] < d.box.lo[a] - 0.01 || e[a] > d.box.hi[a] + 0.01) fails.push(`eye outside its box on axis ${a}: ${e[a].toFixed(2)} not in ${d.box.lo[a].toFixed(2)}..${d.box.hi[a].toFixed(2)}`);
        if (e[1] < 0.5) fails.push(`eye under the water's surface (y ${e[1].toFixed(2)})`);
        const n = fc.size(), x = Math.floor(e[0]), z = Math.floor(e[2]);
        if (x >= 0 && z >= 0 && x < n && z < n) {
          const h = lc.terrain().height[x + z * n] ?? 0;
          r.ground = +(h * 0.8).toFixed(2);
          if (e[1] < h * 0.8 - 0.01) fails.push(`eye inside the land (y ${e[1].toFixed(2)} under ${(h * 0.8).toFixed(2)})`);
          const b = lc.world().blocks.get(fc.key(x, Math.floor(e[1] / 0.8), z));
          if (b && SOLID.has(b.kind)) fails.push(`eye inside a ${b.kind}`);
        }
      }
      if (r.gap > 250 && d.phase === 'flying') fails.push(`a frame of ${r.gap} ms`);
      return { r, fails };
    },
  };
  const tick = () => {
    const now = performance.now();
    fc.gap = Math.max(fc.gap, now - fc.last);
    fc.last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__fc = fc;
  return fc.init();
}

const server = await startServer();
const browser = await launchBrowser();

async function open(opts = {}) {
  const { page, errors } = await openPage(browser, `${server.url}/?${Q}`, { width: W, height: H, ...opts });
  await page.waitForFunction(() => window.__lc?.ui?.fly && window.__lc?.game?.shape, null, { timeout: 180000 });
  await page.waitForTimeout(2500);
  await page.evaluate(install);
  return { page, errors };
}

/** Samples every `every` ms for `ms`, checking each; screenshots every other sample. */
async function watch(page, where, ms, every = 500) {
  const t0 = Date.now();
  let i = 0;
  const seen = [];
  while (Date.now() - t0 < ms) {
    await page.waitForTimeout(every);
    const { r, fails } = await page.evaluate(() => window.__fc.sample());
    seen.push(r);
    fs.appendFileSync(path.join(OUT, 'samples.jsonl'), `${JSON.stringify({ where, t: Date.now() - t0, ...r })}\n`);
    for (const f of fails) fail(`${where} @${((Date.now() - t0) / 1000).toFixed(1)}s`, f);
    if (i % 2 === 0) await page.screenshot({ path: path.join(OUT, `${where}-${String(i).padStart(2, '0')}.png`) });
    i++;
  }
  return seen;
}

const fly = (page) => page.evaluate(() => window.__lc.ui.fly.debug());
async function takeOff(page, where) {
  await page.mouse.move(W / 2, H / 2);
  await page.keyboard.press('f');
  await watch(page, `${where}-in`, 1200, 200);
  const d = await fly(page);
  if (d.phase !== 'flying') fail(where, `not flying after taking off (${d.phase})`);
  return d;
}
async function maxSpeed(page) {
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
}
async function hold(page, keys, where, ms) {
  for (const k of keys) await page.keyboard.down(k);
  const seen = await watch(page, where, ms);
  for (const k of keys) await page.keyboard.up(k);
  return seen;
}
/** Lands and checks the builder's view it lands in. */
async function land(page, where, fromMap = false) {
  await page.keyboard.press('Escape');
  await watch(page, `${where}-out`, 1100, 250);
  let was = null;
  for (let i = 0; i < 8; i++) {
    const now = await page.evaluate(() => {
      const lc = window.__lc;
      if (lc.ui.fly.phase !== 'off') return null;
      const c = lc.view.getCamera();
      return [c.target[0], c.target[2], c.zoom];
    });
    if (now && was && (Math.hypot(now[0] - was[0], now[1] - was[1]) > 1 || Math.abs(now[2] - was[2]) > 0.02)) fail(where, `the builder's view jumped after landing, from ${was.map((n) => n.toFixed(1))} to ${now.map((n) => n.toFixed(1))}`);
    if (now) was = now;
    await page.waitForTimeout(150);
  }
  const v = await page.evaluate(() => {
    const lc = window.__lc, cam = lc.view.getCamera(), n = window.__fc.size();
    return {
      phase: lc.ui.fly.phase,
      target: cam.target,
      zoom: cam.zoom,
      least: window.__fc.flatStart(),
      mapOn: lc.view.nav?.map?.().on ?? null,
      inWorld: cam.target[0] >= -48 && cam.target[2] >= -48 && cam.target[0] <= n + 48 && cam.target[2] <= n + 48,
      flying: document.querySelector('.lc-flying') !== null,
    };
  });
  if (v.phase !== 'off') fail(where, `still ${v.phase} after landing`);
  if (!v.inWorld) fail(where, `the builder's view landed off the world (target ${v.target.map((n) => n.toFixed(1))})`);
  // (Taken off from the flat map, it lands back where it was: the map.)
  if (!fromMap && v.zoom < v.least * 0.99) fail(where, `landed drawn back over the flat map (zoom ${v.zoom.toFixed(2)})`);
  // (The map is what the landing pose asks for: back on the map from the map, down in 3D otherwise.)
  if (v.mapOn !== null && v.mapOn !== fromMap) fail(where, `landed ${v.mapOn ? 'on the map' : 'in the 3D view'} (zoom ${v.zoom.toFixed(2)})`);
  if (v.flying) fail(where, 'the tray is still put away');
  await page.screenshot({ path: path.join(OUT, `${where}-landed.png`) });
  return v;
}
const errorsOf = (where, errors) => {
  for (const e of errors.slice(0, 3)) fail(where, `page error: ${e.split('\n')[0]}`);
};

const scenarios = {
  /** Up from the first town, out over the sea at full speed, round, and down. */
  async across() {
    const { page, errors } = await open();
    await takeOff(page, 'across');
    await maxSpeed(page);
    await hold(page, ['KeyW'], 'across-out', 6000);
    await hold(page, ['KeyW', 'KeyA'], 'across-turn', 3000);
    await hold(page, ['KeyW', 'Space'], 'across-up', 2000);
    await hold(page, ['KeyW', 'ShiftLeft'], 'across-down', 4000);
    await land(page, 'across');
    errorsOf('across', errors);
    await page.context().close();
  },
  /** From the far zoom (the flat map) straight into fly mode, and down again. */
  async fromMap() {
    const { page, errors } = await open();
    await page.evaluate(() => window.__lc.view.setCamera({ zoom: 0.2 }));
    await page.waitForTimeout(800);
    await takeOff(page, 'map');
    await hold(page, ['KeyW'], 'map-fly', 3000);
    await land(page, 'map', true);
    errorsOf('fromMap', errors);
    await page.context().close();
  },
  /** Off the world's edge as far as it lets the eye go. */
  async edge() {
    const { page, errors } = await open();
    await takeOff(page, 'edge');
    await page.evaluate(() => window.__lc.ui.fly.testPlace?.([10, 6, 10], 135, 0));
    await maxSpeed(page);
    await hold(page, ['KeyW'], 'edge-out', 6000);
    await land(page, 'edge');
    errorsOf('edge', errors);
    await page.context().close();
  },
  /** A reload in the middle of a flight comes back in the builder's view. */
  async reload() {
    const { page, errors } = await open();
    await takeOff(page, 'reload');
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(800);
    await page.keyboard.up('KeyW');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.ui?.fly && window.__lc?.game?.shape, null, { timeout: 180000 });
    await page.waitForTimeout(2000);
    await page.evaluate(install);
    const v = await fly(page);
    if (v.phase !== 'off') fail('reload', `fly mode is ${v.phase} after a reload`);
    await takeOff(page, 'reload-again');
    await land(page, 'reload-again');
    errorsOf('reload', errors);
    await page.context().close();
  },
};

try {
  for (const [name, run] of Object.entries(scenarios)) {
    if (only.length && !only.includes(name)) continue;
    console.log(`${name}…`);
    try {
      await run();
    } catch (e) {
      fail(name, `the run broke: ${String(e?.message ?? e).split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(failures.length ? `\n${failures.length} failure(s)` : '\nno failures');
process.exitCode = failures.length ? 1 : 0;
