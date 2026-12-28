#!/usr/bin/env node
/* global PointerEvent, performance, requestAnimationFrame, setTimeout */
// How long a tap takes from the opening film to the game, on the built game: from the night, the storm, the morning, and with a second tap.
//   tools/turn.sh gpu node tools/film/skip.mjs --dist <dir> [--width 1280 --height 720] [--only storm]
// Prints seconds from the press to the hand-over and the longest frame between; pictures as it goes in .context/film/skip.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { parseArgs, ROOT } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/film/skip');
fs.mkdirSync(OUT, { recursive: true });
const site = await preview({ root: ROOT, logLevel: 'error', build: { outDir: path.resolve(ROOT, String(flags.dist)) }, preview: { port: 0, host: '127.0.0.1' } });
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const RUNS = [['night', 5], ['storm', 20], ['crest', 24.6], ['breaks', 26.5], ['landing', 28], ['morning', 32.5], ['second', 20, 0.3], ['secondmorning', 32.5, 0.3], ['calm', 5]].filter(([n]) => !flags.only || String(flags.only).split(',').includes(n));
const run = async ([name, at, again], shoot) => {
  const page = await (await browser.newContext({ viewport: { width: Number(flags.width ?? 1280), height: Number(flags.height ?? 720) }, reducedMotion: name === 'calm' ? 'reduce' : 'no-preference' })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // (Pressed inside the page, on the frame its moment comes, so that nothing of the driver is in the times.)
  await page.addInitScript(([at, again]) => {
    const log = (window.__skip = { pressed: 0, first: 0, over: 0, worst: 0 }), press = () => {
      for (const k of ['pointerdown', 'pointerup']) document.body.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, clientX: 300, clientY: 300 }));
      log.pressed = performance.now();
      log.first ||= log.pressed;
    };
    let last = 0;
    const f = () => {
      const o = window.__lcOpening, now = performance.now();
      if (log.first && !log.over) log.worst = Math.max(log.worst, now - last);
      if (o?.t >= at && !log.pressed) press();
      else if (again && log.first === log.pressed && log.first && now - log.first > again * 1000) press();
      if (o?.over) log.over ||= now;
      last = now;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, [at, again]);
  await page.goto(`http://127.0.0.1:${site.httpServer.address().port}/?empire=new&seed=7`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__skip?.pressed, null, { timeout: 80000, polling: 16 });
  if (shoot) for (let i = 0; i < 16; i++) {
    await page.screenshot({ path: path.join(OUT, `${name}-${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 80 });
    await new Promise((r) => setTimeout(r, 90));
  }
  await page.waitForFunction(() => window.__skip.over, null, { timeout: 20000 });
  const s = await page.evaluate(() => window.__skip);
  console.log(name, shoot ? '(pictures)' : '', `${((s.over - s.pressed) / 1000).toFixed(2)} s, longest frame ${s.worst.toFixed(0)} ms`, errors.slice(0, 3).join(' '));
  await page.context().close();
  if (shoot) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(OUT, `${name}-%02d.jpg`), '-vf', 'scale=640:-1,tile=4x4:padding=4', '-frames:v', '1', path.join(OUT, `sheet_${name}.png`)]);
};
try {
  for (const r of RUNS) await run(r, !!flags.shoot);
} finally {
  await browser.close();
  site.httpServer.close();
}
process.exit(0);
