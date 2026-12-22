#!/usr/bin/env node
// Checks the Empire's rendered music (Look 05), for one who cannot hear it: node tools/empire-music-check.mjs [--pictures dir]
//   seams     a loop's file, decoded: what is after its last beat is what is after its first (the wave alike, no step)
//   rubs      low notes a half step apart ringing together for over a third of a second (a blurred pedal, a wrong bass)
//   silence   no hole of over 6 s inside a piece; nothing at its very end
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALM, FIGHTS } from './music/empire/pieces.mjs';
import { play } from './music/empire/perform.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SR = 44100, LEAD = 0.3;
const file = (n) => path.join(ROOT, 'public/music/empire', `${n}.mp3`);
const pcm = (n) => {
  const b = spawnSync('ffmpeg', ['-v', 'error', '-i', file(n), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }).stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
let bad = 0;
const say = (ok, line) => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${line}`);
};
const rms = (x, a, b) => {
  let s = 0;
  for (let k = a; k < b; k++) s += (x[k] ?? 0) ** 2;
  return Math.sqrt(s / Math.max(1, b - a));
};
for (const p of FIGHTS) {
  const L = (p.end * 60) / p.bpm;
  for (const layer of ['a', 'b']) {
    const x = pcm(`${p.id}-${layer}`);
    const from = Math.round((LEAD - 0.1) * SR), n = Math.round(0.4 * SR), shift = Math.round(L * SR);
    let xy = 0, xx = 0, yy = 0;
    for (let k = from; k < from + n; k++) {
      xy += x[k] * x[k + shift];
      xx += x[k] ** 2;
      yy += x[k + shift] ** 2;
    }
    const at = Math.round(LEAD * SR);
    const step = Math.abs(x[at] - x[at + shift]);
    const like = xy / Math.sqrt(xx * yy);
    say(like > 0.93 && step < 0.03, `${p.id}-${layer} seam: alike ${like.toFixed(4)}, step ${step.toFixed(4)}, loop ${L.toFixed(3)} s`);
  }
}
const NAMES = 'C C# D Eb E F F# G Ab A Bb B'.split(' ');
for (const p of [...CALM, ...FIGHTS]) {
  const s = play(p);
  const ends = s.notes.map((n) => {
    const up = n.t + n.len;
    let down = false;
    for (const e of s.pedal) {
      if (e.t > up) break;
      down = e.on;
    }
    return down ? (s.pedal.find((e) => !e.on && e.t > up)?.t ?? s.seconds) : up;
  });
  const rubs = [];
  s.notes.forEach((a, i) => s.notes.forEach((b, j) => {
    if (i === j || b.m - a.m !== 1 || a.m > 57) return;
    const both = Math.min(ends[i], ends[j]) - Math.max(a.t, b.t);
    // (Held by the hands themselves, it is the composer's.)
    const held = Math.min(a.t + a.len, b.t + b.len) - Math.max(a.t, b.t);
    if (both > 0.34 && held < 0.3) rubs.push(`${NAMES[a.m % 12]}${Math.floor(a.m / 12) - 1}+${NAMES[b.m % 12]} beat ${Math.max(a.at, b.at).toFixed(1)} ${both.toFixed(1)} s`);
  }));
  say(rubs.length <= (p.id === 'deep' ? 6 : 0), `${p.id} low half steps ringing together: ${rubs.length} ${rubs.slice(0, 8).join('; ')}`);
}
for (const p of CALM) {
  const x = pcm(p.id);
  let hole = 0, run = 0;
  for (let k = 0; k + 4410 < x.length - 4 * SR; k += 4410) hole = Math.max(hole, (run = rms(x, k, k + 4410) < 0.002 ? run + 0.1 : 0));
  say(hole < 6 && rms(x, x.length - 4410, x.length) < 0.002, `${p.id} longest hole ${hole.toFixed(1)} s, end ${(20 * Math.log10(rms(x, x.length - 4410, x.length) + 1e-9)).toFixed(0)} dB`);
}
const pics = process.argv.includes('--pictures') ? process.argv[process.argv.indexOf('--pictures') + 1] : null;
if (pics) for (const n of [...CALM.map((p) => p.id), ...FIGHTS.flatMap((p) => [`${p.id}-a`, `${p.id}-b`, `${p.id}-end`])]) spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', file(n), '-lavfi', 'aformat=channel_layouts=mono,showspectrumpic=s=1300x300:scale=log:fscale=log:legend=0:start=30:stop=6000', path.join(pics, `${n}.png`)]);
process.exit(bad ? 1 : 0);
