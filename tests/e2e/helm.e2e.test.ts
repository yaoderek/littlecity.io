// The helm in a real browser: W held, she makes way (Platform 32, 34).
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

const boat = (page: Page): Promise<{ x: number; z: number } | null> => page.evaluate('window.__lc.sea && window.__lc.sea.boat()') as Promise<{ x: number; z: number } | null>;

test('the helm sails: W held, she makes way', async () => {
  const { page, errors } = await app.open('/?empire=new&ready=dark&seed=7', { width: 1280, height: 800 });
  await page.waitForFunction('window.__lc && window.__lc.sea && window.__lc.sea.voyage.helm', null, { timeout: 120_000 });
  const from = await boat(page);
  expect(from).not.toBeNull();
  await page.keyboard.down('KeyW');
  await page.waitForFunction(([x, z]) => {
    const b = (window as unknown as { __lc: { sea: { boat(): { x: number; z: number } | null } } }).__lc.sea.boat();
    return !!b && Math.hypot(b.x - x!, b.z - z!) > 3;
  }, [from!.x, from!.z], { timeout: 30_000 });
  await page.keyboard.up('KeyW');
  expect(errors).toEqual([]);
});
