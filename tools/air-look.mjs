#!/usr/bin/env node
/* global requestAnimationFrame, createImageBitmap, OffscreenCanvas, Buffer, performance */
// (Look 07) The clouds in the world, from set eyes, from one opened page.
//   tools/turn.sh gpu node tools/air-look.mjs --label a [--at dusk] [--views fly,helm,in,over,town,far] [--cost]
//   --calm: with reduced motion. --scene: another scene to look from (one that takes the helm).
//   --cost: what they take at 2560x1440: drawn seventeen times over against once (a frame is never shown to take less than the
//   screen's own 16.7 ms, so with and without tells nothing where there is time to spare), and with against without.
// Pictures: .context/tmp/air/<label>/<view>.jpg
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/tmp/air', String(flags.label ?? 'a'));
fs.mkdirSync(OUT, { recursive: true });
const width = flags.cost ? 2560 : 1440, height = flags.cost ? 1440 : 900;
const server = await startServer();
const browser = await launchBrowser(flags.cost ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []);
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=${flags.scene ?? 'missile-great'}${flags.at ? `&at=${flags.at}` : ''}`, { width, height, ...(flags.calm ? { reducedMotion: 'reduce' } : {}) });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  const got = await page.evaluate(async ({ views, cost, settle, move }) => {
    const [{ SLOTS }, air] = await Promise.all([import('/src/world/big/chart.ts'), import('/src/render/air.ts')]);
    const lc = window.__lc, view = lc.view, s = SLOTS.find((q) => q.id === 'great-lighthouse'), boat = lc.sea.boat(), next = () => new Promise((r) => requestAnimationFrame(r));
    const look = (eye, to, fov = 68) => {
      const dx = to[0] - eye[0], dy = to[1] - eye[1], dz = to[2] - eye[2];
      return { eye, yaw: ((Math.atan2(-dx, -dz) * 180) / Math.PI + 360) % 360, pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI, fov, stream: [to[0], to[2], 0] };
    };
    const out = [], said = [], was = view.setEyeCamera.bind(view), dx = s.x - boat.x, dz = s.z - boat.z, l = Math.hypot(dx, dz), f = [dx / l, dz / l], home = lc.shape().world;
    void home;
    const at = (along, across, y) => [boat.x + f[0] * along - f[1] * across, y, boat.z + f[1] * along + f[0] * across];
    const P = {
      helm: () => look(at(-9, 0, 4.6), [s.x, 26, s.z]),
      fly: () => look(at(-30, 24, 27), [s.x, 24, s.z], 74),
      low: () => look(at(20, -30, 12), [s.x, 30, s.z], 74),
      over: () => look(at(-20, 0, 52), [s.x, 6, s.z], 60),
      head: () => look(at(62, 26, 40), [s.x, 48, s.z], 60),
    };
    for (const v of views) {
      let pose = P[v]?.() ?? null;
      const l0 = lc.lights, fire = l0?.plan?.landing?.fire ?? l0?.g?.plan?.landing?.fire ?? { x: 512, z: 512 };
      const zoom = { town: 2.2, wide: 0.9, far: 0.62 }[v];
      if (v === 'in' || v === 'near' || v === 'edge') {
        // (To the nearest one with body: before it, at its edge, in its middle; asked twice, it drifts.)
        pose = look(at(0, 0, 27), [s.x, 27, s.z], 74);
        view.setEyeCamera = () => was(pose);
        for (let k = 0; k < 14; k++) await next();
        const b = view.airNow().body, off = { near: 46, edge: 15, in: 3 }[v];
        if (b) {
          const bx = b[0] - s.x, bz = b[2] - s.z, bl = Math.hypot(bx, bz);
          pose = look([b[0] + (bx / bl) * off, b[1], b[2] + (bz / bl) * off], [s.x, b[1], s.z], 74);
          for (let k = 0; k < 6; k++) await next();
        }
      }
      const off = l0 && zoom ? () => (was(null), view.setCamera({ target: [fire.x, 0.5, fire.z], zoom })) : () => was(pose);
      view.setEyeCamera = off;
      for (let i = 0; i < settle; i++) await next();
      said.push(`${v}: ${JSON.stringify(view.airNow?.())}`);
      if (cost) {
        const gl = view.canvas.getContext('webgl2'), px = new Uint8Array(4), told = air.airNow(), res = { with: [], without: [], many: [] };
        // (`--move`: to and fro at a missile's speed, so the streaks are there too.)
        if (move && pose) {
          const mid = pose, t0 = performance.now(), ry = (mid.yaw * Math.PI) / 180;
          view.setEyeCamera = () => {
            const d = 7 * Math.sin(((performance.now() - t0) / 1000) * 6);
            return was({ ...mid, eye: [mid.eye[0] - Math.sin(ry) * d, mid.eye[1], mid.eye[2] - Math.cos(ry) * d] });
          };
        }
        // (By turns, so what else the Mac does falls on both.)
        for (let round = 0; round < 8; round++) for (const how of ['with', 'without', 'many']) {
          air.setAir(how === 'with' ? told : how === 'many' ? { ...told, heads: told.heads, again: 17 } : null);
          await next(); await next();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          let a = performance.now();
          for (let i = 0; i < 16; i++) {
            await next();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            const b = performance.now();
            res[how].push(b - a);
            a = b;
          }
        }
        air.setAir(told);
        const mid = (q) => q.sort((a, b) => a - b)[q.length >> 1];
        const m = mid(res.many), w = mid(res.with);
        said.push(`${v}: THEY TAKE ${((m - w) / 16).toFixed(2)} ms at most ${((m - mid(res.without)) / 17).toFixed(2)} (${m.toFixed(1)} for seventeen)`);
        said.push(`${v}: with ${mid(res.with).toFixed(2)} ms, without ${mid(res.without).toFixed(2)} ms, ${JSON.stringify(view.airNow?.())}`);
        continue;
      }
      if (v === 'thru') {
        // (Through the nearest one with body at the missile's own speed, pictured many times on the way.)
        pose = look(at(0, 0, 27), [s.x, 27, s.z], 78);
        view.setEyeCamera = () => was(pose);
        for (let k = 0; k < 14; k++) await next();
        const b = view.airNow().body, bx = s.x - b[0], bz = s.z - b[2], bl = Math.hypot(bx, bz), t0 = performance.now(), pics = [];
        while (pics.length < 9) {
          const t = (performance.now() - t0) / 1000, d = -50 + t * 46;
          pose = look([b[0] + (bx / bl) * d, b[1] + 1, b[2] + (bz / bl) * d], [b[0] + (bx / bl) * (d + 60), b[1], b[2] + (bz / bl) * (d + 60)], 78);
          await next();
          if (t > 0.25 + pics.length * 0.2) pics.push(createImageBitmap(view.canvas, { resizeWidth: 854, resizeHeight: 534 }));
        }
        const c = new OffscreenCanvas(854 * 3, 534 * 3), g = c.getContext('2d');
        for (let i = 0; i < 9; i++) g.drawImage(await pics[i], (i % 3) * 854, Math.floor(i / 3) * 534);
        const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer());
        let q = '';
        for (let i = 0; i < u.length; i += 8192) q += String.fromCharCode(...u.subarray(i, i + 8192));
        out.push([v, window.btoa(q)]);
        continue;
      }
      const b = await createImageBitmap(view.canvas), k = new OffscreenCanvas(b.width, b.height);
      k.getContext('2d').drawImage(b, 0, 0);
      const u = new Uint8Array(await (await k.convertToBlob({ type: 'image/jpeg', quality: 0.93 })).arrayBuffer());
      let q = '';
      for (let i = 0; i < u.length; i += 8192) q += String.fromCharCode(...u.subarray(i, i + 8192));
      out.push([v, window.btoa(q)]);
    }
    return { out, said };
  }, { views: String(flags.views ?? 'fly,low,helm,over,head,near,edge,in,wide,thru').split(','), cost: !!flags.cost, move: !!flags.move, settle: Number(flags.settle ?? 60) });
  for (const l of got.said) console.log(l);
  for (const [v, b] of got.out) fs.writeFileSync(path.join(OUT, `${v}.jpg`), Buffer.from(b, 'base64'));
  got.out = got.out.filter(([v]) => v !== 'thru');
  if (got.out.length > 1) {
    const ins = got.out.flatMap(([v]) => ['-i', path.join(OUT, `${v}.jpg`)]), n = got.out.length;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', `${got.out.map((_, i) => `[${i}]scale=854:534[a${i}]`).join(';')};${got.out.map((_, i) => `[a${i}]`).join('')}xstack=inputs=${n}:layout=${got.out.map((_, i) => `${(i % 3) * 854}_${Math.floor(i / 3) * 534}`).join('|')}:fill=black`, '-frames:v', '1', path.join(OUT, 'all.jpg')]);
  }
  console.log('errors', errors.slice(0, 6).map((e) => String(e).slice(0, 1200)));
} finally {
  await browser.close();
  server.close();
}
