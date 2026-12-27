#!/usr/bin/env node
/* global requestAnimationFrame, performance */
// (Look 09) Prepared scenes of a BUILT game as a player sees them, page and buttons and all, at the hours asked for.
//   npx vite build --outDir .context/tmp/dist-now          (through tools/turn.sh heavy)
//   tools/turn.sh gpu node tools/scene-look.mjs --dist .context/tmp/dist-now --label now --scenes town,dusk [--at day,dusk,night]
//        [--wait 3] [--width 1440 --height 900] [--js "<code run in the page once it is up>"] [--zoom 2,0.8] [--clip x,y,w,h] [--frames] [--strip n,ms]
// Pictures: .context/tmp/look/<label>/<scene>-<hour>.png. One page is open at a time. --frames: how long the frames were, camera still.
import fs from 'node:fs';
import path from 'node:path';
import { preview } from 'vite';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? 'dist'));
const OUT = path.join(ROOT, '.context/tmp/look', String(flags.label ?? 'now'));
fs.mkdirSync(OUT, { recursive: true });
const hours = String(flags.at ?? 'day').split(','), zooms = flags.zoom ? String(flags.zoom).split(',').map(Number) : [0];
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
const clip = flags.clip ? (([x, y, w, h]) => ({ x, y, width: w, height: h }))(String(flags.clip).split(',').map(Number)) : undefined;
const server = await preview({ root: ROOT, configFile: path.join(ROOT, 'vite.config.ts'), logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 5900 + Math.floor(Math.random() * 90) } });
const url = server.resolvedUrls.local[0].replace(/\/$/, '');
const browser = await launchBrowser();
try {
  for (const scene of String(flags.scenes ?? 'town').split(',')) {
    const t0 = Date.now();
    const { page, errors } = await openPage(browser, `${url}/?empire=new&ready=${scene}&seed=7`, { width, height });
    try {
      await page.waitForFunction(() => window.__lc?.lights && window.__lc.ui && document.querySelector('.lc-loading')?.dataset.state !== 'loading' && !window.__lc.jobs?.frame?.gliding, null, { timeout: 90000 });
      await page.waitForTimeout(Number(flags.wait ?? 3) * 1000);
      if (flags.js) console.log(scene, JSON.stringify(await page.evaluate(String(flags.js))));
      for (const at of hours) {
        await page.evaluate((h) => h !== 'as' && window.__lc.signals.hold(h), at);
        for (const z of zooms) {
          if (z) await page.evaluate((zoom) => window.__lc.view.setCamera({ zoom }), z);
          await page.waitForTimeout(2200);
          const name = `${scene}-${at}${z ? `-z${z}` : ''}`;
          const [n, ms] = flags.strip ? String(flags.strip).split(',').map(Number) : [1, 0];
          for (let i = 0; i < n; i++) {
            await page.screenshot({ path: path.join(OUT, `${name}${n > 1 ? `-${i}` : ''}.png`), clip });
            if (ms) await page.waitForTimeout(ms);
          }
          if (flags.frames) console.log(name, await page.evaluate(() => new Promise((r) => {
            const g = [], end = performance.now() + 3000;
            let last = 0;
            const f = (t) => {
              if (last) g.push(t - last);
              last = t;
              if (performance.now() < end) return void requestAnimationFrame(f);
              g.sort((a, b) => a - b);
              r(`median ${g[g.length >> 1].toFixed(1)} p95 ${g[Math.floor(g.length * 0.95)].toFixed(1)} worst ${g.at(-1).toFixed(1)}`);
            };
            requestAnimationFrame(f);
          })));
        }
      }
    } catch (e) {
      console.log(scene, 'FAILED', String(e).slice(0, 200));
      await page.screenshot({ path: path.join(OUT, `${scene}-failed.png`) }).catch(() => {});
    }
    console.log(scene, `${((Date.now() - t0) / 1000).toFixed(0)} s`, errors.slice(0, 3).map((e) => String(e).slice(0, 300)));
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}
