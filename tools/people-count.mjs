#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, requestAnimationFrame, MutationObserver, PointerEvent */
// (Platform 27) How many people a scene of the BUILT game has, and who drew them. Through tools/turn.sh gpu only,
// after a `npx vite build --minify false` into the folder named:
//
//   tools/turn.sh gpu node tools/people-count.mjs [--dist dist] [--port 5397] [--scenes home,harbour-full]
//        [--seconds 30] [--every 10] [--shots dir] [--label now] [--dpr 1] [--sites] [--pan v] [--zoom z]
//
// Every `every` seconds after the loader went, for each scene:
//   - the crowd (src/life/people, `window.__lcPeople`): people made, shown, out of doors, at home, leaving;
//   - every figure drawn by `stage.spawnMesh` (the five pieces of a person come as five handles), found by
//     the stack of the call that made it (--sites: the call sites with their live and shown counts);
//   - with --shots, a picture.
// `--pan v`: the builder's camera dragged across at v CSS pixels a second through the window (a player looking
// round), to see people appear and go as the view moves.
//
// The stack of each spawn is taken only here (the wrap below), so a run of this tool is not a speed reading.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5397);
const seconds = Number(flags.seconds ?? 30);
const every = Number(flags.every ?? 10);
const label = flags.label ?? 'now';
const shots = flags.shots ? path.resolve(ROOT, flags.shots) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const SCENES = { home: '?empire=new&seed=7', free: '?seed=7' };
const names = String(flags.scenes ?? 'home').split(',');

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
try {
  for (const name of names) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(flags.dpr ?? 1) });
    await ctx.addInitScript(() => {
      try {
        window.localStorage.setItem('lc:welcomed', '1');
      } catch {
        // no storage
      }
      const w = window;
      w.__pc = { done: 0, live: new Map(), wrapped: false };
      // The site of a spawn: the first frames of its stack below this wrap.
      const siteOf = () => {
        const lines = String(new Error().stack).split('\n').slice(3, 12).filter((l) => !/<anonymous>/.test(l));
        return lines.slice(0, 4).map((l) => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/assets\//, '').replace(/\)$/, '')).join(' < ');
      };
      const wrap = (lc) => {
        const stage = lc?.view?.stage;
        if (!stage || w.__pc.wrapped) return;
        w.__pc.wrapped = true;
        const real = stage.spawnMesh.bind(stage);
        stage.spawnMesh = (mesh, at) => {
          const h = real(mesh, at);
          const rec = { site: siteOf(), shown: true, y: at?.[13] ?? 0, s: Math.abs(at?.[0] ?? 1) + Math.abs(at?.[1] ?? 0) + Math.abs(at?.[2] ?? 0) };
          w.__pc.live.set(h, rec);
          const rel = h.release.bind(h), vis = h.setVisible.bind(h), mat = h.setMatrix.bind(h);
          h.release = () => {
            w.__pc.live.delete(h);
            rel();
          };
          h.setVisible = (v) => {
            rec.shown = v;
            vis(v);
          };
          h.setMatrix = (m) => {
            rec.y = m[13];
            rec.s = Math.abs(m[0]) + Math.abs(m[1]) + Math.abs(m[2]);
            mat(m);
          };
          return h;
        };
      };
      let lcValue;
      Object.defineProperty(w, '__lc', {
        configurable: true,
        get: () => lcValue,
        set: (v) => {
          lcValue = v;
          wrap(v);
        },
      });
      const watch = () => {
        const el = document.querySelector('.lc-loading');
        if (!el) return false;
        new MutationObserver(() => {
          if (el.dataset.state === 'done' && !w.__pc.done) w.__pc.done = performance.now();
        }).observe(el, { attributes: true });
        return true;
      };
      if (!watch()) document.addEventListener('DOMContentLoaded', watch);
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const url = `http://127.0.0.1:${port}/${SCENES[name] ?? `?empire=new&ready=${name}&seed=7`}`;
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__pc.done > 0, null, { timeout: 90000, polling: 100 });
    console.log(`\n== ${name} (${label})`);
    // --zoom z: the builder's camera brought to this zoom where it looks (people are small at the scenes' own).
    if (flags.zoom) await page.evaluate((z) => {
      const v = window.__lc.view;
      v.setCamera({ ...v.getCamera(), zoom: z });
    }, Number(flags.zoom));
    if (flags.pan) {
      const v = Number(flags.pan);
      void page.evaluate((v) => {
        const el = document.querySelector('canvas');
        const r = el.getBoundingClientRect();
        const y = r.height / 2;
        let x = r.width * 0.75;
        const fire = (type, b) => el.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, buttons: b, pointerId: 1, bubbles: true, pointerType: 'mouse' }));
        fire('pointerdown', 1);
        let last = performance.now();
        const step = (t) => {
          x -= (v * (t - last)) / 1000;
          last = t;
          if (x < r.width * 0.1) {
            fire('pointerup', 0);
            x = r.width * 0.75;
            fire('pointerdown', 1);
          } else fire('pointermove', 1);
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, v);
    }
    for (let t = 0; t <= seconds; t += every) {
      if (t > 0) await page.waitForTimeout(every * 1000);
      const r = await page.evaluate(() => {
        const crowd = window.__lcPeople;
        const ps = crowd?.people ?? [];
        const by = {};
        for (const p of ps) by[p.mode] = (by[p.mode] ?? 0) + 1;
        const sites = new Map();
        for (const rec of window.__pc.live.values()) {
          const s = sites.get(rec.site) ?? { live: 0, shown: 0 };
          s.live++;
          if (rec.shown && rec.y > -50 && rec.s > 1e-6) s.shown++;
          sites.set(rec.site, s);
        }
        const cam = window.__lc?.view?.getCamera?.();
        return {
          crowd: { made: ps.length, shown: ps.filter((p) => p.visible && p.mode !== 'home' && p.mode !== 'gone').length, leaving: ps.filter((p) => p.leaving && p.mode !== 'gone').length, by },
          handles: window.__pc.live.size,
          sites: [...sites].sort((a, b) => b[1].live - a[1].live),
          cam: cam ? { x: Math.round(cam.target[0]), z: Math.round(cam.target[2]), zoom: +cam.zoom.toFixed(2) } : null,
        };
      });
      console.log(`t=${t}s cam ${JSON.stringify(r.cam)} crowd made ${r.crowd.made}, shown ${r.crowd.shown}, leaving ${r.crowd.leaving} ${JSON.stringify(r.crowd.by)}; spawned handles ${r.handles}`);
      if (flags.sites) for (const [site, s] of r.sites.slice(0, 25)) console.log(`   ${String(s.live).padStart(5)} live ${String(s.shown).padStart(5)} shown  ${site}`);
      if (shots) await page.screenshot({ path: path.join(shots, `${label}-${name}-${t}.png`) });
    }
    if (errors.length) console.log('page errors:', errors.slice(0, 5));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
