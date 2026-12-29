#!/usr/bin/env node
/* global performance, requestAnimationFrame, setTimeout, indexedDB, localStorage */
// (Platform 39) What a frame costs, the page's work and the card's apart, in one or more BUILT games by turns: 60 Hz hides everything under 16.7 ms.
//   tools/turn.sh alone node tools/frame-cost.mjs --dist a=<dir>,b=<dir> --save <late save .json> [--sail <the same with her ships at sea>] [--scenes town,sail,fight,star,map]
//        [--rounds 3] [--seconds 3] [--graphics high|auto] [--width 2560 --height 1440] [--shots dir] [--json file] [--profile dir]
// page: the page's thread, everything it did a frame (script, style, layout, paint: Chrome's own count). script, style (with layout): of it.
// card: the frame drawn 12 times on end and waited for (a card with little to do slows its clock), with what else went to it left out.
// whole: the same with nothing holding the frames back (--free): the ms between frames, the browser's own drawing and all.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const width = Number(flags.width ?? 2560), height = Number(flags.height ?? 1440), seconds = Number(flags.seconds ?? 3), graphics = String(flags.graphics ?? 'high');
const dists = String(flags.dist ?? 'now=dist').split(',').map((d, i) => { const [n, p] = d.includes('=') ? d.split('=') : [d, d]; return { name: n, dir: path.resolve(p), port: 5480 + i }; });
const scenes = String(flags.scenes ?? 'town,sail,fight,star,map').split(','), saves = Object.fromEntries(['save', 'sail'].map((k) => [k, flags[k] ? fs.readFileSync(String(flags[k]), 'utf8') : null]));
const servers = dists.map((d) => spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', d.dir, '--port', String(d.port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' }));
process.on('exit', () => servers.forEach((s) => s.kill()));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), med = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;
await wait(900);
const READY = { fight: 'hard-fight', star: 'star-fortress', iron: 'iron-city', angler: 'angler-late', sirens: 'sirens-last', pack: 'harpooner-pack', flight: 'missile-flight', whirl: 'whirlpool' };
// (These come by themselves; the rest are looked at from her helm as it is taken.)
const SOON = new Set(['flight']);

async function once(browser, d, scene) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flags.dpr ?? 1) }), page = await ctx.newPage(), errors = [], base = `http://127.0.0.1:${d.port}/`;
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem('lc:welcomed', '1'));
  const ready = Object.hasOwn(READY, scene) ? READY[scene] : (scene.includes(':') ? scene.split(':')[1] : null);
  if (!ready) {
    await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(`${base}__save`);
    await page.evaluate((json) => {
      const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
      rec.saved = Date.now();
      return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => (o.result.close(), ok()); t.onerror = () => no(t.error); }; });
    }, (scene === 'sail' && saves.sail) || saves.save);
  }
  await page.goto(`${base}?${ready ? `empire=new&seed=7&opening=0&ready=${ready}` : 'empire=1'}&${graphics === 'auto' ? 'quality=auto' : `graphics=${graphics}`}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && window.__lc.costs().length > 30 && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 60000, polling: 100 });
  if (!SOON.has(scene)) await wait(2500);
  if (scene === 'map') await page.keyboard.press('m');
  if (scene === 'sail') await sail(page);
  if (scene === 'sail' || scene === 'star') await page.mouse.move(width / 2, height / 2);
  // (Auto finds its level in play: --settle seconds for it.)
  await wait(Number(flags.settle ?? (graphics === 'auto' ? 25 : SOON.has(scene) ? 0.3 : flags.free ? 1.5 : 2.5)) * 1000);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const read = async () => { const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return { task: m.TaskDuration, script: m.ScriptDuration, style: m.RecalcStyleDuration + m.LayoutDuration, layouts: m.LayoutCount, styles: m.RecalcStyleCount, heap: m.JSHeapUsedSize / 1048576 }; };
  if (flags.profile && !flags.free) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  await page.evaluate(() => { window.__gaps = []; let l = 0; const f = (t) => { if (!window.__gaps) return; if (l) window.__gaps.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const a = await read();
  await wait(seconds * 1000);
  const b = await read(), gaps = await page.evaluate(() => { const g = window.__gaps; window.__gaps = null; return g; }), n = gaps.length;
  if (flags.profile && !flags.free) { fs.mkdirSync(String(flags.profile), { recursive: true }); fs.writeFileSync(path.join(String(flags.profile), `${d.name}-${scene.replace(':', '-')}.cpuprofile`), JSON.stringify((await cdp.send('Profiler.stop')).profile)); }
  const out = { page: ((b.task - a.task) * 1000) / n, script: ((b.script - a.script) * 1000) / n, style: ((b.style - a.style) * 1000) / n, layouts: (b.layouts - a.layouts) / n, styles: (b.styles - a.styles) / n, gap: med(gaps), late: gaps.filter((g) => g > 20).length, long: gaps.filter((g) => g > 33.5).length, worst: Math.max(...gaps), n, heap: b.heap };
  if (flags.shots) { fs.mkdirSync(String(flags.shots), { recursive: true }); await page.screenshot({ path: path.join(String(flags.shots), `${d.name}-${scene.replace(':', '-')}.jpg`), type: 'jpeg', quality: 80 }); }
  if (!flags.free) Object.assign(out, await page.evaluate(async () => {
    const lc = window.__lc, gl = window.__lcRenderer.getContext(), px = new Uint8Array(4), read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), cost = [];
    for (let b = 0; b < 5; b++) {
      read();
      const a = performance.now();
      for (let i = 0; i < 12; i++) lc.view.render(lc.signals);
      read();
      cost.push((performance.now() - a) / 12);
      await new Promise((r) => setTimeout(r, 30));
    }
    const st = lc.view.stats();
    return { card: Math.min(...cost.slice(1)), tris: st.triangles, calls: st.calls ?? st.drawCalls, cardMB: (st.gpu?.bytes ?? 0) / 1048576, level: lc.graphics?.now?.(), q: lc.view.quality?.().level };
  }));
  await ctx.close();
  if (errors.length) console.log('  ERR', d.name, scene, [...new Set(errors)].slice(0, 2).join(' | '));
  return out;
}
/** At the helm where the save has her (its ships laid round her at sea: they join her line), under way on --heading. */
async function sail(page) {
  await page.evaluate(() => window.__lc.sea?.takeHelm());
  await wait(600);
  const [x, z, h] = String(flags.from ?? '330.5,372.5,150').split(',').map(Number);
  await page.evaluate(([x, z, h]) => { const b = window.__lc.sea.voyage.boat; b.x = x; b.z = z; b.heading = h; }, [x, z, h]);
  await page.keyboard.down('w');
}

const got = {};
const browser = await launchBrowser(flags.free ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []);
for (const scene of scenes)
  for (let r = 0; r < Number(flags.rounds ?? 3); r++)
    for (const d of r % 2 ? [...dists].reverse() : dists) {
      try { ((got[scene] ??= {})[d.name] ??= []).push(await once(browser, d, scene)); } catch (e) { console.log('  did not run', d.name, scene, String(e).split('\n')[0].slice(0, 200)); }
    }
await browser.close();
const f = (v, k = 2) => (v === undefined ? '-' : Number(v).toFixed(k));
for (const [scene, by] of Object.entries(got)) {
  console.log(`\n${scene} (${width}x${height}, ${graphics}${flags.free ? ', free' : ''})`);
  for (const [name, l] of Object.entries(by)) {
    const m = (k) => med(l.map((o) => o[k])), all = (k) => l.map((o) => f(o[k], 1)).join(' ');
    console.log(`  ${name.padEnd(6)}${flags.free ? ` whole ${f(m('gap'))} (${all('gap')})` : ''} page ${f(m('page'))} (${all('page')}) script ${f(m('script'))} style ${f(m('style'))} layouts ${f(m('layouts'), 1)} styles ${f(m('styles'), 1)}${flags.free ? '' : ` | card ${f(m('card'))} (${all('card')}) draws ${m('calls')} tris ${f(m('tris') / 1e6)}M ${f(m('cardMB'), 0)} MB`} | late ${all('late')} long ${all('long')} worst ${all('worst')} heap ${f(m('heap'), 0)} ${l.at(-1).level ?? ''} q${l.at(-1).q ?? ''}`);
  }
}
if (flags.json) fs.writeFileSync(String(flags.json), JSON.stringify(got));
servers.forEach((s) => s.kill());
process.exit(0);
