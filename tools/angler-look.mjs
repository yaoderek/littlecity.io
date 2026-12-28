#!/usr/bin/env node
// Pictures of the Angler (tools/angler-look/main.ts), to .context/tmp/angler/<shot>-<hour>.png.
//   tools/turn.sh gpu node tools/angler-look.mjs [--shots twins,rise,side,face] [--at day,night]
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const SHOTS = {
  twins: { at: [47.5, 2.6, 60], far: 26, yaw: 8, high: 4.5, fov: 42, ship: [48, 70, 1.9] },
  face: { at: [82, 17, 84], far: 64, yaw: 16, high: 0, fov: 56, beast: { up: 7, jaw: 0.5, wet: 0.5, lure: { x: 84, y: 34, z: 98, yaw: 0.2, tilt: 0.16, roll: 0.1, lit: 1 } }, ship: [66, 104, 2.2] },
  side: { at: [82, 11, 62], far: 78, yaw: 74, high: 12, fov: 50, beast: { up: 5, jaw: 0.4, angry: true, lure: { x: 82, y: 28, z: 98, yaw: 0.2, tilt: 0.2, roll: 0.05, lit: 1 } }, ship: [110, 92, 0.4], iron: [112, 54, 0] },
  shut: { at: [82, 14, 78], far: 60, yaw: -30, high: 2, fov: 52, beast: { up: 6, jaw: 0, lids: 0.45, lure: { x: 82, y: 28, z: 98, yaw: 0.2, tilt: 0.2, roll: 0.05, lit: 1 } } },
  rise: { at: [82, 21, 84], far: 62, yaw: 28, high: 3, fov: 58, beast: { up: 3, pitch: 0.75, jaw: 0.8, lids: 1, wet: 1, lure: { x: 82, y: 38, z: 86, yaw: 0.2, tilt: -0.25, roll: 0.12, lit: 0 } }, ship: [87, 103, 2.6] },
};
const out = path.join(ROOT, '.context/tmp/angler');
fs.mkdirSync(out, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/tools/angler-look/index.html`, { width: 1440, height: 900 });
  await page.waitForFunction(() => window.__angler !== undefined, null, { timeout: 90_000 });
  console.log('ms to make', await page.evaluate(() => window.__angler.open()));
  for (const n of String(flags.shots ?? Object.keys(SHOTS).join(',')).split(','))
    for (const at of String(flags.at ?? 'day').split(',')) {
      await page.evaluate(([cam, time]) => window.__angler.show(cam, time), [SHOTS[n], at]);
      await page.screenshot({ path: path.join(out, `${n}-${at}.png`) });
    }
  if (errors.length) console.error(errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
