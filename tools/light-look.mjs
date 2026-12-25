#!/usr/bin/env node
// Pictures of a great lighthouse on its own island (tools/light-look/main.ts), to .context/lights11/bench/<name>-<shot>.png.
//   tools/turn.sh gpu node tools/light-look.mjs pharos,first,fallen,rock [--of great] [--shots near,far] [--lit]
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const SHOTS = {
  // (The chain's three, a sixth as tall.)
  small: [{ far: 25, yaw: 215, high: 18, at: 20, fov: 38 }, 'day'],
  smallnight: [{ far: 25, yaw: 215, high: 18, at: 20, fov: 38 }, 'night'],
  near: [{ far: 78, yaw: 225, high: 14, at: 33, fov: 58 }, 'day'],
  dusk: [{ far: 78, yaw: 225, high: 14, at: 33, fov: 58 }, 'dusk'],
  night: [{ far: 78, yaw: 225, high: 14, at: 33, fov: 58 }, 'night'],
  far: [{ far: 250, yaw: 225, high: 14, at: 30, fov: 50 }, 'day'],
  up: [{ far: 34, yaw: 212, high: 22, at: 44, fov: 70 }, 'day'],
  top: [{ far: 26, yaw: 212, high: 66, at: 64, fov: 50 }, 'day'],
};
const names = String(flags.shots ?? 'near').split(','), of = String(flags.of ?? 'great');
const out = path.join(ROOT, '.context/lights11/bench');
fs.mkdirSync(out, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/tools/light-look/index.html`, { width: 1440, height: 900 });
  await page.waitForFunction(() => window.__light !== undefined, null, { timeout: 60_000 });
  const kinds = String(positional[0] ?? '').split(',').filter(Boolean);
  await page.evaluate(([o, bare]) => window.__light.open(o, bare), [of, kinds.length > 0]);
  for (const kind of kinds.length ? kinds : [null]) {
    if (kind) console.log(kind, 'triangles', await page.evaluate(([k, lit]) => window.__light.put(k, lit), [kind, !!flags.lit]));
    for (const n of names) {
      await page.evaluate(([cam, time]) => window.__light.show(cam, time), SHOTS[n]);
      await page.screenshot({ path: path.join(out, `${kind ?? of}-${n}${flags.lit ? '-lit' : ''}.png`) });
    }
  }
  if (errors.length) console.error(errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
