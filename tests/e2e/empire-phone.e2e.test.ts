// (Look 04) The Empire on an emulated phone, by real touches (tools/phone/finger.mjs): the words on the screen (numbers
// aside) at most 12 in town and 8 at the helm, upright and sideways; nothing to tap under 44 px; the Missions a sheet a
// finger draws down; the stick steers while the other thumb fires; and the page itself never zooms or scrolls. What
// only a real phone can say (heat, memory, Safari's bars) is in docs/studio/areas/look/orders/04-the-phone.md.
import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { finger, smallTaps, wordsOn } from '../../tools/phone/finger.mjs';
import { startApp, type App } from '../helpers/browser';

const UPRIGHT = { width: 390, height: 844 };
const SIDEWAYS = { width: 844, height: 390 };
const TOWN_WORDS = 12;
const HELM_WORDS = 8;

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

async function open(scene: string, size: { width: number; height: number }): Promise<{ page: Page; errors: string[] }> {
  const opened = await app.open(`/?empire=new&ready=${scene}`, { ...size, hasTouch: true, isMobile: true, scale: 1 });
  await opened.page.waitForFunction('!!window.__lc?.sea && !document.querySelector(".lc-loading")', null, { timeout: 90_000 });
  await opened.page.waitForTimeout(800);
  return opened;
}
const words = (page: Page): Promise<{ count: number; lines: string[] }> => page.evaluate(wordsOn) as Promise<{ count: number; lines: string[] }>;
const still = (page: Page): Promise<unknown> => page.evaluate(() => ({ scale: window.visualViewport?.scale, x: window.scrollX, y: window.scrollY, wide: document.documentElement.scrollWidth <= window.innerWidth }));

describe.each([['upright', UPRIGHT], ['sideways', SIDEWAYS]] as const)('a phone held %s', (_how, size) => {
  test('the town: few words, every target a thumb\'s, the Missions a sheet drawn down', async () => {
    const { page, errors } = await open('mend-mission', size);
    const w = await words(page);
    expect(w.count, w.lines.join(' | ')).toBeLessThanOrEqual(TOWN_WORDS);
    expect(await page.evaluate(smallTaps)).toEqual([]);
    const touch = await finger(page);
    await touch.on('[data-ui="missions-open"]');
    await page.waitForSelector('.lc-missions-up');
    await page.waitForTimeout(350);
    const top = await page.evaluate(() => document.querySelector('.lc-missions-up')!.getBoundingClientRect().top);
    await touch.drag(size.width / 2, top + 12, size.width / 2, size.height - 6, 180);
    await page.waitForFunction('!document.querySelector(".lc-missions-up")');
    expect(await still(page)).toEqual({ scale: 1, x: 0, y: 0, wide: true });
    expect(errors).toEqual([]);
    await page.context().close();
  });

  test('the helm: few words, one thumb steers while the other fires', async () => {
    const { page, errors } = await open('red-pair-lone', size);
    await page.evaluate('window.__lc.jobs?.frame?.active !== "helm" && window.__lc.sea.takeHelm()');
    await page.waitForSelector('.lc-helm-touch:not([hidden])');
    await page.waitForTimeout(1200);
    const w = await words(page);
    expect(w.count, w.lines.join(' | ')).toBeLessThanOrEqual(HELM_WORDS);
    expect(await page.evaluate(smallTaps)).toEqual([]);
    const at = (): Promise<{ x: number; z: number }> => page.evaluate('(({ x, z }) => ({ x, z }))(window.__lc.sea.voyage.boat)') as Promise<{ x: number; z: number }>;
    const from = await at();
    const touch = await finger(page);
    const stick = { x: size.width * 0.18, y: size.height * 0.78 };
    await touch.down(stick.x, stick.y, 1);
    await touch.move(stick.x, stick.y - 46, 1);
    const fire = await page.evaluate(() => {
      const r = document.querySelector('[data-ui="helm-fire"]')!.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.waitForTimeout(700);
    await touch.down(fire.x, fire.y, 2);
    await page.waitForTimeout(700);
    expect(await page.evaluate('window.__lc.sea.debug().touch?.aiming')).toBe(true);
    await touch.up(2);
    await page.waitForTimeout(500);
    await touch.up(1);
    const to = await at();
    expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(0.5);
    expect(await still(page)).toEqual({ scale: 1, x: 0, y: 0, wide: true });
    expect(errors).toEqual([]);
    await page.context().close();
  });
});

test('a card: every act a thumb\'s, and a price bought at the very foot of its button', async () => {
  const { page, errors } = await open('ship-card', UPRIGHT);
  await page.waitForSelector('[data-ui="up-hull"]');
  await page.waitForTimeout(600);
  expect(await page.evaluate(smallTaps)).toEqual([]);
  const pips = (): Promise<number> => page.locator('.lc-dock-card .lc-dock-pips .lc-pip-on').count();
  const was = await pips();
  const box = (await page.locator('[data-ui="up-hull"]').boundingBox())!;
  await (await finger(page)).tap(box.x + box.width / 2, box.y + box.height - 4);
  await expect.poll(pips, { timeout: 5000 }).toBe(was + 1);
  expect(errors).toEqual([]);
  await page.context().close();
});

test.each([['upright', UPRIGHT], ['sideways', SIDEWAYS]] as const)('her own bar, %s: clear of the stick and the buttons, and the spear said once', async (_how, size) => {
  const { page, errors } = await open('two-bars', size);
  await page.waitForSelector('[data-ui="own-bar"]:not([hidden])');
  await page.waitForSelector('[data-ui="helm-act"]:not([hidden])');
  await page.waitForTimeout(600);
  expect(await page.locator('[data-ui="foe-act"]').count()).toBe(0);
  const over = await page.evaluate(() => {
    const boxes = (q: string): DOMRect[] => [...document.querySelectorAll(q)].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
    const stands = boxes('.lc-ht-btn, .lc-ht-ghost, .lc-helm-chart');
    const own = boxes('[data-ui="own-bar"] .lc-bar-track, [data-ui="own-bar"] .lc-bar-pip');
    return { own: own.length, stands: stands.length, over: own.filter((o) => stands.some((s) => o.left < s.right && o.right > s.left && o.top < s.bottom && o.bottom > s.top)).length };
  });
  expect(over.own).toBeGreaterThan(1);
  expect(over.stands).toBeGreaterThan(2);
  expect(over.over).toBe(0);
  expect(errors).toEqual([]);
  await page.context().close();
});
