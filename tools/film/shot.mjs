#!/usr/bin/env node
/* global requestAnimationFrame, performance */
// Pictures of the opening film alone, without the game (Slice 07). Through tools/turn.sh gpu only.
//   tools/turn.sh gpu node tools/film/shot.mjs --at 5.6,7 [--label x] [--width 1440 --height 900] [--sheet 6] [--js '…'] [--speed]
// Pictures: .context/film/<label>/t<seconds>.png (sheet.png of them all). --speed: the milliseconds a frame takes, card and all, at each moment (no pictures).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/film', String(flags.label ?? 'now'));
const ats = String(flags.at ?? '5.6');
const times = ats.includes(':') ? (() => { const [a, b, s] = ats.split(':').map(Number); const n = []; for (let t = a; t <= b + 1e-6; t += s) n.push(+t.toFixed(3)); return n; })() : ats.split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(t[\w.]+|sheet)\.png$/.test(f)) fs.rmSync(path.join(OUT, f));
const server = await startServer(), browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/tools/film/index.html?at=${times[0]}`, { width: Number(flags.width ?? 1440), height: Number(flags.height ?? 900), scale: Number(flags.dpr ?? 1) });
  await page.waitForFunction(() => window.up || window.broke, null, { timeout: 60000 }).catch(() => {});
  const broke = await page.evaluate(() => window.broke);
  if (broke || errors.length) console.log(String(broke ?? '').slice(0, 3000), [...new Set(errors)].slice(0, 5).join('\n').slice(0, 2500));
  if (broke || errors.length) { await browser.close(); await server.close(); process.exit(1); }
  if (flags.js) await page.evaluate(String(flags.js));
  if (!broke) for (const t of times) {
    await page.evaluate((s) => new Promise((r) => { window.seek(s); let n = 0; const f = () => (++n > 2 ? r() : requestAnimationFrame(f)); f(); }), t);
    if (flags.speed) {
      // (The fastest of ten, the card waited for: what the picture itself costs, whatever else the machine is doing.)
      const [all, js] = await page.evaluate((s) => { const g = window.film.ink.gl, b = new Uint8Array(4); let all = 1e9, js = 1e9; for (let i = 0; i < 10; i++) { const t0 = performance.now(); window.film.draw(s + i * 1e-4); const t1 = performance.now(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); all = Math.min(all, performance.now() - t0); js = Math.min(js, t1 - t0); } return [all, js]; }, t);
      console.log(`${t.toFixed(2)}: ${all.toFixed(1)} ms (script ${js.toFixed(1)})`);
      continue;
    }
    await page.screenshot({ path: path.join(OUT, `t${t.toFixed(2).padStart(5, '0')}.png`) });
  }
  console.log('up after', await page.evaluate(() => window.up), 'ms');
} finally {
  await browser.close();
  await server.close();
}
const cols = Number(flags.sheet ?? 0);
if (cols && !flags.speed) execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(OUT, 't*.png'), '-vf', `scale=${flags.thumb ?? 480}:-1,tile=${cols}x${Math.ceil(times.length / cols)}:padding=4`, '-frames:v', '1', path.join(OUT, 'sheet.png')]);
process.exit(0);
