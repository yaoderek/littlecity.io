#!/usr/bin/env node
/* global requestAnimationFrame, createImageBitmap, OffscreenCanvas, Buffer, setTimeout, performance */
// (Look 07) The missile's blast at set moments, wherever it is asked for, from one opened page: no flight, no waiting.
//   tools/turn.sh gpu node tools/blast-look.mjs --label a --cases wall,air,sea,ground [--times 0,0.05,...] [--full 0.5,2] [--at night]
//   --calm: as reduced motion has it.
//   --cost: what a frame of it takes at 2560x1440 instead of pictures.
// Pictures: .context/tmp/blast/<label>/<case>-<t>.jpg and <case>.jpg (the strip).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/tmp/blast', String(flags.label ?? 'a'));
fs.mkdirSync(OUT, { recursive: true });
const times = String(flags.times ?? '0,0.05,0.1,0.25,0.5,1,2,4,8').split(',').map(Number);
const width = flags.cost ? 2560 : 1440, height = flags.cost ? 1440 : 900;
const server = await startServer();
const browser = await launchBrowser(flags.cost ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []);
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=${flags.scene ?? 'missile-great'}${flags.at ? `&at=${flags.at}` : ''}`, { width, height });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  await new Promise((r) => setTimeout(r, 500));
  const got = await page.evaluate(async ({ cases, times, cost, off, dist, high, calm }) => {
    const [{ showBlast }, { blastNow, setBlast }] = await Promise.all([import('/src/life/lights/sea/missile/blast/blast.show.ts'), import('/src/render/blasts.ts')]);
    const { SLOTS } = await import('/src/world/big/chart.ts');
    const lc = window.__lc, view = lc.view, s = SLOTS.find((q) => q.id === 'great-lighthouse') ?? { x: 896, z: 896 };
    const P = {
      wall: { x: s.x - 4.6, y: 30, z: s.z, dir: [1, 0], wall: true },
      air: { x: s.x - 42, y: 30, z: s.z + 8, dir: [1, 0], wall: false },
      sea: { x: s.x - 124, y: 0.45, z: s.z + 60, dir: [1, 0], wall: false },
      ground: { x: s.x - 17, y: 9, z: s.z + 3, dir: [1, 0], wall: false },
    };
    const out = [], next = () => new Promise((r) => requestAnimationFrame(r)), said = [];
    let id = 9000;
    for (const c of cases) {
      const p = { id: ++id, colours: [[0.95, 0.92, 0.86], [0.72, 0.25, 0.22], [0.88, 0.84, 0.78]], few: false, calm, ...P[c] };
      const eye = [p.x - p.dir[0] * dist * 0.92, p.y * 0.6 + high, p.z - p.dir[1] * dist + (p.dir[0] ? dist * 0.4 : 0)];
      p.eye = eye;
      const ty = p.y + 5, dx = p.x - eye[0], dz = p.z - eye[2];
      const pose = { eye, yaw: ((Math.atan2(-dx, -dz) * 180) / Math.PI + 360) % 360, pitch: (Math.atan2(ty - eye[1], Math.hypot(dx, dz)) * 180) / Math.PI, fov: 66, stream: [p.x, p.z, 0] };
      const was = view.setEyeCamera.bind(view);
      view.setEyeCamera = () => was(pose);
      showBlast(view.stage, p, 0);
      for (let i = 0; i < (off); i++) await next();
      for (const t of times) {
        showBlast(view.stage, p, t);
        if (cost) {
          const gl = view.canvas.getContext('webgl2'), px = new Uint8Array(4), told = blastNow(), res = { with: [], without: [] };
          // (By turns, so what else the Mac does falls on both.)
          for (let round = 0; round < 6; round++) for (const how of ['with', 'without']) {
            setBlast(how === 'with' ? told : null);
            let a = 0;
            for (let i = 0; i < 10; i++) {
              if (how === 'with') showBlast(view.stage, p, t + i * 0.001);
              await next();
              gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
              const b = performance.now();
              if (i > 1) res[how].push(b - a);
              a = b;
            }
          }
          setBlast(told);
          const mid = (q) => q.sort((a, b) => a - b)[q.length >> 1];
          said.push(`${c} ${t}: with ${mid(res.with).toFixed(1)} ms a frame, without ${mid(res.without).toFixed(1)}`);
          continue;
        }
        await next();
        await next();
        const b = await createImageBitmap(view.canvas), k = new OffscreenCanvas(b.width, b.height);
        k.getContext('2d').drawImage(b, 0, 0);
        const u = new Uint8Array(await (await k.convertToBlob({ type: 'image/jpeg', quality: 0.93 })).arrayBuffer());
        let q = '';
        for (let i = 0; i < u.length; i += 8192) q += String.fromCharCode(...u.subarray(i, i + 8192));
        out.push([c, t, window.btoa(q)]);
      }
      view.setEyeCamera = was;
    }
    return { out, said };
  }, { cases: String(flags.cases ?? 'wall').split(','), times, cost: !!flags.cost, calm: !!flags.calm, off: Number(flags.settle ?? 60), dist: Number(flags.dist ?? 40), high: Number(flags.high ?? 13) });
  for (const l of got.said) console.log(l);
  for (const [c, t, b] of got.out) fs.writeFileSync(path.join(OUT, `${c}-${t}.jpg`), Buffer.from(b, 'base64'));
  for (const c of new Set(got.out.map((o) => o[0]))) {
    const ins = times.flatMap((t) => ['-i', path.join(OUT, `${c}-${t}.jpg`)]), n = times.length, w = Math.min(3, n), rows = Math.ceil(n / w);
    const lay = times.map((_, i) => `${(i % w) * 854}_${Math.floor(i / w) * 534}`).join('|');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', `${times.map((_, i) => `[${i}]scale=854:534[a${i}]`).join(';')};${times.map((_, i) => `[a${i}]`).join('')}xstack=inputs=${n}:layout=${lay}:fill=black`, '-frames:v', '1', path.join(OUT, `${c}.jpg`)]);
    void rows;
  }
  console.log('errors', errors.slice(0, 6).map((e) => e.slice(0, 900)));
} finally {
  await browser.close();
  server.close();
}
