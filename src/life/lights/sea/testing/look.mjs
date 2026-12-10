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
    // "Sail there" (the find's card's own call), the boat's rule stepped quickly in the page.
    const sailTo = async (id, label) => {
      const [secs, ok] = await page.evaluate(async (id) => {
        const lc = window.__lc;
        const s = lc.sea;
        const v = s.voyage;
        const { generateEmpireWorld } = await import('/src/world/big/empire-world.ts');
        const plan = generateEmpireWorld(lc.world().seed).plan;
        const f = id === 'home' ? { id, kind: 'wreck', x: Math.floor(v.berth.x), z: Math.floor(v.berth.z), landmass: 0 } : plan.finds.find((x) => x.id === id);
        s.sail(f);
        let t = 0;
        for (let k = 0; k < 3000 && v.course && t < 500; k++) {
          for (let i = 0; i < 6 && v.course; i++) {
            v.step(0.1, { dirX: 1, dirZ: 0, strength: 0.7 });
            t += 0.1;
          }
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        return [t, !v.course];
      }, id);
      console.log(`   ${label}: ${secs.toFixed(0)} s of sailing${ok ? '' : ' (NOT REACHED)'}`);
      return secs;
    };
    const leave = async () => {
      await page.click('[data-ui="job-leave"]');
      await wait(3500);
    };
    /** A real click on a find's bubble in the town (the Finds owner's: drawn in the world, tapped through the town). */
    const tapFind = async (id) => {
      const at = await page.evaluate(async (id) => {
        const lc = window.__lc;
        const { findTop } = await import('/src/life/lights/finds/finds.system.ts');
        const p = findTop(lc.view.stage, id);
        return p ? lc.view.worldToScreen([p.x, p.y + 0.3, p.z]) : null;
      }, id);
      if (at) await page.mouse.click(at[0], at[1]);
      return at;
    };
    const look = async (zoom = 2.2) => {
      await page.evaluate((zoom) => {
        const b = window.__lc.sea.voyage.boat;
        window.__lc.view.setCamera({ target: [b.x, 0.5, b.z], zoom });
      }, zoom);
      await wait(1200);
    };
    const out1 = await sailTo('wreck-1', 'to the first wreck');
    await wait(1200);
    await shot('wreck-found-at-helm');
    await leave();
    await look();
    await shot('beside-the-wreck');
    const tapped = await tapFind('wreck-1');
    await wait(12000);
    await shot('salvaged');
    console.log('   salvage bubble', tapped ? 'tapped' : 'not found', JSON.stringify(await page.evaluate(() => window.__lc.lights.finds().salvaged)));
    await page.click('[data-ui="sea-helm"]');
    await wait(2500);
    const out2 = await sailTo('beacon', 'on to the beacon');
    await wait(1500);
    await shot('beacon-reached-at-helm');
    console.log(`   seed ${seed}: cove to beacon ${(out1 + out2).toFixed(0)} s of sailing at this wind`);
    await leave();
    await look();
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
    await look(1.2);
    await wait(1500);
    await shot('the-shore-is-clear');
    await page.click('[data-ui="sea-helm"]');
    await wait(2500);
    const back = await sailTo('home', 'home');
    console.log(`   seed ${seed}: beacon to home ${back.toFixed(0)} s`);
    await leave();
    await wait(1000);
    await look(1.8);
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
