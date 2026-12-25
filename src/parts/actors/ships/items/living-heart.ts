// The Living Heart (Fighting 33), from the World Tree: fitted, she is grown and not built. Green wood, moss for decks, leaves for sails;
// each mast a trunk with a leafy crown and pink blossom over her canvas, flowering garlands from crown to crown and vines down her
// sides; a garden in her waist, a little tree of blossom on her stern deck, and the Heart itself glowing in the roots at her stem.

import type { Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor, type Rgb } from '@/parts/ground/kit';
import { RAMPS } from '@/style/palette';
import type { ShipHull } from '../hull';
import { onMast, type ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { clump, flowers, hung, lump, pick, railAt, round, sideAt, tube } from './kit';

const WOOD = '#8fa25c', WOOD_LIGHT = '#b3bf74', BARK = '#7a5b42', ROOT = '#a37a55', MOSS = '#86b257';
const LEAF = '#6fa24d', LIGHT = '#93c45f', DARK = '#548a46', PINK = '#f3a9c0', PALE = '#fbdbe3', HEART = '#ffd873';
const LEAVES = [LEAF, LIGHT, DARK] as const;

/** Where the Heart glows on a hull: in the roots curled up over her stem (its middle, her frame), and its size. */
export function heartAt(hull: ShipHull): { at: Vec3; r: number } {
  const y = hull.rail(1) + 0.34;
  return { at: [0, y, hull.z(1, hull.rail(1)) + 0.16], r: 0.17 };
}

/** The Heart: a seed as round as an apple with a cleft in its crown and two leaves, about a point. */
export function drawHeart(b: MeshBuilder, at: Vec3, r: number, ink = 'heart'): void {
  const [x, y, z] = at;
  b.with({ color: HEART, pattern: PATTERN.glow, ink }, () => {
    for (const s of [1, -1]) lump(b, x + s * r * 0.42, y + r * 0.2, z, r * 0.68, r * 0.74, r * 0.62, { seg: 12, rings: 8 });
    lump(b, x, y - r * 0.32, z, r * 0.62, r * 0.86, r * 0.56, { seg: 12, rings: 8 });
  });
  b.with({ color: BARK, pattern: PATTERN.none, ink: `${ink}-stalk` }, () => tube(b, [[x, y + r * 0.45, z], [x + r * 0.05, y + r * 0.95, z], [x + r * 0.22, y + r * 1.35, z]], [r * 0.16, r * 0.11, r * 0.09], { seg: 6, capEnd: true }));
  for (const s of [1, -1]) b.with({ color: s > 0 ? LIGHT : LEAF, pattern: PATTERN.none, ink: `${ink}-leaf` }, () => lump(b, x + s * r * 0.5, y + r * 1.12, z, r * 0.52, r * 0.12, r * 0.24, { seg: 8, rings: 4 }));
}

/** A broad crown, wider than it is high: a skirt of leaf masses, lighter ones heaped on it, some of them all blossom. */
function crown(b: MeshBuilder, at: Vec3, r: number, ink: string, seed: number): void {
  const sway = (_x: number, y: number): number => 0.1 * Math.max(0, y - at[1] + r) / r;
  const mass = (x: number, y: number, z: number, q: number, c: string, i: number): void => {
    b.with({ color: c, pattern: PATTERN.leaves, ink: c === PINK ? `${ink}-pink` : `${ink}${y > 0.2 ? 1 : 0}`, sway }, () => lump(b, at[0] + x * r, at[1] + y * r, at[2] + z * r, q * r, q * r * 0.72, q * r * (0.9 + 0.2 * pick(i, seed)), { seg: 9, rings: 6, twist: i * 0.7 + seed }));
  };
  mass(0, 0, 0, 0.8, DARK, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed, d = 0.72 + 0.12 * pick(i, seed + 1);
    mass(Math.cos(a) * d, -0.12 - 0.14 * pick(i, seed + 2), Math.sin(a) * d, 0.4 + 0.12 * pick(i, seed + 3), [DARK, LEAF, LEAF, LIGHT][(i + seed) % 4]!, i + 1);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + seed * 2 + 0.6, d = 0.42;
    mass(Math.cos(a) * d, 0.36 + 0.1 * pick(i, seed + 4), Math.sin(a) * d, 0.36 + 0.1 * pick(i, seed + 5), i % 2 ? LEAF : LIGHT, i + 2);
  }
  mass(0.05, 0.62, -0.03, 0.4, LIGHT, 1);
  // Boughs of it all in blossom, low at the edge where they are seen from above and from the side.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + seed * 1.3, d = 0.8 + 0.1 * pick(i, seed + 8);
    mass(Math.cos(a) * d, 0.16 + 0.16 * pick(i, seed + 9), Math.sin(a) * d, 0.25 + 0.08 * pick(i, seed + 10), PINK, i + 3);
    mass(Math.cos(a + 0.34) * d * 0.98, 0.1, Math.sin(a + 0.34) * d * 0.98, 0.18, PINK, i + 5);
  }
  // Blossom come out in twos and threes over it.
  b.with({ color: PALE, pattern: PATTERN.none, ink: `${ink}-blossom`, sway }, () => {
    for (let i = 0; i < 15; i++) {
      const g = Math.floor(i / 3), a = g * 2.39996 + seed + (i % 3) * 0.2, up = 0.02 + 0.5 * pick(g, seed + 6) + (i % 3) * 0.07, d = 1.06 * Math.sqrt(Math.max(0.1, 1 - (up + 0.05) ** 2)), f = 0.055 + 0.03 * pick(i, seed + 7);
      lump(b, at[0] + Math.cos(a) * d * r, at[1] + up * r, at[2] + Math.sin(a) * d * r, f * r + 0.012, f * r + 0.008, f * r + 0.012, { seg: 6, rings: 4 });
    }
  });
}

/** A flowering vine along a line: leaves thick and thin along it, crowding here and bare there, blossom among them. */
function vine(b: MeshBuilder, pts: readonly Vec3[], size: number, ink: string, stem = 0.022): void {
  b.with({ color: DARK, pattern: PATTERN.none, ink: `${ink}-stem` }, () => tube(b, pts, stem, { seg: 4 }));
  const seed = Math.round(size * 100) + pts.length;
  for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < 2; j++) {
    const n = i * 2 + j;
    if (pick(n, seed) < 0.18) continue;
    const a = pts[i]!, c = pts[i + 1]!, k = (j + pick(n, seed + 1) * 0.7) / 2, q = size * (0.45 + 0.75 * pick(n, seed + 2)), o = (p: number): number => (pick(n, seed + p) - 0.5) * size * 1.3;
    clump(b, [a[0] + (c[0] - a[0]) * k + o(3), a[1] + (c[1] - a[1]) * k - q * 0.35 + o(4) * 0.5, a[2] + (c[2] - a[2]) * k], q, LEAVES[n % 3]!, `${ink}${n % 3}`, { seg: 6, rings: 4, flat: 0.62, long: 1.25 });
    if (n % 5 === 2) flowers(b, [0, 1].map((w): Vec3 => [a[0] + (c[0] - a[0]) * k + size * (w ? 0.5 : -0.35), a[1] + (c[1] - a[1]) * k + size * (0.2 + 0.25 * w), a[2] + (c[2] - a[2]) * k + size * (w ? 0.4 : -0.2)]), size * 0.38, w5(n) ? PINK : PALE, `${ink}-flower${n % 2}`);
  }
}
const w5 = (n: number): boolean => n % 10 === 2;

/** Her stern deck and her waist, as this kind has them free: where the little tree stands, and the beds of her garden (x, z, half width, half length). */
const GARDEN: Readonly<Record<string, { tree: readonly [number, number]; size: number; beds: readonly (readonly [number, number, number, number])[] }>> = {
  cog: { tree: [0, -1.42], size: 0.5, beds: [[0.42, -0.42, 0.17, 0.4], [-0.42, -0.42, 0.17, 0.4], [0.4, 0.92, 0.17, 0.18], [-0.42, 0.5, 0.16, 0.3]] },
  pathfinder: { tree: [0, -2.05], size: 0.42, beds: [[0.27, -0.9, 0.12, 0.5], [-0.27, -0.9, 0.12, 0.5], [0, 1.2, 0.2, 0.3]] },
  frigate: { tree: [0, -2.02], size: 0.5, beds: [[0.55, -0.55, 0.17, 0.5], [-0.55, -0.55, 0.17, 0.5], [0.52, 0.62, 0.17, 0.4], [-0.52, 0.62, 0.17, 0.4]] },
  galleon: { tree: [0, -2.36], size: 0.44, beds: [[0.42, -0.62, 0.16, 0.32], [-0.42, -0.62, 0.16, 0.32], [0.46, 0.6, 0.13, 0.5], [-0.46, 0.6, 0.13, 0.5]] },
  ironclad: { tree: [0, -3.1], size: 0.6, beds: [[0.5, -1.4, 0.2, 0.34], [-0.5, -1.4, 0.2, 0.34], [0.55, 1.9, 0.18, 0.42], [-0.55, 1.9, 0.18, 0.42]] },
};

function garden(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, g = GARDEN[rig.kind] ?? GARDEN.cog!;
  const deckAt = (z: number): number => h.deck(h.t(z));
  g.beds.forEach(([x, z, w, l], k) => {
    const y = deckAt(z) - 0.01;
    b.with({ color: ROOT, pattern: PATTERN.planks, ink: `bed${k}` }, () => {
      for (const s of [1, -1]) {
        b.boxAt([x + s * w, y, z], [0.045, 0.12, l * 2 + 0.045], { skip: ['bottom'] });
        b.boxAt([x, y, z + s * l], [w * 2 - 0.045, 0.12, 0.045], { skip: ['bottom', 'e', 'w'] });
      }
    });
    b.with({ color: '#6b4c38', pattern: PATTERN.none, ink: `soil${k}` }, () => b.boxAt([x, y, z], [w * 2 - 0.04, 0.085, l * 2 - 0.04], { only: ['top'] }));
    const n = Math.max(2, Math.round(l / 0.13));
    for (let i = 0; i < n; i++) {
      const zz = z - l * 0.78 + (1.56 * l * i) / (n - 1), q = 0.095 + 0.035 * pick(i, k + 1);
      clump(b, [x + (pick(i, k + 7) - 0.5) * w * 0.7, y + 0.12, zz], q, LEAVES[(i + k) % 3]!, `herb${(i + k) % 2}`, { seg: 7, rings: 4 });
      const c = ['#f3a9c0', '#ffd873', '#fffaf0', '#e9705a'][(i + k) % 4]!;
      flowers(b, [0, 1, 2].map((j): Vec3 => [x + (pick(i * 3 + j, k) - 0.5) * w * 1.3, y + 0.2 + 0.05 * pick(j, i), zz + (j - 1) * 0.06]), 0.036, c, `bloom${k}${i % 3}`);
    }
  });
  // The little tree of blossom on her stern deck, a ring of grass at its foot.
  const [tx, tz] = g.tree, y = deckAt(tz), r = g.size;
  b.with({ color: BARK, pattern: PATTERN.bark, ink: 'tree' }, () => {
    tube(b, [[tx, y - 0.02, tz], [tx + 0.05, y + r * 0.7, tz + 0.03], [tx - 0.03, y + r * 1.5, tz - 0.02]], [0.1, 0.066, 0.05], { seg: 7 });
    for (const s of [1, -1]) tube(b, [[tx + 0.03, y + r * 0.8, tz], [tx + s * r * 0.32, y + r * 1.25, tz + s * 0.06], [tx + s * r * 0.45, y + r * 1.6, tz]], [0.045, 0.035, 0.02], { seg: 5 });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; tube(b, [[tx + Math.cos(a) * 0.05, y + 0.14, tz + Math.sin(a) * 0.05], [tx + Math.cos(a) * 0.15, y + 0.04, tz + Math.sin(a) * 0.15], [tx + Math.cos(a) * 0.27, y, tz + Math.sin(a) * 0.27]], [0.05, 0.036, 0.012], { seg: 5 }); }
  });
  const top: Vec3 = [tx, y + r * 1.95, tz], sway = (_x: number, yy: number): number => 0.12 * Math.max(0, yy - y - r) / r;
  ([[0, 0.1, 0, 0.74, PINK], [0.52, -0.12, 0.1, 0.5, '#ea8fae'], [-0.5, -0.08, 0.16, 0.52, PINK], [0.05, -0.1, -0.5, 0.48, '#ea8fae'], [-0.05, -0.02, 0.5, 0.46, PALE], [0.16, 0.42, -0.04, 0.48, PALE]] as const).forEach(([x, yy, z, q, c], i) =>
    b.with({ color: c, pattern: PATTERN.leaves, ink: `cherry${i % 3}`, sway }, () => lump(b, top[0] + x * r, top[1] + yy * r, top[2] + z * r, q * r, q * r * 0.84, q * r, { seg: 10, rings: 6, twist: i })));
}

/** Roots run back along her side from the stem, and the great one curled up over it, the Heart held in its curl. */
function roots(b: MeshBuilder, hull: ShipHull): void {
  b.with({ color: ROOT, pattern: PATTERN.none, ink: 'roots' }, () => {
    for (const s of [1, -1]) ([[0.8, 0.98, 0.34, 0.06, 0], [0.5, 0.97, 0.46, 0.055, 1.4], [0.22, 0.95, 0.56, 0.045, 2.6]] as const).forEach(([up, from, to, r, wave]) => {
      const pts: Vec3[] = [], rs: number[] = [];
      for (let i = 0; i <= 11; i++) {
        const k = i / 11, t = from + (to - from) * k, y = hull.rail(t) * up + 0.05 * Math.sin(k * 9 + wave);
        pts.push(sideAt(hull, t, Math.min(hull.rail(t) - 0.05, y), s, 0.02));
        rs.push(r * (1 - 0.8 * k));
      }
      tube(b, pts, rs, { seg: 6 });
    });
  });
  const { at, r } = heartAt(hull), y1 = hull.rail(1), z = (y: number): number => hull.z(1, y);
  b.with({ color: ROOT, pattern: PATTERN.none, ink: 'stem' }, () => {
    tube(b, [[0, -0.04, z(-0.04)], [0, y1 * 0.55, z(y1 * 0.55) + 0.05], [0, y1, z(y1) + 0.1], [0, at[1] - r * 1.1, at[2] + 0.02], [0, at[1] - r * 0.4, at[2] + r * 1.15], [0, at[1] + r * 0.7, at[2] + r * 1.35], [0, at[1] + r * 1.6, at[2] + r * 0.8]], [0.06, 0.1, 0.11, 0.09, 0.075, 0.055, 0.02], { seg: 8 });
    for (const s of [1, -1]) tube(b, [[s * 0.05, at[1] - r * 1.3, at[2] - 0.02], [s * r * 1.05, at[1] - r * 0.6, at[2]], [s * r * 1.25, at[1] + r * 0.4, at[2] + 0.01], [s * r * 0.8, at[1] + r * 1.15, at[2] + 0.02]], [0.06, 0.055, 0.04, 0.015], { seg: 6 });
  });
  drawHeart(b, at, r);
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull;
  roots(b, h);
  garden(b, rig);
  // Her rail, grown over; and vines let down her sides nearly to the water.
  const N = Math.round(rig.spec.length * 2.6);
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const t = 0.03 + (0.91 * (i + (s > 0 ? 0 : 0.4))) / N;
    if (pick(i, s + 4) < 0.2) continue;
    const q = 0.1 + 0.06 * pick(i, s + 9), p = railAt(h, t, s, q * 0.25, -0.02);
    clump(b, p, q, LEAVES[(i * 2 + (s > 0 ? 0 : 1)) % 3]!, `hedge${i % 2}`, { long: 1.5, seg: 7, rings: 4 });
    if (i % 3 === 1) flowers(b, [[p[0] + s * 0.05, p[1] + q * 0.6, p[2]], [p[0] + s * 0.09, p[1] + q * 0.1, p[2] + 0.08]], 0.045, i % 2 ? PINK : PALE, `rail-flower${i % 2}`);
    if (i % 3 === 0) {
      const long = h.rail(t) * (0.5 + 0.35 * pick(i, 2));
      b.with({ color: DARK, pattern: PATTERN.none, ink: 'side-vine' }, () => tube(b, [0, 0.35, 0.7, 1].map((k) => sideAt(h, t + 0.012 * Math.sin(k * 5 + i), h.rail(t) - long * k, s, 0.035)), [0.02, 0.018, 0.014, 0.006], { seg: 4 }));
      for (const k of [0.3, 0.6, 0.9]) clump(b, sideAt(h, t + 0.012 * Math.sin(k * 5 + i), h.rail(t) - long * k, s, 0.045), 0.085 - 0.035 * k, LEAVES[(i + Math.round(k * 10)) % 3]!, `side${Math.round(k * 10) % 2}`, { seg: 6, rings: 4, long: 1.2 });
    }
  }
  // Her masts: trunks with roots spread on the deck, a vine winding up, a crown over the topmost yard.
  const crowns: Vec3[] = [], big = Math.max(...rig.masts.map((m) => m.head - m.foot));
  rig.masts.forEach((m, i) => {
    const share = (m.head - m.foot) / big, r = Math.min(0.86, rig.halfBeam * 0.95) * (0.56 + 0.48 * share * share);
    b.with({ color: BARK, pattern: PATTERN.bark, ink: `trunk${i}` }, () => {
      tube(b, [m.foot - 0.02, m.foot + 0.25, (m.foot + m.head) / 2, m.head].map((y) => onMast(m, y)), [m.r0 * 1.55, m.r0 * 1.25, m.r0 * 1.02, m.r0 * 0.7], { seg: 8 });
      for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.5, q = (d: number, y: number): Vec3 => [Math.cos(a) * d, m.foot + y, m.z + Math.sin(a) * d]; tube(b, [q(m.r0, 0.2), q(m.r0 * 2.2, 0.06), q(m.r0 * 4, 0)], [m.r0 * 0.7, m.r0 * 0.5, m.r0 * 0.12], { seg: 5 }); }
    });
    vine(b, round(m, m.foot + 0.2, m.head - r * 0.5, 2.2 + share, m.r0 * 1.35, i), 0.085, `mast-vine${i}`);
    const at = onMast(m, m.head + r * 0.12);
    crown(b, at, r, `crown${i}`, i + 1);
    crowns.push([at[0], at[1] - r * 0.35, at[2]]);
  });
  // Garlands from crown to crown, and from the first down to the Heart, from the last to her stern rail.
  const way: Vec3[] = [[0, heartAt(h).at[1] + 0.3, heartAt(h).at[2]], ...crowns, [0, h.rail(0) + 0.1, h.z(0, h.rail(0)) + 0.05]];
  for (let i = 0; i + 1 < way.length; i++) {
    const a = way[i]!, c = way[i + 1]!, d = Math.hypot(a[1] - c[1], a[2] - c[2]);
    vine(b, hung(a, c, d * 0.1, Math.max(4, Math.round(d / 0.3))), 0.115, `garland${i}`);
  }
}

export const livingHeart: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: BARK, boot: '#5f4635', hull: WOOD, upper: WOOD_LIGHT, wale: BARK, rail: ROOT, deck: MOSS, bulkhead: '#a08259', trim: '#dfe3a2', spar: BARK, rope: DARK, cloth: '#a9d472', emblem: '#83bb54', seam: '#5b8e40', mark: 2, lid: LIGHT, band: '#c9d58b', strake: null }),
  // (What a part paints by itself: greys and blues go to bark and moss, browns stay wood; a pane or a lamp keeps its light.)
  tint(c, glow) {
    if (glow) return c;
    const [r, g, bl] = c, hi = Math.max(r, g, bl), lo = Math.min(r, g, bl);
    if (hi - lo > 26 && bl < g + 12) return c;
    const l = (0.3 * r + 0.59 * g + 0.11 * bl) / 255;
    return l < 0.3 ? mixColor(c, '#4f3b2d', 0.75) : l < 0.62 ? mixColor(c, '#8a7a4c', 0.8) : mixColor(c, '#b9c07c', 0.7);
  },
  hull,
  yard(b, sail, along, from, to) {
    const at = (k: number, y: number, o = 0): Vec3 => { const u = from + (to - from) * k; return along === 'x' ? [u, y, o] : [o, y, u]; };
    const n = Math.max(4, Math.round((to - from) / 0.24));
    for (let i = 0; i <= n; i++) {
      const k = i / n, q = 0.1 + 0.05 * pick(i, sail.at[1]);
      clump(b, at(k, 0.05), q, LEAVES[(i + sail.order) % 3]!, `yard-leaf${i % 2}`, { seg: 7, rings: 4, flat: 0.7, long: 1.05 });
      if (i % 2) flowers(b, [at(k, 0.05 + q * 0.7, 0.05)], 0.05, i % 4 === 1 ? PINK : PALE, 'yard-flower');
    }
    // A tail of vine let down at each yardarm.
    for (const k of [0, 1]) {
      const long = 0.38 + 0.2 * pick(sail.order, k + 2);
      b.with({ color: DARK, pattern: PATTERN.none, ink: 'yard-vine', sway: (_x, y) => Math.max(0, -y) * 0.4 }, () => tube(b, [at(k, 0), at(k, -long * 0.5, 0.03), at(k, -long)], [0.018, 0.015, 0.006], { seg: 4 }));
      for (const f of [0.35, 0.7, 1]) clump(b, at(k, -long * f, 0.02), 0.085 - 0.03 * f, LEAVES[Math.round(f * 7) % 3]!, 'yard-leaf0', { seg: 6, rings: 4, sway: long * f * 0.4 });
    }
  },
};
export const HEART_COLORS = { LEAF, LIGHT, DARK, PINK, HEART } as const;
export type { Rgb };
