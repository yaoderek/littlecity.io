#!/usr/bin/env node
/* global process, console, window, document */
// (Home 32) The opening held at a row of moments, a full-size picture of each and one close on her boat.
//
//   tools/turn.sh gpu node src/life/lights/opening/testing/film-shots.mjs --dist .context/tmp/dist --out .context/tmp/film [--seed 7] [--at 1,2.5,4,5,6,7,8,8.6,9,10]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { freePort, parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? (await freePort())), out = path.resolve(ROOT, String(flags.out ?? '.context/tmp/film')), seed = flags.seed ?? 7;
const times = String(flags.at ?? '1,2.5,4,5,6,7,8,8.6,9,10,12').split(',').map(Number);
fs.mkdirSync(out, { recursive: true });
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(ROOT, String(flags.dist ?? '.context/tmp/dist')), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes(String(port)) && r()));
const browser = await launchBrowser();
const errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 400)));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=${seed}&openingAt=${times[0]}`);
  await page.waitForFunction(() => window.__lcOpening?.boat() && Number(document.querySelector('[data-ui="opening-veil"]')?.style.opacity) === 0, null, { timeout: 90000 });
  for (const t of times) {
    await page.evaluate((s) => window.__lcOpening.seek(s), t);
    await page.waitForTimeout(900);
    const boat = await page.evaluate(() => window.__lcOpening.boat());
    await page.screenshot({ path: path.join(out, `s${seed}-${String(t).padStart(4, '0')}.png`) });
    console.log(t, JSON.stringify(boat));
  }
} finally {
  console.log(errors.length ? `PAGE ERRORS\n${errors.join('\n')}` : 'no page errors');
  await browser.close();
  server.kill();
}
process.exit(0);
