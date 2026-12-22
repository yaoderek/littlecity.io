#!/usr/bin/env node
// When each beat of the calm pieces falls (Look 05): writes src/life/lights/sound/beats.ts.
//
//   node tools/empire-beats.mjs
//
// The calm pieces breathe (rubato), so their beats are not evenly apart: they are read off the same playing the files
// were rendered from (tools/music/empire/perform.mjs, tools/music/score.mjs), and a fight's first beat falls on one.
// Run it after a calm piece is changed.

import fs from 'node:fs';
import { CALM } from './music/empire/pieces.mjs';
import { play } from './music/empire/perform.mjs';
import first from './music/pieces/little-city-piano.mjs';
import second from './music/pieces/little-city-piano-2.mjs';
import third from './music/pieces/little-city-piano-3.mjs';

const out = {};
for (const p of [first, second, third]) {
  const beats = (p.beats ?? 4) * p.bars.length;
  out[p.name] = Array.from({ length: beats }, (_, k) => (p.start ?? 0) + (k * 60) / p.bpm);
}
for (const p of CALM) {
  const s = play(p);
  out[p.id] = Array.from({ length: Math.floor(p.end) }, (_, k) => s.clock(k));
}
const rows = Object.entries(out).map(([id, ts]) => `  '${id}': [${ts.map((t) => Number(t.toFixed(2))).join(', ')}],`);
fs.writeFileSync(new URL('../src/life/lights/sound/beats.ts', import.meta.url), `// Made by tools/empire-beats.mjs: do not edit. Owner: Look.
//
// When each beat of a calm piece falls in its file (seconds): a fight's first beat falls on one of them.

export const BEATS: Readonly<Record<string, readonly number[]>> = {
${rows.join('\n')}
};
`);
for (const [id, ts] of Object.entries(out)) console.log(`${id}: ${ts.length} beats, ${ts[0].toFixed(2)} to ${ts.at(-1).toFixed(1)} s`);
