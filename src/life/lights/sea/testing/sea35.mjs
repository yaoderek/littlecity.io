#!/usr/bin/env node
/* global process, console, window, document, setTimeout, clearTimeout */
// (Sea 35) Leaving the helm far from home, and mooring, in the BUILT game, with pictures.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/sea35.mjs --dist .context/sea-35/dist --out .context/sea-35
//        [--port 5435] [--only far,moor] [--tag now]
//
//   far    leave-far: at the helm of her cog 200 columns from home, two cogs astern. Escape; where she and her ships
//          are drawn each second for 12 s (the voyage's boat and every ship as drawn)
//   moor   moor-fleet: her ship by her dock, a second moored there, a third unmoored near. The word at the helm; E
//          moors her; the builder's view

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/sea-35/dist'));
const port = Number(flags.port ?? 5435);
const only = new Set(String(flags.only ?? 'far,moor').split(','));
const tag = String(flags.tag ?? 'now');
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/sea-35'));
fs.mkdirSync(outDir, { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(port))) {
      clearTimeout(t);
      resolve();
    }
  });
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});

const browser = await launchBrowser();
const errors = [];
const log = [];
const say = (s) => (console.log(s), log.push(s));
const ready = (page) => page.waitForFunction(() => window.__lc?.sea && !document.querySelector('.lc-loading'), null, { timeout: 120_000 }).catch(() => undefined);
const open = async (scene) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${scene}: ${String(e?.stack ?? e)}`));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=7`, { waitUntil: 'load' });
  await ready(page);
  return { ctx, page };
};
const shot = async (page, name) => {
  const file = path.join(outDir, `${name}-${tag}.png`);
  await page.screenshot({ path: file });
  say(`  picture ${path.relative(ROOT, file)}`);
};
/** Her (the voyage's boat), and every ship of hers as drawn (the voyage's hulls: `ship:<id>`). */
const where = (page) =>
  page.evaluate(() => {
    const v = window.__lc.sea.voyage, b = v.boat, r = (n) => Math.round(n * 10) / 10;
    const top = window.__lc.ships?.ships?.topOf;
    const ships = ['first', 1, 2, 3, 4].map((id) => [id, top?.(id)]).filter(([, p]) => p).map(([id, p]) => `${id}@${r(p.x)},${r(p.z)}`);
    return { helm: v.helm, craft: v.craft.ship ?? v.craft.kind, boat: `${r(b.x)},${r(b.z)} v${r(b.speed)}`, berth: `${r(v.berth.x)},${r(v.berth.z)}`, ships: ships.join(' '), act: window.__lc.sea.debug?.().act?.word ?? null };
  });

try {
  if (only.has('far')) {
    const { ctx, page } = await open('leave-far');
    await page.waitForTimeout(6000);
    say(`far: at the helm ${JSON.stringify(await where(page))}`);
    await shot(page, 'leave-far-helm');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    if (await page.evaluate(() => window.__lc.sea.voyage.helm)) await page.keyboard.press('Escape');
    for (let k = 1; k <= 12; k++) {
      await page.waitForTimeout(1000);
      say(`far: left ${k} s ${JSON.stringify(await where(page))}`);
    }
    await shot(page, 'leave-far-left');
    // (A prepared scene keeps no save: the reload is the unit tests', moor/leave.test.ts.)
    await ctx.close();
  }
  if (only.has('path')) {
    // (The bug as Derek met it: the helm of a cog of hers taken at home, sailed far, Escape.)
    const { ctx, page } = await open('fleet');
    await page.waitForTimeout(5000);
    await page.evaluate(() => window.__lc.ships.ships.helmOf(1));
    await page.waitForTimeout(1500);
    say(`path: her cog at home ${JSON.stringify(await where(page))}`);
    await page.evaluate(() => Object.assign(window.__lc.sea.voyage.boat, { x: 538.5, z: 366.5, heading: 70, speed: 0 }));
    await page.waitForTimeout(4000);
    say(`path: far out ${JSON.stringify(await where(page))}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    if (await page.evaluate(() => window.__lc.sea.voyage.helm)) await page.keyboard.press('Escape');
    for (let k = 1; k <= 14; k++) {
      await page.waitForTimeout(1000);
      say(`path: left ${k} s ${JSON.stringify(await where(page))}`);
      if (k === 4) await shot(page, 'path-left');
    }
    await ctx.close();
  }
  if (only.has('moor')) {
    const { ctx, page } = await open('moor-fleet');
    await page.waitForTimeout(6000);
    say(`moor: at the helm ${JSON.stringify(await where(page))}`);
    await shot(page, 'moor-fleet-helm');
    await page.keyboard.press('KeyE');
    for (let k = 1; k <= 6; k++) {
      await page.waitForTimeout(1000);
      say(`moor: after E ${k} s ${JSON.stringify(await where(page))}`);
    }
    await shot(page, 'moor-fleet-moored');
    await ctx.close();
  }
  if (errors.length) say(`page errors:\n${errors.slice(0, 8).join('\n')}`);
} finally {
  fs.writeFileSync(path.join(outDir, `log-${tag}.txt`), log.join('\n') + '\n');
  await browser.close();
  server.kill();
}
