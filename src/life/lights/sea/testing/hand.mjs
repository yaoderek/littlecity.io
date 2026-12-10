#!/usr/bin/env node
/* global process, console, window, performance */
// Chapter 3 sailed as a player sails it (src/life/lights/sea), in the real app at 1440×900 in real time:
// `?empire=new&seed=N&chapter=3`, the repair bubble clicked, the wheel bubble clicked, then W pressed and
// A or D HELD as a careful player would to follow the coast (the keys chosen every 200 ms by looking at
// where she is and where the seaway goes: no teleports, no stepping), to `--to` (wreck-1 or beacon). At the
// beacon: Leave, Relight, and the relight watched. Frames are taken through it at `--every` ms.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/hand.mjs --seed 7 --to beacon [--every 1500] [--limit 170]
//
// Output: .context/lights-2-voyage/hand-seed<N>/<i>-<what>.png and a line per phase with its seconds.

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const seed = Number(flags.seed ?? 7);
const to = String(flags.to ?? 'beacon');
const every = Number(flags.every ?? 1500);
const limit = Number(flags.limit ?? 170) * 1000;
const outDir = path.resolve(ROOT, `.context/lights-2-voyage/hand-seed${seed}`);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const server = await startServer();
const browser = await launchBrowser();
let failed = false;
const began = Date.now();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      globalThis.localStorage.setItem('lc:welcomed', '1');
    } catch {
      /* no storage */
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  let n = 0;
  const shot = async (what) => {
    await page.screenshot({ path: path.join(outDir, `${String(n++).padStart(3, '0')}-${what}.png`) });
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const strip = async (what, ms, step = 400) => {
    for (let t = 0; t < ms; t += step) {
      await shot(`${what}-${Math.round(t / 100) / 10}s`);
      await wait(step);
    }
  };
  await page.goto(`${server.url}/?empire=new&seed=${seed}&chapter=3`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
  await wait(2500);
  // The repair, watched.
  await page.evaluate(() => {
    const w = window.__lc.sea.voyage.berth;
    window.__lc.view.setCamera({ target: [w.x, 0.5, w.z], zoom: 1.6 });
  });
  await wait(1200);
  await shot('repair-bubble');
  await page.click('[data-ui="sea-repair"]');
  await strip('repair', 7600, 500);
  await page.waitForFunction(() => !window.__lc.sea.voyage.launching, null, { timeout: 60_000 });
  await wait(800);
  await shot('afloat');
  await page.click('[data-ui="sea-helm"]');
  await wait(2000);
  await page.keyboard.press('KeyW');
  await wait(300);
  await page.keyboard.press('KeyW');
  // The hand: every 200 ms, which key to hold to follow the seaway (or turn to the find at the end).
  const plan = await page.evaluate(async (seed) => {
    const { generateEmpireWorld } = await import('/src/world/big/empire-world.ts');
    const p = generateEmpireWorld(seed).plan;
    return { seaway: p.seaway, finds: p.finds };
  }, seed);
  const goal = plan.finds.find((f) => f.id === to);
  let k = 0;
  while (true) {
    const way = plan.seaway;
    let end = way.length - 1;
    if (to !== 'beacon') {
      let bd = Infinity;
      way.forEach((p, i) => {
        const d = Math.hypot(p.x - goal.x, p.z - goal.z);
        if (d < bd) [bd, end] = [d, i];
      });
    }
    const s = await page.evaluate(
      async ([way, end, goal]) => {
        const { steerToward } = await import('/src/empire/voyage/sailing.ts');
        const v = window.__lc.sea.voyage;
        const b = v.boat;
        let k = 0, bd = Infinity;
        way.slice(0, end + 1).forEach((p, i) => {
          const d = Math.hypot(p.x + 0.5 - b.x, p.z + 0.5 - b.z);
          if (d < bd) [bd, k] = [d, i];
        });
        // A careful player looks ahead along the coast and round what is in the way.
        const aim = k >= end - 1 ? { x: goal.x, z: goal.z } : way[Math.min(end, k + 2)];
        const st = steerToward(b, aim.x + 0.5, aim.z + 0.5, v.solid);
        return { d: st < -0.3 ? 30 : st > 0.3 ? -30 : 0, reached: v.reached?.id ?? null, speed: b.speed, sail: b.sail, x: b.x, z: b.z };
      },
      [way, end, goal],
    );
    if (s.reached === to) break;
    if (Date.now() - began > limit) {
      console.log('   time is up before reaching', to);
      break;
    }
    // Hold A (to port, heading grows) or D, or neither.
    const key = s.d > 6 ? 'KeyA' : s.d < -6 ? 'KeyD' : null;
    for (const c of ['KeyA', 'KeyD']) if (c !== key) await page.keyboard.up(c);
    if (key) await page.keyboard.down(key);
    await wait(200);
    if (++k % Math.round(every / 200) === 0) await shot(`sailing-${((Date.now() - began) / 1000).toFixed(0)}s`);
  }
  await page.keyboard.up('KeyA');
  await page.keyboard.up('KeyD');
  const sailed = (await page.evaluate(() => performance.now())) / 1000;
  console.log(`   reached ${to} at ${((Date.now() - began) / 1000).toFixed(0)} s of the run (page ${sailed.toFixed(0)} s)`);
  await page.keyboard.press('KeyS');
  await page.keyboard.press('KeyS');
  await wait(2500);
  await shot('arrived');
  await page.click('[data-ui="job-leave"]');
  await wait(2500);
  await shot('left-the-helm');
  if (to === 'beacon') {
    await page.click('[data-ui="sea-relight"]').catch(() => console.log('   no relight bubble'));
    await strip('relight', 11000, 500);
  }
  console.log('   finds', JSON.stringify(await page.evaluate(() => window.__lc.lights.finds())));
  if (errors.length) for (const e of errors.slice(0, 6)) console.log('   error:', e.split('\n').slice(0, 2).join(' | '));
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  console.log(`   run ${((Date.now() - began) / 1000).toFixed(0)} s`);
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
