#!/usr/bin/env node
/* global process, console, window, document, setTimeout, clearTimeout */
// (Sea 27) Her ships glow under the pointer, in the BUILT game: each ship of hers (the dock card's list) pointed at
// over her hull, then her masthead; which glows (`[data-ui="ship-glow"]` data-ship), whether the pointer is a hand,
// and a picture of each. Then a click on the last one pointed at: her helm is taken.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/glow.mjs --dist .context/sea-27/dist [--port 5394]
//        [--scene fleet] [--at night] [--out .context/sea-27/glow-fleet] [--click 1]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/sea-27/dist'));
const port = Number(flags.port ?? 5394);
const scene = String(flags.scene ?? 'fleet');
const at = flags.at ? `&at=${flags.at}` : '';
const outDir = path.resolve(ROOT, String(flags.out ?? `.context/sea-27/glow-${scene}${flags.at ? `-${flags.at}` : ''}`));
fs.rmSync(outDir, { recursive: true, force: true });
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
let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=${flags.seed ?? 7}${at}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 }).catch(() => undefined);
  await page.waitForTimeout(8000);
  // (A scene that opens at the helm: Escape leaves it, back to the builder's view.)
  if (await page.evaluate(() => window.__lc.jobs?.frame?.active === 'helm')) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2500);
  }
  await page.mouse.move(5, 450);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'none.png') });
  // Her ships and where each is drawn on the screen: her hull (low over her middle) and her masthead.
  const spots = await page.evaluate((SEA) => {
    const lc = window.__lc;
    const v = lc.view;
    const list = lc.ships?.ships?.dockShips?.() ?? [];
    const out = [];
    // (Her ships as drawn: a ship's drawn masthead, the first boat where the voyage has her; the water 0.5 over the sea.)
    for (const s of list) {
      const top = s.ship === 'first' ? (() => { const b = lc.sea.boat(); return b && { x: b.x, y: SEA + 2.2, z: b.z }; })() : lc.ships.ships.shipTop(s.ship);
      if (!top) continue;
      const hi = v.worldToScreen([top.x, top.y - 0.4, top.z]);
      const lo = v.worldToScreen([top.x, SEA + 0.45, top.z]);
      out.push({ ship: String(s.ship), hull: lo, head: hi });
    }
    return out;
  }, Number(flags.sea ?? 0.4));
  console.log(`${scene}${at}: ${spots.length} ships`);
  let last = null;
  for (const s of spots) {
    for (const where of ['hull', 'head']) {
      const [x, y] = s[where];
      if (!(x > 0 && x < 1440 && y > 0 && y < 900)) continue;
      await page.mouse.move(x, y + (where === 'head' ? 12 : 0));
      await page.waitForTimeout(450);
      const got = await page.evaluate(() => {
        const g = document.querySelector('[data-ui="ship-glow"]');
        const canvas = window.__lc.view.canvas;
        return { glows: g?.classList.contains('lc-ship-glow-on') ? g.dataset.ship : '', hand: canvas.style.cursor };
      });
      const ok = got.glows === s.ship || (got.glows === 'wheel' && (s.ship === 'first' || s.ship === 'wheel'));
      console.log(`   ship ${s.ship} at her ${where} (${x.toFixed(0)}, ${y.toFixed(0)}): glows ${got.glows || 'none'}, pointer ${got.hand || 'arrow'}${ok ? '' : '   <-- not her'}`);
      await page.screenshot({ path: path.join(outDir, `ship-${s.ship}-${where}.png`), clip: { x: Math.max(0, Math.min(1440 - 520, x - 260)), y: Math.max(0, Math.min(900 - 360, y - 220)), width: 520, height: 360 } });
      if (where === 'hull') last = { s, x, y };
    }
  }
  if (last) {
    await page.mouse.move(last.x, last.y);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, 'glowing.png') });
    if (flags.click) {
      await page.mouse.click(last.x, last.y);
      await page.waitForTimeout(2200);
      const job = await page.evaluate(() => window.__lc.jobs?.frame?.active ?? null);
      console.log(`   clicked ship ${last.s.ship}: job ${job}`);
      await page.screenshot({ path: path.join(outDir, 'clicked.png') });
    }
  }
  if (errors.length) console.log('page errors:\n' + errors.slice(0, 8).join('\n'));
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await browser.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
