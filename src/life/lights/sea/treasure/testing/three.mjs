#!/usr/bin/env node
/* global process, console, window, document, localStorage, performance */
// Three treasure maps in a row, sailed from the helm by the player's own keys (World 25), headless:
//
//   tools/turn.sh gpu node src/life/lights/sea/treasure/testing/three.mjs <scene> <maps> [times faster, 1]
//
// Prints, for each map: where it was found and its X, columns of the way, how far it lay past the explored water, seconds
// of play to sail it, hits taken, the row and the order of the rows. Pictures: .context/world-25/<scene>-<n>-*.png
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../../tools/lib/browser.mjs';
import { ROOT, startServer } from '../../../../../../tools/lib/vite.mjs';

const [scene = 'treasure-found', maps = '3', fast = '1'] = process.argv.slice(2);
const out = path.join(ROOT, '.context/world-25');
fs.mkdirSync(out, { recursive: true });
const server = await startServer(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((k) => {
    localStorage.setItem('lc:welcomed', '1');
    // (The clock of the page, so many times faster once it is up: the game's own steps stay small.)
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
    let base = 0, from = 0;
    window.__fast = () => ([base, from] = [now(), now()]);
    performance.now = () => (from ? base + (now() - from) * k : now());
    window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
  }, Number(fast));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', String(e?.stack ?? e).slice(0, 500)));
  await page.goto(`${server.url}/?empire=new&ready=${scene}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea?.voyage?.helm, null, { timeout: 150_000 });
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    const [{ contentOf }, rules, { todosOf }] = await Promise.all([import('/src/empire/lights/shared/content.ts'), import('/src/life/lights/sea/treasure/treasure.rules.ts'), import('/src/life/lights/todo.ts')]);
    const lc = window.__lc, empire = lc.lights, v = lc.sea.voyage;
    let way = null, at = 0, to = null, tour = 0;
    window.__at = () => {
      const t = contentOf(empire, rules.default), s = t.up && t.spot(t.up.id), b = v.boat, lead = t.lead;
      const near = lead && Math.hypot(lead.x - b.x, lead.z - b.z) < 120 ? lead : null;
      // With nothing to go to she sails on ahead, as a player looking round does.
      const goal = s ? s.lie : near;
      const now = performance.now();
      if (goal ? !to || Math.hypot(to.x - goal.x, to.z - goal.z) > 1 : !to || to.set || Math.hypot(to.x - b.x, to.z - b.z) < 14) {
        if (goal) to = { ...goal, set: true };
        else
          for (let k = 0; k < 24; k++) {
            const a = (b.heading * Math.PI) / 180 + (tour++ % 9 - 4) * 0.35, p = { x: b.x - Math.sin(a) * 90, z: b.z - Math.cos(a) * 90 };
            if (v.way(b, p)) {
              to = p;
              break;
            }
          }
        way = null;
      }
      if (to && (!way || now - at > 4000)) [way, at] = [v.way(b, to), now];
      let turn = 0, left = Infinity;
      if (way?.length) {
        let n = 0, d = Infinity;
        way.forEach((p, i) => { const q = Math.hypot(p.x - b.x, p.z - b.z); if (q < d) [d, n] = [q, i]; });
        const p = way[Math.min(way.length - 1, n + 9)];
        turn = (((((Math.atan2(-(p.x - b.x), -(p.z - b.z)) * 180) / Math.PI - b.heading) % 360) + 540) % 360) - 180;
        left = Math.hypot(to.x - b.x, to.z - b.z);
      }
      return { up: t.up?.id ?? null, dug: t.dug.length, can: !!s && t.canDig(b.x, b.z), turn, left, x: Math.round(b.x), z: Math.round(b.z), lead: near && { x: Math.round(near.x), z: Math.round(near.z) }, spot: s && { x: s.x, z: s.z, land: s.land }, now, hits: lc.sea.debug().falls.theirs.filter((f) => f.hit).length, busy: !v.helm || document.documentElement.classList.contains('lc-filming'), gold: typeof empire.gold === 'function' ? empire.gold() : empire.gold };
    };
    window.__told = async () => {
      const t = contentOf(empire, rules.default), s = t.spot(t.up.id), b = v.boat, w = v.way(b, s.lie);
      const seen = (await import('/src/life/lights/sea/show.ts')).seaOf(lc.view.stage).seen;
      return { way: w?.length, straight: Math.round(Math.hypot(s.x - b.x, s.z - b.z)), past: w?.filter((p) => !seen(p.x, p.z)).length, seen: seen(s.x, s.z), foe: Math.round(Math.min(999, ...empire.foes().filter((f) => f.armed && f.town === undefined).map((f) => Math.hypot(f.x - s.x, f.z - s.z)))), rows: todosOf(lc.view.stage).map((r) => r.text) };
    };
    window.__fast();
  });
  const held = new Set(), press = async (k, on) => {
    if (on === held.has(k)) return;
    await page.keyboard[on ? 'down' : 'up'](k);
    held[on ? 'add' : 'delete'](k);
  };
  const shot = (n) => page.screenshot({ path: path.join(out, `${scene}-${n}.png`) });
  let up = null, n = 0, began = 0, shots = 0, last = null, still = 0;
  const from = Date.now(), dug0 = (await page.evaluate(() => window.__at())).dug;
  while (Date.now() - from < 540_000) {
    const s = await page.evaluate(() => window.__at());
    if (s.up && s.up !== up && s.spot) {
      up = s.up;
      n++;
      began = s.now;
      shots = 0;
      const t = await page.evaluate(() => window.__told());
      console.log(`${n}. ${s.up}: found at ${s.x},${s.z}, X ${s.spot.x},${s.spot.z} ${s.spot.land ? 'shore' : 'water'}; way ${t.way}, straight ${t.straight}, ${t.past} past what she had explored, X explored ${t.seen}, nearest foe to it ${t.foe}`);
      console.log('   rows:', t.rows.join(' | '));
      await page.waitForTimeout(1500 / Number(fast));
      await shot(`${n}-found`);
    }
    if (!s.up && last?.up) up = null;
    if (s.lead && !last?.lead) await shot(`${n + 1}-lead`);
    if (s.up && s.left < 45 && shots < 1) shots = await shot(`${n}-near`).then(() => 1);
    if (s.up && s.left < 18 && shots < 2) shots = await shot(`${n}-close`).then(() => 2);
    if (s.can && !s.busy && s.up) {
      for (const k of ['KeyW', 'KeyA', 'KeyD']) await press(k, false);
      console.log(`   at the X after ${((s.now - began) / 1000).toFixed(0)} s of play, hits ${s.hits}, gold ${s.gold}; ring ${JSON.stringify(await page.evaluate(() => window.__lc.sea.debug().act))}`);
      await page.keyboard.press('KeyE');
      await page.waitForTimeout(4300 / Number(fast));
      await shot(`${n}-held`);
      await page.waitForTimeout(1500 / Number(fast));
      // (Its card asks: fit it. Pressed again until it is gone.)
      for (let i = 0; i < 12 && (await page.evaluate(() => window.__at().busy)); i++) {
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1200);
      }
      await page.waitForTimeout(1500 / Number(fast));
      const a = await page.evaluate(() => window.__at());
      console.log(`   dug ${a.dug - dug0}, gold ${a.gold}, film over ${!a.busy}`);
      if (a.dug - dug0 >= Number(maps)) break;
    }
    // (Held by a shore: back off a moment, as a player would.)
    still = last && Math.hypot(s.x - last.x, s.z - last.z) < 1 ? still + 1 : 0;
    await press('KeyW', !s.busy && Math.abs(s.turn) < 100 && still < 60);
    await press('KeyS', still >= 60);
    if (still > 90) still = 0;
    await press('KeyA', !s.busy && s.turn > 7);
    await press('KeyD', !s.busy && s.turn < -7);
    last = s;
    await page.waitForTimeout(60);
  }
  await shot('end');
  console.log(`took ${((Date.now() - from) / 1000).toFixed(0)} s`);
} finally {
  await browser.close();
  await server.close();
}
