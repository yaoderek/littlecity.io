#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, requestAnimationFrame */
// (Platform 18) The Empire on a small JS heap: does it crash? A browser started with the page's JS heap capped
// (`--js-flags=--max-old-space-size=<mb>`), a fresh empire at ×2, then building (a house a second round her fire)
// and sailing at the helm, for `seconds` in all. Prints the heap and the renderer's memory as it goes, and whether
// the page crashed or threw. In the BUILT game, through tools/turn.sh gpu only:
//
//   tools/turn.sh gpu node tools/low-memory.mjs --dist dir [--port 5393] [--cap 512] [--seconds 120] [--scale 2]
//        [--url '?empire=new&ready=highlands&seed=7'] [--retained] [--snapshot file] [--build 0]
//
// (Platform 21) --retained: what is still alive at the end that was made since she set sail, by the function that made
// it and two callers (V8's sampling heap profiler, live objects only): what grows as she sails.
//
// (Platform 22) --snapshot file: a heap snapshot at the end, after collections, into the file (read it with
// tools/heap-paths.mjs --file). --build s: seconds spent building (a third of the run when not given).

import { spawn, execFileSync } from 'node:child_process';
import path from 'node:path';
import { chromium } from 'playwright';
import { parseArgs, ROOT } from './lib/vite.mjs';
import { saveSnapshot } from './lib/heap-snapshot.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const cap = Number(flags.cap ?? 512);
const seconds = Number(flags.seconds ?? 120);
const scale = Number(flags.scale ?? 2);
const url = `http://127.0.0.1:${port}/${flags.url ?? '?empire=new&seed=7'}&quality=auto`;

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

// tools/lib/browser.mjs's switches (the real GPU through ANGLE on a Mac), and the heap cap.
const ANGLE = process.platform === 'darwin' ? 'metal' : 'swiftshader';
const browser = await chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', `--use-angle=${ANGLE}`, '--enable-unsafe-swiftshader', `--js-flags=--max-old-space-size=${cap}`] });
const MB = (b) => `${(b / 1048576).toFixed(0)} MB`;
let crashed = false;
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale, ...(flags.phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
  });
  const page = await ctx.newPage();
  page.on('crash', () => (crashed = true));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  const bs = await browser.newBrowserCDPSession();
  const renderer = async () => {
    try {
      const { processInfo } = await bs.send('SystemInfo.getProcessInfo');
      let b = 0;
      for (const p of processInfo) if (p.type === 'renderer') b += Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)], { encoding: 'utf8' }).trim() || 0) * 1024;
      return b;
    } catch {
      return 0;
    }
  };
  const t0 = performance.now();
  const at = () => ((performance.now() - t0) / 1000).toFixed(0).padStart(4);
  let peakHeap = 0, peakRss = 0;
  const sample = async (what) => {
    if (crashed) return;
    const u = await cdp.send('Runtime.getHeapUsage').catch(() => null);
    const r = await renderer();
    if (u) peakHeap = Math.max(peakHeap, u.usedSize);
    peakRss = Math.max(peakRss, r);
    console.log(`  ${at()} s  ${what.padEnd(9)} heap ${u ? MB(u.usedSize) : '?'}  renderer ${MB(r)}`);
  };
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => !!window.__lc?.sea, null, { timeout: 90000, polling: 200 });
  await sample('started');
  const end = t0 + seconds * 1000;
  // Building: a house a second on the land round her fire, for a third of the run.
  const buildUntil = t0 + (flags.build !== undefined ? Number(flags.build) : seconds / 3) * 1000;
  let built = 0, tried = 0;
  while (!crashed && performance.now() < buildUntil) {
    const ok = await page
      .evaluate((n) => {
        const lc = window.__lc;
        const home = lc.nations?.home ?? lc.sea?.voyage?.boat ?? null;
        if (!home) return false;
        const t = lc.terrain();
        const size = Math.round(Math.sqrt(t.height.length));
        const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x & 0xc0) << 12) | ((z & 0xc0) << 14) | ((x & 0x100) << 14) | ((z & 0x100) << 15) | ((x & 0x200) << 15) | ((z & 0x200) << 16);
        // The n-th column of a square spiral round her fire that is land with nothing on it.
        for (let r = 2, k = 0; r < 12; r++) {
          for (let dz = -r; dz <= r; dz++) {
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
              const x = Math.round(home.x) + dx, z = Math.round(home.z) + dz;
              const h = t.height[x + z * size];
              if (!h || lc.world().blocks.has(key(x, h, z))) continue;
              if (k++ < n) continue;
              return lc.edit({ type: 'placeBlock', cell: key(x, h, z), kind: 'house', color: 'auto', from: null });
            }
          }
        }
        return false;
      }, tried)
      .catch(() => false);
    tried++;
    if (ok) built++;
    await page.waitForTimeout(1000).catch(() => {});
    if (tried % 5 === 0) await sample(`built ${built}`);
  }
  // Sailing: at the helm, her course set 400 columns along her bow, for the rest.
  const from = await page
    .evaluate(() => {
      const lc = window.__lc;
      lc.sea?.takeHelm();
      const b = lc.sea.voyage.boat;
      const a = (b.heading * Math.PI) / 180;
      const x = b.x - Math.sin(a) * 400, z = b.z - Math.cos(a) * 400;
      const ok = lc.sea?.sail({ id: 'low-memory', kind: 'shoal', x, z });
      const from = { x: b.x, z: b.z, ok: !!ok };
      // As tools/empire-speed.mjs --fast: she glides on for that point at 3 columns a second through open water
      // whatever the helm's course does (the streaming of the world as she goes is what is being tried).
      const v = lc.sea.voyage;
      let last = performance.now();
      const push = (t) => {
        const dt = Math.min(0.1, (t - last) / 1000);
        last = t;
        const tx = x - b.x, tz = z - b.z, tl = Math.hypot(tx, tz);
        if (tl > 2) {
          const open = (dx, dz) => [1, 2, 3, 4].every((k) => !v.solid?.(b.x + dx * k, b.z + dz * k));
          for (const deg of [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100, 130, -130]) {
            const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
            const dx = (tx / tl) * c - (tz / tl) * s, dz = (tx / tl) * s + (tz / tl) * c;
            if (!open(dx, dz)) continue;
            b.x += dx * 3 * dt;
            b.z += dz * 3 * dt;
            b.heading = ((((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360) + 360) % 360;
            break;
          }
        }
        requestAnimationFrame(push);
      };
      requestAnimationFrame(push);
      return from;
    })
    .catch((e) => (errors.push(`sail: ${String(e).slice(0, 120)}`), null));
  if (flags.retained) {
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768 });
  }
  console.log(`  sailing from ${from ? `${from.x.toFixed(0)}, ${from.z.toFixed(0)} (course set: ${from.ok})` : '?'}`);
  while (!crashed && performance.now() < end) {
    await page.waitForTimeout(5000).catch(() => {});
    await sample('sailing');
  }
  if (flags.retained && !crashed) {
    await cdp.send('HeapProfiler.collectGarbage');
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    const by = new Map();
    let total = 0;
    const name = (n) => `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').split('/').pop()}:${n.callFrame.lineNumber + 1}`;
    const walk = (n, up) => {
      const k = [name(n), ...up].slice(0, 3).join(' < ');
      if (n.selfSize) by.set(k, (by.get(k) ?? 0) + n.selfSize);
      total += n.selfSize;
      for (const c of n.children ?? []) walk(c, [name(n), ...up]);
    };
    walk(profile.head, []);
    console.log(`  alive at the end, made since she set sail: ${MB(total)}; top 20:\n` + [...by].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, b]) => `    ${MB(b).padStart(7)}  ${k}`).join('\n'));
  }
  if (flags.snapshot && !crashed) console.log(`  snapshot: ${MB(await saveSnapshot(cdp, path.resolve(String(flags.snapshot))))} in ${flags.snapshot}`);
  const pos = crashed ? null : await page.evaluate(() => window.__lc?.sea?.voyage?.boat ?? null).catch(() => null);
  console.log(`[cap ${cap} MB, ×${scale}, ${seconds} s] ${crashed ? 'CRASHED' : 'no crash'}; houses built ${built} of ${tried} tried; she ended at ${pos ? `${pos.x.toFixed(0)}, ${pos.z.toFixed(0)}` : '?'}`);
  console.log(`  PEAK: js heap ${MB(peakHeap)}, renderer resident ${MB(peakRss)}`);
  if (errors.length) console.log(`  errors ${errors.length}: ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
} finally {
  await browser.close();
  server.kill();
}
