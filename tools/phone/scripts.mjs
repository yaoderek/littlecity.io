// What a finger does before a phone picture is taken (tools/phone-look.mjs): by name.

import { wordsOn } from './finger.mjs';

/* global getComputedStyle */

const middle = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }, sel);
const helmed = async (page) => {
  await page.evaluate(() => void (window.__lc.jobs?.frame?.active !== 'helm' && window.__lc.sea.takeHelm()));
  await page.waitForFunction(() => !!document.querySelector('.lc-helm-touch:not([hidden])'), null, { timeout: 12000 });
};

/** (Run in the page.) What the guide asks for now: its line, and where its hand, pale squares or arrow say to tap. */
function asked() {
  const seen = (n) => n && !n.hidden && getComputedStyle(n).display !== 'none' && getComputedStyle(n).visibility !== 'hidden' && Number(getComputedStyle(n).opacity) > 0.3;
  const q = (ui) => document.querySelector(`[data-ui="${ui}"]`);
  const text = seen(q('tutor-note')) ? document.querySelector('.lc-tutor-text')?.textContent : '';
  const hand = q('tutor-hand');
  if (seen(hand)) {
    const r = hand.getBoundingClientRect();
    const up = hand.classList.contains('lc-guide-hand-up');
    return { text, how: 'hand', x: r.left + r.width * 0.475, y: up ? r.top - 12 : r.bottom + 14 };
  }
  const ghost = q('tutor-ghost');
  if (seen(ghost)) for (const g of ghost.querySelectorAll('polygon')) {
    const r = g.getBoundingClientRect();
    if (getComputedStyle(g).display !== 'none' && r.width > 2) return { text, how: 'square', x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  const way = q('phone-away');
  if (seen(way)) {
    const r = way.getBoundingClientRect();
    return { text, how: 'way', x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  const arrow = q('tutor-point');
  if (seen(arrow)) {
    const r = arrow.getBoundingClientRect();
    return { text, how: 'arrow', x: r.left + r.width / 2, y: r.bottom + 14 };
  }
  return { text, how: '', x: 0, y: 0 };
}

export const SCRIPTS = {
  /**
   * A new game from its first frame, by a finger that knows nothing but the guide: it taps where the hand, the pale
   * squares or the arrow say, and a picture and the words are taken at every new line. (Only the waiting is cut: when the
   * line asks for more gold, the rules hand it over.)
   */
  async follow({ page, touch, shot, size }) {
    const until = Date.now() + 100000;
    let last = '', n = 0, most = 0, tries = 0;
    const acted = new Set();
    while (Date.now() < until) {
      const a = await page.evaluate(asked);
      if (a.text !== last) {
        last = a.text;
        if (a.text) {
          await page.waitForTimeout(350);
          await shot(`step-${String(++n).padStart(2, '0')}`);
          const w = await page.evaluate(wordsOn);
          most = Math.max(most, w.count);
          console.log(`  ${n}. "${a.text}" (${a.how}) ${w.count} words`);
        }
      }
      const job = await page.evaluate(() => window.__lc.jobs?.frame?.active ?? null);
      if (job === 'helm') break;
      if (/more gold|more Blocks/.test(a.text)) await page.evaluate(() => window.__lc.lights.debug.topUp(400, 12));
      if (a.how === 'way') await shot(`way-${String(n).padStart(2, '0')}`);
      if (a.how) await touch.tap(Math.min(size.width - 4, Math.max(4, a.x)), Math.min(size.height - 4, Math.max(4, a.y)));
      else if (/anywhere/.test(a.text)) {
        // (Her choice: open ground, somewhere else each time.)
        await touch.tap(size.width * (0.6 + 0.05 * (tries % 5)), size.height * (0.46 + 0.05 * (tries % 4)));
        tries++;
      } else {
        // (A sheet is up and the hand is not in it: read, and drawn down.)
        const top = await page.evaluate(() => [...document.querySelectorAll('.lc-sheeted :is(.lc-lights-card, .lc-recipe-sheet, .lc-missions-up)')].find((c) => c.offsetHeight > 0)?.getBoundingClientRect().top ?? null);
        if (top !== null) {
          await shot(`sheet-${String(n).padStart(2, '0')}`);
          // (Its one big act, or the first ship she can pay for; else it is drawn down.)
          const act = await page.evaluate(() => ['.lc-sheet-foot', '.lc-yard-tile-buy:not([aria-disabled="true"])'].find((q) => document.querySelector(q)?.offsetHeight > 0) ?? null);
          if (act && !acted.has(act + n)) {
            acted.add(act + n);
            await touch.on(act);
          } else await touch.drag(size.width / 2, top + 14, size.width / 2, size.height - 6, 180);
        }
      }
      
      await page.waitForTimeout(a.how === 'way' ? 1500 : 650);
    }
    await page.waitForTimeout(3500);
    console.log(`  the most words at any step: ${most}; at the helm: ${await page.evaluate(() => window.__lc.jobs?.frame?.active === 'helm')}`);
  },
  /** A card open as a sheet: as it stands, scrolled, and drawn down by a finger. */
  async sheet({ page, touch, shot, size }) {
    await shot('1-open');
    await touch.drag(size.width / 2, size.height * 0.85, size.width / 2, size.height * 0.45, 260);
    await page.waitForTimeout(500);
    await shot('2-scrolled');
  },
  /** Her card: one upgrade bought by a tap on its price. */
  async upgrade({ page, touch, shot }) {
    const level = () => page.evaluate(() => document.querySelectorAll('.lc-dock-card .lc-dock-pips .lc-pip-on').length);
    const was = await level();
    await shot('1-before');
    await touch.on('.lc-dock-card .lc-dock-buy:not([aria-disabled="true"])');
    await page.waitForTimeout(900);
    await shot('2-bought');
    if ((await level()) !== was + 1) throw new Error(`the upgrade was not bought: ${was} pips, then ${await level()}`);
    await touch.on('[data-ui="dock-helm"]');
    await page.waitForTimeout(4000);
    await shot('3-helm');
    if (!(await page.evaluate(() => window.__lc.jobs?.frame?.active === 'helm'))) throw new Error('not at the helm');
  },
  /** The cards of others: the trader's, the first town she has met, the gold's; each as it opens. */
  async cards({ page, touch, shot }) {
    const up = () => page.evaluate(() => [...document.querySelectorAll('.lc-lights-card')].some((c) => c.offsetHeight > 0));
    const shutIt = async () => {
      if (await up()) await touch.on('.lc-lights-card:not([hidden]) .lc-welcome-close');
      await page.waitForTimeout(400);
    };
    // (Her cog is still coming in when the scene opens.)
    await page.waitForFunction(() => (window.__lc.ui.lights.openTrader(), [...document.querySelectorAll('.lc-lights-card')].some((c) => c.offsetHeight > 0)), null, { timeout: 60000, polling: 1000 }).catch(() => {});
    await page.waitForTimeout(500);
    if (await up()) await shot('trader');
    await shutIt();
    const met = await page.evaluate(() => window.__lc.towns?.state().find((t) => t.met)?.id ?? null);
    if (met) await page.evaluate((id) => window.dispatchEvent(new window.CustomEvent('lc-map-mark', { detail: { id: `town:${id}` } })), met);
    await page.waitForTimeout(500);
    if (await up()) await shot('town');
    await shutIt();
    await touch.on('[data-ui="gold-open"]');
    await page.waitForTimeout(500);
    await shot('gold');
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
