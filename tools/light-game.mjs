#!/usr/bin/env node
/* global requestAnimationFrame, performance */
// (Lighthouses 11) Prepared scenes in the real game, pictured at the helm, with their frame times.
//   tools/turn.sh gpu node tools/light-game.mjs great-lighthouse great-far:off=500 great-lit:at=night [--label a] [--wait 4]
// Pictures: .context/lights11/game/<label>-<scene>[-<params>].png
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags, positional, _ } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/lights11/game');
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  for (const name of positional ?? _) {
    const [scene, params = ''] = name.split(':');
    const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=${scene}${params && `&${params}`}`, { width: 1440, height: 900 });
    try {
      // (--town: a scene with no helm.)
      if (flags.town) await page.waitForFunction(() => document.querySelector('.lc-loading')?.dataset.state !== 'loading' && window.__lc?.lights, null, { timeout: 60000 });
      else await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 60000 });
      await page.waitForTimeout(500);
      if (!flags.town) await page.evaluate((up) => window.__lc.jobs.frame.testInput({ dy: -up }), Number(flags.up ?? 0));
      await page.waitForTimeout(Number(flags.wait ?? 2.5) * 1000);
      const gaps = await page.evaluate(() => new Promise((done) => {
        const out = [];
        let last = performance.now();
        const step = (t) => (out.push(t - last), (last = t), out.length < 120 ? requestAnimationFrame(step) : done(out.slice(5)));
        requestAnimationFrame(step);
      }));
      gaps.sort((a, b) => a - b);
      const s = await page.evaluate(() => { const v = window.__lc.view.stats(); const mid = (k) => { const l = window.__lc.costs().map((c) => c[k]).sort((a, b) => a - b); return [+l[l.length >> 1].toFixed(2), +l[Math.floor(l.length * 0.95)].toFixed(2)]; }; return { draws: v.drawCalls, tri: v.triangles, life: mid(0), render: mid(1) }; });
      console.log(name, 'median', gaps[gaps.length >> 1].toFixed(1), 'p95', gaps[Math.floor(gaps.length * 0.95)].toFixed(1), JSON.stringify(s));
    } catch (e) {
      console.log(name, String(e).split('\n')[0]);
    }
    if (flags.key) {
      // One key pressed, and what is there --after seconds later.
      await page.keyboard.press(flags.key);
      await page.waitForTimeout(Number(flags.after ?? 8) * 1000);
    }
    if (flags.film) {
      // A film skipped as soon as it plays: what the helm has when it is handed back.
      await page.waitForFunction(() => document.documentElement.classList.contains('lc-filming'), null, { timeout: 40000 }).catch(() => console.log('  no film'));
      await page.waitForTimeout(2500);
      await page.keyboard.press('x');
      await page.waitForTimeout(5000);
    }
    await page.screenshot({ path: path.join(OUT, `${flags.label ?? 'a'}-${name.replace(/[:=&]/g, '-')}.png`) });
    if (flags.fire) {
      // One shot where she looks, pictured as it goes.
      await page.evaluate(() => {
        const at = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 720, clientY: 450 }, layer = document.querySelector('[data-ui="job-layer"]');
        layer.dispatchEvent(new window.PointerEvent('pointerdown', at));
        layer.dispatchEvent(new window.PointerEvent('pointerup', at));
      });
      for (let i = 0; i < Number(flags.fire); i++) await page.screenshot({ path: path.join(OUT, `${flags.label ?? 'a'}-${scene}-shot${i}.jpg`), type: 'jpeg', quality: 80 });
    }
    if (flags.hit) {
      // One shot of hers through the rules at the nearest lighthouse, --hit (0 to 1) of the way up it, pictured as it bursts.
      const said = await page.evaluate(async (up) => {
        const load = (p) => import(/* @vite-ignore */ p);
        const { contentOf } = await load('/src/empire/lights/shared/content.ts');
        const guns = contentOf(window.__lc.lights, (await load('/src/life/lights/sea/acts/gun.rules.ts')).default);
        const b = window.__lc.sea.voyage.boat;
        const l = [...window.__lc.lights.lighthouses()].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        const solid = await load('/src/life/lights/fighting/blast/solid.ts');
        const top = solid.solidTop(l.x + 0.01, l.z), y = (top ?? 0) * up;
        const n = [window.__lc.nations?.world].flat().find((q) => q?.id === 'red-sails');
        const met = n && [1, 3, 5].map((h) => solid.inSolid(n.x + 0.6, n.level * 0.8 + h, n.z + 0.5) !== null);
        return { light: l.id, top, fort: met, boat: { x: b.x, z: b.z }, aim: guns?.aim({ x: l.x, z: l.z, y }) ?? null, fired: guns?.fireAt({ x: l.x, z: l.z, y }) ?? null };
      }, Number(flags.hit));
      console.log('  hit', JSON.stringify(said));
      for (let i = 0; i < 44; i++) await page.screenshot({ path: path.join(OUT, `${flags.label ?? 'a'}-${scene}-hit${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 85, clip: { x: 420, y: 60, width: 600, height: 500 } });
    }
    if (flags.round) {
      // Q: its look round.
      await page.evaluate(() => window.__lc.jobs.frame.testInput({ look: true }));
      await page.waitForTimeout(3500);
      await page.screenshot({ path: path.join(OUT, `${flags.label ?? 'a'}-${name.replace(/[:=&]/g, '-')}-round.png`) });
    }
    if (errors.length) console.log('  errors', errors.slice(0, 3));
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
