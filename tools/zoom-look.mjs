#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance */
// (Platform 31) The look and the cost at each zoom, on the BUILT game: the survey's height, the builder's far zoom (the
// wheel out to about 0.43, held still), its mid zoom (harbour-full's 0.75) and its closest (the town at 14). For each: a
// full-size picture, and over a few seconds the frame gaps, the JS a frame, the draw calls, triangles and vertices drawn.
//   tools/turn.sh gpu node tools/zoom-look.mjs --dist <dist> --label after [--out .context/p31/zoom] [--seconds 4]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5398);
const label = String(flags.label ?? 'now');
const out = path.resolve(ROOT, String(flags.out ?? '.context/p31/zoom'));
const seconds = Number(flags.seconds ?? 4);
fs.mkdirSync(out, { recursive: true });
const VIEWS = [
  { name: 'survey', q: '?empire=new&survey=1&seed=7', wait: 15000, wheel: 0 },
  { name: 'far', q: '?empire=new&ready=dock-fleet&seed=7', wait: 10000, wheel: 6 },
  { name: 'mid', q: '?empire=new&ready=harbour-full&seed=7', wait: 12000, wheel: 0 },
  { name: 'closest', q: '?empire=new&ready=town&seed=7', wait: 10000, wheel: -12 },
];
const pct = (xs, p) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))] ?? NaN;
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(port)) && (clearTimeout(t), resolve()));
});
const browser = await launchBrowser();
try {
  for (const v of VIEWS.filter((x) => !flags.views || String(flags.views).split(',').includes(x.name))) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      window.localStorage.setItem('lc:welcomed', '1');
      const w = window;
      w.__zl = { frames: [], on: false };
      const raf = w.requestAnimationFrame.bind(w);
      let last = 0, js = 0;
      w.requestAnimationFrame = (cb) =>
        raf((t) => {
          const a = performance.now();
          try {
            cb(t);
          } finally {
            js += performance.now() - a;
          }
        });
      const tick = (t) => {
        if (w.__zl.on && last) w.__zl.frames.push([t - last, js]);
        js = 0;
        last = t;
        raf(tick);
      };
      raf(tick);
    });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/${v.q}&quality=0`);
    await page.waitForTimeout(v.wait);
    if (v.wheel) {
      await page.mouse.move(720, 450);
      for (let i = 0; i < Math.abs(v.wheel); i++) {
        await page.mouse.wheel(0, Math.sign(v.wheel) * 240);
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(4000);
    }
    await page.evaluate(() => (window.__zl.on = true));
    await page.waitForTimeout(seconds * 1000);
    const r = await page.evaluate(() => {
      window.__zl.on = false;
      const s = window.__lc.view.stats();
      const by = s.gpu.by;
      const drawn = Object.entries(by).filter(([k]) => k.endsWith(':drawn')).reduce((a, [, x]) => a + x, 0);
      return { frames: window.__zl.frames, draws: s.drawCalls, tri: s.triangles, drawn, zoom: window.__lc.view.getCamera().zoom };
    });
    await page.screenshot({ path: path.join(out, `${label}-${v.name}.png`) });
    const gaps = r.frames.map((f) => f[0]), js = r.frames.map((f) => f[1]);
    console.log(`[${label}] ${v.name.padEnd(8)} zoom ${r.zoom.toFixed(2)}: ${r.draws} draw calls, ${(r.tri / 1e6).toFixed(2)} M triangles, ${(r.drawn / 1e6).toFixed(2)} M vertices drawn | frame median ${pct(gaps, 0.5).toFixed(1)} p95 ${pct(gaps, 0.95).toFixed(1)} ms, over 25: ${gaps.filter((x) => x > 25).length} | JS median ${pct(js, 0.5).toFixed(1)} p95 ${pct(js, 0.95).toFixed(1)} ms`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
