#!/usr/bin/env node
/* global performance, setTimeout, WebGL2RenderingContext, requestAnimationFrame */
// An hour in one page (Platform 37): the town, the helm, the map and home again, over and over; what the page holds after
// each five minutes, how fast it draws, and what it says. Build first; the build is served here, so work in the tree goes on.
//   npx vite build --outDir .context/hour/dist
//   tools/turn.sh gpu node tools/hunt-hour.mjs --dist .context/hour/dist [--minutes 60] [--scene earning-town] [--shots .context/hour]
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const minutes = Number(flags.minutes ?? 60), shots = String(flags.shots ?? '.context/hour'), wait = (ms) => new Promise((go) => setTimeout(go, ms));
mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: String(flags.dist) }, preview: { port: 5467, host: '127.0.0.1' }, logLevel: 'error' }), url = server.resolvedUrls.local[0];
const browser = await launchBrowser(), page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), said = new Map();
const say = (t) => said.set(t, (said.get(t) ?? 0) + 1);
page.on('pageerror', (e) => say(`threw: ${String(e?.stack ?? e).slice(0, 400)}`));
page.on('console', (m) => m.type() === 'error' && say(`console: ${m.text().slice(0, 300)}`));
page.on('crash', () => { console.log('THE PAGE CRASHED'); process.exit(1); });
await page.addInitScript(() => {
  const n = (window.__gl = {}), p = WebGL2RenderingContext.prototype;
  for (const k of ['Buffer', 'Texture', 'Framebuffer', 'VertexArray', 'Program']) {
    n[k] = 0;
    const make = p[`create${k}`], gone = p[`delete${k}`];
    p[`create${k}`] = function (...a) { n[k]++; return make.apply(this, a); };
    // (Some are deleted twice, which does nothing: only what is still one is counted.)
    p[`delete${k}`] = function (o) { if (o && this[`is${k}`](o)) n[k]--; return gone.call(this, o); };
  }
});
await page.goto(`${url}?empire=new&seed=7&ready=${flags.scene ?? 'earning-town'}`, { waitUntil: 'load', timeout: 200000 });
await page.waitForFunction(() => window.__lc?.lights && window.__lc.costs().length > 5, null, { timeout: 200000 });
const cdp = await page.context().newCDPSession(page);
await cdp.send('HeapProfiler.enable');
await cdp.send('Performance.enable');
const read = async (m) => {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics'), g = (k) => metrics.find((x) => x.name === k).value;
  const live = await page.evaluate(async () => { let n = 0, on = true; const t = performance.now(), f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await new Promise((go) => setTimeout(go, 3000)); on = false; return { fps: Math.round((n * 1000) / (performance.now() - t)), gold: Math.round(window.__lc.lights.gold), raid: window.__lc.lights.raiding, dom: document.querySelectorAll('*').length, gl: window.__gl }; });
  console.log(`${String(m).padStart(3)} min  heap ${(g('JSHeapUsedSize') / 1e6).toFixed(1)} MB, listeners ${g('JSEventListeners')}, nodes ${g('Nodes')}, on the page ${live.dom}, ${live.fps} fps, gold ${live.gold}, raid ${live.raid}, ${JSON.stringify(live.gl)}`);
  await page.screenshot({ path: `${shots}/m${String(m).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 60 });
};
const t0 = performance.now(), at = () => (performance.now() - t0) / 60000;
const hold = async (k, ms) => { await page.keyboard.down(k); await wait(ms); await page.keyboard.up(k); };
await read(0);
let next = 5;
while (at() < minutes) {
  // The town: looked round, the bar's tabs, a card.
  for (let i = 0; i < 6; i++) { await page.mouse.move(300 + 110 * i, 300 + 40 * (i % 3)); await page.mouse.wheel(0, i % 2 ? 240 : -240); await wait(1500); }
  await page.keyboard.press('Escape');
  // To sea and about, the map up and down, home.
  await page.evaluate(() => window.__lc.sea?.takeHelm());
  await wait(3000);
  for (let i = 0; i < 6; i++) { await hold('w', 6000); await hold(i % 2 ? 'a' : 'd', 1200); }
  await page.keyboard.press('m'); await wait(2500); await page.keyboard.press('m'); await wait(1000);
  await page.keyboard.press('h'); await wait(12000);
  if (at() >= next) { await read(next); next += 5; }
}
await read(Math.round(at()));
console.log(said.size ? [...said].map(([t, n]) => `${n}x ${t}`).join('\n') : 'nothing said');
await browser.close();
await server.close();
process.exit(0);
