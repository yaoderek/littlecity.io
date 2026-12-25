// The Free game in a real browser (Platform 34): it boots, a click builds a house, it is saved, and a reload brings it back.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type App } from '../helpers/browser';

let app: App;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

test('the Free game boots, builds a house, saves and loads', async () => {
  const { page, errors } = await app.open('/?seed=4&gen=1', { width: 1280, height: 800 });
  await page.waitForFunction('window.__lc !== undefined && window.__lc.ui !== null');
  await page.click('[data-drawer="build"]');
  if ((await page.getAttribute('[data-item="house"]', 'aria-pressed')) !== 'true') await page.click('[data-item="house"]');
  await page.mouse.click(640, 400);
  await page.waitForFunction('[...window.__lc.world().blocks.values()].some((b) => b.kind === "house")');
  const built = await page.evaluate('[...window.__lc.world().blocks.keys()].join()');
  // Autosave: 500 ms after the edit.
  await page.waitForTimeout(800);
  await page.goto(app.url + '/');
  await page.waitForFunction('window.__lc !== undefined && window.__lc.ui !== null');
  expect(await page.evaluate('window.__lc.world().seed')).toBe(4);
  expect(await page.evaluate('[...window.__lc.world().blocks.keys()].join()')).toBe(built);
  expect(errors).toEqual([]);
});
