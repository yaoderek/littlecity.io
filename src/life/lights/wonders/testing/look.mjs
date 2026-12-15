#!/usr/bin/env node
/* global process, console, window, requestAnimationFrame, performance */
// One look at a wonder's prepared scene (World 01): `?empire=new&ready=<scene>[&at=dusk]` in the real app at
// 1440×900, the helm taken, a few seconds to settle, the picture, and the frame time over three seconds.
//
//   tools/turn.sh gpu node src/life/lights/wonders/testing/look.mjs world-tree tree-helm [--at dusk] [--far 1]
//
// `--far 1` pulls the camera back (the wonder from afar); `--tilt 120` moves the cursor up the screen (at the helm the
// view follows it: looks up), `--pan 200` to the side; `--leave 1` leaves the helm; `--pose yaw,pitch,zoom,x,level,z`
// sets the town's camera; `--out world-03` the folder under .context (world-01 if not given); `--url http://…` a
// server already running (the built game under `vite preview`) instead of the dev server. Output:
// .context/<out>/<name>.png

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../../tools/lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const scene = positional[0] ?? 'world-tree';
const name = positional[1] ?? scene;
const outDir = path.resolve(ROOT, '.context', String(flags.out ?? 'world-01'));
fs.mkdirSync(outDir, { recursive: true });

const server = flags.url ? { url: String(flags.url).replace(/\/$/, ''), close: async () => {} } : await startServer();
const browser = await launchBrowser();
let failed = false;
const began = Date.now();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      globalThis.localStorage.setItem('lc:welcomed', '1');
    } catch {
      /* no storage */
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const at = flags.at ? `&at=${flags.at}` : '';
  await page.goto(`${server.url}/?empire=new&ready=${scene}${at}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
  console.log(`   up in ${((Date.now() - began) / 1000).toFixed(0)} s`);
  if (flags.tilt) {
    // At the helm the view follows the cursor: up the screen to look up at her.
    await page.mouse.move(720, 450);
    await page.waitForTimeout(200);
    await page.mouse.move(720 + Number(flags.pan ?? 0), Number(flags.tilt), { steps: 12 });
  }
  await page.waitForTimeout(4000);
  if (flags.far) {
    // Back off: the wheel, out.
    await page.mouse.move(720, 450);
    for (let i = 0; i < Number(flags.far) * 6; i++) {
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(2500);
  }
  if (flags.leave) {
    // Off the helm (its own button), back to the town's camera.
    await page.getByRole('button', { name: 'Leave' }).click().catch(() => console.log('   no Leave button'));
    await page.waitForTimeout(1500);
  }
  if (flags.pose) {
    // The town's camera set: yaw, pitch, zoom, and the point looked at (columns and level).
    const [yaw, pitch, zoom, x, y, z] = String(flags.pose).split(',').map(Number);
    await page.evaluate((p) => window.__lc.view.setCamera(p), { yaw, pitch, zoom, target: [x, y, z] });
    await page.waitForTimeout(3000);
  }
  if (flags.eval) console.log('   ', JSON.stringify(await page.evaluate(flags.eval)));
  const ms = await page.evaluate(
    () =>
      new Promise((done) => {
        const t = [];
        const step = (now) => {
          t.push(now);
          if (now - t[0] < 3000) requestAnimationFrame(step);
          else {
            const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
            done({ mean: (t[t.length - 1] - t[0]) / d.length, p95: d[Math.floor(d.length * 0.95)], frames: d.length, now: performance.now() });
          }
        };
        requestAnimationFrame(step);
      }),
  );
  await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  console.log(`   ${name}: frame ${ms.mean.toFixed(1)} ms mean, ${ms.p95.toFixed(1)} ms p95 over ${ms.frames} frames`);
  if (errors.length) for (const e of errors.slice(0, 6)) console.log('   error:', e.split('\n').slice(0, 3).join(' | '));
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  console.log(`   run ${((Date.now() - began) / 1000).toFixed(0)} s`);
  await browser.close();
  await server.close();
  process.exit(failed ? 1 : 0);
}
