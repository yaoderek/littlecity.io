// Empire on the one world, in a real browser (design 4, 7.1, 13; CONTRACTS Stage 1), as the opening is since
// Home 04 and 05: a new empire opens on the storm (the interface away while it plays), then ashore at first
// light with the sky running by itself; before the first roof nothing is on the screen but the guide's note,
// the bar and the wreck's 6 Blocks (src/empire/lights/tuning.ts WRECK_BLOCKS), a House in hand, no welcome card
// and no tutorial hand. A real click (a tap on a phone) on the lit land places the first house and spends its
// block, and only then is the goal said where the count will be. (Platform 32) Then the page is opened again as a saved
// Empire opens (`?empire=1`): the house is still there. The phone's tap is the full run's.

import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { startApp, type App } from '../../../tests/helpers/browser';
import { FULL } from '../../../tests/helpers/tier';

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

const frames = (n: number): string => `new Promise((done) => { let k = ${n}; const f = () => (--k <= 0 ? done(true) : requestAnimationFrame(f)); requestAnimationFrame(f); })`;
const lights = (page: Page): Promise<{ goal: string | null; blocks: string; gold: string; people: string }> => page.evaluate(() => (window as unknown as { __lc: { ui: { debug(): { lights: never } } } }).__lc.ui.debug().lights);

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

describe('Empire on the one world: the opening', () => {
  for (const size of [
    { name: 'a wide screen', width: 1440, height: 900, touch: false },
    ...(FULL ? [{ name: 'a phone', width: 390, height: 844, touch: true }] : []),
  ]) {
    test(`${size.name}: the storm, then ashore with a House in hand and no goal yet; the first house placed spends a block and the goal is said`, async () => {
      const { page, errors } = await app.open('/?empire=1&seed=7', { width: size.width, height: size.height, ...(size.touch ? { hasTouch: true, isMobile: true } : {}) });
      await page.waitForFunction('window.__lc && window.__lc.ui && window.__lc.ui.debug().lights', null, { timeout: 120_000 });
      // The storm plays first, the interface away; then she is ashore and the bar is back.
      // (The film hides the interface's parent by `visibility`; it starts a moment after the page is up, later on a phone.)
      const bar = (want: 'hidden' | 'visible'): string =>
        `(() => { const b = document.querySelector('[data-ui="blocks-open"]'); return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility === '${want}'; })()`;
      await page.waitForFunction(bar('hidden'), null, { timeout: 20_000 }).catch(() => undefined);
      await page.waitForFunction(bar('visible'), null, { timeout: 90_000 });
      await page.evaluate(frames(30));

      // Before the first roof: the note, the bar and the Blocks; no goal line, no count, nothing of Free build's start.
      const start = await lights(page);
      expect(start.goal).toBeNull();
      expect(start.blocks).toBe('6');
      expect(await page.isVisible('[data-ui="goal-line"]')).toBe(false);
      expect(await page.isVisible('[data-ui="count"]')).toBe(false);
      // The guide's note is there (it may be mid-swap between two notes at any one frame, so it is waited for).
      await page.waitForSelector('[data-ui="tutor-note"]', { state: 'visible', timeout: 15_000 });
      expect((await page.textContent('[data-ui="tutor-note"] .lc-tutor-text'))?.trim()).toBeTruthy();
      expect(await page.evaluate('window.__lc.ui.debug().item')).toBe('house');
      // First light after the storm, running: the day comes by itself; nothing holds the sky.
      expect(['dawn', 'day']).toContain(await page.evaluate('window.__lc.signals.time.part'));
      expect(await page.evaluate('window.__lc.signals.holding')).toBe('run');
      expect(await page.isVisible('.lc-welcome:not(.lc-lights-card)')).toBe(false);
      expect(await page.evaluate('window.__lc.ui.debug().tutorial.showing')).toBe(false);
      expect(await page.isVisible('[data-ui="time"]')).toBe(false);
      expect(await page.isVisible('.lc-stats')).toBe(false);
      expect(await page.isVisible('.lc-tab[data-drawer="mischief"]')).toBe(false);
      expect(await page.isVisible('[data-ui="blocks-open"]')).toBe(true);

      // A real click on lit land: a house, and its block spent.
      const spot = await houseSpot(page);
      expect(spot).not.toBeNull();
      const houses = (): Promise<number> => page.evaluate('[...window.__lc.world().blocks.values()].filter((b) => b.kind === "house").length') as Promise<number>;
      const before = await houses();
      // The first house is also a discovery, whose prize (blocks) comes in with it.
      await page.evaluate(() => {
        const w = window as unknown as { __prize: number; __lc: { lights: { on(e: string, fn: (p: { blocks: number }) => void): void } } };
        w.__prize = 0;
        w.__lc.lights.on('discovered', (d) => (w.__prize += d.blocks));
      });
      if (size.touch) await page.touchscreen.tap(spot![0], spot![1]);
      else await page.mouse.click(spot![0], spot![1]);
      await page.evaluate(frames(10));
      expect(await houses()).toBe(before + 1);
      const prize = (await page.evaluate('window.__prize')) as number;
      expect((await lights(page)).blocks).toBe(String(5 + prize));
      expect(await page.textContent('[data-ui="blocks"]')).toBe(String(5 + prize));
      // The roof is up: now the goal is said. (Where it is shown, and when the count takes its place, is the guide's
      // and the bar's own unit tests'.)
      expect((await lights(page)).goal).toBeTruthy();
      expect(errors).toEqual([]);

      // The save: a kept Empire (`?empire=1`; `?empire=new` is a throwaway) opened again, the house is still there.
      const built = await houses();
      await page.waitForTimeout(1500);
      await page.goto(new URL('/?empire=1', page.url()).href);
      await page.waitForFunction('window.__lc && window.__lc.ui && window.__lc.ui.debug().lights', null, { timeout: 120_000 });
      await page.waitForFunction(`[...window.__lc.world().blocks.values()].filter((b) => b.kind === "house").length >= ${built}`, null, { timeout: 30_000 });
      expect(errors).toEqual([]);
    });
  }
});
