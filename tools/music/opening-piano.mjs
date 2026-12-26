#!/usr/bin/env node
// Notes in (JSON: seconds, notes), the game's own piano out (WAV): asked by tools/music/opening.py.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPiano, writeWav } from './piano.mjs';

const [from, to] = process.argv.slice(2);
const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const sf2 = process.env.PIANO_SF2 ?? path.join(root, '.context/capture/piano/UprightPianoKW-SF2-20220221/UprightPianoKW-20220221.sf2');
const job = JSON.parse(fs.readFileSync(from, 'utf8'));
writeWav(to, renderPiano({ notes: job.notes, pedal: job.pedal ?? [], seconds: job.seconds, sf2, peakDb: -9, fade: 2, wetDb: -40 }));
