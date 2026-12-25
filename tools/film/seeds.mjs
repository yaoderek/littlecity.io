#!/usr/bin/env node
/* global requestAnimationFrame */
// One moment of the opening film on many Empires, one picture each and a sheet (Slice 07): is the title clear, is the tower seen?
//   tools/turn.sh gpu node tools/film/seeds.mjs [--seeds 1,2,3,4,5,6] [--at 32.3] [--label seeds] [--width 1440 --height 900] [--cols 3]
// Prints what the morning's painter chose for each (`__lcOpening.placed`).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/film', String(flags.label ?? 'seeds')), at = Number(flags.at ?? 32.3), seeds = String(flags.seeds ?? '1,2,3,4,5,6').split(',');
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900), cols = Number(flags.cols ?? 3);
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(s\d+|sheet)\.png$/.test(f)) fs.rmSync(path.join(OUT, f));
const server = await startServer(), browser = await launchBrowser();
try {
  for (const [i, seed] of seeds.entries()) {
    const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=${seed}&openingAt=${at}`, { width, height });
    // (The film's own canvas is not waited for: this is the game's beach and what is painted over it.)
    await page.waitForFunction(() => window.__lcOpening?.seek && window.__lcOpening.placed, null, { timeout: 90000 }).catch(() => console.log(seed, 'not up', errors[0]?.slice(0, 200)));
    await page.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n > 40 ? r() : requestAnimationFrame(f)); f(); }));
    await page.screenshot({ path: path.join(OUT, `s${String(i).padStart(2, '0')}.png`) });
    console.log(seed, JSON.stringify(await page.evaluate(() => window.__lcOpening?.placed ?? null)));
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(OUT, 's*.png'), '-vf', `scale=${flags.thumb ?? 800}:-1,tile=${cols}x${Math.ceil(seeds.length / cols)}:padding=4`, '-frames:v', '1', path.join(OUT, 'sheet.png')]);
process.exit(0);
