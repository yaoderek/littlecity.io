#!/usr/bin/env node
/* global setTimeout, performance, requestAnimationFrame */
// (Home 40) The coins that pour where gold is earned: `?empire=new&ready=coin-heap`. Sets the 100,000 block down with a real
// click, taps the ripe field, and pours sums of every size; pictures of each stage, then the frames of the largest heap with
// no picture taken. Pictures: .context/home40/coin-*.png
//   tools/turn.sh gpu node tools/coins.mjs [--still] [--phone]
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/home40');
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await startServer(), browser = await launchBrowser();
const t0 = Date.now(), mark = flags.still ? 'still-' : flags.phone ? 'phone-' : '';
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=coin-heap&seed=7&at=day`, flags.phone ? { width: 844, height: 390 } : { width: 1440, height: 900 });
  if (flags.still) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => window.__lc?.lights && window.__lc.ui, null, { timeout: 120000 });
  await wait(2500);
  console.log('up after', Math.round((Date.now() - t0) / 1000), 's');
  const shot = (name) => page.screenshot({ path: path.join(OUT, `coin-${mark}${name}.png`) });
  const count = () => page.evaluate(() => [document.querySelector('[data-ui="gold"]')?.textContent, Math.floor(window.__lc.lights.gold)].join(' of '));
  await shot('scene');
  // Open ground near the middle of the screen for the block.
  const spot = await page.evaluate(async () => {
    const lc = window.__lc, g = await import('/src/core/grid.ts'), w = lc.world(), shape = lc.shape?.() ?? null, c = lc.view.getCamera().target;
    const free = (x, z) => [1, 2, 3].every((y) => !w.blocks.has(g.key(x, y, z)) && !w.floors.has(g.key(x, y, z)));
    let best = null;
    for (let dx = -9; dx <= 9; dx++) for (let dz = -9; dz <= 9; dz++) {
      const x = Math.floor(c[0]) + dx, z = Math.floor(c[2]) + dz;
      let room = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) room += free(x + a, z + b) ? 1 : 0;
      if (room === 25 && (!best || Math.hypot(dx, dz) < best.d)) best = { x, z, d: Math.hypot(dx, dz) };
    }
    return best && { ...best, at: lc.view.worldToScreen([best.x + 0.5, g.CELL_H, best.z + 0.5]), shape: !!shape };
  });
  console.log('open ground', JSON.stringify(spot));
  await page.evaluate(() => window.__lc.ui.tray.select('goldblock'));
  await page.mouse.move(spot.at[0], spot.at[1]);
  await wait(300);
  await page.mouse.click(spot.at[0], spot.at[1]);
  for (const n of ['a', 'b', 'c', 'd', 'e']) {
    await wait(n === 'a' ? 150 : 260);
    await shot(`100k-${n}`);
    console.log(n, await count());
  }
  await wait(1500);
  console.log('after', await count());
  // The ripe field.
  await page.evaluate(() => window.__lc.ui.tray.setIdle?.(true));
  const field = await page.evaluate(async () => {
    const r = window.__lc.lights.ripe().find((q) => q.key.startsWith('wheat-field')), g = await import('/src/core/grid.ts');
    return r && window.__lc.view.worldToScreen([g.keyX(r.at) + 0.5, g.CELL_H + 0.8, g.keyZ(r.at) + 0.5]);
  });
  if (field) {
    const was = await count();
    for (const dy of [0, -12, -24, -36, -48, 12]) {
      await page.mouse.click(field[0], field[1] + dy);
      await wait(60);
      if ((await count()).split(' of ')[1] - was.split(' of ')[1] > 20) break;
    }
    await wait(200);
    await shot('field-a');
    await wait(150);
    await shot('field-b');
    console.log('field', was, '→', await count());
    await wait(1500);
  }
  const at = await page.evaluate(async ({ x, z }) => {
    const m = await import('/src/life/lights/gold.system.ts');
    window.__pour = (gold) => { m.expectGold(window.__lc.view.stage, gold); m.pourGold(window.__lc.view.stage, x + 0.5, 2.2, z + 2.5, gold); };
    return !!m.goldOn(window.__lc.view.stage);
  }, spot);
  if (!at) console.log('no gold system on this stage');
  for (const gold of [3, 40, 400, 6000]) {
    await page.evaluate((n) => window.__pour(n), gold);
    await wait(gold > 1000 ? 550 : 230);
    await shot(`sum-${gold}`);
    await wait(1700);
  }
  // Frames: none poured, the largest heap, and twenty sums at once.
  const frames = (n, gold, ms) => page.evaluate(([n, gold, ms]) => new Promise((done) => {
    const out = [];
    let last = performance.now();
    const end = last + ms;
    for (let i = 0; i < n; i++) window.__pour(gold);
    const f = (t) => { out.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else { out.shift(); out.sort((a, b) => a - b); done({ frames: out.length, mid: +out[out.length >> 1].toFixed(1), p95: +out[Math.floor(out.length * 0.95)].toFixed(1), most: +out.at(-1).toFixed(1) }); } };
    requestAnimationFrame(f);
  }), [n, gold, ms]);
  for (const [name, n, gold] of [['none', 0, 0], ['100k', 1, 100000], ['100k again', 1, 100000], ['twenty of 300', 20, 300], ['none', 0, 0]]) console.log(name.padEnd(14), JSON.stringify(await frames(n, gold, 3600)));
  if (errors.length) console.log('errors:', errors.slice(0, 5));
} finally {
  await browser.close();
  await server.close();
  console.log('done in', Math.round((Date.now() - t0) / 1000), 's');
}
