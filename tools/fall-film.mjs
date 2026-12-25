#!/usr/bin/env node
/* global setTimeout, requestAnimationFrame, performance, createImageBitmap, OffscreenCanvas, Buffer */
// (Fighting 39) What falls when what it stood on goes: a blast set off at a point, filmed from a fixed eye, 8 pictures a second.
//   tools/turn.sh gpu node tools/fall-film.mjs --scene missile --at x,y,z --size 3 --eye dx,dy,dz --label a [--seconds 6]
// `--nuke` the missile's blast (`--size` its size), else a shell's (`--power`). `--find flag` blasts under the nearest one to `--at`.
// Pictures: .context/tmp/fall/<label>/f<nn>.jpg, strip.jpg; prints the frames' times and how many blocks are left hanging.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const label = String(flags.label ?? 'a'), OUT = path.join(ROOT, '.context/tmp/fall', label);
const three = (s, d) => (s === undefined ? d : String(s).split(',').map(Number));
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const t0 = Date.now();
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=${flags.scene ?? 'missile'}`, { width, height });
  await page.waitForFunction(() => window.__lc?.sea && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 1500));
  console.log('open', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const r = await page.evaluate(async ({ at, iron, eye, size, power, nuke, find, seconds, every, wait, twice }) => {
    const lc = window.__lc, w = lc.world(), view = lc.view;
    const stands = await import('/src/world/stands.ts'), grid = await import('/src/core/grid.ts'), drops = await import('/src/life/mischief/drops.ts').catch(() => null);
    const f0 = view.streamFocus?.() ?? [0, 0];
    at ??= [f0[0], 0, f0[1]];
    if (iron) {
      // (`--iron x,y,z`: a point of the Iron City's own map, told by the gate towers' flags.)
      const f = [...w.blocks].filter(([, b]) => b.kind === 'flag').map(([c]) => [grid.keyX(c), grid.keyZ(c)]).filter(([x, z]) => Math.hypot(x - 811, z - 429) < 40);
      const x0 = Math.min(...f.map((q) => q[0])) - 13, z0 = Math.max(...f.map((q) => q[1])) - 65;
      at = [iron[0] + x0, iron[1], iron[2] + z0];
    }
    let p = at;
    if (find) {
      let best = Infinity, c0 = null;
      for (const [c, b] of w.blocks) if (b.kind === find && grid.keyY(c) > 0 && w.blocks.has(c - 4096)) {
        const d = Math.hypot(grid.keyX(c) - at[0], grid.keyZ(c) - at[2]);
        if (d < best) [best, c0] = [d, c];
      }
      if (c0 === null) return { none: true };
      p = [grid.keyX(c0) + 0.5, (grid.keyY(c0) - 1) * 0.8 + 0.4, grid.keyZ(c0) + 0.5];
    }
    const before = stands.hanging(w, lc.terrain()).length;
    const set = view.setEyeCamera.bind(view), from = [p[0] + eye[0], p[1] + eye[1], p[2] + eye[2]], d = [-eye[0], 0.8 - eye[1], -eye[2]];
    view.setEyeCamera = () => undefined;
    // (The eye looks along (-sin yaw, -cos yaw), degrees.)
    const pose = { eye: from, yaw: (Math.atan2(-d[0], -d[2]) * 180) / Math.PI, pitch: (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI, fov: 45, stream: [p[0], p[2], 0] };
    set(pose);
    const t1 = performance.now();
    await new Promise((done) => { const f = () => (performance.now() - t1 > wait * 1000 && view.expectWhole?.() !== false || performance.now() - t1 > 15000 ? done() : requestAnimationFrame(f)); f(); });
    const pics = [], gaps = [];
    const go = () => (nuke ? lc.mischief.nukeNow(p, undefined, size) : lc.mischief.blastNow(p, power));
    await new Promise((done) => {
      let begun = 0, last = 0, next = 0, banged = 0;
      const step = (now) => {
        begun ||= now;
        const t = (now - begun) / 1000;
        if (last) gaps.push([t, now - last]);
        last = now;
        if (t >= next) {
          next += every;
          pics.push(createImageBitmap(view.canvas));
        }
        if (banged === 0 && t > 0.3) {
          banged = 1;
          go();
        }
        if (twice && banged === 1 && t > twice) {
          banged = 2;
          go();
        }
        if (t > seconds) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const out = [];
    for (const q of pics) {
      const b = await q, c = new OffscreenCanvas(b.width, b.height);
      c.getContext('2d').drawImage(b, 0, 0);
      const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 })).arrayBuffer());
      let s = '';
      for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192));
      out.push(window.btoa(s));
    }
    const left = stands.hanging(lc.world(), lc.terrain());
    return { out, gaps, p, before, left: left.length, some: left.slice(0, 6).map((c) => `${lc.world().blocks.get(c).kind} ${grid.keyX(c)},${grid.keyY(c)},${grid.keyZ(c)}`), pieces: drops?.dropsOf?.(view.stage).live };
  }, { at: three(flags.at, null), iron: three(flags.iron, null), eye: three(flags.eye, [9, 5, 9]), size: Number(flags.size ?? 1), power: Number(flags.power ?? 1), nuke: !!flags.nuke, find: flags.find ?? null, seconds: Number(flags.seconds ?? 6), every: Number(flags.every ?? 0.125), wait: Number(flags.wait ?? 3), twice: Number(flags.twice ?? 0) });
  if (r.none) throw new Error('none found');
  r.out.forEach((b, i) => fs.writeFileSync(path.join(OUT, `f${String(i).padStart(2, '0')}.jpg`), Buffer.from(b, 'base64')));
  const g = r.gaps.map((q) => q[1]).sort((a, b) => a - b);
  console.log('at', r.p.join(','), 'hanging before', r.before, 'after', r.left, r.some.join(' | '), 'pieces', r.pieces);
  console.log('frames', g.length, 'median', g[g.length >> 1].toFixed(1), 'p95', g[Math.floor(g.length * 0.95)].toFixed(1), 'worst', g.slice(-5).map((x) => x.toFixed(0)).join(' '), 'over 34', g.filter((x) => x > 34).length, 'over 50', g.filter((x) => x > 50.5).length);
  console.log('errors', errors.slice(0, 5));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'f%02d.jpg'), '-vf', `scale=480:-1,tile=6x${Math.ceil(r.out.length / 6)}`, '-frames:v', '1', path.join(OUT, 'strip.jpg')]);
} finally {
  await browser.close();
  server.close();
}
