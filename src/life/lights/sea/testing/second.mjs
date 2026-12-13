#!/usr/bin/env node
/* global process, console, window, requestAnimationFrame, setTimeout, clearTimeout */
// The sea's second pass by eye (Sea, order 03b): every picture the order names, in the BUILT game at
// 1440 × 900, in one browser, one scene after another, into .context/sea-03b/.
//
//   npm run -s build
//   tools/turn.sh gpu node src/life/lights/sea/testing/second.mjs --tag before [--only dark,heavy]
//
// Each picture is `<tag>-<name>.png`. It serves dist/ itself on port 5318 (vite preview) and stops it at the end.
// Shots (name: what): dark, past (W held out of lit water), heavy, spray-1..3, lit, astern, banks (the beacon
// from the helm), gun, dusk, night, noon, slide (Haverstock, north-east, D held), costs (no picture).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const tag = String(flags.tag ?? 'look');
const only = flags.only ? String(flags.only).split(',') : null;
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/sea-03b'));
fs.mkdirSync(outDir, { recursive: true });
const PORT = Number(flags.port ?? 5318);

/** Each run: a scene's address, then steps. A step is [what, arg]. */
const RUNS = [
  { id: 'dark', q: 'ready=dark', steps: [['wait', 3000], ['shot', 'dark'], ['lookhome'], ['wait', 1500], ['shot', 'astern'], ['down', 'KeyW'], ['wait', 9000], ['shot', 'past'], ['up', 'KeyW']] },
  { id: 'lit', q: 'ready=voyage', steps: [['helm'], ['wait', 1200], ['down', 'KeyW'], ['wait', 4000], ['shot', 'lit'], ['up', 'KeyW'], ['marks']] },
  { id: 'heavy', q: 'ready=heavy', steps: [['wait', 1500], ['down', 'KeyW'], ['wait', 4200], ['shot', 'heavy'], ['plunge'], ['shot', 'spray-1'], ['wait', 330], ['shot', 'spray-2'], ['wait', 330], ['shot', 'spray-3'], ['up', 'KeyW'], ['marks']] },
  { id: 'banks', q: 'ready=beacon', steps: [['helm'], ['wait', 3000], ['shot', 'banks'], ['drag', [500, 0]], ['wait', 1200], ['shot', 'banks-round']] },
  { id: 'gun', q: 'ready=gun', steps: [['helm'], ['wait', 3000], ['shot', 'gun']] },
  { id: 'dusk', q: 'ready=dusk', steps: [['wait', 3000], ['shot', 'dusk']] },
  { id: 'night', q: 'ready=night', steps: [['wait', 3000], ['shot', 'night']] },
  { id: 'noon', q: 'ready=town&at=day', steps: [['wait', 3000], ['shot', 'noon']] },
  { id: 'slide', q: 'ready=voyage', steps: [['helm'], ['wait', 800], ['put', [68, 135.5, 45]], ['down', 'KeyW'], ['down', 'KeyD'], ['wait', 6000], ['shot', 'slide'], ['where'], ['up', 'KeyD'], ['up', 'KeyW']] },
  { id: 'costs', q: 'ready=dark', steps: [['wait', 2500], ['costs']] },
];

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
  for (const run of RUNS) {
    if (only && !only.includes(run.id)) continue;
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
    await page.goto(`http://localhost:${PORT}/?empire=new&${run.q}&seed=${Number(flags.seed ?? 7)}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
    console.log(run.id);
    for (const [what, arg] of run.steps) {
      if (what === 'wait') await page.waitForTimeout(arg);
      else if (what === 'shot') {
        const file = path.join(outDir, `${tag}-${arg}.png`);
        await page.screenshot({ path: file });
        console.log('  ', path.relative(ROOT, file));
      } else if (what === 'down') await page.keyboard.down(arg);
      else if (what === 'up') await page.keyboard.up(arg);
      else if (what === 'helm') await page.evaluate(() => void window.__lc.sea.takeHelm());
      else if (what === 'drag') {
        await page.mouse.move(720, 500);
        await page.mouse.down();
        for (let k = 1; k <= 20; k++) {
          await page.mouse.move(720 + (arg[0] * k) / 20, 500 + (arg[1] * k) / 20);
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
      } else if (what === 'put') {
        // She is set down at a place with a heading (the slide's picture: the rules then run as played).
        await page.evaluate(([x, z, heading]) => {
          const b = window.__lc.sea.voyage.boat;
          Object.assign(b, { x, z, heading, speed: 0 });
        }, arg);
      } else if (what === 'where') {
        console.log('  ', JSON.stringify(await page.evaluate(() => {
          const v = window.__lc.sea.voyage, b = v.boat;
          return { x: +b.x.toFixed(2), z: +b.z.toFixed(2), heading: +b.heading.toFixed(0), speed: +b.speed.toFixed(2), held: v.held };
        })));
      } else if (what === 'plunge') {
        // Waits (up to 8 s) for spray to be in the air at her bow, so the three frames catch it.
        await page.waitForFunction(() => (window.__lc.sea.debug().marks?.spray ?? 0) > 0, null, { timeout: 8000, polling: 'raf' }).catch(() => console.log('   no spray in 8 s'));
      } else if (what === 'marks') console.log('  ', JSON.stringify(await page.evaluate(() => window.__lc.sea.debug().marks)));
      else if (what === 'costs') {
        const c = await page.evaluate(async () => {
          for (let k = 0; k < 250; k++) await new Promise((r) => requestAnimationFrame(() => r(null)));
          const all = window.__lc.costs().slice(-240);
          const p95 = (i) => all.map((f) => f[i]).sort((a, b) => a - b)[Math.floor(all.length * 0.95)];
          const mean = (i) => all.reduce((a, f) => a + f[i], 0) / all.length;
          return { frames: all.length, lifeP95: p95(0), drawP95: p95(1), lifeMean: mean(0), drawMean: mean(1) };
        });
        console.log('   costs', JSON.stringify(c));
      } else throw new Error(`second.mjs: unknown step '${what}'`);
    }
    if (errors.length) {
      failed = true;
      console.error(`page errors in ${run.id}:\n` + [...new Set(errors)].slice(0, 6).join('\n'));
    }
    await ctx.close();
  }
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
process.exit(failed ? 1 : 0);
