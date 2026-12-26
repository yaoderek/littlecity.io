#!/usr/bin/env node
/* global setTimeout, requestAnimationFrame */
// (Slice 07) The opening's film held at moments and pictured, one after another, with a contact sheet. Through tools/turn.sh gpu only.
//
//   tools/turn.sh gpu node tools/film-sheet.mjs --label x [--at 0:38:1 | --at 6.2,16,24] [--url '?empire=new&seed=7'] [--width 1440 --height 900]
//        [--cols 6] [--thumb 480] [--reduced] [--js '<run in the page first>'] [--dist dir]
//
// Pictures: .context/film/<label>/t<seconds>.png, and sheet.png of them all. Each moment is come to in even steps from the one before
// (its effects are functions of the clock, so a held moment is the moment played).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const label = String(flags.label ?? 'film');
const OUT = path.join(ROOT, '.context/film', label);
const ats = String(flags.at ?? '0:38:1');
const times = ats.includes(':') ? (() => { const [a, b, s] = ats.split(':').map(Number); const n = []; for (let t = a; t <= b + 1e-6; t += s) n.push(+t.toFixed(3)); return n; })() : ats.split(',').map(Number);
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/${flags.url ?? '?empire=new&seed=7'}&openingAt=${times[0]}`, { width, height, ...(flags.reduced ? { reducedMotion: 'reduce' } : {}) });
  await page.waitForFunction(() => window.__lcOpening?.seek && document.querySelector('.lc-loading')?.dataset.state !== 'loading' && (window.__lcOpening.up?.() ?? window.__lcOpening.boat()), null, { timeout: 170000 });
  // (On a machine too busy to build it in its fifteen seconds the film lets go, and only its beach would be in the pictures.)
  if (times[0] < 30 && !(await page.evaluate(() => window.__lcOpening.scale))) { console.log('THE FILM GAVE UP (the machine is too busy): no pictures'); await browser.close(); process.exit(1); }
  if (flags.js) await page.evaluate(String(flags.js));
  await new Promise((r) => setTimeout(r, 1500));
  for (const t of times) {
    await page.evaluate((s) => new Promise((r) => { window.__lcOpening.seek(s); let n = 0; const f = () => (++n > 6 ? r() : requestAnimationFrame(f)); f(); }), t);
    await page.screenshot({ path: path.join(OUT, `t${t.toFixed(2).padStart(5, '0')}.png`) });
  }
  if (errors.length) console.log('page errors:\n' + [...new Set(errors)].slice(0, 6).join('\n').slice(0, 4000));
} finally {
  await browser.close();
  await server.close();
}
const cols = Number(flags.cols ?? 6);
if (times.length > 1) execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(OUT, 't*.png'), '-vf', `scale=${flags.thumb ?? 480}:-1,tile=${cols}x${Math.ceil(times.length / cols)}:padding=4`, '-frames:v', '1', path.join(OUT, 'sheet.png')]);
console.log(OUT);
process.exit(0);
