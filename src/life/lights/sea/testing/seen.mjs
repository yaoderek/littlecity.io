#!/usr/bin/env node
/* global process, console, window, requestAnimationFrame, setTimeout, clearTimeout */
// Pictures of the sea seen from the helm (Sea, order 03), in the BUILT game at 1440 × 900: a prepared scene
// opened as the shell opens it, a few steps played, pictures into .context/sea-03/.
//
//   npm run -s build
//   tools/turn.sh gpu node src/life/lights/sea/testing/seen.mjs --scene dark --do "wait:3000;shot:03-tower"
//
// Steps (separated by ;): wait:<ms>  shot:<name>  down:<Key>  up:<Key>  press:<Key>  drag:<dx>,<dy>
// lookhome (the look dragged round to home)  click:<css>  js:<expression in the page>  costs (window.__lc.costs() over 240 frames)  step:<seconds> (the
// boat's own rule stepped quickly, W held)  relight (the relight stepped quickly to the lamp catching).
// It serves dist/ itself on port 5307 (vite preview) and stops it at the end.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const scene = String(flags.scene ?? 'dark');
const seed = Number(flags.seed ?? 7);
const steps = String(flags.do ?? 'wait:3000;shot:look').split(';').map((s) => s.trim()).filter(Boolean);
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/sea-04'));
fs.mkdirSync(outDir, { recursive: true });

const PORT = Number(flags.port ?? 5312);
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('preview did not start')), 30_000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(timer);
      resolve(null);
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
      globalThis.localStorage.setItem('lc:welcomed', '1');
    } catch {
      /* no storage */
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const query = flags.url ? String(flags.url) : `empire=new&ready=${scene}&seed=${seed}`;
  await page.goto(`http://localhost:${PORT}/?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
  for (const step of steps) {
    const i = step.indexOf(':');
    const what = i < 0 ? step : step.slice(0, i), arg = i < 0 ? '' : step.slice(i + 1);
    if (what === 'wait') await page.waitForTimeout(Number(arg));
    else if (what === 'shot') {
      const file = path.join(outDir, `${arg}.png`);
      await page.screenshot({ path: file });
      console.log('  ', path.relative(ROOT, file));
    } else if (what === 'down') await page.keyboard.down(arg);
    else if (what === 'up') await page.keyboard.up(arg);
    else if (what === 'press') await page.keyboard.press(arg);
    else if (what === 'click') await page.click(arg);
    else if (what === 'tap') {
      // A real click at a pixel (`tap:x,y`), or on a point of the world (`tap:x,y,z`, columns and height).
      const n = arg.split(',').map(Number);
      const at = n.length === 3 ? await page.evaluate((q) => window.__lc.view.worldToScreen(q), n) : n;
      await page.mouse.click(at[0], at[1]);
      console.log('   tap', Math.round(at[0]), Math.round(at[1]));
    }
    else if (what === 'drag') {
      const [dx, dy] = arg.split(',').map(Number);
      await page.mouse.move(720, 500);
      await page.mouse.down();
      for (let k = 1; k <= 20; k++) {
        await page.mouse.move(720 + (dx * k) / 20, 500 + (dy * k) / 20);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
    } else if (what === 'lookhome') {
      // The drag that turns the look to home's fire (0.3 degrees a pixel, to the left for a turn to port).
      const turn = await page.evaluate(() => {
        const s = window.__lc.sea, b = s.voyage.boat, h = s.voyage.berth;
        const to = (Math.atan2(-(h.x - b.x), -(h.z - b.z)) * 180) / Math.PI;
        return ((((to - b.heading) % 360) + 540) % 360) - 180;
      });
      const dx = -turn / 0.3;
      await page.mouse.move(720, 500);
      await page.mouse.down();
      for (let k = 1; k <= 30; k++) {
        await page.mouse.move(720 + (dx * k) / 30, 500);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
      console.log(`   looked ${turn.toFixed(0)} degrees round to home`);
    } else if (what === 'js') console.log('  ', arg, '=>', JSON.stringify(await page.evaluate(arg)));
    else if (what === 'step') {
      // The boat's own rule, stepped quickly with the throttle full (the page keeps drawing).
      const out = await page.evaluate(async (seconds) => {
        const v = window.__lc.sea.voyage;
        let t = 0;
        while (t < seconds) {
          for (let k = 0; k < 6; k++) {
            v.steer?.({ throttle: 1, turn: 0 });
            v.step(0.1, { dirX: 1, dirZ: 0, strength: 0.7 });
            t += 0.1;
          }
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        return { x: v.boat.x, z: v.boat.z, lamp: v.lamp, heavy: v.heavy, taking: v.taking };
      }, Number(arg));
      console.log('   stepped', JSON.stringify(out));
    } else if (what === 'relight') {
      const out = await page.evaluate(async () => {
        const v = window.__lc.sea.voyage;
        let t = 0;
        // (Stepped to where the beacon offers it, then asked as the pill asks.)
        for (let k = 0; k < 40 && !v.relighting && !v.offersRelight(); k++) v.step(0.1, { dirX: 1, dirZ: 0, strength: 0.7 });
        if (!v.relighting) v.relight();
        while (v.relighting && !v.relighting.light && t < 200) {
          for (let k = 0; k < 4; k++) {
            v.step(0.1, { dirX: 1, dirZ: 0, strength: 0.7 });
            t += 0.1;
          }
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        return t;
      });
      console.log(`   relit after ${out.toFixed(0)} s of the errand`);
    } else if (what === 'costs') {
      const c = await page.evaluate(async () => {
        for (let k = 0; k < 250; k++) await new Promise((r) => requestAnimationFrame(() => r(null)));
        const all = window.__lc.costs().slice(-240);
        const p95 = (i) => all.map((f) => f[i]).sort((a, b) => a - b)[Math.floor(all.length * 0.95)];
        const mean = (i) => all.reduce((a, f) => a + f[i], 0) / all.length;
        return { frames: all.length, lifeP95: p95(0), drawP95: p95(1), lifeMean: mean(0), drawMean: mean(1) };
      });
      console.log('   costs', JSON.stringify(c));
    } else throw new Error(`seen.mjs: unknown step '${step}'`);
  }
  if (errors.length) {
    failed = true;
    console.error('page errors:\n' + [...new Set(errors)].slice(0, 8).join('\n'));
  }
  await ctx.close();
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
process.exit(failed ? 1 : 0);
