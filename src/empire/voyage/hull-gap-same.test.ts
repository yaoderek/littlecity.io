// (Platform 25) The hull rectangle tests worked without making lists (corners in scratch arrays) answer to the bit what
// they did when every call made its corners as pairs: the old ones, copied here, against the new on many rectangles.
import { describe, expect, test } from 'vitest';
import { hash } from '@/core/rand';
import { depthIn } from './solid';
import { directionOf, hullGap, hullsWithin, overlapOf, type HullBox } from './sailing';

const oldCorners = (b: HullBox): [number, number][] => {
  const [fx, fz] = directionOf(b.heading);
  const l = b.long / 2, w = b.beam / 2;
  return [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, c]) => [b.x + fx * a! - fz * c!, b.z + fz * a! + fx * c!] as [number, number]);
};
function oldDepth(a: HullBox, b: HullBox, ca: readonly [number, number][], cb: readonly [number, number][]): number {
  let depth = Infinity;
  for (const h of [a.heading, a.heading + 90, b.heading, b.heading + 90]) {
    const [ux, uz] = directionOf(h);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of ca) {
      const p = x * ux + z * uz;
      [a0, a1] = [Math.min(a0, p), Math.max(a1, p)];
    }
    for (const [x, z] of cb) {
      const p = x * ux + z * uz;
      [b0, b1] = [Math.min(b0, p), Math.max(b1, p)];
    }
    const over = Math.min(a1, b1) - Math.max(a0, b0);
    if (over <= 0) return 0;
    depth = Math.min(depth, over);
  }
  return depth;
}
function oldOverlap(a: HullBox, b: HullBox): number {
  const reach = (Math.hypot(a.long, a.beam) + Math.hypot(b.long, b.beam)) / 2;
  if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return 0;
  return oldDepth(a, b, oldCorners(a), oldCorners(b));
}
const oldSeg = (px: number, pz: number, ax: number, az: number, bx: number, bz: number): number => {
  const vx = bx - ax, vz = bz - az, len = vx * vx + vz * vz;
  const k = len > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len)) : 0;
  return Math.hypot(px - ax - vx * k, pz - az - vz * k);
};
function oldGap(a: HullBox, b: HullBox): number {
  const ca = oldCorners(a), cb = oldCorners(b);
  const depth = oldDepth(a, b, ca, cb);
  if (depth > 0) return -depth;
  let g = Infinity;
  for (const [p, q] of [[ca, cb], [cb, ca]] as const)
    for (const [x, z] of p) for (let i = 0; i < 4; i++) g = Math.min(g, oldSeg(x, z, q[i]![0], q[i]![1], q[(i + 1) % 4]![0], q[(i + 1) % 4]![1]));
  return g;
}
function oldDepthIn(solid: (x: number, z: number) => boolean, box: HullBox): number {
  const r = Math.hypot(box.long, box.beam) / 2;
  let deep = 0;
  for (let cz = Math.floor(box.z - r); cz <= Math.floor(box.z + r); cz++)
    for (let cx = Math.floor(box.x - r); cx <= Math.floor(box.x + r); cx++) {
      if (!solid(cx + 0.5, cz + 0.5)) continue;
      deep = Math.max(deep, oldOverlap(box, { x: cx + 0.5, z: cz + 0.5, heading: 0, long: 1, beam: 1 }));
    }
  return deep;
}

const u = (i: number, what: string): number => hash(25, what, i) / 4294967296;
const boxAt = (i: number, tag: string, near: HullBox | null): HullBox => ({
  x: (near?.x ?? 100) + (u(i, `${tag}x`) - 0.5) * (near ? 9 : 40),
  z: (near?.z ?? 100) + (u(i, `${tag}z`) - 0.5) * (near ? 9 : 40),
  // Square headings too (0, 90, …), where the axes meet exactly.
  heading: u(i, `${tag}q`) < 0.2 ? Math.floor(u(i, `${tag}h`) * 4) * 90 : u(i, `${tag}h`) * 720 - 360,
  long: 0.5 + u(i, `${tag}l`) * 6,
  beam: 0.3 + u(i, `${tag}b`) * 2,
});

describe('hull rectangles without lists (Platform 25)', () => {
  test('hullGap and overlapOf are the very numbers they were, on 20,000 pairs near and far', () => {
    for (let i = 0; i < 20000; i++) {
      const a = boxAt(i, 'a', null), b = boxAt(i, 'b', i % 3 === 0 ? null : a);
      expect(Object.is(hullGap(a, b), oldGap(a, b)), `gap ${i}`).toBe(true);
      expect(Object.is(overlapOf(a, b), oldOverlap(a, b)), `overlap ${i}`).toBe(true);
      // Asked the other way round as well, and the same box with itself.
      expect(Object.is(hullGap(b, a), oldGap(b, a)), `gap back ${i}`).toBe(true);
      for (const gap of [0, 0.4, 1.5, 6]) if (hullsWithin(a, b, gap) !== oldGap(a, b) < gap) expect.fail(`within ${gap}: ${i}`);
      expect(Object.is(overlapOf(a, a), oldOverlap(a, a)), `self ${i}`).toBe(true);
    }
  });

  test('depthIn is the very number it was, over a field of solid columns', () => {
    const solid = (x: number, z: number): boolean => hash(7, 'solid', Math.floor(x), Math.floor(z)) % 5 === 0;
    for (let i = 0; i < 3000; i++) {
      const a = boxAt(i, 'd', null);
      expect(Object.is(depthIn(solid, a), oldDepthIn(solid, a)), `depthIn ${i}`).toBe(true);
    }
  });
});
