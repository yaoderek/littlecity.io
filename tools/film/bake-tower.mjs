// Bakes the opening film's Great Lighthouse into src/life/lights/opening/trailer/tower.bin: node tools/film/bake-tower.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { loadModule, ROOT } from '../lib/vite.mjs';

const { mod, close } = await loadModule('/src/life/lights/opening/trailer/tower.bake.ts');
const { bytes, corners, was } = mod.bake(), small = zlib.deflateRawSync(bytes, { level: 9 });
fs.writeFileSync(path.join(ROOT, 'src/life/lights/opening/trailer/tower.bin'), small);
console.log(`${was} corners, ${corners} kept: ${(small.length / 1024).toFixed(0)} KB (${(bytes.length / 1e6).toFixed(1)} MB opened, ${((corners * 16) / 1e6).toFixed(1)} MB on the card)`);
await close();
