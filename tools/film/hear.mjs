#!/usr/bin/env node
/* global Buffer, setTimeout, setInterval, performance, AudioNode, AudioContext, MediaRecorder, FileReader, Blob, localStorage */
// What a prepared scene sounds like, recorded as the game plays it (nothing is heard here: the browser is headless and muted).
//
//   tools/turn.sh gpu node tools/film/hear.mjs <scene> [--seconds 20] [--keys "0:w 3:Shift 9:click"] [--label name] [--calls] [--nomusic]
//
// `--keys`: at that second of the recording a key goes down (`-w`: up again; `click`: the mouse, in the middle; `helm`: her helm is taken; `ui=name`: the button with that data-ui is clicked; `at=x,y`: the mouse there, of 960 by 600).
// Writes .context/film/<label>/sound.wav, wave.png and report.json (what music played when; which sounds were asked for, when, and which were not heard).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';

const { flags, positional = [], rest = [] } = parseArgs(process.argv.slice(2));
const scene = positional[0] ?? rest[0] ?? process.argv[2];
const OUT = path.join(ROOT, '.context/film', String(flags.label ?? scene));
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer();
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
  await page.addInitScript(() => {
    const was = AudioNode.prototype.connect, to = new WeakMap();
    AudioNode.prototype.connect = function (d, ...r) {
      if (d === this.context.destination && this.context instanceof AudioContext) {
        let m = to.get(this.context);
        if (!m) {
          to.set(this.context, (m = this.context.createMediaStreamDestination()));
          const rec = new MediaRecorder(m.stream, { audioBitsPerSecond: 256000 }), parts = [];
          rec.ondataavailable = (e) => parts.push(e.data);
          rec.start(500);
          window.__rec = { at: performance.now(), stop: () => new Promise((ok) => { rec.onstop = () => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.readAsDataURL(new Blob(parts)); }; rec.stop(); }) };
        }
        was.call(this, m);
      }
      return was.call(this, d, ...r);
    };
  });
  if (flags.nomusic) await page.addInitScript((k) => localStorage.setItem(k, '0'), 'little-city.music-volume');
  await page.goto(`${server.url}/?empire=new&ready=${scene}&seed=${flags.seed ?? 7}`, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForFunction(() => window.__lc?.sea && (!document.querySelector('.lc-loading') || document.querySelector('.lc-loading').dataset.state === 'done'), null, { timeout: 100000, polling: 200 });
  // (A key that does nothing: the first gesture, which lets sound begin.)
  await page.keyboard.press('F9');
  await page.waitForFunction(() => window.__lc?.sound && window.__rec, null, { timeout: 20000, polling: 50 });
  const t0 = Date.now();
  await page.evaluate(() => {
    const d = window.__lc.sound.desk, was = d.play;
    window.__calls = [];
    window.__music = [];
    setInterval(() => {
      const m = window.__lc.sound.score.now, f = window.__lc.sound.fight;
      const what = m.fight ? `${m.fight}${m.second ? ' + danger' : ''}` : m.closing ? 'its end' : m.calm ? m.calm : 'quiet';
      const t = +((performance.now() - window.__rec.at) / 1000).toFixed(1), say = `${what}${f.phase === 'calm' ? '' : ` (${f.phase}${f.tense ? ', tense' : ''})`}`;
      if (window.__music.at(-1)?.say !== say) window.__music.push({ t, say });
    }, 50);
    const loop = d.loop;
    window.__loops = {};
    d.loop = (id, level, ...o) => {
      window.__loops[id] = Math.max(window.__loops[id] ?? 0, +level.toFixed(2));
      return loop.call(d, id, level, ...o);
    };
    d.play = (id, at, o) => {
      const ok = was.call(d, id, at, o), last = window.__calls.at(-1), t = +((performance.now() - window.__rec.at) / 1000).toFixed(2);
      if (!last || last.id !== id || t - last.t > 0.02) window.__calls.push({ t, id, ok, wait: o?.wait ?? 0, far: at ? Math.round(Math.hypot(at.x - d.ear.x, at.z - d.ear.z)) : 0, n: d.voices });
      return ok;
    };
  });
  const keys = String(flags.keys ?? '').split(' ').filter(Boolean).map((k) => k.split(':')).map(([t, k]) => [Number(t), k]);
  for (const [t, k] of keys) {
    await wait(Math.max(0, t * 1000 - (Date.now() - t0)));
    if (k === 'helm') await page.evaluate(() => window.__lc.sea.takeHelm());
    else if (k.startsWith('ui=')) await page.evaluate((u) => document.querySelector(`button[data-ui="${u}"]:not([hidden])`)?.click(), k.slice(3));
    else if (k.startsWith('at=')) await page.mouse.click(...k.slice(3).split(',').map(Number));
    else if (k === 'click') await page.mouse.click(480, 300);
    else if (k.startsWith('-')) await page.keyboard.up(k.slice(1));
    else await page.keyboard.down(k);
  }
  await wait(Math.max(0, Number(flags.seconds ?? 20) * 1000 - (Date.now() - t0)));
  const got = await page.evaluate(async () => ({ calls: window.__calls, music: window.__music, loops: window.__loops, held: window.__lc.sound.desk.held, data: await window.__rec.stop() }));
  await page.screenshot({ path: path.join(OUT, 'last.png') });
  const webm = path.join(OUT, 'sound.webm'), wav = path.join(OUT, 'sound.wav');
  fs.writeFileSync(webm, Buffer.from(got.data, 'base64'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', webm, '-ar', '44100', '-ac', '2', wav]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-filter_complex', 'asplit[a][b];[a]aformat=channel_layouts=mono,showwavespic=s=1800x300:colors=white[w];[b]aformat=channel_layouts=mono,showspectrumpic=s=1800x500:legend=0:scale=log:fscale=log[s];[w]pad=1800:300:0:0[w2];[s]scale=1800:500[s2];[w2][s2]vstack', '-frames:v', '1', path.join(OUT, 'wave.png')]);
  const loud = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "$0" -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|Peak:"`, wav]).toString().replace(/\s+/g, ' ');
  const held = Object.fromEntries(Object.entries(got.held).map(([k, s]) => [k, Math.round(s)]));
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ loud, held, errors, music: got.music, loops: got.loops, calls: got.calls }, null, 1));
  console.log(scene, loud, '\nmusic', got.music.map((m) => `${m.t} ${m.say}`).join(' | '), '\nloops at most', JSON.stringify(got.loops), '\nseconds held', JSON.stringify(held), '\nerrors', errors.slice(0, 5), '\n' + got.calls.map((c) => `${c.t}${c.ok ? '' : ' UNHEARD'} ${c.id}${c.far ? ` @${c.far}` : ''}${c.wait ? ` +${c.wait.toFixed(2)}` : ''}`).join(' | '));
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
