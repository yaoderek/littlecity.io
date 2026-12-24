#!/usr/bin/env node
/* global Buffer */
// The Empire's whole chart from straight above, as the map draws it (src/render/worldmap.ts), with no mist: the
// picture World 09 judges the sea's shape by. No browser: the map's painter is pure.
//
//   node tools/chart-look.mjs [--out .context/chart/now.png] [--seed 7] [--rect x0,z0,x1,z1] [--px 2]
//                             [--stats] [--quick] [--rings 100,60]
// --quick: the islands and shallows alone (no world laid), wonders' boxes and places marked: a few seconds.
// --land 4: (World 17) the land of an Empire begun before the ridges.
// --rings: (World 15) home marked, and dashed rings that many columns round its fire (the first strong).
//
// --px: pixels a column in the picture (the painter's 8, boxed down): 1 the whole chart at 1024, 2 at 2048, 8 as
// the map is drawn up close. --rect: only these columns. --stats prints the land's share and the islands' sizes.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { loadModule, parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const out = path.resolve(ROOT, String(flags.out ?? '.context/chart/now.png'));
fs.mkdirSync(path.dirname(out), { recursive: true });
const rect = flags.rect ? String(flags.rect).split(',').map(Number) : null;

function png(w, h, rgb) {
  const crcT = new Int32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  const crc = (b) => {
    let c = -1;
    for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]), sum = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

const { mod, close } = await loadModule('/tools/chart-look.main.ts');
let code = 0;
try {
  const rings = flags.rings ? String(flags.rings).split(',').map(Number) : [];
  const r = (flags.quick ? mod.quick : mod.main)({ seed: Number(flags.seed ?? 7), rect, px: Number(flags.px ?? 2), stats: !!flags.stats, rings, land: flags.land ? Number(flags.land) : undefined, log: (l) => console.log(l) });
  fs.writeFileSync(out, png(r.width, r.height, r.rgb));
  console.log(`${out} ${r.width}x${r.height}`);
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await close();
}
process.stdout.write('', () => process.exit(code));
