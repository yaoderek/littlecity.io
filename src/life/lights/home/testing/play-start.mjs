#!/usr/bin/env node
/* global process, console, window, document, setTimeout */
// (Home 30) The start of a new game played by the bar and the mouse, as a player does who does what the note says: a
// picture and a line at every new note. It reads only what is drawn (the note, the ring, the hand, the pale squares, the
// Missions) and does only what a hand can: move, click, a key held. Nothing is given, no clock is hurried.
//
//   tools/turn.sh gpu node src/life/lights/home/testing/play-start.mjs --dist .context/tmp/dist --out .context/home-30b/start [--seed 7] [--minutes 12]
//
// (Home 32) `--first`: the storm watched to its end, and the clock stopped at the first moment she is under way at a helm, with
// the seconds each note took. `--slow`: a slow player, every note she acts on taking twice as long (the same time again
// spent idle before the next; a wait for gold is the town's, not hers, and is not doubled).
//
// (Home 36) With `--first` she does only what a note tells her: when the notes fall silent after the orchard, the time and the
// lines said till then (each with its words) are written down; then she clicks the first line of the Missions at once.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { seen } from './play-kit.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? 5420), out = path.resolve(ROOT, String(flags.out ?? '.context/home-30b/start'));
fs.mkdirSync(out, { recursive: true });
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(ROOT, String(flags.dist ?? '.context/tmp/dist')), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes(String(port)) && r()));
const browser = await launchBrowser();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }), page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 500)));
const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4);
let n = 0;
const shot = async (name) => page.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${name.replace(/[^\w]+/g, '-').slice(0, 46)}.png`) });

const see = () => page.evaluate(seen);
const click = async (p) => { await page.mouse.move(p[0], p[1], { steps: 6 }); await page.waitForTimeout(120); await page.mouse.click(p[0], p[1]); };

const said = new Set();
let silentAt = 0;
let last = '', stuck = 0, sailedAt = 0, lastLine = '', ordered = false;
const steps = [];
let step = { note: 'the storm', from: Date.now() };
/** The note she was on is over: its seconds written down, and with `--slow` as long again spent before the next. */
const stepOver = async (note) => {
  const took = Date.now() - step.from;
  if (flags.slow && note !== null && !/to go/.test(step.note) && step.note !== 'the storm') await page.waitForTimeout(took);
  steps.push([step.note, Math.round((Date.now() - step.from) / 1000)]);
  step = { note: note ?? '', from: Date.now() };
};
const end = Date.now() + Number(flags.minutes ?? 12) * 60000;
try {
  await page.goto(`http://127.0.0.1:${port}/?empire=1&seed=${flags.seed ?? 7}`);
  await page.waitForFunction(() => window.__lc?.view && !document.querySelector('.lc-loading'), null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  await shot('storm');
  if (!flags.first) await page.mouse.click(720, 420);
  while (Date.now() < end && !sailedAt) {
    await page.waitForTimeout(700);
    const s = await see();
    const line = `${s.note} | held ${s.held}`;
    // (Sea 46) A few words over the hand itself, no note: the hand's fingertip clicked (her boat, afloat).
    if (s.over && s.hand && !s.note && !s.helm) { if (flags.first && step.note !== s.over) { await stepOver(s.over); await shot(s.over); console.log(`${at()} s  HAND ${s.over}`); } await click([s.hand[0] + s.hand[2] * 0.475, s.hand[1] + s.hand[2] * 0.95]); continue; }
    const plain = s.note?.replace(/\d+/g, 'n') ?? null;
    if (s.note && !silentAt) said.add(s.note);
    if (plain !== last) {
      last = plain;
      if (flags.first) await stepOver(s.note ?? 'no note');
      stuck = 0;
      await page.waitForTimeout(500);
      await shot(s.note ?? 'no note');
      console.log(`${at()} s  NOTE ${s.note}\n        gold ${s.gold}  blocks ${s.blocks}  bar ${s.bar.join(',')}  tabs ${s.tabs.join(',')}\n        missions ${s.missions.join(' / ')}${s.tags.length ? `\n        tags ${s.tags.join(' / ')}` : ''}`);
      continue;
    }
    // Silence: no note for five seconds after the orchard's. Then a line of the Missions clicked, as she may; nothing else.
    if (flags.first && !s.note && !s.helm && [...said].some((x) => /four trees/.test(x)) && Date.now() - step.from > (silentAt ? 1500 : 5000)) {
      if (!silentAt) {
        silentAt = (step.from - t0) / 1000;
        console.log(`SILENT from ${silentAt.toFixed(0)} s, seed ${flags.seed ?? 7}; ${said.size} lines said:`);
        for (const x of said) console.log(`      ${String(x.split(/\s+/).length).padStart(2)} words  ${x}`);
        await shot('silence');
        if (flags.quiet) {
          // Left alone: a minute and a half with nothing clicked, and whatever speaks written down.
          for (let i = 0; i < 90; i++) { await page.waitForTimeout(1000); const q = await see(); if (q.note || q.cards.length || q.said.length || q.hint) console.log(`${at()} s  SPOKE ${q.note} / ${q.cards.join(' / ')} / ${q.said.join(' / ')} / ${q.hint}`); }
          await shot('left alone');
        }
      }
      const row = (await see()).rows.find((x) => x.id === 'mend' || x.id === 'set-sail');
      if (row) { console.log(`${at()} s  clicks the mission ${row.id}`); await click(row.at); await page.waitForTimeout(800); continue; }
    }
    // The first ship of her yard at her helm: she sails, and the start is played.
    if (s.helm && ordered) {
      await shot('her helm');
      await page.keyboard.down('w');
      await page.waitForTimeout(7000);
      await shot('her first sailing');
      await page.keyboard.up('w');
      console.log(`${at()} s  the first ship sails`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(4000);
      await shot('ashore after her');
      const b = await see();
      console.log(`${at()} s  ashore: ${b.note} / ${b.missions.join(' / ')} / gold ${b.gold} blocks ${b.blocks}`);
      // (`empire=1`: a kept Empire, as a player's is; its save is written a moment after.)
      if (flags.save) await page.waitForTimeout(6000);
      if (flags.save) await ctx.storageState({ path: path.resolve(ROOT, String(flags.save)), indexedDB: true });
      break;
    }
    if (s.helm && flags.first) {
      await page.keyboard.down('w');
      await page.waitForFunction(() => (window.__lc.sea.voyage.boat.speed ?? 0) > 0.3, null, { timeout: 15000 }).catch(() => console.log('no speed read'));
      await stepOver(null);
      const secs = (Date.now() - t0) / 1000;
      console.log(`FIRST UNDER SAIL at ${secs.toFixed(0)} s (${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}), seed ${flags.seed ?? 7}${flags.slow ? ', slow' : ''}`);
      for (const [note, took] of steps) console.log(`${String(took).padStart(5)} s  ${note}`);
      await page.waitForTimeout(5000);
      await shot('under sail');
      await page.keyboard.up('w');
      break;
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
    if (flags.first && Date.now() - step.from > 12000 * (step.told + 1 || 1) && !/to go/.test(s.note ?? '')) {
      step.told = (step.told ?? 0) + 1;
      console.log(`${at()} s  still: ${line} squares ${JSON.stringify(s.squares.map((q) => q.at.map(Math.round)))} ring ${s.ring} hand ${s.hand} point ${s.point} blocks ${s.blocks} said ${s.said.join(' / ')} cards ${s.cards.join(' / ').slice(0, 120)}`);
      await shot(`still ${step.told}`);
    }
    if (line === lastLine) stuck++;
    else stuck = 0;
    lastLine = line;
    if (stuck === 25) { console.log(`${at()} s  waiting: ${line} gold ${s.gold} cards ${s.cards.join(' / ')} said ${s.said.join(' / ')} ring ${s.ring} hand ${s.hand} squares ${s.squares.length} point ${s.point}`); await shot('waiting'); }
    if (s.build && !ordered) { await shot('yard card'); console.log(`${at()} s  the shipyard's card: ${s.cards.join(' / ')}; click ${s.build.ui}`); await click(s.build.at); await page.waitForTimeout(1500); await shot('building'); await page.keyboard.press('Escape'); ordered = true; continue; }
    if (s.cards.some((c) => /To try next/.test(c)) || s.recipes) { await shot('almanac'); await page.keyboard.press('Escape'); continue; }
    if (s.way && !s.squares.length) { await shot('the way back'); await click(s.way); await page.waitForTimeout(1800); await shot('there'); continue; }
    // The piece ringed first; then the pale squares; then where the hand points.
    if (s.ring) { await click(s.ring); continue; }
    if (s.squares.length && s.held && /these squares|by the fire|another house|lit land/.test(s.note ?? '')) { await click(s.squares[Math.min(stuck % 4, s.squares.length - 1)].at); continue; }
    if (/anywhere/.test(s.note ?? '') && s.held === 'stall') { await click([860 + stuck * 25, 330 + stuck * 15]); continue; }
    if (s.hammer && /Mend your boat/.test(s.note ?? '') && !/to go/.test(s.note)) { await click(s.hammer); continue; }
    // A thing of the town's pointed at (a tree, the yard, her boat): the arrow stands over it, or the hand beside it.
    if (/Click a tree|shipyard and build|Build a ship|helm|Set sail/i.test(s.note ?? '') && (s.point || s.hand)) {
      const p = s.point ?? [s.hand[0] + s.hand[2] * 0.3, s.hand[1]];
      // (Her boat's arrow stands over her masthead: her hull is a good way under it.)
      await click(/Set sail/.test(s.note ?? '') ? [p[0], p[1] + [70, 90, 110, 50][stuck % 4]] : [p[0] + [0, -8, 8, 0][stuck % 4], p[1] + 14 + (stuck % 9) * 9]);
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
