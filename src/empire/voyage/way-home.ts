// The way home over the whole sea (Sea 48): round the land, through straits, and off the guns. Owner: Sea. Pure.
//
//   one search   A* over the sea's columns, every step weighed: near a shore it counts for more, within a gun's reach for
//                much more. So she keeps off both where there is water enough, goes through a strait where there is not,
//                and under a gun only where no other way leads home (or she lies in its reach already). What a patrol sees
//                counts for a little more than open sea: she goes round it where that is near, and else waits.
//   the corners  the columns drawn out into straight legs, each over water as good as what it cuts off, and none longer
//                than LEG: what steers her looks along one leg at a time.
//
// Both are worked out a piece at a time (generators): half a million columns are no one frame's work.
// The sea's shape (what is solid, how far each column lies from it) is worked out once for a sea and kept.

import { seaStep } from './sea-heap';

/** Columns a leg is at most. */
export const LEG = 40;
/** What a step counts for, times its length: a column by the shore, one off it, two off it; and in a gun's reach. */
const SHORE = [0, 6, 2.5, 1.4] as const;
const GUN = 14;
/** The same where a patrol sees her or soon will, and along its lane: worth a small way round, never a long one (she waits for it to pass). */
const PATROL = 3, LANE = 1.4;
/** The chart's edge she keeps off (columns). */
const RIM = 9;
/** Round where she lies, and round her berth, any water will do (columns). */
const LET = 6;

/** A gun, and how far off it she keeps (columns). */
export interface Danger {
  x: number;
  z: number;
  r: number;
  /** Not a gun that stands: water a patrol sees or soon will, or only its lane. */
  by?: 'patrol' | 'lane';
}
export type Point = { x: number; z: number };

/** How far each column lies from the nearest solid one: 0 solid, 1 beside it, 2, 3; 4: further. */
export function* shoresOf(size: number, open: (x: number, z: number) => boolean): Generator<void, Uint8Array> {
  const out = new Uint8Array(size * size).fill(4);
  let edge: number[] = [];
  for (let z = 0; z < size; z++) {
    if (z % 32 === 31) yield;
    for (let x = 0; x < size; x++) if (!open(x, z)) out[x + z * size] = 0;
  }
  yield;
  // (The chart's last columns, where the helm is held: as a shore's.)
  for (let i = 0; i < size; i++) for (let k = 0; k < RIM; k++) for (const c of [i + k * size, i + (size - 1 - k) * size, k + i * size, size - 1 - k + i * size]) if (out[c] === 4) out[c] = 1;
  for (let i = 0; i < out.length; i++) {
    if (out[i] !== 0) continue;
    const x = i % size;
    if ((x > 0 && out[i - 1] !== 0) || (x < size - 1 && out[i + 1] !== 0) || (i >= size && out[i - size] !== 0) || (i < out.length - size && out[i + size] !== 0)) edge.push(i);
  }
  for (let d = 1; d <= 3; d++) {
    yield;
    const next: number[] = [];
    for (const i of edge) {
      const x = i % size, z = (i - x) / size;
      for (let b = Math.max(0, z - 1); b <= Math.min(size - 1, z + 1); b++)
        for (let a = Math.max(0, x - 1); a <= Math.min(size - 1, x + 1); a++) {
          const c = a + b * size;
          if (out[c] !== 4) continue;
          out[c] = d;
          next.push(c);
        }
    }
    edge = next;
  }
  return out;
}

/** The way from `from` to within `reach` of `to`, as the ends of its legs (where she lies left out), or null: no water leads there. `half`: half her beam. */
export function* wayHome(size: number, shores: Uint8Array, from: Point, to: Point, half: number, guns: readonly Danger[], reach = 4): Generator<void, Point[] | null> {
  const near = (x: number, z: number, p: Point): boolean => Math.abs(x + 0.5 - p.x) <= LET && Math.abs(z + 0.5 - p.z) <= LET;
  const least = Math.min(3, Math.max(1, Math.ceil(half + 0.2)));
  const under = new Uint8Array(size * size);
  for (const g of guns) {
    const r2 = g.r * g.r;
    for (let z = Math.max(0, Math.floor(g.z - g.r)); z <= Math.min(size - 1, g.z + g.r); z++)
      for (let x = Math.max(0, Math.floor(g.x - g.r)); x <= Math.min(size - 1, g.x + g.r); x++) if ((x + 0.5 - g.x) ** 2 + (z + 0.5 - g.z) ** 2 <= r2) under[x + z * size] = Math.max(under[x + z * size]!, g.by === 'lane' ? 1 : g.by ? 2 : 3);
  }
  const weigh = (c: number): number => {
    const d = shores[c]!;
    if (d === 0) return 0;
    if (d < least) {
      const x = c % size, z = (c - x) / size;
      if (!near(x, z, from) && !near(x, z, to)) return 0;
    }
    return (d > 3 ? 1 : SHORE[d]!) * [1, LANE, PATROL, GUN][under[c]!]!;
  };
  const cells = yield* seaStep(size, from, to, reach, weigh);
  if (!cells) return null;
  const mid = (c: number): Point => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 });
  /** The leg a → b lies over open water everywhere: well off the shore and out of every gun's reach. */
  const good = (a: Point, b: Point): boolean => {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d * 2), most = Math.min(2, Math.max(under[Math.floor(a.x) + Math.floor(a.z) * size]!, under[Math.floor(b.x) + Math.floor(b.z) * size]!));
    for (let i = 0; i <= n; i++) {
      const c = Math.floor(a.x + ((b.x - a.x) * i) / n) + Math.floor(a.z + ((b.z - a.z) * i) / n) * size;
      if (shores[c]! < 3 || under[c]! > most) return false;
    }
    return true;
  };
  const legs: Point[] = [];
  let i = 0, at = mid(cells[0]!);
  while (i < cells.length - 1) {
    // The furthest column a straight leg reaches; by a shore or under a gun, the end of the straight run of steps.
    let j = i + 1;
    const step = cells[j]! - cells[i]!;
    while (j + 1 < cells.length && j - i < LEG / 1.5 && cells[j + 1]! - cells[j]! === step) j++;
    for (let k = i + 4; k < cells.length; k += 4) {
      const p = mid(cells[k]!);
      if (Math.hypot(p.x - at.x, p.z - at.z) > LEG || !good(at, p)) break;
      j = Math.max(j, k);
    }
    legs.push((at = mid(cells[(i = j)]!)));
  }
  return legs;
}
