#!/usr/bin/env node
/* global process, console, window, document, setTimeout, clearTimeout */
// (Sea 31) The helm's keys, a wonder's first sight and the Windmill's ghost, in the BUILT game, with pictures.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/sea31.mjs --dist .context/sea-31/dist --out .context/sea-31/now
//        [--port 5394] [--only esc,back,sight,mill] [--sights first-sight,first-sight-iron,first-sight-great]
//
//   esc     at the helm (helm-chart): one Escape; whether the helm is left, where the builder's view then looks; then
//           two Escapes more in the builder's view: where it looks after each (it must not move)
//   back    at the helm (helm-chart): S held three seconds: her speed (backing, below 0) and whether still at the helm
//   sight   each first-sight scene: pictures through the look round (the view out round the wonder, its name)
//   mill    bread-mill: the Mill picked from the bar, the pointer over the ground round the view's middle: the ghost

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/sea-31/dist'));
const port = Number(flags.port ?? 5394);
const only = new Set(String(flags.only ?? 'esc,back,sight,mill').split(','));
const sights = String(flags.sights ?? 'first-sight,first-sight-iron,first-sight-great').split(',');
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/sea-31/now'));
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
const cam = (page) =>
  page.evaluate(() => {
    const c = window.__lc.view.getCamera();
    return { x: +c.target[0].toFixed(1), z: +c.target[2].toFixed(1), zoom: +c.zoom.toFixed(2), job: window.__lc.jobs?.frame?.active ?? null };
  });
const log = [];
const say = (s) => (console.log(s), log.push(s));

try {
  if (only.has('esc')) {
    const { ctx, page } = await open('helm-chart');
    await page.waitForTimeout(6000);
    const atHelm = await cam(page);
    const boat = await page.evaluate(() => window.__lc.sea.boat());
    say(`esc: at the helm ${JSON.stringify(atHelm)} her boat ${JSON.stringify(boat)}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    say(`esc: 0.3 s after one Escape, job ${JSON.stringify((await cam(page)).job)}, the cursor held: ${await page.evaluate(() => !!document.pointerLockElement)}`);
    await page.waitForTimeout(2200);
    const left = await cam(page);
    say(`esc: 2.5 s after: ${JSON.stringify(left)}`);
    await page.screenshot({ path: path.join(outDir, 'esc-left.png') });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2500);
    const second = await cam(page);
    say(`esc: a second Escape in the builder's view, 2.5 s on: ${JSON.stringify(second)} (moved ${Math.hypot(second.x - left.x, second.z - left.z).toFixed(1)} columns)`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2500);
    const third = await cam(page);
    say(`esc: a third: ${JSON.stringify(third)} (moved ${Math.hypot(third.x - left.x, third.z - left.z).toFixed(1)} columns from where she was left)`);
    await page.screenshot({ path: path.join(outDir, 'esc-after-three.png') });
    await ctx.close();
  }
  if (only.has('back')) {
    const { ctx, page } = await open('helm-chart');
    await page.waitForTimeout(6000);
    const speed = () => page.evaluate(() => +window.__lc.sea.voyage.boat.speed.toFixed(2));
    say(`back: her speed at the helm ${await speed()}`);
    await page.keyboard.down('KeyS');
    const seen = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(500);
      seen.push(await speed());
    }
    await page.screenshot({ path: path.join(outDir, 'back-held.png') });
    await page.keyboard.up('KeyS');
    say(`back: S held 4 s, her speed each half second ${seen.join(', ')}; still at the helm: ${(await cam(page)).job === 'helm'}`);
    await ctx.close();
  }
  if (only.has('sight')) {
    for (const scene of sights) {
      const { ctx, page } = await open(scene);
      const shots = [1, 2, 4, 6, 8, 11, 15];
      let t = 0;
      for (const s of shots) {
        await page.waitForTimeout((s - t) * 1000);
        t = s;
        const card = await page.evaluate(() => {
          const c = document.querySelector('[data-ui="job-show"]');
          return c && !c.hidden ? c.textContent : null;
        });
        await page.screenshot({ path: path.join(outDir, `${scene}-${String(s).padStart(2, '0')}s.png`) });
        say(`${scene}: ${s} s, job ${(await cam(page)).job}, card ${JSON.stringify(card)}`);
      }
      await ctx.close();
    }
  }
  if (only.has('count')) {
    // The sea's animals drawn round her as she sails (W held) for `--sail` seconds from a scene's start: the mean of each
    // kind drawn at once (sampled every half second), and how many pods, whales and flights came.
    for (const scene of String(flags.countScenes ?? 'dolphins,warm-banks').split(',')) {
      const { ctx, page } = await open(scene);
      await page.waitForTimeout(3000);
      if ((await cam(page)).job !== 'helm') await page.evaluate(() => window.__lc.sea.takeHelm());
      await page.waitForTimeout(1500);
      await page.keyboard.down('KeyW');
      const sum = {};
      let n = 0, pods = 0, whales = 0, flights = 0, pod = 0, whale = false, flyers = 0;
      const secs = Number(flags.sail ?? 40);
      for (let i = 0; i < secs * 2; i++) {
        await page.waitForTimeout(500);
        const s = await page.evaluate(() => window.__lcSealife?.());
        if (!s) continue;
        n++;
        for (const [k, v] of Object.entries(s.settled)) sum[k] = (sum[k] ?? 0) + v;
        sum.dolphins = (sum.dolphins ?? 0) + s.pod;
        sum.flyingFish = (sum.flyingFish ?? 0) + s.flyers;
        if (s.pod && !pod) pods++;
        if (s.whale && !whale) whales++;
        if (s.flyers && !flyers) flights++;
        pod = s.pod;
        whale = s.whale;
        flyers = s.flyers;
      }
      await page.keyboard.up('KeyW');
      const mean = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +(v / Math.max(1, n)).toFixed(2)]));
      say(`count ${scene}: ${secs} s under way, ${n} samples; drawn at once on average ${JSON.stringify(mean)}; pods ${pods}, whales ${whales}, flights ${flights}`);
      await ctx.close();
    }
  }
  if (only.has('mill')) {
    // The Mill picked from the bar and the pointer on the pale square beside her field (where the guide asks for it, at
    // the scene's own view), then zoomed in on it: the ghost's picture at both.
    const { ctx, page } = await open('bread-mill');
    await page.waitForTimeout(4000);
    const blocks = await page.evaluate(() => document.querySelector('[data-ui="blocks"]')?.textContent ?? null);
    const held = await page.evaluate(() => {
      const e = window.__lc.lights;
      return e && { gold: Math.round(e.gold), mill: e.specials().find((s) => s.piece === 'windmill') ?? null, inBlocks: e.priceInBlocks?.('windmill') ?? null };
    });
    await page.click('[data-item="windmill"]');
    await page.waitForTimeout(400);
    const at = { x: Number(flags.millX ?? 712), y: Number(flags.millY ?? 452) };
    await page.mouse.move(at.x, at.y);
    await page.waitForTimeout(600);
    const g = await page.evaluate(() => window.__lc.ui.debug().ghost);
    say(`mill: Blocks ${blocks}, ${JSON.stringify(held)}; the ghost on the pale square: ${g ? `${g.show.length} piece(s), refused ${JSON.stringify(g.refuse)}` : 'none'}`);
    await page.screenshot({ path: path.join(outDir, 'mill-ghost.png') });
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -240);
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(1500);
    await page.mouse.move(at.x + 2, at.y);
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(outDir, 'mill-ghost-close.png') });
    await ctx.close();
  }
} finally {
  if (errors.length) say(`page errors:\n${errors.join('\n')}`);
  fs.writeFileSync(path.join(outDir, 'log.txt'), log.join('\n') + '\n');
  await browser.close();
  server.kill();
}
