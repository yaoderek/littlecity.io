#!/usr/bin/env node
/* global process, console, window, document, setTimeout, getComputedStyle, DOMPoint */
// (Home 30) The start of a new game played by the bar and the mouse, as a player does who does what the note says: a
// picture and a line at every new note. It reads only what is drawn (the note, the ring, the hand, the pale squares, the
// Missions) and does only what a hand can: move, click, a key held. Nothing is given, no clock is hurried.
//
//   tools/turn.sh gpu node src/life/lights/home/testing/play-start.mjs --dist .context/tmp/dist --out .context/home-30b/start [--seed 7] [--minutes 12]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? 5420), out = path.resolve(ROOT, String(flags.out ?? '.context/home-30b/start'));
fs.mkdirSync(out, { recursive: true });
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(ROOT, String(flags.dist ?? '.context/tmp/dist')), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes(String(port)) && r()));
const browser = await launchBrowser();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 500)));
const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4);
let n = 0;
const shot = async (name) => page.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name.replace(/[^\w]+/g, '-').slice(0, 46)}.png`) });

/** What is drawn on the screen now. */
const see = () => page.evaluate(() => {
  const shown = (e) => { if (!e || e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const q = (s) => [...document.querySelectorAll(s)].filter(shown);
  const text = (s) => q(s).map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  const hand = q('.lc-tutor-hand')[0], ring = q('.lc-tutor-ring')[0], point = q('.lc-tutor-point')[0];
  const next = q('[data-ui="tutor-next"]')[0], build = q('[data-ui^="build-"]').filter((e) => e.getAttribute('aria-disabled') !== 'true')[0];
  return {
    note: text('.lc-tutor-text')[0] ?? null,
    missions: q('[data-ui="missions"] [data-todo]').map((e) => e.textContent.trim().replace(/\s+/g, ' ')),
    gold: text('[data-ui="gold-open"]')[0] ?? '', blocks: text('.lc-blocks-n')[0] ?? '',
    held: q('.lc-tray .lc-item[aria-pressed="true"]').map((e) => e.dataset.item)[0] ?? null,
    bar: q('.lc-tray .lc-item').map((e) => e.dataset.item), tabs: q('.lc-tray [role="tab"]').map((e) => e.dataset.drawer),
    squares: q('.lc-tutor-ghost').flatMap((g) => [...g.querySelectorAll('polygon')]).filter((p) => getComputedStyle(p).display !== 'none' && p.points.numberOfItems > 2).map((p) => {
      const m = p.getScreenCTM(), pts = [...p.points].map((a) => new DOMPoint(a.x, a.y).matrixTransform(m));
      return { kind: p.dataset.square, at: [pts.reduce((a, b) => a + b.x, 0) / pts.length, pts.reduce((a, b) => a + b.y, 0) / pts.length] };
    }),
    ring: ring ? mid(ring) : null, hand: hand ? [hand.getBoundingClientRect().left, hand.getBoundingClientRect().top, hand.getBoundingClientRect().width] : null, point: point ? mid(point) : null,
    next: next ? mid(next) : null, build: build ? { ui: build.dataset.ui, at: mid(build) } : null,
    way: q('[data-ui="phone-away"]').map(mid)[0] ?? null,
    hammer: q('[data-ui="sea-repair"]').map(mid)[0] ?? null, tags: text('.lc-sea-bubble'), cards: text('.lc-lights-card').map((x) => x.slice(0, 90)),
    recipes: text('.lc-card').some((x) => x.startsWith('To try next')),
    said: text('.lc-toast, .lc-refuse, .lc-works-tag'), helm: q('[data-ui="helm-chart"]').length > 0,
  };
});
const click = async (p) => { await page.mouse.move(p[0], p[1], { steps: 6 }); await page.waitForTimeout(120); await page.mouse.click(p[0], p[1]); };

/** The first ship built: found by pointing about the yard as a player looks for her, her card read, her helm taken, sailed. */
const sailHer = async (c) => {
  for (let k = 0; k < 12; k++) {
    await page.waitForTimeout(3500);
    if (k === 2) await shot('on the slip');
    for (let r = 0; r <= 200; r += 25) for (let a = 0; a < (r ? 12 : 1); a++) {
      const p = [c[0] + Math.cos((a * Math.PI) / 6) * r, c[1] + 30 + Math.sin((a * Math.PI) / 6) * r * 0.7];
      await page.mouse.move(p[0], p[1]);
      await page.waitForTimeout(45);
      const card = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length < 12 && /take the helm/i.test(e.textContent) && e.getBoundingClientRect().width > 1 && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.5).map((e) => e.textContent.trim().replace(/\s+/g, ' ')).find((x) => /Hull/.test(x)) ?? null);
      if (!card || /Your first boat/.test(card)) continue;
      console.log(`${at()} s  her: ${card.slice(0, 120)}`);
      await shot('the first ship under the pointer');
      await page.mouse.click(p[0], p[1]);
      await page.waitForTimeout(3000);
      await shot('her helm');
      if (!(await see()).helm) { console.log('no helm'); continue; }
      await page.keyboard.down('w');
      await page.waitForTimeout(7000);
      await shot('her first sailing');
      await page.keyboard.up('w');
      console.log(`${at()} s  the first ship sails`);
      return;
    }
  }
  console.log(`${at()} s  she was not found`);
};

let yardAt = null, last = '', stuck = 0, sailedAt = 0, lastLine = '';
const end = Date.now() + Number(flags.minutes ?? 12) * 60000;
try {
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=${flags.seed ?? 7}`);
  await page.waitForFunction(() => window.__lc?.view && !document.querySelector('.lc-loading'), null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  await shot('storm');
  await page.mouse.click(720, 420);
  while (Date.now() < end && !sailedAt) {
    await page.waitForTimeout(700);
    const s = await see();
    const line = `${s.note} | held ${s.held}`;
    const plain = s.note?.replace(/\d+/g, 'n') ?? null;
    if (plain !== last) {
      last = plain;
      stuck = 0;
      await page.waitForTimeout(500);
      await shot(s.note ?? 'no note');
      console.log(`${at()} s  NOTE ${s.note}\n        gold ${s.gold}  blocks ${s.blocks}  bar ${s.bar.join(',')}  tabs ${s.tabs.join(',')}\n        missions ${s.missions.join(' / ')}${s.tags.length ? `\n        tags ${s.tags.join(' / ')}` : ''}`);
      continue;
    }
    if (s.helm) {
      await shot('at the helm');
      await page.keyboard.down('w');
      await page.waitForTimeout(9000);
      await shot('sailing');
      await page.waitForTimeout(6000);
      await page.keyboard.up('w');
      const first = !s.missions.length;
      console.log(`${at()} s  sailed; missions ${s.missions.join(' / ')} ${first}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(3000);
      await shot('ashore again');
      const b = await see();
      if (b.missions.join().includes('leet') || flags.once) sailedAt = 1;
      continue;
    }
    if (line === lastLine) stuck++;
    else stuck = 0;
    lastLine = line;
    if (stuck === 25) { console.log(`${at()} s  waiting: ${line} gold ${s.gold} cards ${s.cards.join(' / ')} said ${s.said.join(' / ')} ring ${s.ring} hand ${s.hand} squares ${s.squares.length} point ${s.point}`); await shot('waiting'); }
    if (/shipyard and build/.test(s.note ?? '') && s.point) yardAt = s.point;
    if (s.build) { await shot('yard card'); console.log(`${at()} s  the shipyard's card: ${s.cards.join(' / ')}; click ${s.build.ui}`); await click(s.build.at); await page.waitForTimeout(1500); await shot('building'); await page.keyboard.press('Escape'); await sailHer(yardAt ?? [720, 420]); break; }
    if (s.cards.some((c) => /To try next/.test(c)) || s.recipes) { await shot('almanac'); await page.keyboard.press('Escape'); continue; }
    if (s.way && !s.squares.length) { await shot('the way back'); await click(s.way); await page.waitForTimeout(1800); await shot('there'); continue; }
    // The piece ringed first; then the pale squares; then where the hand points.
    if (s.ring) { await click(s.ring); continue; }
    if (s.squares.length && s.held && /pale square|by the fire|another house/.test(s.note ?? '')) { await click(s.squares[Math.min(stuck % 4, s.squares.length - 1)].at); continue; }
    if (/anywhere/.test(s.note ?? '') && s.held === 'stall') { await click([860 + stuck * 25, 330 + stuck * 15]); continue; }
    if (s.hammer && /Mend your boat/.test(s.note ?? '') && !/to go/.test(s.note)) { await click(s.hammer); continue; }
    // A thing of the town's pointed at (a tree, the yard, her boat): the arrow stands over it, or the hand beside it.
    if (/tree|shipyard and build|helm|Set sail/i.test(s.note ?? '') && (s.point || s.hand)) {
      const p = s.point ?? [s.hand[0] + s.hand[2] * 0.3, s.hand[1]];
      await click([p[0] + [0, -8, 8, 0][stuck % 4], p[1] + 14 + (stuck % 9) * 9]);
      continue;
    }
    if (s.next && stuck > 3) { await click(s.next); continue; }
    if (s.hand && !/to go/.test(s.note ?? '')) { if (s.held) await page.keyboard.press('Escape'); await click([s.hand[0] + s.hand[2] * 0.3, s.hand[1] - 2 + (stuck % 3) * 4]); }
  }
  console.log(`${at()} s  end`, JSON.stringify(await see()).slice(0, 1500));
} catch (e) {
  console.log('stopped:', String(e.stack ?? e).slice(0, 600));
} finally {
  await shot('end').catch(() => {});
  console.log(errors.length ? `PAGE ERRORS\n${errors.join('\n')}` : 'no page errors');
  await browser.close();
  server.kill();
  setTimeout(() => process.exit(0), 200);
}
