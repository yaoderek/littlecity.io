#!/usr/bin/env node
/* global process, console, window, document, setTimeout, clearTimeout, requestAnimationFrame, performance */
// (Sea 33) Sail anywhere, the lane she clears and a town lit by her hail, in the BUILT game, with pictures.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/sea33.mjs --dist .context/sea-33/dist --out .context/sea-33/now
//        [--port 5397] [--only far,open,edge,hail]
//
//   far    far-sail: at the helm far out in the mist; W held ten seconds (where she got to, what she felt, the note);
//          Esc leaves the helm and the builder's view shows the lane behind her; M: the map; frame costs
//   open   open-sea: at the helm, W held five seconds
//   edge   far-sail, then she is set 20 columns in from the chart's edge, bow out: W held; the note, where she is held
//   hail   hail-lights: the town lit by her hail, from above (--before --at x,z: the friendly scene on an older build)
//   hailplay  ready=hail: E hails the town; the line that her shore is lit; then the lit shore from above

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/sea-33/dist'));
const port = Number(flags.port ?? 5397);
const only = new Set(String(flags.only ?? 'far,open,edge,hail').split(','));
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/sea-33/now'));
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
  await page.waitForFunction(() => window.__lc?.sea && !document.querySelector('.lc-loading'), null, { timeout: 120_000 }).catch(() => undefined);
  return { ctx, page };
};
const log = [];
const say = (s) => (console.log(s), log.push(s));
const shot = async (page, name) => {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file });
  say(`  picture ${path.relative(ROOT, file)}`);
};
const her = (page) =>
  page.evaluate(() => {
    const v = window.__lc.sea.voyage, b = v.boat;
    const note = document.querySelector('[data-ui="sea-turnback"]');
    const arrow = document.querySelector('[data-ui="sea-home"]');
    return {
      x: +b.x.toFixed(1), z: +b.z.toFixed(1), speed: +b.speed.toFixed(2), helm: v.helm,
      dark: +v.darkAt(b.x, b.z).toFixed(1), lamp: +v.lamp.toFixed(2), heavy: v.heavy, taking: +v.taking.toFixed(2), edge: +(v.edge ?? 0).toFixed(2),
      note: note && note.classList.contains('lc-sea-turnback-on') ? note.textContent : null, arrow: !!arrow,
    };
  });
const costs = (page) =>
  page.evaluate(async () => {
    for (let k = 0; k < 200; k++) await new Promise((r) => requestAnimationFrame(() => r(null)));
    const all = window.__lc.costs().slice(-180);
    const p95 = (i) => all.map((f) => f[i]).sort((a, b) => a - b)[Math.floor(all.length * 0.95)];
    return { frames: all.length, lifeP95: +p95(0).toFixed(2), drawP95: +p95(1).toFixed(2), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null };
  });

try {
  if (only.has('far')) {
    const { ctx, page } = await open('far-sail');
    await page.waitForTimeout(6000);
    say(`far: at the helm ${JSON.stringify(await her(page))}`);
    await shot(page, 'far-sail');
    await page.keyboard.down('KeyW');
    for (let k = 0; k < 5; k++) {
      await page.waitForTimeout(2000);
      say(`far: W held ${(k + 1) * 2} s ${JSON.stringify(await her(page))}`);
    }
    await shot(page, 'far-sail-on');
    say(`far: costs at the helm ${JSON.stringify(await costs(page))}`);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    if (await page.evaluate(() => window.__lc.sea.voyage.helm)) await page.keyboard.press('Escape');
    await page.waitForTimeout(3500);
    say(`far: left the helm ${JSON.stringify(await her(page))}`);
    await shot(page, 'far-sail-left');
    await page.evaluate(() => {
      const c = window.__lc.view.getCamera();
      const b = window.__lc.sea.voyage.boat;
      window.__lc.view.setCamera({ ...c, target: [b.x, c.target[1], b.z], zoom: 0.45 });
    });
    await page.waitForTimeout(2500);
    await shot(page, 'far-sail-lane');
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(2500);
    await shot(page, 'far-sail-map');
    await ctx.close();
  }
  if (only.has('open')) {
    const { ctx, page } = await open('open-sea');
    await page.waitForTimeout(6000);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(5000);
    say(`open: ${JSON.stringify(await her(page))}`);
    await shot(page, 'open-sea');
    await page.keyboard.up('KeyW');
    await ctx.close();
  }
  if (only.has('edge')) {
    const { ctx, page } = await open('far-sail');
    await page.waitForTimeout(5000);
    // Set down 20 columns in from the nearest edge of the chart, bow straight out, on open water.
    const put = await page.evaluate(() => {
      // (The chart is 1024 columns: src/world/big/chart.ts CHART_SIZE.)
      const v = window.__lc.sea.voyage, b = v.boat, n = 1024;
      // (Headings: 0 north, toward −z; 90 west, toward −x.)
      const ways = { 90: [-1, 0], 270: [1, 0], 0: [0, -1], 180: [0, 1] };
      const tries = [];
      for (let k = 40; k < n - 40; k += 4) tries.push([26, k, 90], [n - 26, k, 270], [k, 26, 0], [k, n - 26, 180]);
      for (const [x, z, heading] of tries) {
        const [fx, fz] = ways[heading];
        let ok = true;
        for (let d = -4; d < 16 && ok; d++) for (let s = -2; s <= 2 && ok; s++) if (v.solid(x + 0.5 + fx * d - fz * s, z + 0.5 + fz * d + fx * s)) ok = false;
        if (ok) {
          Object.assign(b, { x: x + 0.5, z: z + 0.5, heading, speed: 0, throttle: 0 });
          return { x, z, heading };
        }
      }
      return null;
    });
    say(`edge: set down ${JSON.stringify(put)}`);
    await page.waitForTimeout(800);
    await page.keyboard.down('KeyW');
    for (let k = 0; k < 4; k++) {
      await page.waitForTimeout(2500);
      say(`edge: W held ${((k + 1) * 2.5).toFixed(1)} s ${JSON.stringify(await her(page))}`);
    }
    await shot(page, 'edge');
    // Held at the line: D held (W still down) turns her; then on, she sails off the edge.
    await page.keyboard.down('KeyD');
    for (let k = 0; k < 4; k++) {
      await page.waitForTimeout(1500);
      say(`edge: D held ${((k + 1) * 1.5).toFixed(1)} s ${JSON.stringify(await page.evaluate(() => ({ heading: +window.__lc.sea.voyage.boat.heading.toFixed(0), x: +window.__lc.sea.voyage.boat.x.toFixed(1), z: +window.__lc.sea.voyage.boat.z.toFixed(1) })))}`);
    }
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(5000);
    say(`edge: sailed off ${JSON.stringify(await her(page))}`);
    await shot(page, 'edge-off');
    await page.keyboard.up('KeyW');
    await ctx.close();
  }
  if (only.has('hail')) {
    // (--before: the same view over the friendly town on a build from before Sea 33, its scene `friendly`.)
    const before = !!flags.before;
    const { ctx, page } = await open(before ? 'friendly' : 'hail-lights');
    await page.waitForTimeout(7000);
    if (before) {
      await page.evaluate(([x, z]) => {
        const c = window.__lc.view.getCamera();
        window.__lc.view.setCamera({ ...c, target: [x, c.target[1], z], zoom: 0.9 });
      }, String(flags.at).split(',').map(Number));
      await page.waitForTimeout(2500);
    }
    say(`hail: camera ${JSON.stringify(await page.evaluate(() => window.__lc.view.getCamera()))}`);
    await shot(page, before ? 'hail-lights-before' : 'hail-lights');
    await page.evaluate(() => {
      const c = window.__lc.view.getCamera();
      window.__lc.view.setCamera({ ...c, zoom: 0.6 });
    });
    await page.waitForTimeout(2000);
    await shot(page, 'hail-lights-wide');
    await ctx.close();
  }
  if (only.has('hailplay')) {
    // ready=hail: E on "Hail <name>"; her lines over her pier, the last saying her shore is lit (and it lights).
    const { ctx, page } = await open('hail');
    await page.waitForTimeout(6000);
    say(`hailplay: act ${JSON.stringify(await page.evaluate(() => window.__lc.sea.debug().act))}`);
    await page.keyboard.press('KeyE');
    const said = await page
      .waitForFunction(() => /has lit its shore/.test(document.body.innerText), null, { timeout: 40_000, polling: 250 })
      .then(() => true, () => false);
    say(`hailplay: the shore line said ${said}`);
    say(`hailplay: lines on the screen ${JSON.stringify(await page.evaluate(() => document.body.innerText.split('\\n').filter((l) => /shore|Haverstock/.test(l))))}`);
    await page.waitForTimeout(600);
    await shot(page, 'hail-said');
    await page.waitForTimeout(3000);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    if (await page.evaluate(() => window.__lc.sea.voyage.helm)) await page.keyboard.press('Escape');
    await page.waitForTimeout(3000);
    await page.evaluate(() => {
      const c = window.__lc.view.getCamera();
      window.__lc.view.setCamera({ ...c, zoom: 0.9 });
    });
    await page.waitForTimeout(2500);
    await shot(page, 'hail-said-lit');
    await ctx.close();
  }
  if (only.has('cost')) {
    // Frame costs and the heap on a scene (--scene, default explored: a long explored track), the same on any build.
    for (const scene of String(flags.scene ?? 'explored,open-sea').split(',')) {
      const { ctx, page } = await open(scene);
      await page.waitForTimeout(8000);
      say(`cost ${scene}: ${JSON.stringify(await costs(page))}`);
      await ctx.close();
    }
  }
} finally {
  if (errors.length) say(`errors:\n${errors.join('\n')}`);
  fs.writeFileSync(path.join(outDir, 'log.txt'), log.join('\n') + '\n');
  await browser.close();
  server.kill();
}
