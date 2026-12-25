#!/usr/bin/env node
/* global console, window, document, process */
// (Home 34) The fleet lesson played whole by the mouse and the keys, on its ready scene: a line for every word said, a few
// pictures. It clicks what the hand is on, presses the key the note draws, steers and fires as a player does.
//
//   tools/turn.sh gpu node src/life/lights/fighting/fleet-lesson/play.mjs --out .context/fleet-lesson/right [--how leave|away|early|phone|skip]
//
//   leave  leaves the helm in the fight, and begins again     away  sails off from it and comes back
//   early  the longship sunk before she changed ships         skip  "I know this" at the first note at the helm
//   phone  under a thumb (a small screen lying down)
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const how = String(flags.how ?? ''), out = path.resolve(ROOT, String(flags.out ?? '.context/fleet-lesson/right'));
fs.mkdirSync(out, { recursive: true });
const server = await startServer(), browser = await launchBrowser();
const phone = how === 'phone';
const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(() => { try { window.localStorage.setItem('lc:welcomed', '1'); } catch { /* none */ } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 400)));
let n = 0, t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6);
const log = (s) => console.log(`${secs()} s  ${s}`);
const shot = (name) => page.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 82 });
const see = () => page.evaluate(() => {
  const L = window.__lc, shown = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0 && Number(window.getComputedStyle(e).opacity) > 0.05;
  const q = (s) => [...document.querySelectorAll(s)].filter(shown), text = (s) => q(s).map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  const hand = q('[data-ui="fleet-lesson-hand"]')[0]?.getBoundingClientRect(), c = L.lights.snapshot().content, v = L.sea?.voyage, b = v?.boat;
  const foe = L.lights.foes().find((f) => f.id === 'longship-fleet-lesson-0');
  return {
    note: text('[data-ui="fleet-lesson-note"]')[0] ?? null, guide: text('.lc-tutor .lc-tutor-text')[0] ?? null, launch: text('[data-ui="ship-launch"]')[0] ?? null, add: text('[data-ui="fleet-lesson-add"]')[0] ?? null, thanks: text('[data-ui="fleet-lesson-thanks"]')[0] ?? null,
    pass: text('.lc-sea-pass, .lc-passing')[0] ?? null, rows: text('[data-ui="missions"] [data-todo], [data-ui="helm-missions"] [data-todo]'),
    hand: hand ? [hand.left + hand.width * 0.475, hand.top + hand.height * 0.95] : null,
    helm: !!v?.helm, craft: v ? `${v.craft.kind}-${v.craft.ship ?? 0}` : null, boat: b ? { x: b.x, z: b.z, heading: b.heading } : null,
    foe: foe ? { x: foe.x, z: foe.z, taken: foe.taken, hits: foe.hits, armed: !!foe.armed } : null, lesson: c['fleet-lesson'], hits: c.duel?.hits, ships: L.lights.ships().map((s) => `${s.kind}-${s.id}`), gold: L.lights.gold, next: q('[data-ui="helm-next"]').length > 0,
  };
});
const press = async (p) => { if (phone) return page.touchscreen.tap(p[0], p[1]); await page.mouse.move(p[0], p[1], { steps: 5 }); await page.waitForTimeout(120); await page.mouse.click(p[0], p[1]); };
let said = '';
const tell = (s) => {
  const now = [s.note && `NOTE ${s.note}`, s.add && `TAG ${s.add}`, s.thanks && `THANKS ${s.thanks}`, s.guide && `guide ${s.guide}`, s.launch && `launch ${s.launch}`, s.pass && `pass ${s.pass}`].filter(Boolean).join(' | ');
  if (now === said) return false;
  said = now;
  log(`${now || '(silence)'}   [${s.lesson.state}${s.lesson.limp ? ` limp ${s.lesson.limp}` : ''}; ${s.helm ? s.craft : 'ashore'}; foe ${s.foe ? `${s.foe.taken}/${s.foe.hits}${s.foe.armed ? ' armed' : ''}` : '-'}; hits ${JSON.stringify(s.hits)}]`);
  return true;
};
const until = async (what, ok, most = 30, each) => {
  const end = Date.now() + most * 1000;
  for (;;) {
    const s = await see();
    if (tell(s) && s.note) await shot(s.note.replace(/[^\w]+/g, '-').slice(0, 40));
    if (ok(s)) return s;
    if (Date.now() > end) { log(`GAVE UP on: ${what}  ${JSON.stringify(s)}`); await why(); await shot('gave-up'); throw new Error(what); }
    await each?.(s);
    await page.waitForTimeout(250);
  }
};
/** What the lesson itself says of now, when a step does not come. */
const why = async () => log(JSON.stringify(await page.evaluate(async () => {
  const at = '/src/life/lights/fighting/', [show, rules, fl, c, attack, hold, great, emp] = await Promise.all([`${at}fleet-lesson/fleet-lesson.show.ts`, `${at}fleet-lesson/fleet-lesson.rules.ts`, `${at}fleet/fleet.rules.ts`, '/src/empire/lights/shared/content.ts', `${at}town-attack/town-attack.rules.ts`, '/src/life/lights/films/hold.ts', `${at}wonder-fights/quiet.show.ts`, '/src/life/lights/empire.ts'].map((p) => import(p)));
  const e = window.__lc.lights, stage = window.__lc.view?.stage, l = c.contentOf(e, rules.default);
  return { ready: l?.ready, phase: l?.phase, foe: l?.foe, robbed: l?.robbed, swapTo: l?.swapTo?.key, out: l?.out, waits: stage ? show.lessonWaits(stage) : 'no stage', raiding: e.raiding, attack: !!c.contentOf(e, attack.default)?.now, film: [hold.filmHolds(), hold.filmShown()], great: stage ? great.inGreatFight(stage) : null, empire: stage ? !!emp.empireOf(stage) : null, ships: c.contentOf(e, fl.default)?.ships().map((s) => ({ key: s.key, lies: s.lies, guns: s.guns, order: s.order, x: Math.round(s.x), z: Math.round(s.z) })) };
}).catch((e) => String(e))));
const held = new Set();
const keys = async (want) => {
  for (const k of [...held]) if (!want.includes(k)) { held.delete(k); await page.keyboard.up(k); }
  for (const k of want) if (!held.has(k)) { held.add(k); await page.keyboard.down(k); }
};
const off = (s, side = 0) => { const d = (Math.atan2(s.foe.x - s.boat.x, -(s.foe.z - s.boat.z)) * 180) / Math.PI; return ((((d + side - s.boat.heading) % 360) + 540) % 360) - 180; };
/** Closes on it, then lies side on and fires where it is seen. */
const fight = (fire) => async (s) => {
  if (!s.foe || !s.boat || !s.helm) return keys([]);
  const far = Math.hypot(s.foe.x - s.boat.x, s.foe.z - s.boat.z), d = off(s, far < 14 ? 80 : 0);
  await keys([...(far > 12 ? ['w'] : []), ...(d > 12 ? ['d'] : d < -12 ? ['a'] : [])]);
  if (!fire) return;
  if (phone) { const g = await page.locator('[data-ui="helm-fire"]').boundingBox().catch(() => null); if (g) await page.touchscreen.tap(g.x + g.width / 2, g.y + g.height / 2); return; }
  // Aimed as a hand does it: the mouse brings the view on to the target's mark, then the shot.
  const m = await page.evaluate(() => { const r = document.querySelector('[data-ui="fleet-target"]:not([hidden])')?.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; });
  const [dx, dy] = m ? [m[0] - 640, m[1] - 400] : [d > 0 ? 300 : -300, 0];
  if (Math.hypot(dx, dy) > 40) await page.evaluate(([x, y]) => document.elementFromPoint(640, 400)?.dispatchEvent(new window.PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: x, movementY: y, clientX: 640, clientY: 400 })), [dx, dy].map((v) => Math.round(Math.max(-250, Math.min(250, v * 0.5)))));
  else if (far < 18) await page.mouse.click(640, 400);
};
try {
  await page.goto(`${server.url.replace(/\/$/, '')}/?empire=new&ready=fleet-lesson${flags.lang ? `&lang=${flags.lang}` : ''}`);
  await page.waitForFunction(() => window.__lc?.lights && window.__lc?.sea && !document.querySelector('.lc-loading'), null, { timeout: 120000 });
  t0 = Date.now();
  log('the page is up');
  let s = await until('the tag over her new ship', (x) => x.add !== null && x.hand, 60);
  await page.waitForTimeout(600);
  await shot('add-her');
  if (s) await press((await page.locator('[data-ui="fleet-lesson-add"]').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])));
  if (phone) await page.locator('[data-ui="missions-open"]').tap();
  s = await until('the row', (x) => x.lesson.state === 'wanted' && x.rows.some((r) => /lead your fleet/.test(r)), 8);
  log(`missions: ${s?.rows.join(' / ')}`);
  await page.waitForTimeout(3500);
  await shot('she-falls-in');
  t0 = Date.now();
  const row = page.locator('[data-todo="show-fleet-lesson"]').first();
  if (phone) await row.tap(); else await row.click();
  s = await until('the hand on the ship', (x) => x.note && x.hand, 12);
  await page.waitForTimeout(1500);
  s = await see();
  if (s.hand) await press([s.hand[0], s.hand[1] + (phone ? 14 : 22)]);
  if (phone) {
    const b = page.locator('[data-ui="dock-helm"]');
    await b.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(900);
    await shot('her-card');
    if (await b.isVisible()) await b.tap();
  }
  s = await until('the helm', (x) => x.helm, 15);
  s = await until('the T line', (x) => /T|Tap the/.test(x.note ?? ''), 20);
  if (how === 'skip') {
    await page.keyboard.press('x');
    await until('silence for good', (x) => x.note === null && x.lesson.state === 'done', 6);
  } else {
    await page.waitForTimeout(900);
    if (how === 'early') await page.evaluate(() => window.__lc.lights.foes() && null);
    if (phone) { s = await see(); await press([s.hand[0], s.hand[1] + 14]); } else await page.keyboard.press('t');
    await page.waitForTimeout(500);
    await shot('sent');
    s = await until('the R line', (x) => /R to|Tap here/.test(x.note ?? '') || x.thanks || x.lesson.state === 'done', 40, fight(false));
    await keys([]);
    if (how === 'leave') {
      await page.keyboard.press('Escape');
      await until('the row again', (x) => !x.helm && x.rows.some((r) => /lead your fleet/.test(r)), 25);
      await shot('left');
      await page.waitForTimeout(4000);
      await page.locator('[data-todo="show-fleet-lesson"]').first().click();
      s = await until('the hand', (x) => x.note && x.hand, 12);
      await page.waitForTimeout(1500);
      s = await see();
      if (s.hand) await press([s.hand[0], s.hand[1] + 22]);
      // (Her fleet is still after it: no T asked twice.)
      await until('the R line again', (x) => /R to/.test(x.note ?? '') || x.lesson.state === 'done', 40, fight(false));
    }
    if (how === 'away') {
      await until('sailed off', (x) => x.note === null && x.foe && Math.hypot(x.foe.x - x.boat.x, x.foe.z - x.boat.z) > 61, 90, async (x) => { const d = ((((Math.atan2(240 - x.boat.x, -(345 - x.boat.z)) * 180) / Math.PI - x.boat.heading) % 360) + 540) % 360 - 180; await keys(['w', ...(d > 12 ? ['d'] : d < -12 ? ['a'] : [])]); });
      await shot('sailed-off');
      await until('back by it', (x) => /press T|R to/.test(x.note ?? '') || x.lesson.state === 'done', 90, fight(false));
      if (/press T/.test((await see()).note ?? '')) await page.keyboard.press('t');
      await until('the R line again', (x) => /R to/.test(x.note ?? '') || x.lesson.state === 'done', 40, fight(false));
    }
    await keys([]);
    if (how !== 'early') {
      s = await see();
      if (phone) { const b = await page.locator('[data-ui="helm-next"]').boundingBox(); await press([b.x + b.width / 2, b.y + b.height / 2]); } else await page.keyboard.press('r');
      await until('the other ship', (x) => x.craft !== s.craft, 5);
      await page.waitForTimeout(900);
      await shot('the-other-ship');
      s = await until('hers out of the fight', (x) => /out of the fight/.test(x.note ?? '') || x.lesson.state === 'done', 60, how === 'phone' ? undefined : fight(false));
      await page.waitForTimeout(700);
      await shot('the-helm-passed');
    }
    s = await until('won', (x) => x.lesson.state === 'done', 90, fight(true));
    await keys([]);
    await page.waitForTimeout(1200);
    await shot('won');
  }
  log(`done: ${(await see()).lesson.state}`);
  await until('all quiet', (x) => !x.thanks && !x.note && !x.lesson.limp, 95);
  s = await see();
  log(`after: ships ${s.ships.join(', ')}; hits ${JSON.stringify(s.hits)}; gold ${s.gold}; rows ${s.rows.join(' / ')}`);
} catch (e) {
  console.log(`STOPPED: ${e.message}`);
} finally {
  console.log(errors.length ? `PAGE ERRORS\n${errors.join('\n')}` : 'no page errors');
  await browser.close();
  await server.close?.();
  process.exit(0);
}
