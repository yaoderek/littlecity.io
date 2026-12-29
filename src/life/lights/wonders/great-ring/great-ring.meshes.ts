// The last ring as it is drawn (World 24): what of it never breaks. Owner: World.
//
// For now plain grey shapes at true size (Wonders 03, step 1), from the plan's numbers. In world units about the ring's
// middle: x and z in columns, y from the water's level 0.

import { CELL_H } from '@/core/grid';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { CITADELS, FALLEN, GATES, HOUSE, INNER, MID, OUTER, placeOf, RUINS, turnTo, type Wall } from '../great-lighthouse.plan';

const RAD = Math.PI / 180;
/** A stretch of a ring standing between two bearings. */
export interface Stretch {
  readonly wall: Wall;
  readonly from: number;
  readonly to: number;
}
/** Degrees of a ring drawn, or left out, at a time. */
export const SLICE = 3;

/** The stretches of a ring that stand: all but its gates' openings and what has fallen in. */
export function stretches(wall: Wall): Stretch[] {
  const mid = (wall.in + wall.out) / 2, gaps = GATES.filter((g) => (g.ring === 'outer') === (wall === OUTER)).map((g) => ({ b: g.bearing, half: g.half / mid / RAD }));
  if (wall === OUTER) gaps.push(...FALLEN.map((f) => ({ b: f.bearing, half: f.half })));
  gaps.sort((a, b) => a.b - b.b);
  return gaps.map((g, i) => {
    const next = gaps[(i + 1) % gaps.length]!, from = g.b + g.half;
    return { wall, from, to: from + ((((next.b - next.half - from) % 360) + 360) % 360) };
  });
}

type P3 = [number, number, number];
const at = (bearing: number, r: number, level: number): P3 => [Math.cos(bearing * RAD) * r, level * CELL_H, Math.sin(bearing * RAD) * r];

/** A solid piece of a ring: its two faces, its top, its ends where nothing stands beside it. */
function arc(b: MeshBuilder, a0: number, a1: number, [in0, out0]: readonly [number, number], [in1, out1]: readonly [number, number], y0: number, y1: number, ends: readonly [boolean, boolean]): void {
  const n = Math.max(1, Math.round((a1 - a0) / SLICE));
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
    b.quad(at(q, out0, y0), at(p, out0, y0), at(p, out1, y1), at(q, out1, y1));
    b.quad(at(p, in0, y0), at(q, in0, y0), at(q, in1, y1), at(p, in1, y1));
    b.quad(at(p, in1, y1), at(q, in1, y1), at(q, out1, y1), at(p, out1, y1));
  }
  if (ends[0]) b.quad(at(a0, out0, y0), at(a0, in0, y0), at(a0, in1, y1), at(a0, out1, y1));
  if (ends[1]) b.quad(at(a1, in0, y0), at(a1, out0, y0), at(a1, out1, y1), at(a1, in1, y1));
}

const GREY = { outer: '#a29d95', inner: '#5d5b62', tall: '#928c84', ruin: '#8d918c' } as const;

/** One stretch between `from` and `to`, the slices of it that `stands` lets through, with the gatehouses and citadels on it. */
export function stretchMesh(s: Stretch, stands: (bearing: number) => boolean): MeshData {
  const { wall } = s, outer = wall === OUTER, b = new MeshBuilder({ ink: `great-ring-${outer ? 'o' : 'i'}-${Math.round(s.from)}` });
  const n = Math.max(1, Math.round((s.to - s.from) / SLICE)), w = (s.to - s.from) / n;
  const up = (i: number): boolean => i >= 0 && i < n && stands(s.from + (i + 0.5) * w);
  b.with({ color: outer ? GREY.outer : GREY.inner }, () => {
    for (let i = 0; i < n; i++) if (up(i)) arc(b, s.from + i * w, s.from + (i + 1) * w, [wall.in, wall.out], [wall.in + wall.lean, wall.out - wall.lean], -2, wall.crest, [!up(i - 1), !up(i + 1)]);
  });
  const inside = (bearing: number): boolean => { const t = turnTo(s.from, bearing); return t > -0.01 && t < s.to - s.from + 0.01 && stands(bearing); };
  b.with({ color: GREY.tall }, () => {
    for (const g of GATES) {
      if ((g.ring === 'outer') !== outer) continue;
      const mid = (wall.in + wall.out) / 2, h = g.half / mid / RAD, wide = HOUSE[g.ring] / mid / RAD;
      for (const side of [-1, 1]) if (inside(g.bearing + side * (h + 0.2))) arc(b, g.bearing + (side < 0 ? -h - wide : h), g.bearing + (side < 0 ? -h : h + wide), [wall.in - 1.5, wall.out + 1.5], [wall.in + 1, wall.out - 1], -2, g.top + 5, [true, true]);
    }
    if (outer) for (const c of CITADELS) {
      if (!inside(c.bearing)) continue;
      const h = c.wide / 2 / 95 / RAD;
      arc(b, c.bearing - h, c.bearing + h, [86.5, 102.5], [89, 99.5], -2, c.peak - 16, [true, true]);
      arc(b, c.bearing - h * 0.5, c.bearing + h * 0.5, [89, 99.5], [91, 98], c.peak - 16, c.peak, [true, true]);
    }
  });
  return b.build();
}

/** The drowned capital's tall ruins. */
export function ruinsMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'great-ring-ruins' });
  b.with({ color: GREY.ruin }, () => {
    for (const u of RUINS) {
      const p = placeOf(u);
      b.boxAt([p.x - MID.x, -1, p.z - MID.z], [u.rad * 1.7, u.top * CELL_H + 1, u.rad * 1.7]);
    }
  });
  return b.build();
}
export const RINGS = [OUTER, INNER] as const;
