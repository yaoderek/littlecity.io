#!/usr/bin/env node
// The Empire's music, rendered (Look 05): tools/music/empire/pieces.mjs played by the game's own piano.
//
//   node tools/empire-music.mjs [id …]     writes public/music/empire/*.mp3 (WAVs under .context/music/empire)
//   --dry                                  what each is, and its checks, rendering nothing
//
// Needs fluidsynth, ffmpeg and the piano SoundFont ($PIANO_SF2 or --sf2: tools/music/piano.mjs). The fights are the
// orchestra's: tools/music/battle.py.
// All are as loud as the Free game's first piece (LUFS).

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALM } from './music/empire/pieces.mjs';
import { play } from './music/empire/perform.mjs';
import { renderPiano, SR, writeWav } from './music/piano.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const flag = (k) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const SF2 = flag('sf2') ?? process.env.PIANO_SF2 ?? ['.context/capture/piano', '../prague/.context/capture/piano'].map((d) => path.resolve(ROOT, d, 'UprightPianoKW-SF2-20220221/UprightPianoKW-20220221.sf2')).find((f) => fs.existsSync(f));
const asked = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--sf2');
const OUT = path.join(ROOT, 'public/music/empire');
const WORK = path.join(ROOT, '.context/music/empire');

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
  for (const p of CALM) {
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
  console.log(`(the Free game's first piece: ${TARGET.toFixed(1)} LUFS)`);
}
