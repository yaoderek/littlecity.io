// Empire in a real browser (Platform 34): it boots to its first house, a click builds it, and a reload brings it back.
import type { Page } from 'playwright';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type App } from '../helpers/browser';

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

const frames = (n: number): string => `new Promise((done) => { let k = ${n}; const f = () => (--k <= 0 ? done(true) : requestAnimationFrame(f)); requestAnimationFrame(f); })`;

/** A screen point over lit land near the fire where a House may go, on the canvas and not under the interface. */
function houseSpot(page: Page): Promise<[number, number] | null> {
  // (Platform 32) The cell's key from the game's own grid: home lies past column 256 since the chart's block (1,1).
  return page.evaluate(`(async () => {
    const { key } = await import('/src/core/grid.ts');
    const lc = window.__lc, view = lc.view, t = lc.terrain(), size = Math.round(Math.sqrt(t.height.length));
    const [fx, , fz] = view.getCamera().target;
    for (let r = 2; r < 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = Math.floor(fx) + dx, z = Math.floor(fz) + dz, h = t.height[x + z * size];
      if (!(h > 0)) continue;
      // Not on the fire nor beside it (Home 06b5): its square is never built on, and its flames, drawn over the
      // squares beside it, take a tap there as the fire's.
      const fire = lc.ui.debug().lights?.fire;
      if (fire && Math.abs(x - Math.floor(fire.x)) <= 1 && Math.abs(z - Math.floor(fire.z)) <= 1) continue;
      const [sx, sy] = view.worldToScreen([x + 0.5, h * 0.8, z + 0.5]);
      if (document.elementFromPoint(sx, sy) !== view.canvas) continue;
      const cell = key(x, h, z);
      if (lc.ui.debug().lights && lc.game.can({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null }).ok) return [sx, sy];
    }
    return null;
  })()`);
}

const up = 'window.__lc && window.__lc.ui && window.__lc.ui.debug().lights';
const houses = '[...window.__lc.world().blocks.values()].filter((b) => b.kind === "house").length';

test('Empire boots to its first house, saves and loads', async () => {
  const { page, errors } = await app.open('/?empire=1&seed=7', { width: 1280, height: 800 });
  await page.waitForFunction(up, null, { timeout: 120_000 });
  // The storm plays first, the interface away; then she is ashore, the bar is back and a House is in hand.
  const bar = (want: 'hidden' | 'visible'): string =>
    `(() => { const b = document.querySelector('[data-ui="blocks-open"]'); return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility === '${want}'; })()`;
  await page.waitForFunction(bar('hidden'), null, { timeout: 20_000 }).catch(() => undefined);
  await page.waitForFunction(bar('visible'), null, { timeout: 90_000 });
  await page.evaluate(frames(30));
  const spot = await houseSpot(page);
  expect(spot).not.toBeNull();
  const before = (await page.evaluate(houses)) as number;
  await page.mouse.click(spot![0], spot![1]);
  await page.waitForFunction(`${houses} === ${before + 1}`, null, { timeout: 10_000 });

  // A kept Empire (`?empire=1`) opened again: the house is still there.
  await page.waitForTimeout(1500);
  await page.goto(new URL('/?empire=1', page.url()).href);
  await page.waitForFunction(up, null, { timeout: 120_000 });
  await page.waitForFunction(`${houses} === ${before + 1}`, null, { timeout: 30_000 });
  expect(errors).toEqual([]);
});
