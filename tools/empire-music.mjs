#!/usr/bin/env node
// The Empire's music, rendered (Look 05): tools/music/empire/pieces.mjs played by the game's own piano.
//
//   node tools/empire-music.mjs [id …]     writes public/music/empire/*.mp3 (WAVs under .context/music/empire)
//   --dry                                  what each is, and its checks, rendering nothing
//
// Needs fluidsynth, ffmpeg, the piano SoundFont ($PIANO_SF2 or --sf2: tools/music/piano.mjs) and, for the drum, the CC0
// bass tom BigSoundBank 2341 (fetched into .context/sound-src by tools/empire-sound.mjs --fetch).
//
// A calm piece is one file. A fight is three: `<id>-a` its loop, `<id>-b` the second layer of the same loop (mono: the
// low octaves, the drum, the singer), `<id>-end` its close. A loop's file holds a little of the loop before its first
// beat and after its last, so it closes wherever a browser's decoder begins it: the player loops [LEAD, LEAD + bars].
// All are as loud as the Free game's first piece (LUFS), a loop with both its layers at most 2 over it.

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALM, FIGHTS } from './music/empire/pieces.mjs';
import { play } from './music/empire/perform.mjs';
import { biquad, readFloatWav, renderPiano, room, SR, writeWav } from './music/piano.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const flag = (k) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const SF2 = flag('sf2') ?? process.env.PIANO_SF2 ?? ['.context/capture/piano', '../prague/.context/capture/piano'].map((d) => path.resolve(ROOT, d, 'UprightPianoKW-SF2-20220221/UprightPianoKW-20220221.sf2')).find((f) => fs.existsSync(f));
const asked = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--sf2');
const OUT = path.join(ROOT, 'public/music/empire');
const WORK = path.join(ROOT, '.context/music/empire');
/** Of the loop, before its first beat and after its last (seconds): src/life/lights/sound/music.list.ts has the same. */
export const LEAD = 0.3;
const AFTER = 0.6;

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

export function loudness(file) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const s = stderr.slice(stderr.lastIndexOf('Summary:'));
  return { lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(s)?.[1]), peak: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(s)?.[1]) };
}
const TARGET = loudness(path.join(ROOT, 'public/music/little-city-piano.mp3')).lufs;
const lin = (db) => 10 ** (db / 20);
const scale = (chs, g) => chs.map((c) => c.map((x) => x * g));
const measured = (name, chs) => {
  const f = path.join(WORK, `${name}.wav`);
  writeWav(f, [chs[0], chs[1] ?? chs[0]]);
  return loudness(f);
};

/** The low drum: the bass tom a third slower (its 75 Hz at 50), its stick taken off, in the piano's room. */
let tom = null;
function drum(hits, at, seconds) {
  if (!tom) {
    const src = [path.join(ROOT, '.context/sound-src/2341.mp3')].find((f) => fs.existsSync(f));
    if (!src) throw new Error('no drum: node tools/empire-sound.mjs --fetch');
    const f = path.join(WORK, 'tom.wav');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-af', `asetrate=${SR}*0.68,aresample=${SR},atrim=0.1`, '-ac', '2', '-c:a', 'pcm_f32le', f]);
    [tom] = readFloatWav(f);
    let from = 0;
    while (Math.abs(tom[from]) < 0.05) from++;
    tom = biquad(biquad(tom.slice(Math.max(0, from - 80), from + Math.round(1.4 * SR)), 'lp', 260), 'lp', 420);
    for (let k = 0; k < 200; k++) tom[k] *= k / 200;
    for (let k = 0, n = tom.length, f2 = 0.5 * SR; k < f2; k++) tom[n - 1 - k] *= k / f2;
    let top = 0;
    for (const x of tom) top = Math.max(top, Math.abs(x));
    tom = tom.map((x) => x / top);
  }
  const out = new Float32Array(Math.ceil(seconds * SR));
  for (const h of hits) {
    // A lighter stroke is a little higher and duller, as a drum's is.
    const rate = h.low ? 1 : 1.12;
    const from = Math.round(at(h.at) * SR);
    for (let k = 0; k * rate < tom.length - 1; k++) {
      const i = from + k;
      if (i < 0 || i >= out.length) continue;
      const x = k * rate, a = Math.floor(x);
      out[i] += (tom[a] + (tom[a + 1] - tom[a]) * (x - a)) * h.v * h.v * 0.9;
    }
  }
  const [l, r] = room(out, { rt60: 1.1 });
  let e = 0, w = 0;
  for (let k = 0; k < out.length; k++) {
    e += out[k] ** 2;
    w += l[k] ** 2;
  }
  const wet = w > 0 ? Math.sqrt(e / w) * 0.22 : 0;
  return [out.map((x, k) => x + l[k] * wet), out.map((x, k) => x + r[k] * wet)];
}

const encode = (name, chs, kbps) => {
  const wav = path.join(WORK, `${name}.wav`);
  writeWav(wav, [chs[0], chs[1] ?? chs[0]]);
  const out = path.join(OUT, `${name}.mp3`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, ...(chs.length === 1 ? ['-ac', '1'] : []), '-map_metadata', '-1', '-c:a', 'libmp3lame', ...(kbps ? ['-b:a', `${kbps}k`] : ['-q:a', '5']), '-ar', String(SR), out]);
  const h = loudness(out);
  console.log(`  → ${path.relative(ROOT, out)}  ${(fs.statSync(out).size / 1e6).toFixed(2)} MB, ${(chs[0].length / SR).toFixed(1)} s, ${h.lufs.toFixed(1)} LUFS, peak ${h.peak.toFixed(1)} dBFS`);
  return h;
};
/** Brings sound to `lufs`, its peaks kept a decibel under full. */
const bring = (name, chs, lufs) => {
  const m = measured(name, chs);
  return scale(chs, lin(Math.min(lufs - m.lufs, -1 - m.peak)));
};

const wanted = (p) => asked.length === 0 || asked.includes(p.id);
if (args.includes('--dry')) {
  for (const p of [...CALM, ...FIGHTS]) {
    const s = play(p);
    console.log(`${p.id.padEnd(8)} ${p.by}, ${p.title}: ${s.seconds.toFixed(1)} s, ${s.notes.length} notes`);
  }
} else {
  for (const p of CALM.filter(wanted)) {
    console.log(`${p.id}: ${p.by}, ${p.title}`);
    const s = play(p);
    const chs = renderPiano({ notes: s.notes, pedal: s.pedal, seconds: s.seconds, sf2: SF2, midFile: path.join(WORK, `${p.id}.mid`), peakDb: -3, fade: 3, wetDb: p.wet ?? -13 });
    encode(p.id, bring(p.id, chs, TARGET));
  }
  for (const p of FIGHTS.filter(wanted)) {
    console.log(`${p.id}: ${p.by}, ${p.title}`);
    const L = (p.end * 60) / p.bpm;
    const RUN = 5;
    /** The loop between itself and itself, so that its ends carry what rings over them. */
    const loop = (part) => {
      const s = play({ ...p, ...part, start: 0, ring: 0 });
      const notes = [], pedal = [];
      for (const k of [-1, 0, 1]) {
        for (const n of s.notes) if (n.t + k * L > -RUN + 0.05 && n.t + k * L < L + 1.5) notes.push({ ...n, t: n.t + k * L + RUN });
        for (const e of s.pedal) if (e.t + k * L > -RUN + 0.05 && e.t + k * L < L + 1.5) pedal.push({ ...e, t: e.t + k * L + RUN });
      }
      notes.sort((a, b) => a.t - b.t);
      pedal.sort((a, b) => a.t - b.t);
      const chs = renderPiano({ notes, pedal, seconds: RUN + L + 2, sf2: SF2, midFile: path.join(WORK, `${p.id}.mid`), peakDb: -6, fade: 0.2, wetDb: -15 });
      return chs.map((c) => c.slice(Math.round((RUN - LEAD) * SR), Math.round((RUN + L + AFTER) * SR)));
    };
    /** What is before the first beat and after the last made one and the same (blended in just before the beat): the seam is no seam. */
    const closed = (chs) => chs.map((c) => {
      const y = c.slice();
      const shift = Math.round(L * SR);
      for (let k = 0; k < Math.round((LEAD + AFTER) * SR) && k + shift < c.length; k++) {
        const w = Math.max(0, Math.min(1, (k / SR - (LEAD - 0.06)) / 0.045));
        y[k] = y[k + shift] = c[k] * w + c[k + shift] * (1 - w);
      }
      return y;
    });
    const a = bring(`${p.id}-a`, closed(loop({})), TARGET - 0.5);
    let b = loop(p.second);
    const hits = p.second.drum;
    const at = (beat) => (beat * 60) / p.bpm + LEAD;
    const d = drum([-1, 0, 1].flatMap((k) => hits.map((h) => ({ ...h, at: h.at + k * p.end }))).filter((h) => at(h.at) > -2 && at(h.at) < LEAD + L + AFTER), at, a[0].length / SR);
    b = b.map((c) => biquad(c, 'peak', 90, 0.7, 2));
    // The piano of the second layer and its drum, peaks alike; then the two under the first layer: 2 over it together.
    const mono = new Float32Array(a[0].length);
    for (let k = 0; k < mono.length; k++) mono[k] = ((b[0][k] ?? 0) + (b[1][k] ?? 0)) * 0.55 + ((d[0][k] ?? 0) + (d[1][k] ?? 0)) * 0.42;
    let lo = 0, hi = 3;
    for (let i = 0; i < 7; i++) {
      const g = (lo + hi) / 2;
      const m = measured(`${p.id}-try`, a.map((c) => c.map((x, k) => x + mono[k] * g)));
      if (m.lufs > TARGET + 1.6 || m.peak > -1.2) hi = g;
      else lo = g;
    }
    const both = measured(`${p.id}-both`, a.map((c) => c.map((x, k) => x + mono[k] * lo)));
    encode(`${p.id}-a`, a, 112);
    encode(`${p.id}-b`, closed([mono.map((x) => x * lo)]), 72);
    console.log(`  both layers: ${both.lufs.toFixed(1)} LUFS, peak ${both.peak.toFixed(1)} dBFS; the loop is ${L.toFixed(3)} s, ${p.bars} bars`);
    // The close.
    const beats = p.close.bars * p.beats;
    const e = play({ ...p, right: p.close.right, left: p.close.left, loud: p.close.loud, accent: undefined, end: beats, ring: 5, start: LEAD, pedal: [[0, 2], [2, 99]] });
    const piano = renderPiano({ notes: e.notes, pedal: e.pedal, seconds: e.seconds, sf2: SF2, peakDb: -6, fade: 3, wetDb: -13 });
    const ed = drum(p.close.drum, at, e.seconds);
    encode(`${p.id}-end`, bring(`${p.id}-end`, piano.map((c, i) => c.map((x, k) => x + (ed[i][k] ?? 0) * 0.32)), TARGET + 1), 96);
  }
  console.log(`(the Free game's first piece: ${TARGET.toFixed(1)} LUFS)`);
}
