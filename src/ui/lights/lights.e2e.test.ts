// Empire on the one world, in a real browser (design 4, 7.1, 13; CONTRACTS Stage 1): a new empire opens late
// in the afternoon, half a minute before dusk, the sky running by itself (Derek 2026-12-09), with the goal in the count's place, no welcome card and no tutorial hand, a House in hand and the
// wreck's 6 Blocks (src/empire/lights/tuning.ts WRECK_BLOCKS); a real click (a tap on a phone) on the lit land places the first house and spends its block.

import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { startApp, type App } from '../../../tests/helpers/browser';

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
  return page.evaluate(`(() => {
    const lc = window.__lc, view = lc.view, t = lc.terrain(), size = Math.round(Math.sqrt(t.height.length));
    const [fx, , fz] = view.getCamera().target;
    for (let r = 2; r < 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = Math.floor(fx) + dx, z = Math.floor(fz) + dz, h = t.height[x + z * size];
      if (!(h > 0)) continue;
      const [sx, sy] = view.worldToScreen([x + 0.5, h * 0.8, z + 0.5]);
      if (document.elementFromPoint(sx, sy) !== view.canvas) continue;
      const cell = (x & 63) | ((z & 63) << 6) | (h << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
      if (lc.ui.debug().lights && lc.game.can({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null }).ok) return [sx, sy];
    }
    return null;
  })()`);
}

describe('Empire on the one world: the opening', () => {
  for (const size of [
    { name: 'a wide screen', width: 1440, height: 900, touch: false },
    { name: 'a phone', width: 390, height: 844, touch: true },
  ]) {
    test(`${size.name}: late afternoon, the goal, a House in hand; the first house placed spends a block`, async () => {
      const { page, errors } = await app.open('/?empire=new&seed=7', { width: size.width, height: size.height, ...(size.touch ? { hasTouch: true, isMobile: true } : {}) });
      await page.waitForFunction('window.__lc && window.__lc.ui && window.__lc.ui.debug().lights', null, { timeout: 120_000 });
      await page.evaluate(frames(10));

      // The opening: the goal where the count will be, nothing of Free build's start.
      const start = await lights(page);
      expect(start.goal).toBeTruthy();
      expect(start.blocks).toBe('6');
      expect(await page.isVisible('[data-ui="goal-line"]')).toBe(true);
      expect(await page.isVisible('[data-ui="count"]')).toBe(false);
      expect(await page.evaluate('window.__lc.ui.debug().item')).toBe('house');
      // Late afternoon, running: dusk comes by itself within half a minute; nothing holds the sky.
      expect(await page.evaluate('window.__lc.signals.time.part')).toBe('day');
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
      expect(errors).toEqual([]);
    });
  }
});
