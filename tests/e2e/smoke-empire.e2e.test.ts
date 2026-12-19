// The Empire's smoke set in a real browser (Platform 32): what only a real page can show, one test each. Every rule
// under these is tested in the unit project; here the page is up, the input reaches the game, and nothing throws.
//
//   the prepared scenes list loads: every scene on it, each a link to its own scene (one test, not a file a scene)
//   the helm sails: at the helm (ready=dark), W held, she makes way
//   one fight: at the helm with her long gun (ready=gun), a click on the water fires where the circle is: a ball
//              falls and the gun reloads (the gun's rules, the foes' hits and sinking are the unit project's)

import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { startApp, type App } from '../helpers/browser';

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

interface Debug {
  falls: { hers: { at: number; hit: boolean }[] };
}
const boat = (page: Page): Promise<{ x: number; z: number } | null> => page.evaluate('window.__lc.sea && window.__lc.sea.boat()') as Promise<{ x: number; z: number } | null>;
const debug = (page: Page): Promise<Debug> => page.evaluate('window.__lc.sea.debug()') as Promise<Debug>;
/** The page is up at a scene that opens at the helm. */
async function atHelm(page: Page): Promise<void> {
  await page.waitForFunction('window.__lc && window.__lc.sea && window.__lc.sea.voyage.helm', null, { timeout: 120_000 });
}

describe('Empire, the smoke set', () => {
  test('the prepared scenes list loads: every scene a link to its own scene', async () => {
    const { page, errors } = await app.open('/?empire=scenes', { width: 1440, height: 900 });
    await page.waitForSelector('[data-ui="ready-list"]', { timeout: 120_000 });
    const links = (await page.$$eval('[data-ui="ready-list"] a', (as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')))) as string[];
    expect(links.length).toBeGreaterThan(50);
    const ids = links.map((h) => new URLSearchParams(h.replace(/^\?/, '')).get('ready'));
    expect(ids.every((id) => !!id)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(errors).toEqual([]);
  });

  test('the helm sails: W held, she makes way', async () => {
    const { page, errors } = await app.open('/?empire=new&ready=dark&seed=7', { width: 1440, height: 900 });
    await atHelm(page);
    const from = await boat(page);
    expect(from).not.toBeNull();
    await page.keyboard.down('KeyW');
    await page.waitForFunction(([x, z]) => {
      const b = (window as unknown as { __lc: { sea: { boat(): { x: number; z: number } | null } } }).__lc.sea.boat();
      return !!b && Math.hypot(b.x - x, b.z - z) > 3;
    }, [from!.x, from!.z], { timeout: 30_000 });
    await page.keyboard.up('KeyW');
    expect(errors).toEqual([]);
  });

  test('one fight: at the helm, a click fires her gun where the circle is; a ball falls and the gun reloads', async () => {
    const { page, errors } = await app.open('/?empire=new&ready=gun&seed=7', { width: 1440, height: 900 });
    await page.waitForFunction('window.__lc && window.__lc.sea', null, { timeout: 120_000 });
    await page.evaluate('window.__lc.sea.takeHelm()');
    await atHelm(page);
    await page.waitForFunction('(() => { const a = window.__lc.sea.debug().aim; return !!a && a.gun === "long-gun" && a.loaded === 0; })()', null, { timeout: 30_000 });
    expect((await debug(page)).falls.hers).toEqual([]);
    // With a mouse the click is at the view's middle, where the circle is. (A click while the helm's view still eases in,
    // or one that takes the mouse back, fires nothing: clicked again, as a player would.)
    for (let i = 0; i < 5 && (await debug(page)).falls.hers.length === 0; i++) {
      await page.mouse.click(720, 450);
      await page.waitForFunction('window.__lc.sea.debug().falls.hers.length > 0', null, { timeout: 2_500 }).catch(() => undefined);
    }
    expect((await debug(page)).falls.hers.length).toBeGreaterThan(0);
    expect(((await page.evaluate('window.__lc.sea.debug().aim')) as { loaded: number }).loaded).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});
