// The Angler's Lamp (Fighting 50): fitted, she is a little of what it was. Its rod grows out of her deck at the bow, bent over her stem by
// the weight of the lamp at its end, a lighthouse no higher than a man on its own bit of rock; under her stem an underbite of teeth like
// broken masts; barnacles along her sides, a row of small yellow lamps under her rail; olive and cream, her sails patched like old hide.

import type { Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import type { ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { lump, pick, railAt, sideAt, tube } from './kit';

const BACK = '#57634c', SKIN = '#7a7d5e', FLANK = '#9f966e', BELLY = '#d6c596', LIP = '#a3654f', TOOTH = '#f3e6c2', SHELL = '#e4d9c0', LAMP = '#ffd36b', ROCK = '#8b8276', GRASS = '#86a656', RED = '#dc5a40', WHITE = '#fff6e6';

const sizeOf = (rig: ShipRig): number => Math.min(1.5, rig.spec.length / 6);
/** Where its lamp burns, in her frame. */
export function lampPoint(rig: ShipRig): Vec3 {
  const h = rig.hull, q = sizeOf(rig), y = h.rail(1);
  return [0, y + 1.32 * q, h.z(1, y) + 1.75 * q];
}

/** The lighthouse on its bit of rock, its lamp at `p`, `s` its size. */
export function drawLamp(b: MeshBuilder, p: Vec3, s: number): void {
  const [x, y, z] = p, at = (h: number): Vec3 => [x, y + h * s, z], put = (color: string, pattern: number, ink: string, run: () => void): void => void b.with({ color, pattern, ink }, run);
  put(ROCK, PATTERN.none, 'lamp-rock', () => {
    lump(b, x, y - 0.86 * s, z, 0.4 * s, 0.2 * s, 0.38 * s, { seg: 10, rings: 5 });
    lump(b, x + 0.2 * s, y - 0.96 * s, z - 0.08 * s, 0.22 * s, 0.18 * s, 0.24 * s, { seg: 8, rings: 5 });
  });
  put(GRASS, PATTERN.none, 'lamp-grass', () => lump(b, x, y - 0.73 * s, z, 0.33 * s, 0.09 * s, 0.31 * s, { seg: 12, rings: 4 }));
  for (let i = 0; i < 4; i++) {
    const h0 = -0.72 + i * 0.145, r0 = 0.17 - 0.017 * i;
    put(i % 2 ? RED : WHITE, PATTERN.none, `lamp-wall${i % 2}`, () => tube(b, [at(h0), at(h0 + 0.147)], [r0 * s, (r0 - 0.017) * s], { seg: 14 }));
  }
  put('#4a4a50', PATTERN.none, 'lamp-gallery', () => tube(b, [at(-0.145), at(-0.105)], [0.165 * s, 0.165 * s], { seg: 14, capEnd: true }));
  put(LAMP, PATTERN.glow, 'lamp', () => tube(b, [at(-0.105), at(0.08)], [0.1 * s, 0.1 * s], { seg: 12 }));
  put(RED, PATTERN.none, 'lamp-roof', () => tube(b, [at(0.07), at(0.09), at(0.24)], [0.1 * s, 0.155 * s, 0.012 * s], { seg: 14 }));
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, long = rig.spec.length, q = sizeOf(rig), lamp = lampPoint(rig), y1 = h.rail(1), z1 = h.z(1, y1);
  // The rod: out of a swollen root on her foredeck, up, and over with the weight.
  const foot: Vec3 = [0, h.deck(0.86) - 0.05, h.z(0.86, h.deck(0.86))], rod: Vec3[] = [foot, [0, y1 + 0.55 * q, z1 - 0.75 * q], [0, y1 + 1.7 * q, z1 - 0.3 * q], [0, y1 + 2.45 * q, z1 + 0.65 * q], [0, y1 + 2.35 * q, z1 + 1.5 * q], [0, lamp[1] + 0.32 * q, lamp[2] + 0.01]];
  b.with({ color: BACK, pattern: PATTERN.none, ink: 'rod' }, () => tube(b, rod, [0.24, 0.17, 0.13, 0.1, 0.075, 0.05].map((r) => r * q), { seg: 9 }));
  b.with({ color: FLANK, pattern: PATTERN.none, ink: 'rod-knots' }, () => rod.slice(1, 5).forEach((p, i) => lump(b, p[0], p[1], p[2], (0.2 - 0.028 * i) * q, (0.1 - 0.01 * i) * q, (0.2 - 0.028 * i) * q, { seg: 9, rings: 5 })));
  b.with({ color: LIP, pattern: PATTERN.none, ink: 'rod-root' }, () => lump(b, foot[0], foot[1] + 0.06, foot[2], 0.36 * q, 0.2 * q, 0.4 * q, { seg: 12, rings: 6 }));
  drawLamp(b, lamp, 0.95 * q);
  // The underbite: a thick lip round her stem at the water, teeth standing up out of it, no two alike.
  const lip: Vec3[] = [], n = 14;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, t = 1 - 0.2 * Math.abs(u) ** 1.3, y = h.rail(t) * 0.3, s = Math.sign(u) || 1, p = sideAt(h, t, y, s, 0.12 * q);
    lip.push([Math.abs(u) < 0.08 ? 0 : p[0], y, p[2] + 0.16 * q * (1 - Math.abs(u))]);
  }
  b.with({ color: LIP, pattern: PATTERN.none, ink: 'lip' }, () => tube(b, lip, lip.map((_, i) => (0.17 - 0.1 * Math.abs((i / n) * 2 - 1) ** 2) * q), { seg: 9 }));
  for (let i = 1; i < n; i++) {
    const p = lip[i]!, tall = (0.34 + 0.42 * pick(i, 3)) * q, lean = (pick(i, 5) - 0.5) * 0.2 * q, wide = (0.07 + 0.03 * pick(i, 7)) * q, snapped = i % 5 === 2;
    b.with({ color: TOOTH, pattern: PATTERN.none, ink: `tooth${i % 3}` }, () => tube(b, [[p[0], p[1], p[2] + 0.03], [p[0] + lean * 0.4, p[1] + tall * 0.5, p[2] + 0.1 * q], [p[0] + lean, p[1] + tall * (snapped ? 0.6 : 1), p[2] + 0.06 * q]], [wide, wide * 0.8, snapped ? wide * 0.6 : 0.008], { seg: 7, capEnd: true }));
  }
  for (const s of [1, -1]) {
    // Two eyes over it, one greater than the other, that look at the lamp.
    const e = sideAt(h, 0.9, h.rail(0.9) * 0.78, s, 0.01), r = (s > 0 ? 0.25 : 0.19) * q;
    b.with({ color: SKIN, pattern: PATTERN.none, ink: 'eye-rim' }, () => lump(b, e[0] - s * 0.04, e[1], e[2], r * 0.8, r * 1.25, r * 1.25, { seg: 14, rings: 8 }));
    b.with({ color: '#f4f0cf', pattern: PATTERN.glow, ink: 'eye' }, () => lump(b, e[0] + s * r * 0.28, e[1], e[2] + r * 0.2, r * 0.75, r * 0.95, r * 0.95, { seg: 14, rings: 8 }));
    b.with({ color: '#17131c', pattern: PATTERN.none, ink: 'pupil' }, () => lump(b, e[0] + s * r * 0.75, e[1] + r * 0.25, e[2] + r * 0.72, r * 0.32, r * 0.32, r * 0.32, { seg: 9, rings: 6 }));
    // Little lamps under her rail; blotches, and shells in clumps at the water.
    const lamps = Math.round(long * 1.3);
    for (let i = 0; i < lamps; i++) {
      const p = railAt(h, 0.08 + (0.74 * i) / (lamps - 1), s, -0.16 * q, 0.03), k = (0.075 - 0.02 * (i / lamps)) * q;
      b.with({ color: LAMP, pattern: PATTERN.glow, ink: 'lamps' }, () => lump(b, p[0], p[1], p[2], k, k, k, { seg: 8, rings: 5 }));
    }
    for (let i = 0; i < Math.round(long * 2.6); i++) {
      const t = 0.05 + 0.85 * pick(i, s + 2), low = i % 2 === 0, p = sideAt(h, t, h.rail(t) * (low ? 0.08 + 0.18 * pick(i, 4) : 0.3 + 0.45 * pick(i, s + 5)), s, 0), k = (low ? 0.07 + 0.05 * pick(i, 6) : 0.1 + 0.12 * pick(i, s + 8)) * q;
      if (low) b.with({ color: mixColor(SHELL, FLANK, 0.4 * pick(i, 9)), pattern: PATTERN.none, ink: `shell${i % 3}` }, () => tube(b, [[p[0] - s * 0.03, p[1], p[2]], [p[0] + s * k * 1.1, p[1], p[2]]], [k, k * 0.55], { seg: 7, capEnd: true }));
      else b.with({ color: i % 3 ? BACK : FLANK, pattern: PATTERN.none, ink: `spot${i % 3}` }, () => lump(b, p[0], p[1], p[2], 0.035, k * 0.8, k * 1.2, { seg: 8, rings: 4 }));
    }
  }
}

export const anglersLamp: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: BELLY, boot: LIP, hull: SKIN, upper: BACK, wale: LIP, rail: FLANK, deck: '#b9a884', bulkhead: BACK, port: '#2c2430', trim: BELLY, spar: '#6b5a48', rope: '#4d4436', cloth: '#c9bd93', emblem: LAMP, seam: '#7b7452', mark: 2, lid: LIP, band: BACK, strake: null }),
  tint(c, glow) {
    if (glow) return c;
    const l = Math.min(1, (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 235);
    return mixColor(c, mixColor('#3f4a4b', '#eadfb8', l), 0.6);
  },
  hull,
  sweep: 'up',
};
