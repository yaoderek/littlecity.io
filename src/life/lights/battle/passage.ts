// The fleet's way to a fort and how long it takes (CONTRACTS Stage 5a). Owner: Battle. Pure.
//
// Over open water from where the fleet gathered to the anchorage off the fort's beach, keeping three columns
// from any land (the seaway's way: src/world/big/finds.ts `seaPath`), as points a few columns apart. Their
// ships come out when the flagship is within SEA.sighted of their harbour: the voyage is the way to there, at
// the boat's full way. Longer than SAIL_ON seconds, "Sail on" passes the time at once.

import { HELM } from '@/empire/voyage/sailing';
import { distanceToLand, seaPath } from '@/world/big/finds';
import { SAIL_ON, SEA } from './tuning';

export interface Pt {
  x: number;
  z: number;
}

/** Columns of land-distance worked out once a world (the BFS is the size of the map). */
const dlCache = new WeakMap<Uint8Array, Uint8Array>();
export function landDistance(height: Uint8Array, size: number): Uint8Array {
  let d = dlCache.get(height);
  if (!d) dlCache.set(height, (d = distanceToLand(height, size, 40)));
  return d;
}

/** The way over open water from `from` to `to` (points about `step` apart, the last `to`), or null. */
export function courseTo(height: Uint8Array, size: number, from: Pt, to: Pt, clear = 3, step = 5): Pt[] | null {
  const dl = landDistance(height, size);
  const idx = (p: Pt): number => Math.max(0, Math.min(size - 1, Math.floor(p.x))) + Math.max(0, Math.min(size - 1, Math.floor(p.z))) * size;
  const a = idx(from), b = idx(to);
  const edge = (i: number): number => Math.min(i % size, Math.floor(i / size), size - 1 - (i % size), size - 1 - Math.floor(i / size));
  // Out of the near shallows first (the start may lie close in), then only where the land is `clear` off.
  const near = (i: number): boolean => Math.hypot((i % size) - (a % size), Math.floor(i / size) - Math.floor(a / size)) < 18;
  const path = seaPath(size, dl, (i) => (dl[i]! >= clear || (near(i) && dl[i]! >= 1)) && edge(i) > 3, a, (i) => Math.hypot((i % size) - (b % size), Math.floor(i / size) - Math.floor(b / size)) < 2.5);
  if (!path) return null;
  const out: Pt[] = [];
  let last = { x: from.x, z: from.z };
  for (const c of path) {
    const p = { x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 };
    if (Math.hypot(p.x - last.x, p.z - last.z) >= step) {
      out.push(p);
      last = p;
    }
  }
  out.push({ x: to.x, z: to.z });
  return out;
}

/** Columns along a course from `from`, to the first point within `reach` of `at` (or the whole way). */
export function lengthTo(from: Pt, course: readonly Pt[], at: Pt, reach: number): number {
  let d = 0;
  let p = from;
  if (Math.hypot(p.x - at.x, p.z - at.z) <= reach) return 0;
  for (const q of course) {
    const l = Math.hypot(q.x - p.x, q.z - p.z);
    // Within reach somewhere along this leg: the first such point.
    for (let k = 1; k <= 20; k++) {
      const x = p.x + ((q.x - p.x) * k) / 20, z = p.z + ((q.z - p.z) * k) / 20;
      if (Math.hypot(x - at.x, z - at.z) <= reach) return d + (l * k) / 20;
    }
    d += l;
    p = q;
  }
  return d;
}

/** Seconds of sailing to the sighting, at the boat's full way. */
export function voyageSeconds(from: Pt, course: readonly Pt[], harbour: Pt): number {
  return lengthTo(from, course, harbour, SEA.sighted) / HELM.top;
}

/** "Sail on" is offered on a voyage this long. */
export const offersSailOn = (seconds: number): boolean => seconds > SAIL_ON;

/**
 * The point along a course `ahead` columns short of the first within `reach` of `at` (where "Sail on" puts
 * the flagship: just before the sighting), and the course left from there.
 */
export function sailOn(from: Pt, course: readonly Pt[], at: Pt, reach: number, short = 4): { at: Pt; heading: Pt; left: Pt[] } {
  const total = Math.max(0, lengthTo(from, course, at, reach) - short);
  let p = from;
  let d = 0;
  for (let i = 0; i < course.length; i++) {
    const q = course[i]!;
    const l = Math.hypot(q.x - p.x, q.z - p.z);
    if (d + l >= total) {
      const k = (total - d) / (l || 1);
      const here = { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k };
      return { at: here, heading: { x: q.x - p.x, z: q.z - p.z }, left: course.slice(i) };
    }
    d += l;
    p = q;
  }
  const end = course[course.length - 1] ?? from;
  return { at: end, heading: { x: end.x - from.x, z: end.z - from.z }, left: [] };
}
