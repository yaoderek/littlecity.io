#!/usr/bin/env node
// node tools/empire-beta/shaders.mjs <built folder> [--as-direct3d] [chromium flags]: a first visit to the built beta, and every shader program it builds:
// when it was asked for, how long until the driver had it, whether that was before the first picture, and every call to the card
// that held the page up. For Direct3D, which takes seconds over what a Mac does in a blink (.github/workflows/empire-beta.yml): compare
// a run only with another of the same machine. `--as-direct3d`: the page is told it draws through Direct3D (src/render/packed.ts), so the
// same programs are asked for on any machine, though not at that speed. Then the empire it kept is opened again, by a new browser that
// has no shader of the first's. Owner: Platform.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const [dir, ...asked] = process.argv.slice(2), like = asked.includes('--as-direct3d'), flags = asked.filter((f) => f !== '--as-direct3d'), SLOW = 300_000;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const f = path.join(dir, new URL(q.url, 'http://x').pathname.replace(/^\/empire\//, '') || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-shaders-'));
/** One visit: `begin` a new empire and leave it kept, or open the kept one. */
async function visit(begin) {
const b = await chromium.launchPersistentContext(home, { headless: true, viewport: { width: 1440, height: 900 }, args: ['--disable-gpu-program-cache', '--disable-gpu-shader-disk-cache', ...flags] }), p = await b.newPage();
await p.route(/posthog/, (r) => r.abort());
p.on('pageerror', (e) => console.log('ERROR', e.message));
if (like) await p.addInitScript(() => {
  const G = window.WebGL2RenderingContext.prototype, was = G.getParameter;
  G.getParameter = function (k) { return k === 0x9246 ? 'ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)' : was.call(this, k); };
});
await p.addInitScript(() => {
  const G = window.WebGL2RenderingContext.prototype, now = () => Math.round(performance.now()), DONE = 0x91b1;
  const all = (window.lcPrograms = []), held = (window.lcHeld = []), of = new WeakMap(), sources = new WeakMap(), parts = new WeakMap(), pages = [], asked = new Set();
  // (Every call, but the questions that wait for nothing.)
  for (const k of Object.getOwnPropertyNames(G)) {
    if (typeof Object.getOwnPropertyDescriptor(G, k).value !== 'function' || k === 'constructor' || k === 'isContextLost') continue;
    const was = G[k];
    if (!was) continue;
    G[k] = function (...a) {
      const t = performance.now(), out = was.apply(this, a), ms = performance.now() - t;
      if (k === 'useProgram') this.lcNow = a[0];
      if (ms > 30) held.push({ call: k === 'getExtension' ? `${k} ${a[0]}` : k, at: Math.round(t), ms: Math.round(ms), of: of.get(k.startsWith('getP') || k.startsWith('getA') || k.startsWith('getU') || k === 'linkProgram' ? a[0] : this.lcNow)?.name });
      return out;
    };
  }
  const { shaderSource, attachShader, linkProgram, getProgramParameter } = G;
  G.shaderSource = function (s, text) { sources.set(s, text); return shaderSource.call(this, s, text); };
  G.attachShader = function (q, s) { (parts.get(q) ?? parts.set(q, []).get(q)).push(s); return attachShader.call(this, q, s); };
  G.linkProgram = function (q) {
    if (!pages.includes(this.canvas)) pages.push(this.canvas);
    const text = (parts.get(q) ?? []).map((s) => sources.get(s) ?? ''), frag = text[1] ?? '';
    const defines = [...frag.matchAll(/^#define (\w+)(?: (\S+))?$/gm)].map((m) => (m[2] && m[2] !== '1' ? `${m[1]}=${m[2]}` : m[1])).filter((d) => !/^(SHADER_|varying|texture|gl_|PI|RECIP|EPS|LN|saturate|white)/.test(d));
    const uniforms = [...frag.matchAll(/^uniform \w+ \w+ (\w+)/gm)].map((m) => m[1]).slice(0, 5);
    const row = { name: `${pages.indexOf(this.canvas) ? 'film ' : ''}#${all.length} ${defines.slice(0, 9).join(' ')} {${uniforms.join(' ')}}`, kb: Math.round((text.join('').length / 1024) * 10) / 10, asked: now(), built: null };
    of.set(q, row);
    all.push(row);
    const out = linkProgram.call(this, q);
    if (!asked.has(this)) asked.add(this.getExtension('KHR_parallel_shader_compile') && this);
    const look = setInterval(() => { if (getProgramParameter.call(this, q, DONE) !== false) { row.built = now(); clearInterval(look); } }, 25);
    return out;
  };
  // How long each picture of the page stood, where it stood long, and the page's own long tasks.
  const gaps = (window.lcGaps = []), tasks = (window.lcTasks = []);
  let last = now();
  const beat = () => { const t = now(); if (t - last > 100) gaps.push([last, t - last]); last = t; requestAnimationFrame(beat); };
  requestAnimationFrame(beat);
  new window.PerformanceObserver((l) => l.getEntries().forEach((e) => e.duration > 100 && tasks.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] });
  // The first picture: the loading drawing gone, or gone clear over the film.
  const see = () => { const l = document.querySelector('.lc-loading'); if (l) window.lcWas = true; if (window.lcWas && (!l || l.style.opacity === '0')) window.lcDrawn = now(); else setTimeout(see, 20); };
  see();
});
const cdp = await b.newCDPSession(p);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 5000 });
await cdp.send('Profiler.start');
await p.goto(`http://127.0.0.1:${server.address().port}/empire/`);
await p.waitForFunction(() => window.lcDrawn && lcParts.spent?.().drawn !== null, null, { timeout: SLOW }).catch(() => console.log('no picture in five minutes'));
await p.waitForFunction(() => window.lcPrograms.every((r) => r.built) && (document.querySelector('.lc-loading')?.dataset.state ?? 'done') === 'done', null, { timeout: 60_000 }).catch(() => console.log('not all built, or the game not up, a minute later'));
await p.waitForTimeout(3000);
const { gaps, tasks, all, held, drawn, spent, marks, gpu } = await p.evaluate(() => ({ gaps: window.lcGaps, tasks: window.lcTasks, all: window.lcPrograms, held: window.lcHeld, drawn: window.lcDrawn, spent: lcParts.spent?.(), marks: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('lc:')).map((m) => `${m.name.slice(3)} ${Math.round(m.startTime)}`), gpu: (() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return `${g.getParameter(e.UNMASKED_RENDERER_WEBGL)}; parallel: ${!!g.getExtension('KHR_parallel_shader_compile')}`; })() }));
console.log(gpu);
console.log('where the time went, s', JSON.stringify(spent), '\nfirst picture at', drawn, 'ms\n' + marks.join(' | '));
console.log(`${all.length} programs, ${all.filter((r) => r.asked < drawn).length} asked for and ${all.filter((r) => r.built && r.built <= drawn).length} built before the first picture`);
console.log('  asked   built    took  source');
for (const r of all) console.log(`${String(r.asked).padStart(7)} ${String(r.built ?? '-').padStart(7)} ${String(r.built ? r.built - r.asked : '-').padStart(7)}  ${r.kb} KB  ${r.name.slice(0, 170)}`);
console.log(`calls that held the page over 30 ms: ${held.length}, ${held.reduce((n, h) => n + h.ms, 0)} ms`);
for (const h of held) console.log(`${String(h.at).padStart(7)} ${String(h.ms).padStart(6)} ms  ${h.call}  ${(h.of ?? '').slice(0, 90)}`);
console.log(`the page's own work over 100 ms, at + long: ${tasks.map((t) => t.join('+')).join(' ')}`);
console.log(`pictures that stood over 100 ms, at + long: ${gaps.map((t) => t.join('+')).join(' ')}`);
// Where the page's longest stops were spent: each stretch of samples in one function over 300 ms, and who called it.
const { profile } = await cdp.send('Profiler.stop'), node = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
const name = (id) => { const f = node.get(id).callFrame; return `${f.functionName || '?'} ${f.url.split('/').pop()}:${f.lineNumber + 1}:${f.columnNumber + 1}`; };
const trail = (id) => { const out = []; for (let i = id; i !== undefined && out.length < 5; i = up.get(i)) out.push(name(i)); return out.join(' < '); };
console.log('one function without a pause over 300 ms (s from the profile\'s start, ms):');
for (let i = 0, at = 0; i < profile.samples.length; ) {
  const id = profile.samples[i];
  let ms = 0;
  for (; i < profile.samples.length && profile.samples[i] === id; i++) ms += profile.timeDeltas[i + 1] / 1000 || 0;
  if (ms > 300 && !/^\((idle|program|root)/.test(name(id))) console.log(`${(at / 1000).toFixed(1).padStart(7)} ${String(Math.round(ms)).padStart(6)} ms  ${trail(id)}`);
  at += ms;
}
if (begin) {
  // Out of the film (a click asks, a second one says so), the town kept as a page left behind keeps it.
  await p.waitForFunction(() => globalThis.__lcOpening?.t > 1.2, null, { timeout: 60_000 }).then(async () => {
    await p.mouse.click(700, 450);
    await p.waitForTimeout(400);
    await p.mouse.click(700, 450);
    await p.waitForFunction(() => globalThis.__lcOpening.over, null, { timeout: 60_000 });
  }).catch(() => console.log('the film was not left'));
  await p.waitForTimeout(5000);
  await p.evaluate(() => window.dispatchEvent(new window.Event('pagehide')));
  await p.waitForTimeout(1500);
}
await b.close();
}
console.log('A NEW EMPIRE');
await visit(true);
console.log('\nTHE EMPIRE IT KEPT');
await visit(false);
server.close();
fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
