#!/usr/bin/env node
/* global requestAnimationFrame */
// The opening film as a video with its sound, for listening to it outside the game (Look 06). The game's own film is stepped, a picture
// at a time (`__lcOpening.seek`), so it is even however slow the machine; the sound is tools/music/opening.py's own mix.
//
//   tools/turn.sh gpu node tools/film/movie.mjs --from 0 --to 9 [--fps 20] [--width 1280 --height 720]     pictures, a part at a time
//   node tools/film/movie.mjs --join --sound <wav> --out <mp4> [--fps 20]                                   all of them, joined
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const fps = Number(flags.fps ?? 20), OUT = path.join(ROOT, '.context/orchestra.noindex/movie');
fs.mkdirSync(OUT, { recursive: true });
if (flags.join) {
  // (What rings after the film rings over its last picture.)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-threads', '2', '-framerate', String(fps), '-i', path.join(OUT, 'f%05d.jpg'), '-i', String(flags.sound), '-vf', 'tpad=stop_mode=clone:stop_duration=4,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'fast', '-c:a', 'aac', '-b:a', '224k', '-shortest', '-movflags', '+faststart', String(flags.out)]);
  process.exit(0);
}
const from = Math.round(Number(flags.from ?? 0) * fps), to = Math.round(Number(flags.to ?? 9) * fps);
const server = flags.base ? { url: String(flags.base), close: async () => {} } : await startServer(), browser = await launchBrowser(['--mute-audio']);
try {
  const { page } = await openPage(browser, `${server.url}/?empire=new&seed=7&openingAt=${from / fps}`, { width: Number(flags.width ?? 1280), height: Number(flags.height ?? 720) });
  await page.waitForFunction(() => window.__lcOpening?.up() && !document.querySelector('.lc-loading'), null, { timeout: 240000, polling: 500 });
  const t0 = Date.now();
  for (let k = from; k < to; k++) {
    await page.evaluate((s) => new Promise((ok) => { window.__lcOpening.seek(s); let n = 0; const f = () => (++n > 2 ? ok() : requestAnimationFrame(f)); f(); }), k / fps);
    await page.screenshot({ path: path.join(OUT, `f${String(k).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  console.log(`${to - from} pictures, ${((Date.now() - t0) / (to - from)).toFixed(0)} ms each`);
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
