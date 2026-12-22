// What a finger does before a phone picture is taken (tools/phone-look.mjs): by name.

import { wordsOn } from './finger.mjs';

const middle = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }, sel);
const helmed = async (page) => {
  await page.evaluate(() => void (window.__lc.jobs?.frame?.active !== 'helm' && window.__lc.sea.takeHelm()));
  await page.waitForFunction(() => !!document.querySelector('.lc-helm-touch:not([hidden])'), null, { timeout: 12000 });
};

export const SCRIPTS = {
  /** A card open as a sheet: as it stands, scrolled, and drawn down by a finger. */
  async sheet({ page, touch, shot, size }) {
    await shot('1-open');
    await touch.drag(size.width / 2, size.height * 0.85, size.width / 2, size.height * 0.45, 260);
    await page.waitForTimeout(500);
    await shot('2-scrolled');
  },
  /** The town: as it stands, the fold open, a piece tapped (its name), the Missions, the Almanac, a sheet swiped away. */
  async town({ page, touch, shot, size }) {
    const wait = (ms) => page.waitForTimeout(ms);
    await shot('1-at-rest');
    const words = async (what) => console.log(`  ${what}: ${JSON.stringify(await page.evaluate(wordsOn))}`);
    await words('at rest');
    await touch.on('[data-ui="phone-more"]');
    await wait(300);
    await shot('2-fold');
    await touch.on('[data-ui="phone-more"]');
    await wait(150);
    await touch.on('.lc-item[data-item="house"]');
    await wait(250);
    await shot('3-piece');
    await words('a piece tapped');
    await touch.on('[data-ui="missions-open"]');
    await wait(500);
    await shot('4-missions');
    await touch.drag(size.width / 2, size.height * 0.75, size.width / 2, size.height * 0.97, 160);
    await wait(500);
    const left = await page.evaluate(() => !!document.querySelector('.lc-missions-up'));
    if (left) throw new Error('the Missions did not go with a swipe');
    if (await page.evaluate(() => !!document.querySelector('[data-ui="almanac-open"]:not([hidden])'))) {
      await touch.on('[data-ui="almanac-open"]');
      await wait(500);
      await shot('5-almanac');
      await touch.tap(size.width / 2, 24);
      await wait(400);
      if (await page.evaluate(() => !document.querySelector('.lc-almanac').hidden)) throw new Error('the Almanac did not go with a tap on the town');
    }
  },
  /** At the helm as it stands, then Fire held (the circle), the circle carried off, let go; both thumbs at once. */
  async fight({ page, touch, shot, size }) {
    await helmed(page);
    await page.waitForTimeout(1500);
    await shot('1-at-rest');
    const f = await middle(page, '[data-ui="helm-fire"]');
    if (!f) throw new Error('no Fire button');
    await touch.down(f.x, f.y, 2);
    await page.waitForTimeout(1300);
    await shot('2-aiming');
    await touch.move(f.x - 40, f.y - 26, 2);
    await page.waitForTimeout(250);
    await shot('3-carried');
    await touch.move(f.x, f.y, 2);
    await touch.up(2);
    await page.waitForTimeout(450);
    await shot('4-fired');
    // The left thumb steers while the right one aims.
    const s = { x: size.width * 0.17, y: size.height * (size.width > size.height ? 0.7 : 0.8) };
    await touch.down(s.x, s.y, 1);
    await touch.move(s.x + 22, s.y - 40, 1);
    await page.waitForTimeout(700);
    await touch.down(f.x, f.y, 2);
    await page.waitForTimeout(900);
    await shot('5-both-thumbs');
    await touch.up(2);
    await touch.up(1);
    console.log(JSON.stringify(await page.evaluate(() => { const d = window.__lc.sea.debug(); return { touch: d.touch, falls: d.falls.hers, foes: d.foes.length, fight: d.fight.held }; })));
  },
  /** At the helm: the other weapon chosen, held; the chart opened and shut. */
  async weapon({ page, touch, shot }) {
    await helmed(page);
    await page.waitForTimeout(1200);
    await touch.on('[data-ui="helm-weapon"]');
    await page.waitForTimeout(300);
    const f = await middle(page, '[data-ui="helm-fire"]');
    await touch.down(f.x, f.y, 2);
    await page.waitForTimeout(900);
    await shot('1-mortar');
    await touch.up(2);
    await page.waitForTimeout(300);
    await touch.on('[data-ui="helm-chart"]');
    await page.waitForTimeout(1800);
    await shot('2-map');
    await touch.tap(30, 200);
    await page.waitForTimeout(400);
  },
};
