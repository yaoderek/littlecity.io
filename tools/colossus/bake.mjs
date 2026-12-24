// The Colossus as the game reads it (World 18): node tools/colossus/bake.mjs
// Writes src/life/lights/fighting/wonder-fights/colossus/giant.bin: every solid of ./figure.mjs twice, near and far
// (thinned to an eighth), read by ./giant.ts beside it. All of it deflated: a line of JSON, then each solid's points
// (3 × 12 bits in its box), its normals (3 × int8), its colours (3 × uint8) and its triangles (uint16, each as far
// below the highest seen yet as it lies, so that they pack well).
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { carve } from './carve.mjs';

const OUT = new URL('../../src/life/lights/fighting/wonder-fights/colossus/giant.bin', import.meta.url);
await MeshoptSimplifier.ready;
const made = carve().filter((m) => m.part !== 'eyes');

function thinned(m) {
  const n = m.idx.length / 3;
  // (Far off a ladder is a hair and an egg nothing.)
  if (/ladder|eggs|door|lower/.test(m.name)) return null;
  if (n < 120) return m;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.idx), new Float32Array(m.pos), 3, new Float32Array(m.nor), 3, [0.2, 0.2, 0.2], null, Math.max(90, Math.round(n / 8)) * 3, 1);
  return { ...m, idx: [...idx] };
}
/** Points in the order the triangles first ask for them; those never asked for left out. */
function ordered(m) {
  const map = new Map(), o = { ...m, pos: [], nor: [], col: [], idx: [] };
  for (const i of m.idx) {
    if (!map.has(i)) { map.set(i, map.size); for (const k of ['pos', 'nor', 'col']) o[k].push(m[k][i * 3], m[k][i * 3 + 1], m[k][i * 3 + 2]); }
    o.idx.push(map.get(i));
  }
  return o;
}
const head = [], bytes = [];
const lay = (list, far) => {
  for (const raw of list) {
    if (!raw) continue;
    const m = ordered(raw), n = m.pos.length / 3, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    if (n > 65535) throw new Error(`${m.part}/${m.name}: ${n} points`);
    for (let i = 0; i < m.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); hi[i % 3] = Math.max(hi[i % 3], m.pos[i]); }
    // (Each kind of number by itself, low and high bytes apart: it packs a third smaller.)
    const p = Buffer.alloc(n * 6), nor = Buffer.alloc(n * 3), col = Buffer.alloc(n * 3), idx = Buffer.alloc(m.idx.length * 2);
    for (let i = 0; i < n * 3; i++) {
      const d = i % 3, at = d * n + Math.floor(i / 3), v = Math.round(((m.pos[i] - lo[d]) / (hi[d] - lo[d] || 1)) * 4095);
      p[at] = v & 255; p[at + n * 3] = v >> 8;
      nor.writeInt8(Math.max(-127, Math.min(127, Math.round(m.nor[i] * 31) * 4)), at);
      col[at] = m.col[i] & 0xfc;
    }
    let top = 0;
    m.idx.forEach((v, i) => { const back = top - v; idx[i] = back & 255; idx[i + m.idx.length] = back >> 8; if (v === top) top++; });
    head.push([m.part, m.name, m.hue ?? '', far ? 1 : 0, n, m.idx.length, ...lo.map((v) => +v.toFixed(4)), ...hi.map((v) => +v.toFixed(4))]);
    bytes.push(p, nor, col, idx);
  }
};
lay(made, false);
lay(made.map(thinned), true);
const json = Buffer.from(JSON.stringify(head)), size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const packed = zlib.deflateRawSync(Buffer.concat([size, json, ...bytes]), { level: 9 });
fs.writeFileSync(OUT, packed);
const tris = (f) => head.filter((h) => h[3] === f).reduce((a, h) => a + h[5] / 3, 0);
console.log(`${(packed.length / 1024).toFixed(0)} KB; ${tris(0)} triangles near, ${tris(1)} far`);
