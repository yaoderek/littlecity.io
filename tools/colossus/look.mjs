// Quick pictures of the Colossus while it is shaped (World 18), drawn by hand here: no browser, no graphics card.
//   node tools/colossus/look.mjs <out.png> [--views front,east,back,west] [--flat] [--fast] [--only head] [--pose '{"nod":0.4}'] [--size 700x900]
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { newFrames, REST, stand } from '../../src/life/lights/fighting/wonder-fights/colossus/bones.ts';
import { carve } from './carve.mjs';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[i + 1]; };
const [W, H] = String(flag('size', '700x900')).split('x').map(Number);
// Each view: the eye, what it looks at, half the height it takes in at that distance (no vanishing), or a lens in degrees.
const VIEWS = {
  front: [[0, 26, -90], [1, 26, 0], 26], back: [[0, 26, 90], [1, 26, 0], 26], east: [[90, 26, 0], [0, 26, 0], 26], west: [[-90, 26, 0], [0, 26, 0], 26],
  helm: [[-14, 40, -52], [1, 25, 0], 27], under: [[2, 3, -24], [1, 27, 0], 24], quarter: [[-50, 22, -70], [1, 25, 0], 26], rear: [[50, 36, 60], [0, 25, 0], 26],
  face: [[0, 42, -40], [0, 42, 0], 5.4], face34: [[-26, 43, -32], [0, 42, 0], 5.4], side: [[-40, 42, 0], [0, 42, 0], 5.4], bust: [[-14, 44, -40], [0, 38, 0], 11],
  hand: [[26, 52, -36], [13, 45, 0], 7], fist: [[-34, 26, -40], [-12, 24, -4], 6], knee: [[-20, 18, -40], [-7, 15, 0], 6], foot: [[24, 16, -30], [10, 6, -1], 5], back34: [[-30, 40, 50], [0, 34, 0], 14],
};
const t0 = Date.now(), only = flag('only', null);
const meshes = carve({ only: only ? String(only).split(',') : null, fast: !!flag('fast', false) });
const tris = meshes.reduce((a, m) => a + m.idx.length / 3, 0), verts = meshes.reduce((a, m) => a + m.pos.length / 3, 0);
console.log(`${meshes.length} solids, ${tris} triangles, ${verts} points, ${Date.now() - t0} ms`);
if (flag('list', false)) for (const m of meshes) console.log(`  ${m.part}/${m.name} ${m.idx.length / 3}`);
const frames = stand({ ...REST, ...JSON.parse(String(flag('pose', '{}'))) }, newFrames());
const flat = !!flag('flat', false);
const LIGHT = [0.287, 0.82, 0.49];
function draw([eye, to, half]) {
  const S = 2, w = W * S, h = H * S, zb = new Float32Array(w * h).fill(1e9), ids = new Uint16Array(w * h), nb = new Float32Array(w * h * 3), cb = new Float32Array(w * h * 3);
  const f = [0, 1, 2].map((i) => to[i] - eye[i]), fl = Math.hypot(...f); f.forEach((v, i) => (f[i] = v / fl));
  const r = [-f[2], 0, f[0]], rl = Math.hypot(...r); r.forEach((v, i) => (r[i] = v / rl));
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], k = h / 2 / half;
  meshes.forEach((m, id) => {
    const M = frames[m.part], n = m.pos.length / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], [p, q, s] = [m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]];
      const v = [0, 1, 2].map((d) => M[d] * a + M[4 + d] * b + M[8 + d] * c + M[12 + d] - eye[d]), z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], g = k * (fl / z);
      P[i * 3] = w / 2 + (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) * g; P[i * 3 + 1] = h / 2 - (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) * g; P[i * 3 + 2] = z;
      for (let d = 0; d < 3; d++) N[i * 3 + d] = M[d] * p + M[4 + d] * q + M[8 + d] * s;
    }
    for (let t = 0; t < m.idx.length; t += 3) {
      const [a, b, c] = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], ax = P[a * 3], ay = P[a * 3 + 1], bx = P[b * 3], by = P[b * 3 + 1], cx = P[c * 3], cy = P[c * 3 + 1];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area >= 0) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const wa = ((bx - x - 0.5) * (cy - y - 0.5) - (by - y - 0.5) * (cx - x - 0.5)) / area, wb = ((cx - x - 0.5) * (ay - y - 0.5) - (cy - y - 0.5) * (ax - x - 0.5)) / area, wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * P[a * 3 + 2] + wb * P[b * 3 + 2] + wc * P[c * 3 + 2], o = x + y * w;
        if (z >= zb[o]) continue;
        zb[o] = z; ids[o] = id + 1;
        for (let d = 0; d < 3; d++) { nb[o * 3 + d] = wa * N[a * 3 + d] + wb * N[b * 3 + d] + wc * N[c * 3 + d]; cb[o * 3 + d] = wa * m.col[a * 3 + d] + wb * m.col[b * 3 + d] + wc * m.col[c * 3 + d]; }
      }
    }
  });
  const out = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = [0, 0, 0];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const o = x * S + i + (y * S + j) * w; let c = [246, 226, 196];
      if (ids[o]) {
        if (flat) c = [70, 60, 66];
        else {
          const n = [nb[o * 3], nb[o * 3 + 1], nb[o * 3 + 2]], l = Math.hypot(...n) || 1, d = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l;
          const tone = d > 0.75 ? 1 : d > 0.35 ? 0.95 : d > -0.1 ? 0.89 : d > -0.42 ? 0.84 : 0.81; // (the page's own, as sRGB)
          c = [cb[o * 3] * tone, cb[o * 3 + 1] * tone, cb[o * 3 + 2] * (tone + (1 - tone) * 0.35)];
        }
      }
      if (!flat && x * S + i > 1 && y * S + j > 1 && x * S + i < w - 2 && y * S + j < h - 2) {
        let ink = 0;
        for (const q of [1, -1, w, -w]) {
          const e = o + q, e2 = o - q;
          if (ids[e] !== ids[o]) ink = Math.max(ink, 0.8);
          if (ids[o] && ids[e] && Math.abs(zb[e] + zb[e2] - 2 * zb[o]) > 0.35) ink = 1;
          if (ids[o] && ids[e]) { const dot = (nb[o * 3] * nb[e * 3] + nb[o * 3 + 1] * nb[e * 3 + 1] + nb[o * 3 + 2] * nb[e * 3 + 2]) / ((Math.hypot(nb[o * 3], nb[o * 3 + 1], nb[o * 3 + 2]) || 1) * (Math.hypot(nb[e * 3], nb[e * 3 + 1], nb[e * 3 + 2]) || 1)); if (dot < 0.86) ink = Math.max(ink, 0.55); }
        }
        c = c.map((v, d) => v + ([58, 47, 42][d] - v) * ink * 0.85);
      }
      for (let d = 0; d < 3; d++) s[d] += c[d];
    }
    for (let d = 0; d < 3; d++) out[(x + y * W) * 3 + d] = s[d] / (S * S);
  }
  return out;
}
const views = String(flag('views', 'front,east,back,west')).split(','), pics = views.map((v) => draw(VIEWS[v]));
const TW = W * views.length, raw = Buffer.alloc((TW * 3 + 1) * H);
pics.forEach((p, i) => { for (let y = 0; y < H; y++) Buffer.from(p.buffer, y * W * 3, W * 3).copy(raw, y * (TW * 3 + 1) + 1 + i * W * 3); });
const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
const head = Buffer.alloc(13); head.writeUInt32BE(TW, 0); head.writeUInt32BE(H, 4); head.set([8, 2, 0, 0, 0], 8);
fs.writeFileSync(args[0], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`${args[0]} ${Date.now() - t0} ms`);
