// The Serpent's Crest (Fighting 33): fitted, she is a sea serpent under sail. Scales from her stem to her stern, a finned crest of coral
// standing along both her rails, tall at her neck and her tail; two great fins spread from her sides at the water, a broad tail fluked
// up behind her, sails ribbed like the web of a fin. The serpent's head rears at her stem (its own mesh, laid on her by
// src/life/lights/fighting/wonder-gifts/riders.ts).

import { type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor, type Rgb } from '@/parts/ground/kit';
import { type ShipHull } from '../hull';
import { onMast, type ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { lump, pick, railAt, sideAt, tube } from './kit';

const BACK = '#2f8f86', SKIN = '#4fae9c', FLANK = '#86cdb0', BELLY = '#fdf0cf', CREST = '#e8715a', EDGE = '#ffc596', GOLD = '#f2c04a', DEEP = '#1f6a68';

/** A web of a fin between ribs that spring from `foot`s to `tip`s: coral, paler to its scalloped edge, seen from both sides. */
function web(b: MeshBuilder, feet: readonly Vec3[], tips: readonly Vec3[], ink: string, rib = 0.03): void {
  const mid = (p: Vec3, q: Vec3, k: number): Vec3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  const c0 = mixColor(CREST, CREST, 0), c1: Rgb = mixColor(CREST, EDGE, 0.9);
  b.with({ color: CREST, pattern: PATTERN.none, ink }, () => {
    for (let i = 0; i + 1 < tips.length; i++) {
      const f0 = feet[i]!, f1 = feet[i + 1]!, t0 = tips[i]!, t1 = tips[i + 1]!, dip = mid(mid(f0, f1, 0.5), mid(t0, t1, 0.5), 0.82);
      for (const [p, q, r, s] of [[f0, f1, dip, t0], [f1, t1, dip, dip]] as const) {
        b.tri(p, q, r, { colors: [c0, q === t1 ? c1 : c0, c1] });
        b.tri(r, q, p, { colors: [c1, q === t1 ? c1 : c0, c0] });
        if (s === t0) { b.tri(p, r, s, { colors: [c0, c1, c1] }); b.tri(s, r, p, { colors: [c1, c1, c0] }); }
      }
    }
  });
  b.with({ color: SKIN, pattern: PATTERN.none, ink: `${ink}-ribs` }, () => tips.forEach((t, i) => tube(b, [feet[i]!, mid(feet[i]!, t, 0.55), mid(feet[i]!, t, 1.05)], [rib * 1.6, rib, 0.006], { seg: 5 })));
}

/** Scales in rows like tiles, each lapped by the one before it: deep on her upper side, cream toward the water. */
function scales(b: MeshBuilder, h: ShipHull, long: number): void {
  const n = Math.round(long * 3.1), rows = 5;
  for (const s of [1, -1]) for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
    const t = 0.03 + (0.94 * (i + (row % 2) * 0.5)) / n, y = 0.02 + (h.rail(t) - 0.1) * ((row + 0.5) / rows), p = sideAt(h, Math.min(0.985, t), y, s, 0), v = row / (rows - 1), r = (long / n) * 0.62;
    const c = mixColor(v < 0.3 ? mixColor(BELLY, FLANK, v / 0.3) : mixColor(FLANK, BACK, (v - 0.3) / 0.7), i % 2 ? SKIN : BELLY, 0.13 + 0.12 * pick(i, row));
    b.with({ color: c, pattern: PATTERN.none, ink: `scale${row}${i % 2}` }, () => lump(b, p[0], p[1], p[2], 0.055, ((h.rail(t) - 0.1) / rows) * 0.66, r, { seg: 7, rings: 3 }));
  }
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, long = rig.spec.length, q = Math.min(1.5, long / 6);
  scales(b, h, long);
  for (const s of [1, -1]) {
    // The crest along her rail, leaf by leaf, swept aft and a little out.
    const n = Math.round(long * 1.7), feet: Vec3[] = [], tips: Vec3[] = [];
    for (let i = 0; i <= n; i++) {
      const t = 0.03 + (0.88 * i) / n, end = Math.abs(t - 0.45) / 0.5, tall = (0.24 + 0.62 * end ** 2.2) * q, f = railAt(h, t, s, -0.02, 0.0);
      feet.push(f);
      tips.push([f[0] + s * tall * 0.42, f[1] + tall, f[2] - tall * 0.5]);
    }
    web(b, feet, tips, 'crest', 0.03 * q);
    // A great fin spread from her side at the water, held out and swept back.
    const root = sideAt(h, 0.62, h.rail(0.62) * 0.42, s, 0.02), fan = [0.15, 0.5, 0.85, 1.2, 1.5];
    web(b, fan.map((_, i): Vec3 => [root[0], root[1], root[2] - i * 0.07 * q]), fan.map((a, i): Vec3 => { const l = (1.45 - 0.14 * i) * q; return [root[0] + s * Math.cos(a) * l * 0.9, root[1] + 0.3 * q - 0.05 * i, root[2] - Math.sin(a) * l]; }), 'fin', 0.05 * q);
  }
  // Her tail: up from her stern in a curve, and a broad fluke spread at its end.
  const y0 = h.rail(0), z0 = h.z(0, y0 * 0.5), way: Vec3[] = [[0, y0 * 0.35, z0 + 0.1], [0, y0 * 0.55, z0 - 0.5 * q], [0, y0 * 0.95, z0 - 0.95 * q], [0, y0 + 0.62 * q, z0 - 1.1 * q], [0, y0 + 1.1 * q, z0 - 0.98 * q]];
  b.with({ color: SKIN, pattern: PATTERN.none, ink: 'tail' }, () => tube(b, way, [0.34, 0.3, 0.24, 0.17, 0.1].map((r) => r * q), { seg: 10 }));
  b.with({ color: BELLY, pattern: PATTERN.none, ink: 'tail-rings' }, () => { for (let i = 1; i < 4; i++) { const p = way[i]!; lump(b, p[0], p[1], p[2] - 0.13 * q, 0.16 * q, 0.1 * q, 0.1 * q, { seg: 8, rings: 4 }); } });
  const top = way[4]!, fan = [-1.35, -0.85, -0.4, 0, 0.4, 0.85, 1.35];
  web(b, fan.map((a): Vec3 => [a * 0.05, top[1], top[2]]), fan.map((a): Vec3 => { const l = (1.02 - 0.3 * (1 - Math.abs(a) / 1.35)) * q; return [Math.sin(a) * l * 1.1, top[1] + Math.cos(a) * l * 0.85 + 0.1, top[2] + 0.12 * q - 0.25 * Math.abs(a) * q]; }), 'fluke', 0.045 * q);
  // A little fin at each masthead, gilt rings below it.
  rig.masts.forEach((m, i) => {
    const p = onMast(m, m.head - 0.12), a = [-0.5, 0, 0.5, 1];
    web(b, a.map((k): Vec3 => [0, p[1] + 0.05 * k, p[2] - 0.03]), a.map((k): Vec3 => { const l = (0.62 - 0.1 * Math.abs(k)) * q; return [0, p[1] + Math.sin(0.35 + k * 0.7) * l, p[2] - Math.cos(0.35 + k * 0.7) * l]; }), `mast-fin${i}`, 0.028 * q);
    b.with({ color: GOLD, pattern: PATTERN.none, ink: `mast-ring${i}` }, () => { for (const k of [0.04, 0.5, 0.94]) { const c = onMast(m, m.foot + (m.head - m.foot) * k); lump(b, c[0], c[1], c[2], m.r0 * 1.5, 0.05, m.r0 * 1.5, { seg: 10, rings: 4 }); } });
  });
}

export const serpentsCrest: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: BELLY, boot: BELLY, hull: SKIN, upper: BACK, wale: DEEP, rail: BACK, deck: '#d9d3a4', bulkhead: SKIN, port: DEEP, trim: GOLD, spar: DEEP, rope: '#2f5f5c', cloth: '#f0896c', emblem: '#ffd2a8', seam: '#b64f3f', mark: 2, lid: CREST, band: FLANK, strake: null }),
  // (The rest of her goes to sea greens by its lightness; lamps burn on.)
  tint(c, glow) {
    if (glow) return c;
    const l = Math.min(1, (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 235);
    return mixColor(c, l < 0.5 ? mixColor(DEEP, SKIN, l / 0.5) : mixColor(SKIN, '#f3efcb', (l - 0.5) / 0.5), 0.75);
  },
  hull,
  sweep: 'aft',
  yard(b, sail, along, from, to) {
    // Her yards end in small fins.
    for (const [k, u] of [from, to].entries()) {
      const d = k ? 1 : -1, p = (o: number, y: number): Vec3 => (along === 'x' ? [u + d * o, y, 0] : [0, y, u + d * o]);
      web(b, [p(0, 0.04), p(0, 0), p(0, -0.04)], [p(0.1, 0.34), p(0.3, 0.1), p(0.22, -0.2)], `yard-fin${sail.order % 2}`, 0.02);
    }
  },
};
