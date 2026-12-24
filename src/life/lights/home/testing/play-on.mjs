#!/usr/bin/env node
/* global process, console, window, document, setTimeout */
// (Home 30) The next stretch, from the first ship (./play-start.mjs --save) to the first lighthouse lit and the first harbour
// building, by the bar, the mouse and the helm's keys, no clock hurried: what the note says is done; when it says nothing, the
// Missions. A picture and a line at every new note, and at every step's end how long it took. At the helm it steers with
// W, A and D along the way a player reads off the chart (./play-kit.mjs `wayTo`).
//
//   tools/turn.sh gpu node src/life/lights/home/testing/play-on.mjs --from .context/tmp/first-ship.json [--dist ...] [--out ...] [--minutes 9]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';
import { seen, wayTo } from './play-kit.mjs';

const { flags } = parseArgs(process.argv.slice(2));
// (The port of ./play-start.mjs: the save is that address's.)
const port = Number(flags.port ?? 5420), out = path.resolve(ROOT, String(flags.out ?? '.context/home-30c/on'));
fs.mkdirSync(out, { recursive: true });
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(ROOT, String(flags.dist ?? '.context/tmp/dist')), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes(String(port)) && r()));
const browser = await launchBrowser();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, storageState: path.resolve(ROOT, String(flags.from ?? '.context/tmp/first-ship.json')) }), page = await ctx.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 500)));
let t0 = Date.now(), n = 0;
const now = () => (Date.now() - t0) / 1000, log = (s) => console.log(`${now().toFixed(0).padStart(4)} s  ${s}`);
const shot = (name) => page.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name.replace(/[^\w]+/g, '-').slice(0, 46)}.png`) });
const see = () => page.evaluate(seen), wait = (ms) => page.waitForTimeout(ms);
const click = async (p) => { await page.mouse.move(p[0], p[1], { steps: 6 }); await wait(120); await page.mouse.click(p[0], p[1]); };
const told = (s) => `${s.note} | gold ${s.gold} blocks ${s.blocks} held ${s.held} | ${(s.helm ? s.helmRows : s.missions).join(' / ')}${s.cards.length ? ` | cards ${s.cards.join(' / ')}` : ''}${s.said.length ? ` | said ${s.said.join(' / ')}` : ''}${s.hint ? ` | hint ${s.hint}` : ''}`;
const steps = [];
let from = 0;
const did = async (what) => { steps.push([what, now() - from]); log(`DONE ${what} in ${(now() - from).toFixed(0)} s`); from = now(); await shot(`done ${what}`); };

/** Does what the note says till `past(s)`; true: it came. */
async function follow(past, seconds) {
  const end = now() + seconds;
  let last = '', stuck = 0, line = '';
  while (now() < end) {
    await wait(700);
    const s = await see();
    if (await past(s)) return true;
    const plain = String(s.note).replace(/\d+/g, 'n');
    if (plain !== last) { last = plain; stuck = 0; await wait(400); await shot(s.note ?? 'no note'); log(told(await see())); continue; }
    const l = `${s.note}|${s.held}|${s.blocks}`;
    stuck = l === line ? stuck + 1 : 0;
    line = l;
    if (stuck === 20) { log(`waiting: ${told(s)} ring ${s.ring} squares ${s.squares.length}`); await shot('waiting'); }
    if (s.ring) { await click(s.ring); continue; }
    if (s.way && !s.squares.length) { await click(s.way); await wait(1500); continue; }
    if (s.squares.length && s.held) { await click(s.squares[stuck % s.squares.length].at); continue; }
    if (s.point && /helm|click|tap/i.test(s.note ?? '')) { await click([s.point[0], s.point[1] + 16 + (stuck % 6) * 9]); continue; }
    if (s.next && stuck > 3) await click(s.next);
  }
  return false;
}
/** Sails to a place with W, A and D; false: she did not come there. */
async function sail(to, reach, seconds) {
  const end = now() + seconds;
  let way = await page.evaluate(wayTo, { ...to, reach }), down = null, shots = 0, still = 0, was = null;
  if (!way) { log('no way over the water'); return false; }
  log(`the way: ${way.length * 6} columns`);
  await page.keyboard.down('w');
  const turn = async (k) => { if (k === down) return; if (down) await page.keyboard.up(down); if (k) await page.keyboard.down(k); down = k; };
  let ok = false, seenRows = '';
  while (now() < end) {
    const b = await page.evaluate(() => { const v = window.__lc.sea.voyage; return { x: v.boat.x, z: v.boat.z, h: v.boat.heading, helm: v.helm }; });
    if (!b.helm) { log('the helm was left'); break; }
    if (Math.hypot(b.x - to.x, b.z - to.z) <= reach + 0.8 || !way.length) { ok = true; break; }
    while (way.length > 1 && Math.hypot(b.x - way[0][0], b.z - way[0][1]) < 3.5) way.shift();
    const want = (Math.atan2(-(way[0][0] - b.x), -(way[0][1] - b.z)) * 180) / Math.PI, off = ((((want - b.h) % 360) + 540) % 360) - 180;
    await turn(Math.abs(off) < 6 ? null : off > 0 ? 'a' : 'd');
    still = was && Math.hypot(b.x - was.x, b.z - was.z) < 0.02 ? still + 1 : 0;
    was = b;
    if (still > 30) { log(`stuck at ${b.x.toFixed(0)},${b.z.toFixed(0)}`); await shot('stuck'); await page.keyboard.up('w'); await page.keyboard.down('s'); await wait(2500); await page.keyboard.up('s'); await page.keyboard.down('w'); still = 0; way = (await page.evaluate(wayTo, { ...to, reach })) ?? way; }
    if (++shots % 80 === 40) { const s = await see(); await shot('at sea'); if (told(s) !== seenRows) log(`at sea: ${(seenRows = told(s))}`); }
    await wait(90);
  }
  await turn(null);
  await page.keyboard.up('w');
  return ok;
}

try {
  await page.goto(`http://127.0.0.1:${port}/?empire=1`);
  await page.waitForFunction(() => window.__lc?.view && !document.querySelector('.lc-loading'), null, { timeout: 90000 });
  await wait(2500);
  t0 = Date.now();
  await shot('opened');
  log(`opened: ${told(await see())}`);
  if (!(await page.evaluate(() => window.__lc.lights.ships().length))) throw new Error('no ship of hers in this save');

  // 1. What the note asks: the yard grown.
  if (!(await follow(() => page.evaluate(() => { const y = window.__lc.lights.yards()[0]; return !!y && y.slip > 1; }), 240))) log('NOT DONE: the yard');
  await did('the yard grown');

  // 2. The first lighthouse: its line in the Missions, then her boat, the way there, and E.
  let s = await see();
  const row = s.rows.find((r) => r.id.startsWith('next-light'));
  if (row) { await click(row.at); await wait(2500); await shot('the lighthouse line clicked'); log(`its line clicked: ${told(s = await see())} point ${s.point} way ${s.way}`); }
  else log(`no lighthouse in the Missions: ${told(s)}`);
  for (let k = 0; k < 14 && !(s = await see()).helm; k++) {
    if (s.held) await page.keyboard.press('Escape');
    const at = await page.evaluate(() => { const L = window.__lc, b = L.sea.voyage.boat; return L.view.worldToScreen([b.x, 1.2, b.z]); });
    if (at[0] < 60 || at[0] > 1380 || at[1] < 60 || at[1] > 740) { await page.keyboard.press('h'); await wait(2000); }
    await click([at[0], at[1] - (k % 5) * 8]);
    await wait(2200);
  }
  await shot('at the helm');
  log(`at the helm: ${told(await see())}`);
  const light = await page.evaluate(() => { const l = window.__lc.lights.nextLighthouse(); return l && { x: l.x + 0.5, z: l.z + 0.5 }; });
  const there = await sail(light, 4.5, 260);
  await wait(1500);
  await shot('off the lighthouse');
  log(`off the lighthouse (${there}): ${told(await see())}`);
  await did('sailed to the first lighthouse');
  await page.keyboard.press('e');
  for (const k of [1, 2, 3, 4]) { await wait(2000); await shot(`lit ${k}`); }
  log(`lit ${JSON.stringify(await page.evaluate(() => window.__lc.lights.lightsLit()))}: ${told(await see())}`);
  await did('the first lighthouse lit');

  // 3. Ashore again, and the first harbour building: the Market post, as soon as its gold is in.
  await page.keyboard.press('Escape');
  await wait(4000);
  await shot('ashore');
  log(`ashore: ${told(await see())}`);
  await page.keyboard.press('h');
  await wait(2500);
  await page.locator('[role="tab"][data-drawer="buildings"]').first().click();
  await wait(800);
  await shot('the buildings');
  log(`the buildings: ${(await see()).bar.join(',')}`);
  let up = false;
  for (const end = now() + 330; now() < end && !up; ) {
    s = await see();
    const gold = Number(s.gold.replace(/\+.*/, '').replace(/[^\d.]/g, ''));
    if (gold >= 200 && s.bar.includes('marketpost')) {
      if (s.held !== 'marketpost') await page.locator('.lc-tray .lc-item[data-item="marketpost"]').first().click();
      for (const [x, y] of [[760, 420], [640, 380], [860, 470], [900, 380], [560, 520], [700, 520], [980, 430]]) {
        await page.mouse.move(x, y, { steps: 5 });
        await wait(700);
        if (x === 760) await shot('the post in hand');
        await page.mouse.click(x, y);
        await wait(1500);
        up = await page.evaluate(() => window.__lc.lights.realm.count('marketpost') > 0);
        if (up) break;
        log(`refused at ${x},${y}: ${(await see()).said.join(' / ')}`);
      }
    } else { if (s.note && Math.round(now()) % 30 === 0) log(told(s)); await wait(1000); }
  }
  await wait(4500);
  log(`the post stands ${up}: ${told(await see())}`);
  await did('the Market post');
  await wait(6000);
  // Its card, by a click on it: what it does for her.
  const post = await page.evaluate(() => { const L = window.__lc, p = L.lights.realm.standing('marketpost')[0]; return p ? L.view.worldToScreen([p.x, 1.8, p.z]) : null; });
  log(`the post on the screen: ${post}`);
  if (post) { await page.keyboard.press('Escape'); await click(post); await wait(1200); await shot('its card'); }
  await shot('after');
  log(`after: ${told(await see())}`);
} catch (e) {
  console.log('stopped:', String(e.stack ?? e).slice(0, 700));
} finally {
  await shot('end').catch(() => {});
  console.log(steps.map(([w, s]) => `${w}: ${s.toFixed(0)} s`).join('\n'));
  console.log(errors.length ? `PAGE ERRORS\n${errors.join('\n')}` : 'no page errors');
  await browser.close();
  server.kill();
  setTimeout(() => process.exit(0), 200);
}
