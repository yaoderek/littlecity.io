#!/usr/bin/env node
// A building coming down, frame by frame (Look 06). The page's clock is held and stepped, so every picture is at its
// own exact moment however slow the machine, and before and after are the same moments.
//
//   tools/turn.sh gpu node tools/fall-frames.mjs --label before [--shots round-low,castle] [--q "scenario=…"]
//        [--at 0,0.15,0.3,…] [--base http://127.0.0.1:5428] [--full]   (--full: each frame at 1440×900, not only the sheet)
//
// Each shot is one page: a blast (or lightning, or the mallet's knock) at a cell, and pictures at the moments named.
// Pictures: .context/look-06/<label>/<shot>.png (one sheet, the moments left to right, top to bottom).
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const label = String(flags.label ?? 'now');
const OUT = path.join(ROOT, '.context/look-06', label);
fs.mkdirSync(OUT, { recursive: true });
const C = 0.8; // a storey
const at = (x, floor, z, side = [0, 0]) => [x + 0.5 + side[0] * 0.5, (1 + floor + 0.5) * C, z + 0.5 + side[1] * 0.5];
const WEST = [-1, 0], SOUTH = [0, 1];

/** Where each blast goes off, its power (a bomb is 1, a cannonball 1.5) and the camera on it. */
const SHOTS = {
  'round-short': { blast: at(5, 0, 25, SOUTH), power: 1, target: [5.5, 1.6, 25.5], zoom: 7 },
  'round-low': { blast: at(10, 0, 25, SOUTH), power: 1, target: [10.5, 2, 25.5], zoom: 5 },
  'round-high': { blast: at(10, 3, 25, SOUTH), power: 1, target: [10.5, 2, 25.5], zoom: 5 },
  'tall-low': { blast: at(15, 1, 25, WEST), power: 1.5, target: [15.5, 4, 25.5], zoom: 2.9 },
  'tall-high': { blast: at(15, 8, 25, WEST), power: 1.5, target: [15.5, 4, 25.5], zoom: 2.9 },
  'tall-mid': { blast: at(15, 5, 25, SOUTH), power: 1, target: [15.5, 4, 25.5], zoom: 2.9 },
  'square-low': { blast: at(20, 0, 27, SOUTH), power: 1, target: [20.5, 2.4, 27.5], zoom: 4.6 },
  'square-high': { blast: at(20, 4, 27, WEST), power: 1, target: [20.5, 2.4, 27.5], zoom: 4.6 },
  steeple: { blast: at(27, 1, 25, SOUTH), power: 1, target: [27, 2.4, 25.5], zoom: 4.6 },
  'light-low': { blast: at(32, 1, 25, SOUTH), power: 1.5, target: [32.5, 2.6, 25.5], zoom: 4 },
  'light-high': { blast: at(32, 5, 25, SOUTH), power: 1, target: [32.5, 2.6, 25.5], zoom: 4 },
  mill: { blast: at(37, 0, 25, SOUTH), power: 1, target: [37.5, 2, 25.5], zoom: 5 },
  castle: { blast: at(5, 2, 15, SOUTH), power: 1.5, target: [7.5, 2.6, 13.5], zoom: 3.4 },
  keep: { blast: at(7, 3, 14, SOUTH), power: 1.5, target: [7.5, 2.6, 13.5], zoom: 3.8 },
  cottage: { blast: at(15, 0, 12, SOUTH), power: 1, target: [15.5, 1.4, 12.5], zoom: 7 },
  house: { blast: at(20, 1, 13, SOUTH), power: 1, target: [21, 2, 13], zoom: 4.6 },
  block: { blast: at(27, 3, 13, SOUTH), power: 1.5, target: [27.5, 5, 12.5], zoom: 2.4 },
  pillar: { blast: at(33, 0, 13, SOUTH), power: 1, target: [33.5, 2, 13.5], zoom: 5 },
  sea: { blast: at(45, 1, 20, SOUTH).map((v, i) => v - (i === 1 ? C : i === 2 ? 0.05 : 0)), power: 1.5, target: [45.5, 2, 20.5], zoom: 4 },
};
const moments = String(flags.at ?? '0,0.2,0.4,0.6,0.8,1,1.2,1.4,1.6,1.8,2.2,3.5').split(',').map(Number);
const want = flags.shots ? String(flags.shots).split(',') : Object.keys(SHOTS);
const q = String(flags.q ?? 'scenario=empire.tower-falls&mischief');

const server = flags.base ? null : await startServer();
const base = flags.base ? String(flags.base) : server.url;
const browser = await launchBrowser();
try {
  const [w, h] = flags.full ? [1440, 900] : [720, 900];
  const { page, errors } = await openPage(browser, 'about:blank', { width: w, height: h });
  await page.clock.install();
  await page.goto(`${base}/?${q}`);
  await page.waitForFunction(() => window.__lc?.game?.shape && window.__lc.view, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#ui, .ui, [class*="hud"], [class*="tray"] { visibility: hidden !important }' });
  await page.clock.pauseAt(new Date(Date.now() + 5000));
  await page.evaluate(() => { window.__lc.signals.hold('day'); window.__lc.mischief.rebuild = false; });
  for (const name of want) {
    const s = SHOTS[name];
    if (!s) throw new Error(`no shot ${name}`);
    await page.evaluate((c) => window.__lc.view.setCamera(c), { yaw: s.yaw ?? 25, pitch: s.pitch ?? 24, zoom: s.zoom * (flags.zoom ? Number(flags.zoom) : 1), target: s.target });
    await page.clock.runFor(600);
    await page.evaluate(({ blast, power }) => window.__lc.mischief.blastNow(blast, power), s);
    const pics = [];
    let t = 0;
    for (const m of moments) {
      if (m > t) await page.clock.runFor(Math.round((m - t) * 1000));
      t = Math.max(t, m);
      const file = path.join(OUT, `${name}-${m.toFixed(2)}.png`);
      const buf = await page.screenshot(flags.full ? { path: file } : {});
      pics.push(buf.toString('base64'));
    }
    if (!flags.full) {
      // One sheet, made in a second page.
      const sheet = await page.context().newPage();
      const cols = Math.min(6, moments.length);
      await sheet.setViewportSize({ width: cols * 300, height: Math.ceil(moments.length / cols) * 375 });
      await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},300px);font:14px sans-serif">${pics.map((p, i) => `<div style="position:relative"><img width=300 height=375 src="data:image/png;base64,${p}"><b style="position:absolute;left:6px;top:4px">${moments[i]}</b></div>`).join('')}`);
      await sheet.waitForFunction(() => [...document.images].every((i) => i.complete));
      await sheet.screenshot({ path: path.join(OUT, `${name}.png`) });
      await sheet.close();
    }
  }
  if (errors.length) console.log(`page errors: ${errors.slice(0, 3).join(' | ')}`);
  console.log(OUT);
} finally {
  await browser.close();
  await server?.close();
}
