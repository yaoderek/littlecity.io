#!/usr/bin/env node
// Pictures of a ruin beside the game's own buildings (tools/ruin-look/main.ts), to .context/ruins/<kind>-<shot>.png.
//   tools/turn.sh gpu node tools/ruin-look.mjs observatory [--shots all,ruin,whole,night]
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const SHOTS = {
  all: [{ yaw: 45, pitch: 33, zoom: 1.5, x: 16, z: 15.5 }, 'day'],
  ruin: [{ yaw: 35, pitch: 28, zoom: 4.6, x: 12.5, z: 15.5, y: 2.6 }, 'day'],
  whole: [{ yaw: 35, pitch: 28, zoom: 4.6, x: 19.5, z: 15.5, y: 2.9 }, 'day'],
  back: [{ yaw: 215, pitch: 28, zoom: 3, x: 16, z: 15.5, y: 2.6 }, 'day'],
  night: [{ yaw: 45, pitch: 30, zoom: 2.4, x: 16, z: 15.5, y: 2.4 }, 'night'],
};
const names = String(flags.shots ?? 'all,ruin,whole,night').split(',');
const out = path.join(ROOT, '.context/ruins');
fs.mkdirSync(out, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/tools/ruin-look/index.html`, { width: 1440, height: 900 });
  await page.waitForFunction(() => window.__ruin !== undefined, null, { timeout: 60_000 });
  await page.evaluate(() => window.__ruin.open());
  for (const kind of positional) {
    console.log(kind, 'triangles', await page.evaluate((k) => window.__ruin.put(k), kind));
    for (const n of names) {
      await page.evaluate(([cam, time]) => window.__ruin.show(cam, time), SHOTS[n]);
      await page.screenshot({ path: path.join(out, `${kind}-${n}.png`) });
    }
  }
  if (errors.length) console.error(errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
