#!/usr/bin/env node
/* global process, console, window, setTimeout, clearTimeout */
// (Sea 36) The things met at sea in the BUILT game, a picture every so often as she sails, with what their rules say.
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/sea36.mjs --scene swordfish [--dist .context/sea-36/dist]
//        [--out .context/tmp/sea-36] [--at 2,4,6] [--keys KeyW] [--fire swordfish] [--size 1440x900] [--port 5436] [--touch]
//
//   --at    seconds after the helm is up at which a picture is taken; --keys held down all the while
//   --fire  her hand turns the view onto the nearest foe of this owner and clicks
//   --hour  day, dusk, night or dawn
//   --each  an expression run ten times a second till the last picture, with `c('manta')` for what a content offers and
//           `shoot(foe)` for her gun fired where a foe will be: a fight brought to its end in time for its picture
//   --js    an expression whose value is written beside each picture

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/sea-36/dist')), out = path.resolve(ROOT, String(flags.out ?? '.context/tmp/sea-36'));
const port = Number(flags.port ?? 5436), scenes = String(flags.scene).split(','), at = String(flags.at ?? '2,4,6,8').split(',').map(Number);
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
  for (const scene of scenes) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...(flags.touch ? { hasTouch: true, isMobile: true } : {}) });
    await ctx.addInitScript(() => {
      try {
        window.localStorage.setItem('lc:welcomed', '1');
      } catch {
        // no storage
      }
    });
    // (The contents' offers, by name, as they are kept: src/empire/lights/shared/content.ts.)
    await ctx.addInitScript(() => {
      const set = WeakMap.prototype.set;
      WeakMap.prototype.set = function (k, v) {
        if (v instanceof Map && v.has('gun') && v.has('deck')) window.__contents = v;
        return set.call(this, k, v);
      };
      window.c = (name) => window.__contents?.get(name);
      window.shoot = (f) => {
        const b = window.__lc.sea.voyage.boat, T = 0.5 + 0.12 * Math.hypot(f.x - b.x, f.z - b.z), v = f.v ?? 0;
        return window.c('gun').fireAt({ x: f.x + Math.sin(f.yaw ?? 0) * v * T, z: f.z + Math.cos(f.yaw ?? 0) * v * T });
      };
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(`ERROR ${scene}: ${String(e?.stack ?? e).slice(0, 600)}`));
    await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=7${flags.hour ? `&at=${flags.hour}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.sea?.voyage?.helm && !window.document.querySelector('.lc-loading'), null, { timeout: 90_000 });
    // (Seconds of the game's own play, not of the wall: a slow machine takes the same pictures.)
    await page.evaluate(() => {
      const s = (window.__shot = { t0: window.performance.now(), frames: 0 });
      const tick = () => {
        s.frames++;
        window.requestAnimationFrame(tick);
      };
      tick();
    });
    for (const k of String(flags.keys ?? 'KeyW').split('+').filter(Boolean)) await page.keyboard.down(k);
    if (flags.each) await page.evaluate((js) => void window.setInterval(() => (0, window.eval)(js), 100), String(flags.each));
    const start = Date.now(), mouse = [width / 2, height / 2];
    for (const s of at) {
      // (Her hand: the mouse laid on the nearest foe of this owner that holds still, and a click.)
      while (flags.fire && start + s * 1000 - Date.now() > 350) {
        const p = await page.evaluate((owner) => {
          const lc = window.__lc, b = lc.sea.voyage.boat;
          // (Seen through the helm's own eye, as ../eye.ts has it.)
          const e = lc.view.getEyeCamera(), W = window.innerWidth, H = window.innerHeight;
          const P = (q) => {
            const y = (e.yaw * Math.PI) / 180, k = (e.pitch * Math.PI) / 180, tv = Math.tan((e.fov * Math.PI) / 360), th = (tv * W) / H;
            const f = [-Math.sin(y) * Math.cos(k), Math.sin(k), -Math.cos(y) * Math.cos(k)], r = [Math.cos(y), 0, -Math.sin(y)];
            const u = [-r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1]], d = [q.x - e.eye[0], 0.4 - e.eye[1], q.z - e.eye[2]];
            const dot = (v) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], z = dot(f);
            return z <= 0.1 ? [dot(r) > 0 ? W * 2 : -W, H / 2] : [((dot(r) / (z * th) + 1) / 2) * W, ((1 - dot(u) / (z * tv)) / 2) * H];
          };
          const f = lc.lights.foes().filter((q) => q.owner === owner).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
          const still = lc[owner]?.now?.fish?.find((q) => q.phase === 'turn'), at = lc[owner]?.now?.fish ? still : f[0];
          return at ? P(at) : null;
        }, String(flags.fire));
        // (The view turns with the mouse: it is brought round until the fish lies under the crosshair.)
        if (p) {
          const dx = p[0] - width / 2, dy = p[1] - height / 2;
          // (Told as the browser tells it with the pointer held: how far it moved, not where it is.)
          await page.evaluate(([x, y]) => {
            const d = window.document, o = { movementX: x, movementY: y, bubbles: true, pointerType: 'mouse', pointerId: 1, clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 };
            if (d.pointerLockElement) d.dispatchEvent(new window.MouseEvent('mousemove', o));
            else d.elementFromPoint(o.clientX, o.clientY)?.dispatchEvent(new window.PointerEvent('pointermove', o));
          }, [Math.max(-160, Math.min(160, dx * 0.5)), Math.max(-90, Math.min(90, dy * 0.5))]);
          if (flags.debug) console.log(`  off ${dx.toFixed(0)},${dy.toFixed(0)}`);
          if (Math.hypot(dx, dy) < 45) await page.mouse.click(mouse[0], mouse[1]);
        }
        await page.waitForTimeout(80);
      }
      await page.waitForTimeout(Math.max(0, start + s * 1000 - Date.now()));
      const say = await page.evaluate((js) => {
        const b = window.__lc.sea.voyage.boat, s = window.__shot;
        let v;
        try {
          v = js ? (0, window.eval)(js) : null;
        } catch (e) {
          v = String(e);
        }
        return `v${b.speed.toFixed(2)} pace${(b.pace ?? 1).toFixed(2)} fps${((s.frames * 1000) / (window.performance.now() - s.t0)).toFixed(0)} ${v === null ? '' : JSON.stringify(v)}`;
      }, flags.js ? String(flags.js) : null);
      await page.screenshot({ path: path.join(out, `${scene}${flags.tag ? `-${flags.tag}` : ''}-${s}.png`) });
      console.log(`${scene} ${s}s ${say}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
