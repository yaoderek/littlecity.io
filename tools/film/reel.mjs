#!/usr/bin/env node
/* global requestAnimationFrame, setTimeout */
// The opening film out of the game itself, a picture at a time, `--parts` pages of one browser at once: a film file, a sheet, and the
// change from each picture to the next (for graph.mjs --diff). Through tools/turn.sh gpu only.
//   tools/turn.sh gpu node tools/film/reel.mjs --label x [--from 0 --to 36] [--fps 12] [--width 960 --height 540] [--cols 8] [--every 4] [--parts 3]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2)), n = (k, d) => Number(flags[k] ?? d);
const fps = n('fps', 12), from = Math.round(n('from', 0) * fps), to = Math.round(n('to', 36) * fps), width = n('width', 960), height = n('height', 540), parts = n('parts', 3), OUT = path.join(ROOT, '.context/film', String(flags.label ?? 'reel'));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer(), browser = await launchBrowser(['--mute-audio']), errs = new Set();
try {
  const each = Math.ceil((to - from) / parts);
  await Promise.all(Array.from({ length: parts }, async (_, p) => {
    const a = from + p * each, b = Math.min(to, a + each), { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&openingAt=${a / fps}`, { width, height });
    await page.waitForFunction(() => window.__lcOpening?.up() && !document.querySelector('.lc-loading'), null, { timeout: 90000, polling: 200 });
    // (The mist goes off the beach in the game's own time, not the film's.)
    if (b / fps > 22) { await page.evaluate((s) => window.__lcOpening.seek(s), 29); await new Promise((r) => setTimeout(r, 5000)); }
    for (let k = a; k < b; k++) {
      await page.evaluate((s) => new Promise((ok) => { window.__lcOpening.seek(s); let i = 0; const f = () => (++i > 3 ? ok() : requestAnimationFrame(f)); f(); }), k / fps);
      await page.screenshot({ path: path.join(OUT, `f${String(k - from).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
    errors.forEach((e) => errs.add(e.slice(0, 400)));
    await page.close();
  }));
} finally {
  await browser.close();
  await server.close();
}
if (errs.size) console.log([...errs].slice(0, 5).join('\n'));
const every = n('every', 4), cols = n('cols', 8), count = Math.ceil((to - from) / every), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]), src = path.join(OUT, 'f%05d.jpg');
ff('-framerate', String(fps), '-i', src, '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-movflags', '+faststart', `${OUT}.mp4`);
ff('-i', src, '-vf', `select=not(mod(n\\,${every})),scale=${n('thumb', 300)}:-1,tile=${cols}x${Math.ceil(count / cols)}`, '-frames:v', '1', '-q:v', '3', `${OUT}.jpg`);
console.log(OUT, to - from, 'pictures');
process.exit(0);
