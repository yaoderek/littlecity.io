#!/usr/bin/env node
/* global performance */
// The opening film in one take out of the game as it plays, not held: the page's own clock is stepped a frame at a time, so it is as
// even as on a machine that never drops one, and everything on the beach lives as it does in play (the two, the water, the smoke), into
// the first seconds of the game. Through tools/turn.sh gpu only; a real second is about ten of these.
//   tools/turn.sh gpu node tools/film/take.mjs --label final [--fps 60] [--from 0] [--to 39] [--width 1280 --height 720] [--dist dir] [--sound wav]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { preview } from 'vite';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2)), n = (k, d) => Number(flags[k] ?? d), fps = n('fps', 60), OUT = path.join(ROOT, '.context/film', String(flags.label ?? 'take'));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const built = flags.dist ? await preview({ root: ROOT, logLevel: 'error', build: { outDir: path.resolve(ROOT, String(flags.dist)) }, preview: { port: 0, host: '127.0.0.1' } }) : null;
const server = built ? { url: `http://127.0.0.1:${built.httpServer.address().port}`, close: () => new Promise((ok) => built.httpServer.close(ok)) } : await startServer(), browser = await launchBrowser(['--mute-audio']);
let count = 0, first;
try {
  const { page, errors } = await openPage(browser, 'about:blank', { width: n('width', 1280), height: n('height', 720) });
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance);
    let held = false, now = 0, at = 0, step = 16, last = 0, waiting = [];
    // (Within a frame time goes on, from the frame's own beat: the game gives its land so many milliseconds a frame, and with none passing it builds none.)
    performance.now = () => (held ? now + Math.min(step * 0.9, real() - at) : real());
    window.requestAnimationFrame = (f) => {
      const one = { id: ++last, f };
      if (held) waiting.push(one);
      else raf((t) => (one.off ? 0 : held ? waiting.push(one) : f(t)));
      return (all.set(one.id, one), one.id);
    };
    const all = new Map();
    window.cancelAnimationFrame = (id) => {
      const one = all.get(id);
      if (one) one.off = true;
    };
    /** One frame of `ms`; held from the first of them on. */
    window.__frame = (ms) => new Promise((ok) => {
      if (!held) [now, at, held] = [real(), real(), true];
      [step, at] = [ms, real()];
      now += ms;
      const mine = waiting;
      waiting = [];
      for (const o of mine) {
        all.delete(o.id);
        at = real();
        if (!o.off) o.f(now);
      }
      raf(() => raf(() => ok(window.__lcOpening?.t ?? null)));
    });
  });
  await page.goto(`${server.url}/?empire=new&seed=7${flags.from ? `&openingAt=${n('from', 0)}` : ''}`);
  await page.waitForFunction(() => window.__lcOpening?.t > 0, null, { timeout: 120000, polling: 'raf' });
  if (flags.from) {
    await page.waitForFunction(() => window.__lcOpening.up(), null, { timeout: 60000 });
    await page.waitForTimeout(4000);
  }
  const log = [];
  while (count < (n('to', 39) - n('from', 0)) * fps) {
    // (A part of it: the film is held, and set to each moment.)
    if (flags.from) await page.evaluate((at) => window.__lcOpening.seek(at), n('from', 0) + count / fps);
    const t = await page.evaluate((ms) => window.__frame(ms), 1000 / fps);
    // (Its clock waits on the lantern while the rest is built: those are left out.)
    if (t !== null && t < 1 && t <= (log.at(-1) ?? -1) + 1e-4) continue;
    await page.screenshot({ path: path.join(OUT, `f${String(count++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
    log.push(t);
  }
  first = log[0] ?? 0;
  fs.writeFileSync(`${OUT}.log.json`, JSON.stringify(log));
  if (errors.length) console.log(errors.slice(0, 4).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(OUT, 'f%05d.jpg'), ...(flags.sound ? ['-ss', String(first), '-i', String(flags.sound), '-c:a', 'aac', '-b:a', '224k'] : []), '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '19', '-preset', 'fast', ...(flags.sound ? ['-shortest'] : []), '-movflags', '+faststart', `${OUT}.mp4`]);
console.log(`${OUT}.mp4`, count, 'pictures');
process.exit(0);
