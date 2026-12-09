// Empire is never lost and never touches Free build (design 11): an empire played at ?empire=1 comes
// back after a reload exactly as it was (its town, coins, stock and calendar), from its own database,
// and the player's Free build town, its keys and the towns' database are as they were before.

import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Page } from 'playwright';
import { startApp, type App } from '../helpers/browser';

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

const ready = (page: Page): Promise<unknown> => page.waitForFunction('window.__lc !== undefined && window.__lc.shape !== undefined', null, { timeout: 60000 });

/** Every Free build key and the version of every database, as they stand. */
const freeBuild = (page: Page) =>
  page.evaluate(async () => {
    const keys: Record<string, string | null> = {};
    for (const k of Object.keys(localStorage).sort()) if (k.startsWith('little-city') || k === 'lc:almanac.built') keys[k] = localStorage.getItem(k);
    const dbs = ((await indexedDB.databases?.()) ?? []).map((d) => `${d.name}@${d.version}`).sort();
    return { keys, towns: dbs.filter((d) => d.startsWith('little-city@')) };
  });

/** Hides the page as a switch of tab would: the empire is written at once. */
const hide = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });

/** What the empire is: its town, coins, stock and calendar. */
const empireNow = (page: Page) =>
  page.evaluate(() => {
    const lc = window.__lc as { world(): { blocks: Map<number, { kind: string }> }; empire: { state: { id: string; coins: number; owned: Record<string, number>; calendar: number; rank: number }; gate: { left(s: string): number } } };
    const e = lc.empire;
    return {
      id: e.state.id,
      blocks: [...lc.world().blocks].map(([k, b]) => `${k}:${b.kind}`).sort(),
      coins: e.state.coins,
      owned: e.state.owned,
      left: e.gate.left('blocks'),
      calendar: e.state.calendar,
    };
  });

test('an empire survives a reload, and Free build is left as it was', async () => {
  const { page, errors } = await app.open('/?seed=5');
  await ready(page);
  // A Free build player with a town of their own, saved.
  await page.evaluate(() => {
    const lc = window.__lc as { edit(e: unknown): boolean };
    let n = 0;
    for (let x = 10; x < 38 && n < 3; x++) for (let y = 1; y < 7; y++) if (lc.edit({ type: 'placeBlock', cell: x | (24 << 6) | (y << 12), kind: 'house', color: 'auto', from: null })) { n++; break; }
  });
  await page.waitForTimeout(800);
  await page.goto(`${app.url}/`);
  await ready(page);
  await page.waitForTimeout(1000);
  const before = await freeBuild(page);
  expect(Object.keys(before.keys)).toContain('little-city.town.v1');

  // An empire: the crates landed, a few pieces placed, a purse collected, played a while.
  await page.goto(`${app.url}/?empire=1`);
  await ready(page);
  await page.waitForFunction('window.__lc.empire !== null');
  const placed = await page.evaluate(async () => {
    const lc = window.__lc as { edit(e: unknown): boolean; empire: { state: { giftDue: number | null }; giftLanded(r: number): void; purses(): { key: string; amount: number }[]; collect(k: string[]): number } };
    const e = lc.empire;
    if (e.state.giftDue !== null) e.giftLanded(e.state.giftDue);
    let n = 0;
    for (let x = 8; x < 40 && n < 4; x++) for (let y = 1; y < 7; y++) if (lc.edit({ type: 'placeBlock', cell: x | (20 << 6) | (y << 12), kind: 'house', color: 'auto', from: null })) { n++; break; }
    const collected = e.collect(e.purses().filter((p) => p.amount > 0).map((p) => p.key));
    return { n, collected };
  });
  expect(placed.n).toBe(4);
  expect(placed.collected).toBeGreaterThan(0);
  await page.waitForTimeout(3000);
  // (Read just before it is written: in a headless browser the frames go on after the page is "hidden".)
  const played = await empireNow(page);
  await hide(page);
  await page.waitForTimeout(800);
  expect(played.calendar).toBeGreaterThan(2);

  await page.reload();
  await ready(page);
  await page.waitForFunction('window.__lc.empire !== null');
  const back = await empireNow(page);
  expect(back.id).toBe(played.id);
  expect(back.blocks).toEqual(played.blocks);
  expect(back.coins).toBe(played.coins);
  expect(back.owned).toEqual(played.owned);
  expect(back.left).toBe(played.left);
  // The calendar carries on from where it was written (a frame or two may have passed since).
  expect(back.calendar).toBeGreaterThanOrEqual(played.calendar - 0.2);
  expect(back.calendar).toBeLessThan(played.calendar + 2);

  // Free build: not a key, not the towns' database, written.
  const after = await freeBuild(page);
  expect(after).toEqual(before);
  expect(errors).toEqual([]);
}, 180_000);
