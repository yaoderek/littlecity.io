#!/usr/bin/env node
/* global process, console, window, setTimeout, clearTimeout, requestAnimationFrame */
// (Sea 49) The moment an area is discovered, in the BUILT game: she sails straight on (W held) till it comes.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/new-area.mjs --dist <built> --out <folder> [--scene new-area]
//        [--at -0.5,0.4,1,1.7,2.6,4]   seconds after it is discovered at which a picture is taken (under 0: before)
//        [--times]                     no pictures: every frame's length in the five seconds before it and the six after
//        [--map]                       then M: the map at the helm, and the town's
//        [--size 1440x900] [--touch] [--port 5437] [--lang de]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist)), out = path.resolve(ROOT, String(flags.out));
const port = Number(flags.port ?? 5437), scene = String(flags.scene ?? 'new-area'), at = String(flags.at ?? '-0.5,0.4,1,1.7,2.6,4').split(',').map(Number);
const [width, height] = String(flags.size ?? '1440x900').split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(t), resolve()));
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...(flags.touch ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript(() => {
    window.localStorage.setItem('lc:welcomed', '1');
    const set = WeakMap.prototype.set;
    WeakMap.prototype.set = function (k, v) {
      if (v instanceof Map && v.has('gun') && v.has('deck')) window.__contents = v;
      return set.call(this, k, v);
    };
    // Every frame's length, and when the area was discovered.
    window.__frames = [];
    let last = 0, was = -1;
    const tick = (t) => {
      const areas = window.__contents?.get('areas'), n = areas?.map ? areas.found : -1;
      if (window.__lc?.sea?.voyage?.helm && was >= 0 && n > was && !window.__at) window.__at = t;
      was = n;
      if (last) window.__frames.push([t, t - last]);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`ERROR ${String(e?.stack ?? e).slice(0, 600)}`));
  await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=7${flags.lang ? `&lang=${flags.lang}` : ''}${flags.hour ? `&at=${flags.hour}` : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea?.voyage?.helm && !window.document.querySelector('.lc-loading'), null, { timeout: 90_000 });
  const state = () => page.evaluate(() => { const b = window.__lc.sea.voyage.boat, a = window.__contents.get('areas'); return { x: Math.round(b.x), z: Math.round(b.z), area: a.map?.at(b.x, b.z), found: a.found, of: a.map?.list.length, gold: Math.round(window.__lc.lights?.empire?.gold ?? 0) }; });
  console.log('helm', JSON.stringify(await state()));
  await page.keyboard.down('KeyW');
  const before = at.filter((s) => s < 0), after = at.filter((s) => s >= 0);
  if (!flags.times && before.length) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(out, 'before.png') });
  }
  // (A phone has no key held: she is laid just inside instead.)
  if (flags.touch) await page.evaluate(() => {
    const v = window.__lc.sea.voyage, a = window.__contents.get('areas'), b = v.boat, h = (b.heading * Math.PI) / 180, home = a.map.at(b.x, b.z);
    for (let d = 1; d < 120; d++) {
      const x = b.x - Math.sin(h) * d, z = b.z - Math.cos(h) * d;
      if (a.map.at(x, z) !== home) return v.travel({ x: x - Math.sin(h) * 2, z: z - Math.cos(h) * 2, heading: b.heading });
    }
  });
  await page.waitForFunction(() => window.__at, null, { timeout: 120_000, polling: 30 });
  if (flags.times) {
    await page.waitForTimeout(6200);
    const f = await page.evaluate(() => window.__frames.map(([t, d]) => [(t - window.__at) / 1000, d]));
    const say = (name, a, b) => {
      const d = f.filter(([t]) => t >= a && t < b).map(([, ms]) => ms).sort((p, q) => p - q);
      console.log(`${name}: ${d.length} frames, middle ${d[d.length >> 1]?.toFixed(1)}, 95th ${d[Math.floor(d.length * 0.95)]?.toFixed(1)}, worst ${d.slice(-5).map((v) => v.toFixed(1)).join(' ')} ms, over 25: ${d.filter((v) => v > 25).length}`);
    };
    say('5 s before', -5, 0);
    say('first 0.3 s', -0.02, 0.3);
    say('0.3-6 s', 0.3, 6);
  } else {
    for (const s of after) {
      await page.waitForFunction((v) => window.performance.now() - window.__at >= v * 1000, s, { polling: 10 });
      await page.screenshot({ path: path.join(out, `at-${s}.png`) });
      console.log(s, JSON.stringify(await state()));
    }
  }
  await page.keyboard.up('KeyW');
  if (flags.map) {
    await page.waitForTimeout(1500);
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(out, 'map-helm.png') });
  }
} finally {
  await browser.close();
  server.kill();
}
