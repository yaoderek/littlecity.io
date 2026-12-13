#!/usr/bin/env node
/* global performance, requestAnimationFrame */
// tools/turn.sh gpu node tools/freeze-check.mjs [trader|raid ...] [--url http://127.0.0.1:5302] [--profile] [--seconds 5] [--top 25]
//
// The two moments where Empire once froze for 1.6–1.8 s (docs/lights/art-3.md, fix 3; platform order 02):
//   trader  `?empire=new&ready=trader`: her cog moored at the pier, her blocks bought ("Buy 18 blocks").
//   raid    `?empire=new&ready=raid`: the raid out, a house block placed beside a house of the town.
// Each is played in the built game (serve it first: `npx vite build`, `npx vite preview --port 5302
// --strictPort --host 127.0.0.1`), at 1440 × 900, 1×, on the real graphics card, frame rate capped by the
// display (what a player gets). Prints the longest frame of the moment itself (one beginning within its
// first second), the longest in the `--seconds` after it (and when it fell), the frames over 34 and 50 ms,
// and with --profile what ran in the longest busy stretch after the moment (Chromium's sampling profiler; ms
// including what each function called; build with `--minify false` to read the names). Exits 1 if a
// moment's own longest frame is 50 ms or more.
//
//   --hook     the moment by window.__lc (towns.deal, edit) instead of the pointer, as a player does
//   --review   trader: the art review's steps before the deal (close up on her and back, the card read)
//   --shots    a page.screenshot 350 ms after and every 900 ms, as the review took its pictures
//
// The 1.6–1.8 s frame was the page's first AudioContext, built inside the first tap that reached the
// sound system (src/life/sound/context.ts): the browser starting its audio service and the sound device,
// 100–400 ms alone, about a second with other browsers sounding on the Mac. It is made as the page loads
// now. Run this with nothing else using the graphics card or the sound, or its numbers are the machine's.
import { chromium } from 'playwright';

const argv = process.argv.slice(2);
const flags = {};
const moments = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) flags[a.slice(2)] = true;
    else flags[a.slice(2)] = argv[++i];
  } else moments.push(a);
}
if (!moments.length) moments.push('trader', 'raid');
const base = String(flags.url ?? 'http://127.0.0.1:5302');
const seconds = Number(flags.seconds ?? 5);
const top = Number(flags.top ?? 25);

// The real graphics card (a software renderer gives false timings), as tools/perf.mjs --vsync launches it.
const ARGS = ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal', '--enable-precise-memory-info'];
const browser = await chromium.launch({ headless: true, args: ARGS });
let failed = false;

/** Starts recording every frame's start (rAF timestamps) in the page. */
const recordFrames = (page) =>
  page.evaluate(() => {
    const w = window;
    w.__fc = { t: [], on: true };
    const step = (now) => {
      if (!w.__fc.on) return;
      w.__fc.t.push(now);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

const moment = {
  // A launch (ready=launch): nothing is done; the cog slides down the ways within ten seconds of the open.
  async launchWait() {},
  launch(page) {
    return page.evaluate(() => ({ at: performance.now(), what: 'watched: the cog launched by the scene' }));
  },
  async traderWait(page) {
    await page.waitForFunction(() => !!window.__lc?.towns?.here?.(), null, { timeout: 60000, polling: 250 });
    // A moment for the camera and her mooring to settle.
    await page.waitForTimeout(1500);
  },
  async trader(page) {
    if (!flags.hook) {
      if (flags.review) {
        // As the art review went (docs/lights/art-3.md, run 1): close up on her, back, the card read a while.
        const home = await page.evaluate(() => window.__lc.view.getCamera());
        await page.evaluate((h) => window.__lc.view.setCamera({ target: h.target, zoom: 4.4 }), home);
        await page.waitForTimeout(4000);
        await page.evaluate((h) => window.__lc.view.setCamera(h), home);
        await page.waitForTimeout(1200);
        const b = await page.locator('[data-ui="trader"]').boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
        await page.waitForTimeout(250);
        await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await page.waitForTimeout(3700);
      } else await page.click('[data-ui="trader"]', { timeout: 10000 });
      const btn = page.locator('[data-ui="deal-0"]');
      await btn.waitFor({ timeout: 10000 });
      const what = await btn.textContent();
      const at = await page.evaluate(() => performance.now());
      await btn.click();
      return { at, what: `card button clicked: ${what}` };
    }
    return page.evaluate(() => {
      const here = window.__lc.towns.here();
      const i = here.deals.findIndex((d) => !d.done && d.kind === 'sell-blocks');
      const k = i >= 0 ? i : here.deals.findIndex((d) => !d.done);
      const at = performance.now();
      const r = window.__lc.towns.deal(k);
      return { at, what: `deal ${k} (${here.deals[k]?.kind}): ${JSON.stringify(r).slice(0, 120)}` };
    });
  },
  async raidWait(page) {
    // The raid out (the rules have it under way), then a little while for the sail to lie off.
    await page.waitForFunction(() => window.__lc?.lights?.raiding != null, null, { timeout: 60000, polling: 250 });
    await page.waitForTimeout(2000);
  },
  async raid(page) {
    if (!flags.hook) {
      // As a player: a click on the ground beside a house of the town, the build tray as it opens (a house).
      const spot = await page.evaluate(() => {
        const lc = window.__lc;
        const keyX = (k) => (k & 63) | ((k >> 12) & 0xc0);
        const keyY = (k) => (k >> 12) & 63;
        const keyZ = (k) => ((k >> 6) & 63) | ((k >> 14) & 0xc0);
        const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
        const w = lc.world(), h = lc.terrain().height, n = Math.round(Math.sqrt(h.length));
        const ground = (x, z) => h[x + z * n];
        const cam = lc.view.getCamera().target;
        const houses = [...w.blocks].filter(([k, b]) => b.kind === 'house' && keyY(k) === ground(keyX(k), keyZ(k)));
        houses.sort(([a], [b]) => Math.hypot(keyX(a) - cam[0], keyZ(a) - cam[2]) - Math.hypot(keyX(b) - cam[0], keyZ(b) - cam[2]));
        for (const [k] of houses) {
          const x = keyX(k), y = keyY(k), z = keyZ(k);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const X = x + dx, Z = z + dz;
            if (ground(X, Z) !== y || w.blocks.has(key(X, y, Z)) || !lc.lights || !window.__lc.field?.clear?.(X, Z)) continue;
            const [sx, sy] = lc.view.worldToScreen([X + 0.5, y, Z + 0.5]);
            if (sx > 100 && sx < 1340 && sy > 120 && sy < 760) return { x: X, y, z: Z, sx, sy, cell: key(X, y, Z), blocks: w.blocks.size };
          }
        }
        return null;
      });
      if (spot) {
        await page.mouse.move(spot.sx, spot.sy, { steps: 3 });
        await page.waitForTimeout(150);
        const at = await page.evaluate(() => performance.now());
        await page.mouse.click(spot.sx, spot.sy);
        await page.waitForTimeout(100);
        const made = await page.evaluate((c) => window.__lc.world().blocks.get(c)?.kind ?? null, spot.cell);
        return { at, what: `click at ${spot.x},${spot.y},${spot.z} (screen ${Math.round(spot.sx)},${Math.round(spot.sy)}): ${made ?? 'nothing'} there after it` };
      }
      console.log('  (no spot beside a house on screen: placed by the hook)');
    }
    return page.evaluate(() => {
      const lc = window.__lc;
      const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
      const keyX = (k) => (k & 63) | ((k >> 12) & 0xc0);
      const keyY = (k) => (k >> 12) & 63;
      const keyZ = (k) => ((k >> 6) & 63) | ((k >> 14) & 0xc0);
      const w = lc.world();
      const houses = [...w.blocks].filter(([, b]) => b.kind === 'house').map(([k]) => k);
      for (const h of houses) {
        const x = keyX(h), y = keyY(h), z = keyZ(h);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const c = key(x + dx, y, z + dz);
          if (w.blocks.has(c)) continue;
          const at = performance.now();
          if (lc.edit({ type: 'placeBlock', cell: c, kind: 'house', color: 'auto', from: null })) return { at, what: `house placed at ${x + dx},${y},${z + dz} (raiding ${lc.lights.raiding})` };
        }
      }
      return { at: performance.now(), what: 'no house could be placed' };
    });
  },
};

for (const name of moments) {
  if (!moment[name]) throw new Error(`freeze-check: no moment '${name}' (trader, raid, launch)`);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      /* none */
    }
    // Every AudioContext the page builds: when, and how long its constructor held the page.
    const Real = window.AudioContext;
    window.__acMade = [];
    if (typeof Real === 'function')
      window.AudioContext = class extends Real {
        constructor(...a) {
          const t = performance.now();
          super(...a);
          window.__acMade.push([Math.round(t), Math.round(performance.now() - t)]);
        }
      };
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(`${base}/?empire=new&ready=${name}&weather=clear`, { waitUntil: 'load' });
  const cdp = flags.profile ? await page.context().newCDPSession(page) : null;
  if (cdp) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  }
  await page.waitForFunction(() => !!window.__lc, null, { timeout: 60000 });
  // The frames while waiting are recorded too, so a stall of the scene's own shows apart from the moment's.
  await recordFrames(page);
  await moment[`${name}Wait`](page);
  if (cdp) await cdp.send('Profiler.start');
  const state = () => page.evaluate(() => { const e = window.__lc.lights; return `chapter ${e.chapter}, raidDue ${e.raidDue === null ? '-' : Math.round(e.raidDue)}, raiding ${e.raiding}, gold ${Math.round(e.gold)}, goal "${document.querySelector('[data-ui="goal-line"]')?.textContent ?? ''}"`; });
  const was = await state();
  const { at, what } = await moment[name](page);
  if (flags.shots) {
    // As the art review played it: a picture 350 ms after, then one every 900 ms (page.screenshot).
    const dir = String(flags.shots === true ? '/tmp/freeze-check' : flags.shots);
    const { mkdirSync } = await import('node:fs');
    mkdirSync(dir, { recursive: true });
    const end = Date.now() + seconds * 1000;
    await page.waitForTimeout(350);
    for (let i = 0; Date.now() < end; i++) {
      const t0 = Date.now();
      await page.screenshot({ path: `${dir}/${name}-${i}.png` });
      console.log(`  picture ${i} took ${Date.now() - t0} ms`);
      await page.waitForTimeout(900);
    }
  } else await page.waitForTimeout(seconds * 1000);
  const t = await page.evaluate(() => {
    window.__fc.on = false;
    return window.__fc.t;
  });
  console.log(`\n${name} before: ${was}\n${name} after:  ${await state()}`);
  const profile = cdp ? (await cdp.send('Profiler.stop')).profile : null;
  const gaps = [];
  for (let i = 1; i < t.length; i++) if (t[i] >= at) gaps.push({ start: t[i - 1], end: t[i], ms: t[i] - t[i - 1] });
  const worst = gaps.reduce((a, b) => (b.ms > a.ms ? b : a), { ms: 0, start: at, end: at });
  const before = [];
  for (let i = 1; i < t.length; i++) if (t[i] < at) before.push(t[i] - t[i - 1]);
  // The moment's own frames: any that began within its first second (the click's, and what it set off).
  const own = gaps.filter((g) => g.start - at < 1000).reduce((a, b) => (b.ms > a.ms ? b : a), { ms: 0, start: at });
  const ms = gaps.map((g) => g.ms).sort((a, b) => a - b);
  console.log(`\n${name}: ${what}`);
  console.log(`  ${gaps.length} frames in ${seconds} s after it; median ${ms[ms.length >> 1]?.toFixed(1)} ms; longest ${worst.ms.toFixed(1)} ms, starting ${(worst.start - at).toFixed(0)} ms after the moment; over 34 ms: ${ms.filter((x) => x > 34).length}, over 50 ms: ${ms.filter((x) => x >= 50).length}`);
  const made = await page.evaluate(() => window.__acMade);
  console.log(`  audio contexts built (ms since load, ms held): ${JSON.stringify(made)}; the moment at ${Math.round(at)}`);
  console.log(`  THE MOMENT (frames beginning in its first second): longest ${own.ms.toFixed(1)} ms${own.ms >= 50 ? '  <-- 50 ms or more' : ''}`);
  console.log(`  before the moment: longest ${before.length ? Math.max(...before).toFixed(1) : '-'} ms in ${before.length} frames`);
  if (own.ms >= 50) failed = true;
  if (!(worst.ms > 0)) console.log('  (no frames recorded after the moment)');
  if (errors.length) console.log(`  page errors: ${errors.slice(0, 3).join(' | ')}`);
  if (profile) {
    // The profile starts just before the moment; its clock is not performance.now()'s, so the longest frame
    // is found in it as the longest run of busy samples (not idle) after the moment.
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const times = [];
    let acc = profile.startTime;
    for (const d of profile.timeDeltas) times.push((acc += d));
    // Find the busiest stretch: consecutive non-idle samples, the longest by time.
    const idle = (id) => ['(idle)', '(program)'].includes(byId.get(id).callFrame.functionName);
    let best = { from: 0, to: 0 }, from = -1;
    for (let i = 0; i < profile.samples.length; i++) {
      const busy = !idle(profile.samples[i]);
      if (busy && from < 0) from = i;
      if ((!busy || i === profile.samples.length - 1) && from >= 0) {
        if (times[i] - times[from] > times[best.to] - times[best.from]) best = { from, to: i };
        from = -1;
      }
    }
    const span = (times[best.to] - times[best.from]) / 1000;
    console.log(`  the longest busy stretch in the profile: ${span.toFixed(0)} ms (${best.to - best.from} samples)`);
    const incl = new Map(), self = new Map();
    const label = (n) => `${n.callFrame.functionName || '(anonymous)'}  ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
    for (let i = best.from; i < best.to; i++) {
      const dt = (times[i + 1] - times[i]) / 1000;
      let id = profile.samples[i];
      self.set(label(byId.get(id)), (self.get(label(byId.get(id))) ?? 0) + dt);
      const seen = new Set();
      while (id !== undefined) {
        const l = label(byId.get(id));
        if (!seen.has(l)) {
          seen.add(l);
          incl.set(l, (incl.get(l) ?? 0) + dt);
        }
        id = parent.get(id);
      }
    }
    console.log(`  including what each called (ms):`);
    for (const [l, v] of [...incl].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`    ${v.toFixed(1).padStart(8)}  ${l}`);
    console.log(`  self (ms):`);
    for (const [l, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`    ${v.toFixed(1).padStart(8)}  ${l}`);
  }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
