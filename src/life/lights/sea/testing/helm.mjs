#!/usr/bin/env node
/* global process, console, window, document, getComputedStyle */
// The helm with the mouse (src/empire/jobs/helm.ts): the prepared scene `?empire=new&ready=voyage`, real input:
// the wheel bubble clicked, a drag round her, W held with "Sail there" steering to the first wreck, its pill
// clicked from the helm, on to the beacon, its relight clicked from the helm (or E).
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/helm.mjs [--scene voyage]
//
// Output: .context/lights-2-voyage/helm-<scene>/<i>-<what>.png

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const scene = String(flags.scene ?? 'voyage');
const outDir = path.resolve(ROOT, `.context/lights-2-voyage/helm-${scene}`);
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
  const shot = async (what) => page.screenshot({ path: path.join(outDir, `${String(n++).padStart(2, '0')}-${what}.png`) });
  const wait = (ms) => page.waitForTimeout(ms);
  await page.goto(`${server.url}/?empire=new&ready=${scene}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
  await wait(3000);
  await shot('scene');
  const wheel = await page.$('[data-ui="sea-helm"]:not([hidden])');
  if (wheel) await wheel.click();
  else await page.evaluate(() => window.__lc.sea.takeHelm());
  await wait(2200);
  await shot('helm');
  // A drag round her (the left button, 300 pixels): she must not steer.
  await page.mouse.move(700, 450);
  await page.mouse.down();
  for (let i = 1; i <= 15; i++) await page.mouse.move(700 + i * 20, 450 + i * 3);
  await page.mouse.up();
  const steer = await page.evaluate(() => window.__lc.sea.voyage.steer);
  await wait(300);
  await shot('dragged-round');
  console.log('   after the drag: steer', steer, JSON.stringify(await page.evaluate(() => window.__lc.sea.helm.debug().look)));
  // To the first wreck: "Sail there" (the card's call), W held.
  const sailTo = async (id) => {
    await page.evaluate((id) => {
      const s = window.__lc.sea;
      return import('/src/world/big/empire-world.ts').then(({ generateEmpireWorld }) => s.sail(generateEmpireWorld(window.__lc.world().seed).plan.finds.find((f) => f.id === id)));
    }, id);
    await page.keyboard.down('KeyW');
    const t0 = Date.now();
    await page.waitForFunction(() => !window.__lc.sea.voyage.course, null, { timeout: 90_000 }).catch(() => console.log('   course not ended'));
    await page.keyboard.up('KeyW');
    console.log(`   to ${id}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await wait(2500);
  };
  if (scene === 'beacon') {
    await page.keyboard.press('KeyE');
    await wait(4000);
    await shot('rowing-from-the-helm');
    await wait(6000);
    await shot('lit');
    console.log('   relit', JSON.stringify(await page.evaluate(() => window.__lc.lights.finds().relit)));
    throw 'done';
  }
  await sailTo('wreck-1');
  await shot('wreck-in-reach');
  // The Finds owner's pill, clicked where it is drawn (the click goes through the helm's layer, a real mouse).
  const box = await page.evaluate(() => {
    for (const b of document.querySelectorAll('[data-ui="finds"] button')) {
      const r = b.getBoundingClientRect();
      if (r.width > 0 && getComputedStyle(b).visibility !== 'hidden' && !b.closest('[hidden]')) return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: b.textContent };
    }
    return null;
  });
  console.log('   the wreck\'s pill at the helm:', JSON.stringify(box));
  if (box) await page.mouse.click(box.x, box.y);
  else await page.keyboard.press('KeyE');
  await wait(1500);
  console.log('   rows out', JSON.stringify(await page.evaluate(async () => (await import('/src/life/lights/finds/finds.system.ts')).findsOn(window.__lc.view.stage)?.rows)));
  await wait(6000);
  await shot('rowing-to-the-wreck');
  await page.waitForFunction(() => window.__lc.lights.finds().salvaged.length > 0, null, { timeout: 30_000 }).catch(() => console.log('   not salvaged in 30 s'));
  await shot('salvaged-from-the-helm');
  console.log('   salvaged', JSON.stringify(await page.evaluate(() => window.__lc.lights.finds().salvaged)));
  await sailTo('beacon');
  await wait(1500);
  await shot('beacon-in-reach');
  const relight = await page.$('[data-ui="sea-act"]:not([hidden])');
  console.log('   pill at the beacon:', relight ? await relight.textContent() : 'none');
  await page.keyboard.press('KeyE');
  await wait(4000);
  await shot('rowing-from-the-helm');
  await wait(6000);
  await shot('lit');
  console.log('   relit', JSON.stringify(await page.evaluate(() => window.__lc.lights.finds().relit)));
  if (errors.length) for (const e of errors.slice(0, 6)) console.log('   error:', e.split('\n').slice(0, 2).join(' | '));
} catch (err) {
  if (err !== 'done') {
    failed = true;
    console.error(err);
  }
} finally {
  console.log(`   run ${((Date.now() - began) / 1000).toFixed(0)} s`);
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
