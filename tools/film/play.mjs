#!/usr/bin/env node
/* global Buffer, getComputedStyle, setTimeout, requestAnimationFrame, performance, AudioNode, AudioContext, MediaRecorder, FileReader, Blob */
// The opening film played through in the game, not held (Slice 07): what it sounds like (recorded as it plays), when its first picture
// comes, how even its frames are, and that it ends. Through tools/turn.sh gpu only; about a minute.
//
//   tools/turn.sh gpu node tools/film/play.mjs [--label play] [--seed 7] [--slow 4] [--dist dir] [--width 1440 --height 900] [--reduced] [--base url]
//
// Writes .context/film/<label>/sound.webm, wave.png (its loudness and its pitches over time) and report.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/film', String(flags.label ?? 'play'));
fs.mkdirSync(OUT, { recursive: true });
// (`--dist`: the built game, as the players have it, `npx vite build --outDir <dir>`; `--base`: a site already up.)
const built = flags.dist ? await preview({ root: ROOT, logLevel: 'error', build: { outDir: path.resolve(ROOT, String(flags.dist)) }, preview: { port: 0, host: '127.0.0.1' } }) : null;
const server = flags.base ? { url: String(flags.base), close: async () => {} } : built ? { url: `http://127.0.0.1:${built.httpServer.address().port}`, close: () => new Promise((ok) => built.httpServer.close(ok)) } : await startServer();
// (Never heard on this machine: the browser is headless and muted; what it would play is recorded.)
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
try {
  const ctx = await browser.newContext({ viewport: { width: Number(flags.width ?? 1440), height: Number(flags.height ?? 900) }, ...(flags.reduced ? { reducedMotion: 'reduce' } : {}) });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text().slice(0, 300)));
  await page.addInitScript(() => {
    const was = AudioNode.prototype.connect, to = new WeakMap();
    AudioNode.prototype.connect = function (d, ...r) {
      if (d === this.context.destination && this.context instanceof AudioContext) {
        let m = to.get(this.context);
        if (!m) {
          to.set(this.context, (m = this.context.createMediaStreamDestination()));
          const rec = new MediaRecorder(m.stream), parts = [];
          rec.ondataavailable = (e) => parts.push(e.data);
          rec.start(500);
          window.__rec = { at: performance.now(), stop: () => new Promise((ok) => { rec.onstop = () => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.readAsDataURL(new Blob(parts)); }; rec.stop(); }) };
        }
        was.call(this, m);
      }
      return was.call(this, d, ...r);
    };
    const log = (window.__log = { frames: [], first: 0, begun: 0, over: 0, film: 0, drawing: 0, game: 0, lantern: 0, lit: 0 });
    let last = 0;
    const f = () => {
      const o = window.__lcOpening, now = performance.now(), l = document.querySelector('.lc-loading');
      if (o) log.film ||= now;
      if (o && (!l || Number(getComputedStyle(l).opacity) < 0.05 || (document.querySelector('[data-ui="opening-veil"]') && !l.dataset.kept))) log.drawing ||= now;
      if (!l || l.dataset.state === 'done') log.game ||= now;
      if (o?.t > 0.9) log.lantern ||= now;
      if (o?.t > 3) log.lit ||= now;
      if (o && !log.over) {
        const veil = document.querySelector('[data-ui="opening-veil"]');
        if (!log.first && veil && Number(veil.style.opacity) < 0.5) log.first = now;
        if (!log.begun && o.t > 0.05) log.begun = now - o.t * 1000;
        if (o.t > 0.05) log.frames.push([o.t, now - last, o.scale]);
        if (o.over) log.over = now;
      }
      last = now;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  if (flags.slow) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(flags.slow) });
  await page.goto(`${server.url}/?empire=new&seed=${flags.seed ?? 7}`, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForFunction(() => window.__log?.over > 0, null, { timeout: 150000, polling: 500 }).catch(() => errors.push('IT DID NOT END'));
  await new Promise((r) => setTimeout(r, 1500));
  const log = await page.evaluate(() => window.__log), rec = await page.evaluate(async () => (window.__rec ? { at: window.__rec.at, data: await window.__rec.stop() } : null));
  const by = (a, b) => { const g = log.frames.filter(([t]) => t >= a && t < b).map((x) => x[1]).sort((x, y) => x - y); return g.length ? { n: g.length, median: +g[g.length >> 1].toFixed(1), p95: +g[Math.floor(g.length * 0.95)].toFixed(1), worst: +g.at(-1).toFixed(0) } : null; };
  // Milliseconds from the page's start: the film asked for; the loading drawing gone; her lantern lit; the game up under it; the great lamp lit.
  const start = Object.fromEntries(['film', 'drawing', 'lantern', 'game', 'lit'].map((k) => [k, Math.round(log[k])]));
  const report = { start, blank: Math.round(log.lantern - log.drawing), heapMB: await page.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)), firstPicture: Math.round(log.first), begun: Math.round(log.begun), over: Math.round(log.over), lasted: +((log.over - log.begun) / 1000).toFixed(2), night: by(0.2, 5.3), storm: by(5.3, 24.3), morning: by(24.3, 28.4), scale: log.frames.at(-900)?.[2], last: log.frames.at(-1)?.[0], hitches: log.frames.filter((x) => x[1] > 40).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => `${x[0].toFixed(2)}s ${x[1].toFixed(0)}ms`), seconds: Array.from({ length: 29 }, (_, i) => { const f = log.frames.filter((x) => x[0] >= i && x[0] < i + 1).map((x) => x[1]).sort((a, b) => a - b); return f.length ? `${i}: ${f[f.length >> 1].toFixed(0)}/${f[Math.floor(f.length * 0.95)].toFixed(0)}/${f.at(-1).toFixed(0)}` : `${i}: -`; }), soundFrom: rec && +((rec.at - log.begun) / 1000).toFixed(2), errors: [...new Set(errors)].slice(0, 8) };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report));
  if (rec) {
    const f = path.join(OUT, 'sound.webm');
    fs.writeFileSync(f, Buffer.from(rec.data, 'base64'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-filter_complex', 'asplit[a][b];[a]aformat=channel_layouts=mono,showwavespic=s=1800x300:colors=white[w];[b]aformat=channel_layouts=mono,showspectrumpic=s=1800x500:legend=0:scale=log:fscale=log[s];[w]pad=1800:300:0:0[w2];[s]scale=1800:500[s2];[w2][s2]vstack', '-frames:v', '1', path.join(OUT, 'wave.png')]);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
