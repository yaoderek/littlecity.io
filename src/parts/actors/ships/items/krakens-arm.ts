// The Kraken's Arm (Fighting 33): fitted, she is half a creature of the deep. Dark as the water it came from, violet sails, rows of
// pale suckers under her rail; two gold eyes stare out either side of her stem over a hooked beak; feelers wind up her masts and curl
// over their heads, and let their tips hang from her yards. The two great arms that lie coiled along her sides let go and seize, so
// they are drawn apart (src/life/lights/fighting/wonder-gifts/kraken).

import { type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { onMast, type ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { lump, pick, railAt, round, sideAt, tube } from './kit';

const DEEP = '#3b2446', DARK = '#54305c', VIOLET = '#7a4a80', CORAL = '#c9525f', FLANK = '#e58372', PALE = '#f8cba9', CUP = '#a9485a', GOLD = '#ffcf4a', HORN = '#33222c', HORN_LIGHT = '#8c6a5c';

/** A feeler along points, thick to thin, its suckers along one side. */
function feeler(b: MeshBuilder, pts: readonly Vec3[], r0: number, r1: number, ink: string, cups: Vec3): void {
  const n = pts.length - 1, rs = pts.map((_, i) => r0 + (r1 - r0) * (i / n) ** 0.8);
  b.with({ color: CORAL, pattern: PATTERN.none, ink }, () => tube(b, pts, rs, { seg: 7 }));
  b.with({ color: PALE, pattern: PATTERN.none, ink: `${ink}-cups` }, () => { for (let i = 1; i < n; i++) { const p = pts[i]!, r = rs[i]!; lump(b, p[0] + cups[0] * r * 0.85, p[1] + cups[1] * r * 0.85, p[2] + cups[2] * r * 0.85, r * 0.42, r * 0.42, r * 0.42, { seg: 6, rings: 4 }); } });
}

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, long = rig.spec.length, q = Math.min(1.5, long / 6);
  // Blotches of coral down her dark sides, and a line of suckers under her rail.
  for (const s of [1, -1]) {
    for (let i = 0; i < Math.round(long * 3.2); i++) {
      const t = 0.05 + 0.9 * pick(i, s + 2), y = h.rail(t) * (0.2 + 0.6 * pick(i, s + 5)), p = sideAt(h, t, y, s, 0), r = (0.07 + 0.1 * pick(i, s + 8)) * q;
      b.with({ color: i % 3 ? VIOLET : CORAL, pattern: PATTERN.none, ink: `spot${i % 3}` }, () => lump(b, p[0], p[1], p[2], 0.035, r * 0.75, r, { seg: 8, rings: 4 }));
    }
    const n = Math.round(long * 2.4);
    for (let i = 0; i < n; i++) {
      const t = 0.06 + (0.84 * i) / (n - 1), p = railAt(h, t, s, -0.09 * q, 0.03), r = 0.085 * q;
      b.with({ color: PALE, pattern: PATTERN.none, ink: 'cups' }, () => lump(b, p[0], p[1], p[2], 0.05, r, r, { seg: 8, rings: 4 }));
      b.with({ color: CUP, pattern: PATTERN.none, ink: 'cup-holes' }, () => lump(b, p[0] + s * 0.035, p[1], p[2], 0.03, r * 0.5, r * 0.5, { seg: 6, rings: 3 }));
    }
    // Her eye, under a heavy lid.
    const e = sideAt(h, 0.88, h.rail(0.88) * 0.74, s, 0.02), r = 0.25 * q;
    b.with({ color: CORAL, pattern: PATTERN.none, ink: 'eye-rim' }, () => lump(b, e[0] - s * 0.05, e[1], e[2], r * 0.72, r * 1.24, r * 1.3, { seg: 14, rings: 8 }));
    b.with({ color: GOLD, pattern: PATTERN.glow, ink: 'eye' }, () => lump(b, e[0] + s * r * 0.24, e[1], e[2], r * 0.72, r * 0.92, r * 0.96, { seg: 14, rings: 8 }));
    b.with({ color: '#2a1720', pattern: PATTERN.none, ink: 'pupil' }, () => lump(b, e[0] + s * r * 0.86, e[1], e[2] + 0.02, r * 0.16, r * 0.62, r * 0.22, { seg: 10, rings: 6 }));
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'lid' }, () => tube(b, [[e[0], e[1] + r * 0.35, e[2] + r * 1.35], [e[0] + s * r * 0.75, e[1] + r * 0.72, e[2] + r * 0.4], [e[0] + s * r * 0.72, e[1] + r * 0.98, e[2] - r * 0.5], [e[0], e[1] + r * 0.9, e[2] - r * 1.4]], [r * 0.12, r * 0.34, r * 0.32, r * 0.08], { seg: 8 }));
  }
  // The beak at her stem: two hooked halves.
  const y1 = h.rail(1), z = (y: number): number => h.z(1, y);
  b.with({ color: HORN, pattern: PATTERN.none, ink: 'beak' }, () => tube(b, [[0, y1 * 0.95, z(y1 * 0.95) - 0.12], [0, y1 * 0.92, z(y1 * 0.9) + 0.22 * q], [0, y1 * 0.7, z(y1 * 0.7) + 0.5 * q], [0, y1 * 0.4, z(y1 * 0.4) + 0.56 * q]], [0.19 * q, 0.2 * q, 0.13 * q, 0.012], { seg: 9 }));
  b.with({ color: HORN_LIGHT, pattern: PATTERN.none, ink: 'beak-low' }, () => tube(b, [[0, y1 * 0.25, z(y1 * 0.25) - 0.1], [0, y1 * 0.2, z(y1 * 0.2) + 0.2 * q], [0, y1 * 0.34, z(y1 * 0.3) + 0.42 * q]], [0.14 * q, 0.13 * q, 0.012], { seg: 8 }));
  // A feeler winding up each mast, its tip curled over the head.
  rig.masts.forEach((m, i) => {
    const tall = m.head - m.foot, up = round(m, m.foot + 0.05, m.head - 0.1, 2.2 + tall * 0.25, m.r0 * 1.5, i * 2), top = onMast(m, m.head), a = i * 2.1;
    const tip: Vec3[] = Array.from({ length: 15 }, (_, k): Vec3 => { const u = k / 14, c = u * 4.4, r = 0.34 * q * (1 - 0.72 * u); return [top[0] + Math.sin(a) * (0.12 + Math.sin(c) * r), top[1] + 0.1 + 0.42 * q - Math.cos(c) * r * 0.9 + 0.1 * u, top[2] + Math.cos(a) * (0.12 + Math.sin(c) * r)]; });
    feeler(b, [...up, ...tip], 0.11 * q, 0.025, `feeler${i}`, [Math.sin(a), 0, Math.cos(a)]);
  });
  // Three stubs curling up over her stern rail.
  const y0 = h.rail(0), z0 = h.z(0, y0);
  for (const u of [-1, 0, 1]) {
    const x = u * rig.halfBeam * 0.55, r = 0.42 * q * (u ? 0.85 : 1.15);
    feeler(b, [[x, y0 * 0.3, z0 - 0.1], [x * 1.1, y0 + 0.05, z0 - 0.24 * q], ...Array.from({ length: 14 }, (_, i): Vec3 => { const k = (i * 5) / 13, c = -0.4 + k * 0.95, d = r * (1 - 0.13 * k); return [x * 1.15 + u * 0.05 * k, y0 + 0.35 * q + r - Math.cos(c) * d, z0 - 0.12 * q - Math.sin(c + 0.5) * d]; })], 0.15 * q, 0.03, `stub${u}`, [0, 0, 1]);
  }
}

export const krakensArm: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: CORAL, boot: CORAL, hull: DEEP, upper: DARK, wale: CORAL, rail: VIOLET, deck: '#b48a9a', bulkhead: DARK, port: PALE, trim: FLANK, spar: '#4a2c4e', rope: '#2f1f38', cloth: '#7d5a9c', emblem: '#f3b394', seam: '#533a70', mark: 2, lid: CORAL, band: VIOLET, strake: null }),
  // (All else aboard goes to violets by its lightness; lamps burn on.)
  tint(c, glow) {
    if (glow) return c;
    const l = Math.min(1, (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 235);
    return mixColor(c, mixColor(DEEP, '#e6c3cd', l), 0.72);
  },
  hull,
  sweep: 'up',
  noLateen: true,
  yard(b, sail, along, from, to) {
    // A tip let down at each yardarm, curling up at its end.
    for (const [k, u] of [from, to].entries()) {
      const p = (y: number, o: number): Vec3 => (along === 'x' ? [u, y, o] : [o, y, u]), l = 0.42 + 0.2 * pick(sail.order, k + 3);
      b.with({ color: k ? CORAL : FLANK, pattern: PATTERN.none, ink: `yard-tip${k}`, sway: (_x, y) => Math.max(0, -y) * 0.5 }, () => tube(b, [p(0.05, 0), p(-l * 0.5, 0.03), p(-l * 0.9, 0.09), p(-l, 0.2), p(-l * 0.82, 0.27), p(-l * 0.7, 0.2)], [0.075, 0.062, 0.05, 0.04, 0.03, 0.012], { seg: 6 }));
    }
  },
};
