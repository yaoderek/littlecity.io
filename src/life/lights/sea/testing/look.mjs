#!/usr/bin/env node
/* global process, console, window, requestAnimationFrame */
// One short look at chapter 3 at sea (src/life/lights/sea), in the real app at 1440×900:
// `?empire=new&seed=N&chapter=3` (a throwaway at chapter 3 with blocks and gold enough). It repairs the boat
// from its bubble, takes the helm from the wheel bubble, sails a little by hand (W, A/D, Space for the
// helm's own eyes), then a helmsman in the page carries her along the seaway to the dead beacon (the
// boat's own rule, stepped quickly: the sail itself is timed by src/empire/voyage/voyage.test.ts),
// relights it from its bubble, watches the light spread, and brings her home.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/look.mjs [--seed 3] [--quick]
//
// Output: .context/lights-2-voyage/seed<N>-<i>-<what>.png

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const seeds = String(flags.seed ?? '3').split(',').map(Number);
const outDir = path.resolve(ROOT, '.context/lights-2-voyage');
fs.mkdirSync(outDir, { recursive: true });

const server = await startServer();
const browser = await launchBrowser();
let failed = false;
try {
  for (const seed of seeds) {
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
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    let n = 0;
    const shot = async (what) => {
      const file = path.join(outDir, `seed${seed}-${String(n++).padStart(2, '0')}-${what}.png`);
      await page.screenshot({ path: file });
      console.log('  ', path.relative(ROOT, file));
    };
    const wait = (ms) => page.waitForTimeout(ms);
    const t0 = Date.now();
    await page.goto(`${server.url}/?empire=new&seed=${seed}&chapter=3`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 180_000 });
    console.log(`seed ${seed}: up in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await wait(3000);
    // Over the wreck: the repair bubble.
    await page.evaluate(() => {
      const s = window.__lc.sea;
      const b = s.voyage.berth;
      window.__lc.view.setCamera({ target: [b.x, 0.5, b.z], zoom: 2.4 });
    });
    await wait(1500);
    await shot('repair-bubble');
    await page.click('[data-ui="sea-repair"]');
    await wait(1800);
    await shot('launching');
    await wait(3500);
    await shot('afloat-wheel-bubble');
    await page.click('[data-ui="sea-helm"]');
    await wait(2500);
    await page.keyboard.down('KeyW');
    await wait(150);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyW');
    await wait(150);
    await page.keyboard.up('KeyW');
    await wait(4000);
    await shot('helm-chase-under-way');
    await page.keyboard.down('KeyA');
    await wait(2200);
    await shot('helm-chase-turning');
    await page.keyboard.up('KeyA');
    await page.keyboard.press('Space');
    await wait(1500);
    await shot('helm-own-eyes');
    await page.keyboard.press('Space');
    await wait(500);
    // The helmsman in the page: along the seaway to its end, quickly (several steps a frame).
    const sail = async (to, label, cap = 400) => {
      return page.evaluate(
        async ([to, cap]) => {
          const lc = window.__lc;
          const s = lc.sea;
          const v = s.voyage;
          const { steerToward } = await import('/src/empire/voyage/sailing.ts');
          let simulated = 0;
          const way = to;
          for (let f = 0; f < 4000 && simulated < cap; f++) {
            const b = v.boat;
            const end = way[way.length - 1];
            if (Math.hypot(b.x - end.x - 0.5, b.z - end.z - 0.5) < 1.5) break;
            let k = 0, bd = Infinity;
            way.forEach((p, i) => {
              const d = Math.hypot(p.x + 0.5 - b.x, p.z + 0.5 - b.z);
              if (d < bd) [bd, k] = [d, i];
            });
            const aim = way[Math.min(way.length - 1, k + 2)];
            const steer = steerToward(b, aim.x + 0.5, aim.z + 0.5, v.solid);
            for (let i = 0; i < 6; i++) {
              lc.jobs.frame.testInput({ moveX: steer });
              v.steer = steer;
              v.step(0.1, { dirX: 1, dirZ: 0, strength: 0.7 });
              simulated += 0.1;
            }
            await new Promise((r) => requestAnimationFrame(() => r(null)));
          }
          const b = v.boat, end = way[way.length - 1];
          return [simulated, Math.hypot(b.x - end.x - 0.5, b.z - end.z - 0.5)];
        },
        [to, cap],
      ).then(([secs, left]) => {
        console.log(`   ${label}: ${secs.toFixed(0)} s of sailing (${left.toFixed(1)} columns short)`);
        return secs;
      });
    };
    const plan = await page.evaluate(async (seed) => {
      const { generateEmpireWorld } = await import('/src/world/big/empire-world.ts');
      const p = generateEmpireWorld(seed).plan;
      return { seaway: p.seaway, finds: p.finds };
    }, seed);
    const way = plan.seaway;
    const wreck = plan.finds.find((f) => f.id === 'wreck-1');
    // Half way: past the first wreck.
    let k = 0, bd = Infinity;
    way.forEach((p, i) => {
      const d = Math.hypot(p.x - wreck.x, p.z - wreck.z);
      if (d < bd) [bd, k] = [d, i];
    });
    const out1 = await sail(way.slice(0, k + 1), 'to the first wreck');
    await wait(1200);
    await shot('wreck-found-at-helm');
    const out2 = await sail(way, 'on to the beacon');
    await wait(1500);
    await shot('beacon-reached-at-helm');
    console.log(`   seed ${seed}: cove to beacon ${(out1 + out2).toFixed(0)} s at this wind`);
    await page.click('[data-ui="job-leave"]');
    await wait(3500);
    await shot('lying-off-the-beacon');
    await page.click('[data-ui="sea-relight"]').catch(() => console.log('   no relight bubble'));
    await wait(1800);
    await shot('rowing-ashore');
    await wait(3500);
    await shot('climbing');
    await wait(2200);
    await shot('lamp-catches');
    await wait(1500);
    await shot('light-spreads');
    await page.evaluate(() => {
      const lc = window.__lc;
      const b = lc.sea.voyage.boat;
      lc.view.setCamera({ zoom: 1.2, target: [b.x, 0.5, b.z] });
    });
    await wait(2500);
    await shot('the-shore-is-clear');
    // Home: back along the seaway, and in to her berth.
    await page.click('[data-ui="sea-helm"]');
    await wait(2500);
    const back = await sail([...way].reverse(), 'home');
    console.log(`   seed ${seed}: beacon to home ${back.toFixed(0)} s`);
    await page.click('[data-ui="job-leave"]');
    await wait(4000);
    await shot('home-at-berth');
    const st = await page.evaluate(() => ({ goal: window.__lc.lights.goal, chapter: window.__lc.lights.chapter, finds: window.__lc.lights.finds() }));
    console.log('   ', JSON.stringify(st));
    if (errors.length) {
      console.log('page errors:');
      for (const e of errors.slice(0, 8)) console.log('  ', e.split('\n').slice(0, 3).join(' | '));
    }
    await ctx.close();
  }
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
