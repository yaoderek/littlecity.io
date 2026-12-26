#!/usr/bin/env node
// When each beat of the calm pieces falls (Look 05): writes src/life/lights/sound/beats.ts.
//
//   node tools/empire-beats.mjs
//
// The calm pieces breathe (rubato), so their beats are not evenly apart: tools/music/calm.py writes them as it ships the
// files (tools/music/calm.beats.json), and a fight's first beat falls on one.
// Run it after a calm piece is changed.

import fs from 'node:fs';
import first from './music/pieces/little-city-piano.mjs';
import second from './music/pieces/little-city-piano-2.mjs';
import third from './music/pieces/little-city-piano-3.mjs';

const out = {};
for (const p of [first, second, third]) {
  const beats = (p.beats ?? 4) * p.bars.length;
  out[p.name] = Array.from({ length: beats }, (_, k) => (p.start ?? 0) + (k * 60) / p.bpm);
}
Object.assign(out, JSON.parse(fs.readFileSync(new URL('./music/calm.beats.json', import.meta.url), 'utf8')));
const rows = Object.entries(out).map(([id, ts]) => `  '${id}': [${ts.map((t) => Number(t.toFixed(2))).join(', ')}],`);
fs.writeFileSync(new URL('../src/life/lights/sound/beats.ts', import.meta.url), `// Made by tools/empire-beats.mjs: do not edit. Owner: Look.
//
// When each beat of a calm piece falls in its file (seconds): a fight's first beat falls on one of them.

export const BEATS: Readonly<Record<string, readonly number[]>> = {
${rows.join('\n')}
};
`);
for (const [id, ts] of Object.entries(out)) console.log(`${id}: ${ts.length} beats, ${ts[0].toFixed(2)} to ${ts.at(-1).toFixed(1)} s`);
