// Shapes the items share (Fighting 33): places on any hull, leaves, vines, garlands, weed. Pure.
import type { Vec3 } from '@/core/mat4';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { blade, lump, tube } from '@/parts/ground/kit';
import { type ShipHull } from '../hull';
import { onMast, type Mast } from '../rig';

/** A point on her side at station t, height y, `out` proud. */
export const sideAt = (h: ShipHull, t: number, y: number, s: number, out = 0): Vec3 => [s * (h.outer(t, Math.min(y, h.rail(t))) + out), y, h.z(t, y)];
export const railAt = (h: ShipHull, t: number, s: number, up = 0, out = 0): Vec3 => sideAt(h, t, h.rail(t) + up, s, out);
/** A number in [0, 1) that is always the same for the same i. */
export const pick = (i: number, k = 1): number => (((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1;
export const mix3 = (a: Vec3, c: Vec3, k: number): Vec3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];

/** Points of a line hung between two places, `sag` low in its middle. */
export function hung(a: Vec3, c: Vec3, sag: number, n: number): Vec3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, p = mix3(a, c, k);
    return [p[0], p[1] - sag * 4 * k * (1 - k), p[2]] as Vec3;
  });
}
/** Points winding up a mast from y0 to y1, `turns` times round, r off its middle. */
export function round(m: Mast, y0: number, y1: number, turns: number, r: number, from = 0): Vec3[] {
  const n = Math.ceil(turns * 7);
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, a = from + k * turns * Math.PI * 2, p = onMast(m, y0 + (y1 - y0) * k);
    return [Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r] as Vec3;
  });
}
/** A clump of leaves. */
export function clump(b: MeshBuilder, p: Vec3, r: number, color: ColorInput, ink: string, o: { flat?: number; seg?: number; rings?: number; sway?: number; long?: number } = {}): void {
  b.with({ color, pattern: PATTERN.leaves, ink, sway: o.sway ?? 0 }, () => lump(b, p[0], p[1], p[2], r, r * (o.flat ?? 0.84), r * (o.long ?? 1), { seg: o.seg ?? 8, rings: o.rings ?? 5, twist: p[2] * 3 }));
}
/** Small round flowers. */
export function flowers(b: MeshBuilder, at: readonly Vec3[], r: number, color: ColorInput, ink: string, sway = 0): void {
  b.with({ color, pattern: PATTERN.none, ink, sway }, () => { for (const p of at) lump(b, p[0], p[1], p[2], r, r * 0.86, r, { seg: 6, rings: 4 }); });
}
/** A strand of weed hanging from a point down `long`, leaning out along `lean`; a flat ribbon seen from both sides. */
export function strand(b: MeshBuilder, p: Vec3, long: number, wide: number, face: Vec3, lean: Vec3, bend: number): void {
  const pts: Vec3[] = [], w: number[] = [];
  for (let i = 0; i <= 4; i++) {
    const k = i / 4, s = Math.sin(k * 5 + bend) * 0.12 * long * k;
    pts.push([p[0] + lean[0] * k * long + face[2] * s, p[1] - long * k, p[2] + lean[2] * k * long + face[0] * s]);
    w.push(wide * (i === 0 ? 0.55 : 1 - 0.8 * Math.max(0, k - 0.35) / 0.65));
  }
  blade(b, pts, w, face);
}
export { blade, lump, tube };
