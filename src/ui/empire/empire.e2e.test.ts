// Empire's interface in a real browser (design 6.1, 6.2, 6.5; CONTRACTS 3.3): an empire started from its
// address, a piece placed until its stock runs out (the count, the crossed-out refusal, the price tag),
// pieces bought, a purse collected into the coin count; and on a phone, the coin count clear of the corner.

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

const js = <T>(page: Page, expression: string): Promise<T> => page.evaluate(expression) as Promise<T>;
const frames = (n: number): string => `new Promise((done) => { let k = ${n}; const f = () => (--k <= 0 ? done(true) : requestAnimationFrame(f)); requestAnimationFrame(f); })`;
const left = (page: Page): Promise<number> => js(page, `window.__lc.ui.empire.stage.gate.left('blocks')`);
const coinsShown = async (page: Page): Promise<string> => (await page.textContent('[data-ui="coins"]')) ?? '';

/**
 * Screen points over open grass near the middle of the island, each on a column whose eight neighbours are
 * the same height and empty, on the canvas and not under the interface.
 */
async function grassSpots(page: Page, n: number): Promise<[number, number][]> {
  return js(
    page,
    `(() => {
      const t = window.__lc.terrain(), w = window.__lc.world(), view = window.__lc.view;
      const used = new Set([...w.blocks.keys()].map((k) => (k & 63) + ',' + ((k >> 6) & 63)));
      const out = [];
      for (let r = 0; r < 18 && out.length < ${n}; r++) {
        for (let dz = -r; dz <= r && out.length < ${n}; dz += 3) {
          for (let dx = -r; dx <= r && out.length < ${n}; dx += 3) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
            const x = 24 + dx, z = 24 + dz;
            const h = t.height[x + z * 48];
            if (!(h > 0)) continue;
            let flat = true;
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (t.height[x + a + (z + b) * 48] !== h || used.has((x + a) + ',' + (z + b))) flat = false;
            if (!flat) continue;
            const [sx, sy] = view.worldToScreen([x + 0.5, h * 0.8, z + 0.5]);
            if (document.elementFromPoint(sx, sy) !== view.canvas) continue;
            out.push([sx, sy]);
          }
        }
      }
      return out;
    })()`,
  );
}

describe('Empire’s interface', () => {
  test('an empire not yet founded: the Flag alone on the tray, in hand, and a line saying where it goes', async () => {
    const { page, errors } = await app.open('/?empire=new&seed=7', { width: 1280, height: 800 });
    await page.waitForFunction('window.__lc && window.__lc.ui && window.__lc.ui.debug().empire');
    await page.evaluate(frames(5));
    expect(await page.$$eval('.lc-item[data-item]', (b) => b.map((x) => (x as HTMLElement).dataset.item))).toEqual(['flag']);
    expect(await js<string>(page, 'window.__lc.ui.debug().item')).toBe('flag');
    expect(await page.textContent('[data-ui="away"]')).toContain('Flag');
    expect(errors).toEqual([]);
  });

  test('start, place until the stock runs out, buy, collect', async () => {
    const { page, errors } = await app.open('/?empire=new&seed=7&rank=1&stock=3&coins=40', { width: 1280, height: 800 });
    await page.waitForFunction('window.__lc && window.__lc.ui && window.__lc.ui.debug().empire');
    await page.evaluate(frames(10));

    // Started: coins, people and the rank where the population was; no time, season or weather; Empire's menu.
    // The coins the empire holds (it may have paid a first-built prize for what the island came with).
    const start = await js<number>(page, 'window.__lc.ui.empire.stage.state.coins');
    expect(start).toBeGreaterThanOrEqual(40);
    expect(await coinsShown(page)).toBe(String(start));
    expect(await page.textContent('[data-ui="rank"]')).toBe('Hamlet');
    expect(await page.isVisible('[data-ui="time"]')).toBe(false);
    await page.click('[data-ui="menu-button"]');
    expect(await page.isVisible('[data-menu="grow"]')).toBe(false);
    expect(await page.isVisible('[data-menu="share"]')).toBe(false);
    expect(await page.textContent('[data-menu="mode"]')).toContain('Free build');
    await page.keyboard.press('Escape');
    // Only what Hamlet has brought: Tower, Arch and Light wait for Village; Raise waits for Town; no UFO or Raid.
    for (const absent of ['tower', 'arch', 'lighthouse']) expect(await page.$(`[data-item="${absent}"]`)).toBeNull();
    expect(await page.textContent('.lc-item[data-item="house"] [data-ui="stock-count"]')).toBe('3');

    // Place houses until the Blocks run out.
    await page.click('[data-drawer="build"]');
    await page.click('[data-item="house"]');
    const spots = await grassSpots(page, 5);
    expect(spots.length).toBeGreaterThanOrEqual(5);
    for (const [x, y] of spots.slice(0, 3)) {
      await page.mouse.click(x, y);
      await page.evaluate(frames(3));
    }
    expect(await left(page)).toBe(0);
    expect(await page.textContent('.lc-item[data-item="house"] [data-ui="stock-count"]')).toContain('0');
    const blocks = await js<number>(page, 'window.__lc.world().blocks.size');
    // One more: refused. Nothing placed; the count's price tag opens (no message box).
    await page.mouse.click(spots[3]![0], spots[3]![1]);
    await page.evaluate(frames(3));
    expect(await js<number>(page, 'window.__lc.world().blocks.size')).toBe(blocks);
    expect(await page.isVisible('[data-ui="price-tag"]')).toBe(true);
    expect(await page.$('[data-ui="banner"]')).toBeNull();

    // Buy one: its price, one more Block, and it goes down.
    // (Prizes may have landed meanwhile: a first-built building pays one.)
    const before = await js<number>(page, 'window.__lc.ui.empire.stage.state.coins');
    await page.click('[data-ui="price-tag"] [data-ui="buy-1"]');
    const price = await js<number>(page, `window.__lc.ui.empire.stage.gate.price('blocks', 1)`);
    expect(await coinsShown(page)).toBe(String(before - price));
    expect(await left(page)).toBe(1);
    await page.keyboard.press('Escape');
    await page.mouse.click(spots[4]![0], spots[4]![1]);
    await page.evaluate(frames(3));
    expect(await js<number>(page, 'window.__lc.world().blocks.size')).toBe(blocks + 1);
    expect(await left(page)).toBe(0);

    // Buy ten with too few coins: refused, nothing taken.
    // (Down to 35 by hand, whatever the start was: fewer than ten Blocks cost.)
    expect(await js<number>(page, `window.__lc.ui.empire.stage.gate.price('blocks', 10)`)).toBeGreaterThan(35);
    await js(page, `window.__lc.ui.empire.stage.state.coins = 35`);
    await page.evaluate(frames(2));
    await page.click('.lc-item[data-item="house"] [data-ui="stock-count"]');
    // (aria-disabled: Playwright would wait for it to be enabled; a player can still press it.)
    await page.click('[data-ui="price-tag"] [data-ui="buy-10"]', { force: true });
    expect(await coinsShown(page)).toBe('35');
    expect(await left(page)).toBe(0);

    // Collect: the purses' coins reach the coin count.
    const purses = await js<{ key: string; amount: number }[]>(page, 'window.__lc.ui.empire.stage.purses()');
    expect(purses.length).toBeGreaterThan(0);
    const got = await js<number>(page, `window.__lc.ui.empire.stage.collect(${JSON.stringify(purses.map((p) => p.key))})`);
    expect(got).toBeGreaterThan(0);
    await page.evaluate(frames(2));
    expect(await coinsShown(page)).toBe(String(35 + got));

    // The town asks: from the people count; one card, the welcome card's width.
    await page.click('[data-ui="asks-open"]');
    const card = await page.locator('[data-ui="asks"]').boundingBox();
    expect(card?.width).toBe(264);
    expect(errors).toEqual([]);
  });

  test('on a phone the coin count and the price tag stay on the screen and clear of the buttons', async () => {
    const { page, errors } = await app.open('/?empire=new&seed=7&rank=1', { width: 390, height: 844, hasTouch: true, isMobile: true, scale: 2 });
    await page.waitForFunction('window.__lc && window.__lc.ui && window.__lc.ui.debug().empire');
    await page.evaluate(frames(10));
    const stats = (await page.locator('.lc-empire-stats').boundingBox())!;
    const corner = (await page.locator('.lc-corner-right').boundingBox())!;
    expect(stats.x).toBeGreaterThanOrEqual(0);
    expect(stats.x + stats.width).toBeLessThanOrEqual(390);
    expect(stats.y).toBeGreaterThanOrEqual(corner.y + corner.height);
    await page.tap('.lc-item[data-item="house"] [data-ui="stock-count"]');
    const tag = (await page.locator('[data-ui="price-tag"]').boundingBox())!;
    expect(tag.x).toBeGreaterThanOrEqual(0);
    expect(tag.x + tag.width).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
  });
});
