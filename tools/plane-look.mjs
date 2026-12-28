#!/usr/bin/env node
// Pictures of the runway and her planes (tools/plane-look/main.ts), to .context/tmp/planes/<shot>-<hour>.png.
//   tools/turn.sh gpu node tools/plane-look.mjs [--shots all,glider,biplane,blimp,hangar,air] [--at day,night]
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const SHOTS = {
  all: { at: [26.8, 1, 21.6], far: 21, yaw: 28, high: 11, fov: 48 },
  hangar: { at: [20.5, 1.4, 15], far: 9.5, yaw: 40, high: 4, fov: 46 },
  glider: { at: [25.2, 1.3, 16.6], far: 4.6, yaw: 65, high: 1.6, fov: 42 },
  biplane: { at: [20.5, 1.4, 17.3], far: 4.4, yaw: 42, high: 1.5, fov: 42 },
  blimp: { at: [26.6, 2.1, 21.6], far: 8, yaw: 100, high: 1.6, fov: 42 },
  town: { at: [24, 1, 21], far: 38, yaw: 35, high: 30, fov: 40 },
  air: { at: [38, 7.6, 37.5], far: 9, yaw: 200, high: 1.5, fov: 60 },
};
const out = path.join(ROOT, '.context/tmp/planes');
fs.mkdirSync(out, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/tools/plane-look/index.html`, { width: 1440, height: 900 });
  await page.waitForFunction(() => window.__planes !== undefined, null, { timeout: 90_000 });
  console.log('triangles (runway, glider, biplane, blimp)', await page.evaluate(() => window.__planes.open()));
  for (const n of String(flags.shots ?? Object.keys(SHOTS).join(',')).split(','))
    for (const at of String(flags.at ?? 'day').split(',')) {
      await page.evaluate(([cam, time]) => window.__planes.show(cam, time), [SHOTS[n], at]);
      await page.screenshot({ path: path.join(out, `${n}-${at}.png`) });
    }
  if (errors.length) console.error(errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
