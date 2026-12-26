// What hangs and shines about the World Tree (World 20): hollows lit within, lanterns, vines, ledges. Owner: World. Pure.

import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { lump, tube } from '@/parts/ground/kit';
import { beside, doors, lantern, ledgeHomes, stair, toLimb } from './homes';
import { gardenMasses, type Mass3 } from './leaves';
import { axis, C, deckOf, ledgeCells, T, trunkR, type Limb, type LEDGES, type P3 } from './shape';

const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const begun = (): MeshBuilder => new MeshBuilder({ ink: 'world-tree-hung' });

/** Where the bark is clear of boughs, roots, the stair and its doors, for a hollow: a bearing (degrees), a height, how big. Greatest first, no two near. */
function hollows(): [number, number, number][] {
  const homes = ledgeHomes(), walk = stair().map((s) => beside(s, 0.3, 0.4)), out: [number, number, number][] = [];
  const at = (deg: number, y: number): P3 => { const [ax, az] = axis(y), a = (deg * Math.PI) / 180, R = trunkR(y); return [ax + Math.cos(a) * R, y, az + Math.sin(a) * R]; };
  for (const s of [1, 0.8, 0.62, 0.5]) for (let n = 0; n < 240 && out.length < 18; n++) {
    const deg = (n * 137.508) % 360, y = 11.5 + 19 * rand(3, n, 'hollow'), p = at(deg, y);
    if (homes.some((h) => Math.hypot(p[0] - h[0], (p[1] - h[1]) * 0.8, p[2] - h[2]) < 2.6)) continue;
    if (walk.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.9 + s)) continue;
    if (doors().some((d) => { const q = beside(d, 0, 0.9); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1.5 + s; })) continue;
    if (out.some(([d, h, w]) => { const q = at(d, h); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 2.2 + s + w; })) continue;
    if (toLimb(p) > 0.75 * s) out.push([deg, y, s]);
  }
  return out;
}
/** The hollows: a lip of bark grown round each, dark within, a warm window in it with its bars. */
export function hollowsMesh(): MeshData {
  const b = begun();
  hollows().forEach(([deg, y, s], k) => {
    const a = (deg * Math.PI) / 180, [ax, az] = axis(y), R = trunkR(y) * 1.04 + 0.42 * s, out = unit([Math.cos(a), 0.06, Math.sin(a)]), side: P3 = [-Math.sin(a), 0, Math.cos(a)];
    const at = (u: number, v: number, w: number): P3 => [ax + out[0] * (R + w - (u * u * s * s) / (2 * R)) + side[0] * u * s, y + v * s, az + out[2] * (R + w - (u * u * s * s) / (2 * R)) + side[2] * u * s];
    const rim = Array.from({ length: 15 }, (_, i): P3 => { const q = (i / 14) * Math.PI * 2, w = 1 + 0.08 * Math.sin(q * 3 + k); return at(Math.cos(q) * 0.7 * w, Math.sin(q) * w * (Math.sin(q) > 0 ? 1.12 : 0.95), 0.02); });
    // (A knot the bark has grown round.)
    const m = at(0, 0, -1.25 * s);
    b.setPattern(airborne(PATTERN.bark)).setInk(`knot${k}`).setColor([176, 134, 96]);
    lump(b, m[0], m[1], m[2], 1.15 * s, 1.5 * s, 1.15 * s, { seg: 12, rings: 8 });
    b.setPattern(airborne(PATTERN.bark)).setInk(`lip${k}`).setColor([196, 156, 112]);
    tube(b, rim, 0.2 * s + 0.05, { seg: 6 });
    const pane = (h: number, w: number, z: number, color: [number, number, number], pattern: number, ink: string): void => {
      b.setPattern(airborne(pattern as typeof PATTERN.none)).setInk(ink).setColor(color);
      const pts = Array.from({ length: 12 }, (_, i): P3 => { const q = (i / 12) * Math.PI * 2; return at(-Math.cos(q) * w, Math.sin(q) * h, z); }), mid = at(0, 0, z);
      for (let i = 0; i < 12; i++) b.tri(mid, pts[i]!, pts[(i + 1) % 12]!, { normals: [out, out, out] });
    };
    pane(1, 0.72, 0.03, [84, 58, 48], PATTERN.none, `dark${k}`);
    pane(0.66, 0.44, 0.07, [255, 214, 128], PATTERN.glow, `pane${k}`);
    b.setPattern(airborne(PATTERN.none)).setInk(`bars${k}`).setColor([112, 76, 56]);
    tube(b, [at(0, -0.68, 0.1), at(0, 0.68, 0.1)], 0.05 * s + 0.015, { seg: 4 });
    tube(b, [at(-0.45, 0.05, 0.1), at(0.45, 0.05, 0.1)], 0.05 * s + 0.015, { seg: 4 });
  });
  return b.build();
}

/** The ledge a home round the trunk stands on: a great bracket mushroom, level on top. */
export function ledgeMesh(l: (typeof LEDGES)[number], k: number): MeshData {
  const b = begun(), cells = ledgeCells(l), end = cells[cells.length - 1]!, [x, y, z] = T(end[0], l.y, end[2]), a = Math.atan2(z, x), [ix, iz] = [Math.cos(a) * 0.55, Math.sin(a) * 0.55];
  const cx = x - ix, cz = z - iz;
  b.setPattern(airborne(PATTERN.none)).setInk(`shelf${k}`);
  b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, cx, y, cz, 1], () => {
    b.with({ color: [232, 206, 160] }, () => b.lathe([[0.25, -1.05], [0.8, -0.62], [1.42, -0.24]], { segments: 18 }));
    b.with({ color: [206, 146, 92], ink: `rim${k}` }, () => b.lathe([[1.42, -0.24], [1.5, -0.12], [1.42, -0.02]], { segments: 18 }));
    b.with({ color: [222, 172, 112], ink: `top${k}` }, () => b.lathe([[1.42, -0.02], [0, 0.0]], { segments: 18 }));
  });
  return b.build();
}

/** What lies lowest of some masses over a place (Infinity: nothing). */
export function under(masses: readonly Mass3[], x: number, z: number): number {
  let y = Infinity;
  for (const m of masses) { const q = 1 - ((x - m.x) / m.w) ** 2 - ((z - m.z) / m.w) ** 2; if (q > 0.03) y = Math.min(y, m.y - m.h * Math.sqrt(q)); }
  return y;
}
/** Lanterns on cords under some masses: where each is tied, and how long its cord. */
export interface Hung { x: number; y: number; z: number; long: number }
export function lampsUnder(masses: readonly Mass3[], x: number, z: number, far: number, n: number, k: number): Hung[] {
  const out: Hung[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.6 * rand(k, i, 'la')) / n) * Math.PI * 2 + k, d = far * (0.45 + 0.6 * rand(k, i, 'lr')), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = under(masses, px, pz);
    if (y !== Infinity) out.push({ x: px, y, z: pz, long: 0.6 + 1.5 * rand(k, i, 'll') });
  }
  return out;
}
/** The lanterns under a garden, and under a part of the crown. */
export const gardenLamps = (l: Limb, k: number): Hung[] => { const [cx, , cz] = deckOf(l); return lampsUnder(gardenMasses(l, k), cx - C, cz - C, l.r, [0, 0, 1, 3, 5, 7][l.r]!, 40 + k); };
export const crownLamps = (list: readonly Mass3[], k: number): Hung[] => lampsUnder(list, list[0]!.x, list[0]!.z, list[0]!.w * 1.1, 5, 90 + k);
export const lampAt = (h: Hung): P3 => [h.x, h.y - h.long - 0.25, h.z];

/** What hangs under a garden or the crown: vines with their leaves, and lanterns. */
export function vinesMesh(masses: readonly Mass3[], x0: number, z0: number, r: number, n: number, lamps: readonly Hung[], k: number): MeshData {
  const b = begun();
  b.setPattern(airborne(PATTERN.none));
  for (let i = 0; i < n; i++) {
    const a = ((i + rand(k, i, 'va') * 0.7) / n) * Math.PI * 2, far = r * (0.5 + 0.55 * rand(k, i, 'vr')), x = x0 + Math.cos(a) * far, z = z0 + Math.sin(a) * far, y = under(masses, x, z);
    if (y === Infinity) continue;
    const long = 1.4 + rand(k, i, 'vl') * (1 + r * 0.55);
    const pts = Array.from({ length: 5 }, (_, j): P3 => { const t = j / 4; return [x + 0.16 * Math.sin(t * 5 + i), y + 0.35 - (long + 0.35) * t, z + 0.16 * Math.cos(t * 4 + i * 2)]; });
    b.setSway((_x, q) => 0.5 * Math.min(1, Math.max(0, (y - q) / 3)));
    b.setInk(`vine${i}`).setColor([110, 146, 84]);
    tube(b, pts, 0.055, { seg: 4 });
    for (let j = 0; j < Math.floor(long / 0.42); j++) {
      const t = (j + 0.6) / (long / 0.42), q = pts[Math.min(3, Math.floor(t * 4))]!, s = 0.2 * (1.15 - t * 0.6), w = j * 2.4;
      b.setInk(`vine${i}`).setColor(j % 2 ? [134, 182, 98] : [156, 200, 112]);
      // (A leaf: a little four-sided bead.)
      const cx = q[0] + Math.cos(w) * 0.13, cy = y - long * t, cz = q[2] + Math.sin(w) * 0.13, p = (e: number): P3 => [cx + Math.cos(e) * s, cy, cz + Math.sin(e) * s];
      for (let e = 0; e < 4; e++) {
        const [a0, a1] = [(e * Math.PI) / 2 + w, ((e + 1) * Math.PI) / 2 + w];
        b.tri([cx, cy + s * 0.8, cz], p(a1), p(a0));
        b.tri([cx, cy - s * 1.1, cz], p(a0), p(a1));
      }
    }
  }
  for (const h of lamps) {
    b.setPattern(airborne(PATTERN.none)).setSway((_x, q) => 0.4 * Math.min(1, Math.max(0, (h.y - q) / 2))).setInk('cord').setColor([122, 88, 66]);
    tube(b, [[h.x, h.y + 0.3, h.z], [h.x, h.y - h.long, h.z]], 0.03, { seg: 4 });
    const [x, y, z] = lampAt(h);
    lantern(b, x, y, z, 1.1);
  }
  return b.build();
}
