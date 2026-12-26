#!/usr/bin/env node
// The Empire's sounds, cut and packed (Look 05).
//
//   node tools/empire-sound.mjs --fetch    fetches the recordings into .context/sound-src (not kept in the repository)
//   node tools/empire-sound.mjs            writes public/sound/empire/*.mp3 and src/life/lights/sound/bank.ts
// The big ones (guns, hits, the missile, blasts, towers falling, raiders, the kraken and the serpent) are tools/music/sounds.py's.
//
// Sources, all free of any claim:
//   <4 digits>   Joseph Sardin, BigSoundBank (https://bigsoundbank.com/licenses.html: CC0 1.0), by the sound's number
//   whale        NOAA's humpback recording, a work of the United States government: public domain
//                (Wikimedia Commons, File:Akhumphi1x.ogg)
//   thump, breath, whistle, ring, clink   made here
//
// `node tools/empire-sound.mjs --only <group>` makes that one group and leaves every other file, and its lines in the
// bank, as they are (a group made here from nothing needs no --fetch).
// The piano's notes are the game's piano (tools/music/piano.mjs).
//
// A sound is one or more variants, each a mix of layers cut from a recording, slowed or quickened (`rate`), filtered
// and faded. Every variant is brought to its level (the loudest twentieth of a second, dB), so what is soft in the
// game is soft here. A group is one file, fetched when first needed; the table says where each variant lies in it.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { biquad, readFloatWav, renderPiano, room, writeWav } from './music/piano.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const SRC = path.join(ROOT, '.context/sound-src');
const WORK = path.join(ROOT, '.context/sound-work');
const OUT = path.join(ROOT, 'public/sound/empire');
const SR = 44100;
const args = process.argv.slice(2);

/** One layer: seconds `from` + `len` of a recording. */
const cut = (src, from, len, o = {}) => ({ src: String(src), from, len, ...o });

// ── the one-shots ─────────────────────────────────────────────────────────────────────────────────
const wood = { lp: 1700, hp: 70, in: 0.06, out: 0.3 };
const SHOTS = {
  ship: {
    creak: { db: -24, of: [
      [cut('0306', 0.3, 1.5, { rate: 0.55, ...wood })], [cut('0306', 2.6, 1.3, { rate: 0.62, ...wood })], [cut('0306', 4.6, 1.4, { rate: 0.5, ...wood })],
      [cut('0302', 0.05, 1.1, { rate: 0.6, ...wood })], [cut('0305', 0.1, 1.3, { rate: 0.58, ...wood })],
    ] },
    rope: { db: -28, of: [[1.65, 0.7], [5.55, 0.5], [11.95, 0.8], [16.8, 0.9]].map(([a, d]) => [cut('0518', a, d, { rate: 0.75, lp: 2600, hp: 160, in: 0.04, out: 0.15 })]) },
    sail: { db: -22, of: [[32.95, 1.3], [45.2, 1.4], [53.95, 1.3], [57.2, 1.3], [23.5, 1.2]].map(([a, d]) => [cut('1633', a, d, { rate: 0.8, lp: 2200, hp: 60, in: 0.05, out: 0.4 })]) },
    ready: { db: -24, of: [[9.8], [11.85], [14.85]].map(([a]) => [cut('0466', a, 0.28, { rate: 0.55, lp: 2400, in: 0.002, out: 0.15 }), { thump: [150, 90, 0.12], gain: 0.5 }]) },
  },
  beasts: {
    whale: { db: -23, wet: 0.3, of: [[25.75, 1.6], [41.85, 1.9], [28.55, 0.75], [7.8, 0.6]].map(([a, d]) => [cut('whale', a, d, { rate: 0.85, lp: 1500, hp: 90, in: 0.2, out: 0.7 })]) },
    spout: { db: -24, of: [[{ breath: [1500, 700, 1.0], gain: 1 }], [{ breath: [1300, 600, 1.2], gain: 1 }]] },
    dolphin: { db: -30, of: [[{ whistle: [[0, 2600], [0.18, 4300], [0.3, 3800], [0.46, 5000]] }], [{ whistle: [[0, 4200], [0.12, 3000], [0.3, 4700]] }], [{ whistle: [[0, 3000], [0.1, 3900], [0.2, 3100], [0.3, 4100], [0.42, 3300]] }]] },
  },
  sky: {
    thunder: { db: -13, of: [['3113', 1.15, 3.6], ['3114', 1.15, 6], ['3116', 0.4, 8], ['3179', 0.35, 7.5]].map(([s, a, d]) => [cut(s, a, d, { lp: 1500, in: 0.03, out: 2.5 })]) },
    'thunder-far': { db: -20, of: [['3116', 2, 7], ['3179', 2, 6], ['3114', 2, 4.8]].map(([s, a, d]) => [cut(s, a, d, { rate: 0.85, lp: 300, in: 0.8, out: 2.8 })]) },
    gull: { db: -27, of: [[15.45, 0.5], [21.35, 0.45], [25.2, 0.5], [29.0, 0.65], [44.0, 2.6], [20.15, 0.5]].map(([a, d]) => [cut('2573', a, d, { hp: 550, lp: 4200, in: 0.03, out: 0.2 })]) },
  },
  town: {
    hammer: { db: -27, of: [[4.6], [5.85], [6.5], [7.15], [9.05]].map(([a]) => [cut('0005', a - 0.02, 0.34, { rate: 0.9, lp: 3000, in: 0.003, out: 0.2 })]) },
    saw: { db: -32, of: [[3.95, 1.9], [0.2, 1.1]].map(([a, d]) => [cut('0559', a, d, { rate: 0.9, lp: 2400, in: 0.05, out: 0.2 })]) },
    bell: { db: -27, wet: 0.4, of: [[cut('0830', 9.3, 2.0, { lp: 2200, in: 0.01, out: 1.4 })], [cut('0830', 49.8, 2.0, { lp: 2200, in: 0.01, out: 1.4 })]] },
    coin: { db: -27, of: [[18.58, 0.75], [24.53, 0.75], [14.73, 0.65], [22.83, 0.7]].map(([a, d]) => [cut('0193', a, d, { rate: 0.85, lp: 5500, in: 0.003, out: 0.3 })]) },
    buy: { db: -24, of: [[7.33], [12.08]].map(([a], i) => [cut('0193', a, 1.0, { rate: 0.85, lp: 5500, in: 0.003, out: 0.4 }), cut('0466', [9.8, 14.85][i], 0.28, { rate: 0.6, lp: 2000, in: 0.002, out: 0.15, gain: 0.8 })]) },
    horn: { db: -20, wet: 0.3, of: [[cut('1048', 0.03, 0.85, { rate: 0.16, lp: 420, in: 0.4, out: 1.8 })]] },
  },
  // (Home 40) A coin on coins: one take, at a true pitch (G6), for the drawing plays them up a scale.
  coins: { clink: { db: -25, of: [[{ clink: [1568, 0.5] }, { breath: [9000, 5000, 0.02], gain: 0.12 }]] } },
  // (Fighting 27b) The Harpooners: a great low skin drum far down in the dark, a tarred rope cracking taut, a pawl on an iron wheel.
  dread: {
    drum: { db: -15, wet: 0.45, of: [[88, 41], [84, 39], [92, 43]].map(([a, b]) => [{ thump: [a, b, 1.5] }, { thump: [a * 1.6, b * 1.7, 0.7], gain: 0.75 }, { breath: [500, 160, 0.09], gain: 0.16 }]) },
    snap: { db: -13, wet: 0.2, of: [[0, 1], [1, 1.12]].map(([, k]) => [{ breath: [5200 * k, 1700, 0.05], gain: 1 }, { thump: [420 * k, 95, 0.22], gain: 0.9 }, { breath: [1500, 420 * k, 0.24], gain: 0.4, at: 0.02 }]) },
    clank: { db: -21, wet: 0.12, of: [[205, 0.42], [221, 0.38], [193, 0.45]].map(([f, d]) => [{ ring: [f, d] }, { thump: [150, 62, 0.13], gain: 1 }, { breath: [2600, 900, 0.03], gain: 0.3 }]) },
  },
};

// ── what goes on and on ───────────────────────────────────────────────────────────────────────────
const LOOPS = {
  sea: { src: '0915', from: 40, len: 16, lp: 3600, hp: 60, db: -27 },
  rough: { src: '2570', from: 60, len: 16, lp: 2600, hp: 45, db: -24 },
  wind: { src: '0146', from: 20, len: 15, lp: 1500, hp: 70, db: -26, level: true },
  bow: { src: '1447', from: 30, len: 11, lp: 2600, hp: 180, db: -26, level: true, thick: true },
  rain: { src: '0740', from: 70.5, len: 11, lp: 5200, hp: 320, db: -27, level: true, thick: true },
  harbour: { src: '2573', from: 86, len: 18, lp: 3200, hp: 90, db: -30 },
};
const FADE = 1.5;
/** As the music's loops: a little of the loop before its beginning and after its end. */
const LEAD = 0.3;
const AFTER = 0.3;

// ── making them ───────────────────────────────────────────────────────────────────────────────────
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(SRC, { recursive: true });
const fileOf = (src) => path.join(SRC, src === 'whale' ? 'whale.ogg' : `${src}.mp3`);
if (args.includes('--fetch')) {
  const used = new Set(['2341', ...Object.values(LOOPS).map((l) => l.src)]);
  for (const g of Object.values(SHOTS)) for (const s of Object.values(g)) for (const v of s.of) for (const l of v) if (l.src) used.add(l.src);
  // (… and tools/music/sounds.py's.)
  for (const [, n] of fs.readFileSync(path.join(ROOT, 'tools/music/sounds.py'), 'utf8').matchAll(/'(\d{4})'/g)) used.add(n);
  for (const src of used) {
    if (fs.existsSync(fileOf(src))) continue;
    const url = src === 'whale' ? 'https://upload.wikimedia.org/wikipedia/commons/f/f5/Akhumphi1x.ogg' : `https://bigsoundbank.com/UPLOAD/mp3/${src}.mp3`;
    execFileSync('curl', ['-sfL', '-A', 'generic-client/1.0', '-o', fileOf(src), url]);
    console.log(`fetched ${src}`);
  }
  process.exit(0);
}

const TAU = Math.PI * 2;
const temp = path.join(WORK, `t${process.pid}.wav`);
function read(src, from, len, rate = 1) {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(from), '-t', String(len), '-i', fileOf(src), '-ac', '2', '-af', `aresample=${SR},asetrate=${Math.round(SR * rate)},aresample=${SR}`, '-c:a', 'pcm_f32le', temp]);
  const [l, r] = readFloatWav(temp);
  return l.map((x, k) => (x + r[k]) / 2);
}
const fades = (x, a, b) => {
  const A = Math.min(x.length, Math.round(a * SR)), B = Math.min(x.length, Math.round(b * SR));
  for (let k = 0; k < A; k++) x[k] *= Math.sin((Math.PI / 2) * (k / A)) ** 2;
  for (let k = 0; k < B; k++) x[x.length - 1 - k] *= Math.sin((Math.PI / 2) * (k / B)) ** 2;
  return x;
};
let seed = 0x51f15e;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const top = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
const unit = (x) => {
  const t = top(x);
  return x.map((v) => v / t);
};
function layer(l) {
  if (l.thump) {
    // A sine falling in pitch: the body of a blow.
    const [f0, f1, len] = l.thump;
    let ph = 0;
    return Float32Array.from({ length: Math.round(len * SR) }, (_, k) => {
      const u = k / (len * SR);
      ph += (TAU * f0 * (f1 / f0) ** Math.min(1, u / 0.6)) / SR;
      return Math.sin(ph) * Math.min(1, k / 200) * Math.exp(-4.2 * u) * (1 - u);
    });
  }
  if (l.breath) {
    const [f0, f1, len] = l.breath;
    const x = Float32Array.from({ length: Math.round(len * SR) }, () => rnd() * 2 - 1);
    const lo = biquad(biquad(x.slice(), 'lp', f0), 'hp', f0 / 3), hi = biquad(biquad(x.slice(), 'lp', f1), 'hp', f1 / 3);
    return lo.map((v, k) => {
      const u = k / x.length;
      return (v * (1 - u) + hi[k] * u) * Math.sin(Math.PI * u ** 0.75) ** 2;
    });
  }
  if (l.ring) {
    // Struck iron: partials out of tune with each other, the high ones gone first.
    const [f, len] = l.ring;
    return Float32Array.from({ length: Math.round(len * SR) }, (_, k) => {
      const t = k / SR;
      let v = 0;
      [[1, 1], [2.32, 0.7], [3.91, 0.5], [5.43, 0.32], [7.86, 0.16]].forEach(([m, g], i) => (v += g * Math.sin(TAU * f * m * t + i) * Math.exp(-t * (9 + i * 9))));
      return v * Math.min(1, k / 60) * (1 - t / len);
    });
  }
  if (l.clink) {
    // A small gold coin: a clear note, its partials a thin disc's, the bright ones gone at once.
    const [f, len] = l.clink;
    return Float32Array.from({ length: Math.round(len * SR) }, (_, k) => {
      const t = k / SR;
      let v = 0;
      [[1, 1, 9], [2, 0.35, 14], [2.76, 0.55, 20], [4.07, 0.22, 34], [5.4, 0.16, 48]].forEach(([m, g, d], i) => (v += g * Math.sin(TAU * f * m * t + i * 0.7) * Math.exp(-t * d)));
      return v * Math.min(1, k / 30) * (1 - t / len);
    });
  }
  if (l.whistle) {
    const pts = l.whistle, len = pts.at(-1)[0];
    let ph = 0;
    return Float32Array.from({ length: Math.round(len * SR) }, (_, k) => {
      const t = k / SR;
      let i = 1;
      while (i < pts.length - 1 && t > pts[i][0]) i++;
      const [t0, f0] = pts[i - 1], [t1, f1] = pts[i];
      const u = Math.sin((Math.PI / 2) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0)))) ** 2;
      ph += (TAU * (f0 + (f1 - f0) * u)) / SR;
      return Math.sin(ph) * Math.sin((Math.PI * t) / len) ** 0.7;
    });
  }
  const x = read(l.src, l.from, l.len, l.rate);
  if (l.hp) biquad(biquad(x, 'hp', l.hp), 'hp', l.hp);
  if (l.lp) biquad(x, 'lp', l.lp);
  return fades(x, l.in ?? 0.005, l.out ?? 0.05);
}
/** The loudest twentieth of a second, dB. */
const loudest = (x) => {
  const n = 2205;
  let best = 0;
  for (let a = 0; a < Math.max(1, x.length - n); a += n / 5) {
    let s = 0;
    for (let k = a; k < Math.min(x.length, a + n); k++) s += x[k] * x[k];
    best = Math.max(best, s / n);
  }
  return 10 * Math.log10(best + 1e-12);
};
const level = (x, db) => {
  let g = 10 ** ((db - loudest(x)) / 20);
  g = Math.min(g, 0.7 / top(x));
  return x.map((v) => v * g);
};
function variant(layers, wet, db) {
  const parts = layers.map((l) => ({ x: unit(layer(l)), at: Math.round((l.at ?? 0) * SR), gain: l.gain ?? 1 }));
  let out = new Float32Array(Math.max(...parts.map((p) => p.at + p.x.length)) + (wet ? Math.round(1.4 * SR) : 0));
  for (const p of parts) for (let k = 0; k < p.x.length; k++) out[k + p.at] += p.x[k] * p.gain;
  if (wet) {
    const [l, r] = room(out, { rt60: 2 });
    let a = 0, b = 0;
    for (let k = 0; k < out.length; k++) {
      a += out[k] ** 2;
      b += (l[k] + r[k]) ** 2;
    }
    const g = Math.sqrt(a / b) * wet;
    out = fades(out.map((x, k) => x + (l[k] + r[k]) * g), 0.002, 0.5);
  }
  return level(out, db);
}
const GAP = Math.round(0.12 * SR);
const encode = (name, x, kbps) => {
  const wav = path.join(WORK, `${name}.wav`);
  writeWav(wav, [x, x]);
  const out = path.join(OUT, `${name}.mp3`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-ac', '1', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, '-ar', String(SR), out]);
  console.log(`${path.relative(ROOT, out)}  ${(fs.statSync(out).size / 1e3).toFixed(0)} kB, ${(x.length / SR).toFixed(1)} s, peak ${(20 * Math.log10(top(x))).toFixed(1)} dBFS`);
};
const round = (x) => Math.round(x * 1000) / 1000;
/** Lays sounds one after another in one file; where each begins and how long it is. */
const pack = (name, list, kbps) => {
  const total = list.reduce((n, x) => n + x.length + GAP, GAP);
  const all = new Float32Array(total);
  const where = [];
  let at = GAP;
  for (const x of list) {
    all.set(x, at);
    where.push([round(at / SR), round(x.length / SR)]);
    at += x.length + GAP;
  }
  encode(name, all, kbps);
  return where;
};

const bank = {};
const BANK_TS = path.join(ROOT, 'src/life/lights/sound/bank.ts');
const rowOf = (id, b) => `  ${/^[a-z]+$/.test(id) ? id : `'${id}'`}: { group: '${b.group}', at: [${b.at.map((x) => `[${x.join(', ')}]`).join(', ')}] },`;
const onlyGroup = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
if (onlyGroup && !SHOTS[onlyGroup]) throw new Error(`no such group: ${onlyGroup}`);
for (const [group, sounds] of Object.entries(SHOTS)) {
  if (onlyGroup && group !== onlyGroup) continue;
  const list = [], names = [];
  for (const [id, s] of Object.entries(sounds)) for (const v of s.of) {
    list.push(variant(v, s.wet, s.db));
    names.push(id);
  }
  const where = pack(group, list, 56);
  names.forEach((id, i) => (bank[id] ??= { group, at: [] }).at.push(where[i]));
}
if (onlyGroup) {
  const kept = fs.readFileSync(BANK_TS, 'utf8').split('\n').filter((l) => !l.includes(`{ group: '${onlyGroup}'`));
  const end = kept.findIndex((l) => l.startsWith('} as const satisfies'));
  kept.splice(end, 0, ...Object.entries(bank).map(([id, b]) => rowOf(id, b)));
  fs.writeFileSync(BANK_TS, kept.join('\n'));
  fs.rmSync(temp, { force: true });
  process.exit(0);
}
const loops = {};
for (const [id, l] of Object.entries(LOOPS)) {
  let x = read(l.src, l.from, l.len + FADE);
  if (l.level) {
    // Evened out: its slow swells are the game's to make.
    let e = 0;
    const g = Float32Array.from(x, (v) => (e += (v * v - e) / (1.2 * SR)));
    const mean = Math.sqrt(g.reduce((a, b) => a + b, 0) / g.length);
    x = x.map((v, k) => v * Math.min(3, mean / Math.sqrt(g[k] + mean * mean * 0.02)));
  }
  biquad(biquad(x, 'hp', l.hp), 'hp', l.hp);
  biquad(x, 'lp', l.lp);
  const n = Math.round(l.len * SR), f = Math.round(FADE * SR);
  let y = x.slice(0, n);
  for (let k = 0; k < f; k++) {
    const u = (Math.PI / 2) * (k / f);
    y[k] = x[k] * Math.sin(u) + x[n + k] * Math.cos(u);
  }
  // Laid over itself twice, further along: its lulls and its sharpest drops fall in with the rest.
  if (l.thick) y = y.map((v, k) => (v + y[(k + Math.round(n * 0.38)) % n] + y[(k + Math.round(n * 0.71)) % n]) / Math.sqrt(3));
  let s = 0;
  for (const v of y) s += v * v;
  const g = Math.min(10 ** ((l.db - 10 * Math.log10(s / n)) / 20), 0.7 / top(y));
  const lead = Math.round(LEAD * SR), after = Math.round(AFTER * SR);
  encode(`loop-${id}`, Float32Array.from({ length: lead + n + after }, (_, k) => y[(k - lead + n) % n] * g), 48);
  loops[id] = l.len;
}

// The piano's notes, a minor third apart: C3 to E flat 6, each let ring. The moments are played on them.
const NOTES = Array.from({ length: 14 }, (_, k) => 48 + k * 3);
const EACH = 2.8;
const SF2 = process.env.PIANO_SF2 ?? ['.context/capture/piano', '../prague/.context/capture/piano'].map((d) => path.resolve(ROOT, d, 'UprightPianoKW-SF2-20220221/UprightPianoKW-20220221.sf2')).find((f) => fs.existsSync(f));
const [pl, pr] = renderPiano({ notes: NOTES.map((m, i) => ({ t: 0.1 + i * 4, len: 3.2, m, v: 58 })), pedal: [], seconds: NOTES.length * 4 + 0.5, sf2: SF2, peakDb: -3, fade: 0.5, wetDb: -11 });
const piano = pack('piano', NOTES.map((_, i) => {
  const a = Math.round((0.1 + i * 4 - 0.01) * SR);
  return level(fades(pl.slice(a, a + Math.round(EACH * SR)).map((x, k) => (x + pr[a + k]) / 2), 0.004, 1.2), -20);
}), 56);

// (The big sounds are tools/music/sounds.py's: their rows, and their loops, stay as they are.)
const was = fs.existsSync(BANK_TS) ? fs.readFileSync(BANK_TS, 'utf8') : '';
const theirs = was.split('\n').filter((l) => /^ {2}\S+: \{ group: '/.test(l) && !SHOTS[l.match(/group: '([a-z]+)'/)[1]]);
for (const [, k, v] of (was.match(/^export const LOOPS = \{ (.*) \} as const;$/m)?.[1] ?? '').matchAll(/([a-z]+): ([\d.]+)/g)) loops[k] ??= Number(v);
const groupsOf = (rows) => [...new Set(rows.map((l) => l.match(/group: '([a-z]+)'/)[1]))].map((g) => `'${g}'`).join(' | ');
const lines = [...Object.entries(bank).map(([id, b]) => rowOf(id, b)), ...theirs];
fs.writeFileSync(BANK_TS, `// Made by tools/empire-sound.mjs and tools/music/sounds.py (the recipes and every source are there): do not edit. Owner: Look.
//
// Where each sound's variants lie in its group's file (public/sound/empire/<group>.mp3): [begins, lasts], seconds.

export interface Sound {
  group: Group;
  at: readonly (readonly [number, number])[];
}
export type Group = ${groupsOf(lines)};

export const BANK = {
${lines.join('\n')}
} as const satisfies Record<string, Sound>;
export type SoundId = keyof typeof BANK;

/** What goes on and on (loop-<id>.mp3): the loop's length; it begins LOOP_LEAD into its file. */
export const LOOPS = { ${Object.entries(loops).map(([k, v]) => `${k}: ${v}`).join(', ')} } as const;
export type LoopId = keyof typeof LOOPS;
export const LOOP_LEAD = ${LEAD};

/** The piano's notes (piano.mp3): MIDI note, begins, lasts. */
export const PIANO: readonly (readonly [number, number, number])[] = [${piano.map(([a, d], i) => `[${NOTES[i]}, ${a}, ${d}]`).join(', ')}];
`);
fs.rmSync(temp, { force: true });
