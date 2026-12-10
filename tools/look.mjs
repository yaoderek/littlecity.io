#!/usr/bin/env node
/* global setTimeout, performance, requestAnimationFrame */
// One short look at the one world (the Look owner's pictures): opens an address, holds the time of day and
// the weather, and takes a picture at each named pose. Through tools/turn.sh gpu only.
//
//   tools/turn.sh gpu node tools/look.mjs [--q "size=256&seed=5&towns=4"] [--label x] [--times day,dusk,night]
//                                         [--weather clear] [--ratio 1] [--fly] [--frames] [--poses town,world]
//                                         [--js "<code run in the page first>"]
// --frames also prints the frame times at each pose (camera still, two seconds).
//
// Pictures go to .context/look/<label>/<pose>-<time>.png.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const q = String(flags.q ?? 'size=256&seed=5&towns=4');
const label = String(flags.label ?? 'look');
const times = String(flags.times ?? 'day').split(',');
const weather = String(flags.weather ?? 'clear');
const ratio = Number(flags.ratio ?? 1);
const OUT = path.join(ROOT, '.context/look', label);
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Poses round the first town: close, the town, a landmass, half the world, all of it (the flat map). */
const poses = {
  close: { yaw: 45, pitch: 33, zoom: 4 },
  town: { yaw: 45, pitch: 35, zoom: 1.6 },
  land: { yaw: 45, pitch: 38, zoom: 0.7 },
  half: { yaw: 45, pitch: 45, zoom: 0.3 },
  world: { yaw: 45, pitch: 50, zoom: 0.12 },
};
const only = flags.poses ? String(flags.poses).split(',') : Object.keys(poses);

const server = await startServer();
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/?${q}`, { width: 1440, height: 900, scale: ratio });
  await page.waitForFunction(() => window.__lc?.game?.shape && window.__lc.view, null, { timeout: 180000 });
  await wait(2500);
  if (flags.js) await page.evaluate(String(flags.js));
  const home = await page.evaluate(() => window.__lc.view.getCamera().target);
  for (const time of times) {
    await page.evaluate(({ time, weather }) => {
      const s = window.__lc.signals;
      s.hold(time);
      s.holdWeather?.(weather);
      s.settleWeather?.();
    }, { time, weather });
    for (const name of only) {
      await page.evaluate((p) => window.__lc.view.setCamera(p), { ...poses[name], target: home });
      await wait(1800);
      await page.screenshot({ path: path.join(OUT, `${name}-${time}.png`) });
      if (flags.frames) {
        // Frame times: the gaps between frames over two seconds, the camera still.
        const gaps = await page.evaluate(
          () =>
            new Promise((r) => {
              const out = [];
              let last = performance.now();
              const end = last + 2000;
              const step = (t) => {
                out.push(t - last);
                last = t;
                if (t < end) requestAnimationFrame(step);
                else r(out.slice(1));
              };
              requestAnimationFrame(step);
            }),
        );
        gaps.sort((a, b) => a - b);
        console.log(`${name} ${time}: median ${gaps[gaps.length >> 1].toFixed(1)} ms, 95th ${gaps[Math.floor(gaps.length * 0.95)].toFixed(1)} ms, longest ${gaps.at(-1).toFixed(1)} ms (${(1000 / gaps[gaps.length >> 1]).toFixed(0)} fps)`);
      }
    }
  }
  if (flags.fly) {
    await page.evaluate((p) => window.__lc.view.setCamera(p), { ...poses.town, target: home });
    await wait(800);
    await page.keyboard.press('f');
    await wait(2500);
    await page.screenshot({ path: path.join(OUT, `fly.png`) });
  }
  if (errors.length) console.log(`page errors: ${errors.slice(0, 3).join(' | ')}`);
  console.log(OUT);
} finally {
  await browser.close();
  await server.close();
}
