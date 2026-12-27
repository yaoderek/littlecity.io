#!/usr/bin/env node
/* global performance, requestAnimationFrame, setTimeout */
// (Platform 36) What each line of the graphics table (src/render/levels.ts) costs, and each whole level, in the BUILT game:
// one page a scene, its states taken in turn, --rounds times over, so that every figure has its neighbours of the same minute.
//
//   tools/turn.sh gpu node tools/levels.mjs --dist <dir> [--scenes town,sea,fight,fly] [--lines | --levels] [--rounds 3]
//        [--ms 300] [--times 12] [--cpu 4] [--dpr 1] [--width 2560 --height 1440] [--shots dir] [--port 5436]
//
// --lines: High with one line at a time as Low has it (sharpness apart: a level's own is a line too). --levels: Low to Ultra.
// `card` is that frame drawn --times times on end and waited for: a card with little to do slows its clock, and a saving read off
// single frames does not show. (Its drawing calls, a millisecond of the page's, run beside it.) `passes`: single frames' timers.
// Printed: the card's ms a frame (median), and by pass; the page's own work a frame (median, p95); frames late.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? 'dist')), port = Number(flags.port ?? 5436);
const width = Number(flags.width ?? 2560), height = Number(flags.height ?? 1440), rounds = Number(flags.rounds ?? 3), ms = Number(flags.ms ?? 300), times = Number(flags.times ?? 12);
const SCENES = { town: ['harbour-full', false], sea: ['open-sea', true], fight: ['grey-patrol', true], fly: ['missile-flight', false] };
if (flags.scene) SCENES.town = [String(flags.scene), false];
const LINES = { high: {}, 'sharp 2': { q: 0 }, 'sharp 1': { q: 3 }, marks: { marks: 0 }, 'sharp 1, marks': { q: 3, marks: 0 }, 'cloudShade': { cloudShade: false }, coarse: { coarse: 2.5 } };
if (flags.only) for (const k of Object.keys(LINES)) if (!String(flags.only).split(';').includes(k)) delete LINES[k];
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 900));
const browser = await launchBrowser(['--enable-precise-memory-info']);
const med = (xs, q = 0.5) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? NaN;
try {
  for (const name of String(flags.scenes ?? 'town,sea').split(',')) {
    const [scene, helm] = SCENES[name];
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flags.dpr ?? 1) }), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    page.on('console', (m) => m.type() === 'error' && /shader|webgl|life:/i.test(m.text()) && errors.push(m.text().slice(0, 300)));
    // (The page's own work: what runs inside its animation frames.)
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.__work = [];
      window.requestAnimationFrame = (f) => raf((t) => {
        const a = performance.now();
        f(t);
        window.__work.push(performance.now() - a);
      });
    });
    const open = async (s) => {
      await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&opening=0&graphics=${typeof s === 'string' ? s : 'high'}&ready=${scene}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__lc?.graphics && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 45000, polling: 200 });
      if (helm) await page.evaluate(() => window.__lc.sea?.takeHelm());
      if (flags.cpu) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) });
      await page.waitForTimeout(name === 'fly' ? 300 : 2500);
    };
    const states = flags.levels ? { low: 'low', medium: 'medium', high: 'high', ultra: 'ultra' } : LINES;
    await open(Object.values(states)[0]);
    const got = Object.fromEntries(Object.keys(states).map((k) => [k, []]));
    for (let r = 0; r < rounds; r++)
      for (const [k, s] of Object.entries(states)) {
        // (A flight is soon over: each state sees the same moment of its own.)
        if (name === 'fly' && (r || k !== Object.keys(states)[0])) await open(s);
        got[k].push(await page.evaluate(async ({ s, ms, times, fly }) => {
          const lc = window.__lc, wait = (n) => new Promise((f) => setTimeout(f, n));
          if (typeof s === 'string') lc.graphics.choose(s);
          else {
            const { q, ...d } = s;
            lc.graphics.put(d);
            lc.view.setQuality(q ?? 1);
          }
          await wait(fly ? 700 : typeof s === 'string' ? 2200 : 1050);
          window.__work.length = 0;
          lc.view.profileGpu(true);
          const gaps = [];
          let last = performance.now(), on = true;
          const tick = (t) => {
            gaps.push(t - last);
            last = t;
            if (on) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          await wait(ms);
          on = false;
          const passes = lc.view.profileGpu(false) ?? [], gl = window.__lcRenderer.getContext(), px = new Uint8Array(4), cost = [];
          for (let b = 0; b < 4; b++) {
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            const a = performance.now();
            for (let i = 0; i < times; i++) lc.view.render(lc.signals);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            cost.push((performance.now() - a) / times);
            await wait(30);
          }
          const st = lc.view.stats();
          return { cost: Math.min(...cost.slice(1)), gpu: passes, work: window.__work.filter((x) => x > 0.3), gaps: gaps.slice(2), quality: lc.view.quality().level, cardMB: Math.round((st.gpu?.bytes ?? 0) / 1048576), heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), tris: st.triangles };
        }, { s, ms, times, fly: name === 'fly' }));
        if (flags.shots && r === 0) {
          fs.mkdirSync(String(flags.shots), { recursive: true });
          await page.screenshot({ path: path.join(String(flags.shots), `${name}-${k.replace(' ', '')}.png`) });
        }
      }
    console.log(`\n${name} (${width}x${height} x${flags.dpr ?? 1}${flags.cpu ? `, processor /${flags.cpu}` : ''})${errors.length ? ` ERRORS: ${[...new Set(errors)].join(' | ')}` : ''}`);
    for (const [k, list] of Object.entries(got)) {
      // (Each pass's time is counted from the frame's start: a pass is what it adds.)
      const cards = list.map((l) => l.cost), by = {};
      // (The least of the rounds: another program can only add.)
      for (const l of list) for (const g of l.gpu) {
        let was = 0;
        for (const [p, v] of Object.entries(g)) if (p !== 'end') {
          (by[p] ??= []).push(Math.max(0, v - was));
          was = Math.max(was, v);
        }
      }
      const n = list.reduce((a, l) => a + l.gpu.length, 0), work = list.flatMap((l) => l.work), gaps = list.flatMap((l) => l.gaps), end = list.at(-1);
      console.log(`${k.padEnd(11)} q${end.quality} card ${Math.min(...cards).toFixed(2)} (${cards.map((c) => c.toFixed(1)).join(' ')}) | passes ${Object.entries(by).map(([p, v]) => [p, v.reduce((a, b) => a + b, 0) / n]).filter((p) => p[1] > 0.08).sort((a, b) => b[1] - a[1]).map(([p, v]) => `${p} ${v.toFixed(1)}`).join(', ')} | page ${list.map((l) => med(l.work).toFixed(1)).join(' ')}, p95 ${med(work, 0.95).toFixed(1)} | frame ${list.map((l) => med(l.gaps).toFixed(1)).join(' ')} | late ${gaps.filter((g) => g > 20).length}/${gaps.length} | ${Math.round(end.tris / 1000)}k tris, shapes ${end.cardMB} MB, heap ${end.heapMB} MB`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
process.exit(0);
