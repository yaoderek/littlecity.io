// A mesh cut into the stones it goes up in (Home 35): cut level at every course of its height, and each course shared out by
// the side of the building it is on; each stone about its own middle. Pure. Owner: Home.

import type { MeshData } from '@/gen/mesh';

export interface Stone {
  mesh: MeshData;
  /** Its middle in the building's frame. */
  x: number;
  y: number;
  z: number;
}

/** A vertex: position, normal, the edge's distance, the sway; colour, pattern and ink are its triangle's first corner's. */
type V = readonly number[];
const mix = (a: V, b: V, t: number): V => a.map((v, i) => v + (b[i]! - v) * t);
/** The part of a convex polygon above (`up`) or under the level y. */
function cut(poly: readonly V[], y: number, up: boolean): V[] {
  const out: V[] = [], inside = (v: V): boolean => (up ? v[1]! >= y : v[1]! <= y);
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push(mix(a, b, (y - a[1]!) / (b[1]! - a[1]!)));
  });
  return out;
}

/** Triangles cut between two looks at the clock. */
const AT_ONCE = 64;

/**
 * `courses` over its height (from the ground up; all below it in the first), `sides` round it. Lowest first. Stone by stone, and nothing
 * now and then between, for one who has other things to do in the frame (Platform 38: a building's stones took 29 ms in one).
 */
export function* cutting(m: MeshData, top: number, courses: number, sides: number): Generator<Stone | undefined, void> {
  const p = m.position, tris = p.length / 9, tall = top / courses;
  const bins = new Map<number, { v: V; from: number }[]>();
  const at = (i: number): V => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!, m.normal[i * 3]!, m.normal[i * 3 + 1]!, m.normal[i * 3 + 2]!, m.edge[i]!, m.sway[i]!];
  for (let t = 0; t < tris; t++) {
    if (t % AT_ONCE === AT_ONCE - 1) yield;
    const tri = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)], ys = tri.map((v) => v[1]!);
    // The two halves of a square go together: the middle of its longest edge is the square's own.
    let x = 0, z = 0, long = -1;
    for (let i = 0; i < 3; i++) {
      const a = tri[i]!, b = tri[(i + 1) % 3]!, l = Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
      if (l > long) [long, x, z] = [l, (a[0]! + b[0]!) / 2, (a[2]! + b[2]!) / 2];
    }
    const course = (y: number): number => Math.max(0, Math.min(courses - 1, Math.floor(y / tall)));
    const c0 = course(Math.min(...ys) + 1e-4), c1 = course(Math.max(...ys) - 1e-4);
    for (let c = c0; c <= c1; c++) {
      let poly: V[] = tri;
      if (c > c0) poly = cut(poly, c * tall, true);
      if (c < c1) poly = cut(poly, (c + 1) * tall, false);
      if (poly.length < 3) continue;
      // (Each course is laid half a stone along from the one under it.)
      const k = c * sides + Math.floor((((Math.atan2(x, z) / (Math.PI * 2) + 1 + (c % 2) * (0.5 / sides)) % 1) * sides) % sides);
      let list = bins.get(k);
      if (!list) bins.set(k, (list = []));
      for (let i = 1; i + 1 < poly.length; i++) for (const v of [poly[0]!, poly[i]!, poly[i + 1]!]) list.push({ v, from: t * 3 });
    }
  }
  for (const [, list] of [...bins].sort((a, b) => a[0] - b[0])) {
    const n = list.length, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const { v } of list) for (let k = 0; k < 3; k++) [lo[k], hi[k]] = [Math.min(lo[k]!, v[k]!), Math.max(hi[k]!, v[k]!)];
    const [x, y, z] = lo.map((v, k) => (v + hi[k]!) / 2) as [number, number, number];
    const mesh: MeshData = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Uint8Array(n * 3), pattern: new Uint8Array(n), inkId: new Uint16Array(n), edge: new Float32Array(n), sway: new Float32Array(n) };
    list.forEach(({ v, from }, i) => {
      mesh.position.set([v[0]! - x, v[1]! - y, v[2]! - z], i * 3);
      mesh.normal.set([v[3]!, v[4]!, v[5]!], i * 3);
      mesh.color.set(m.color.subarray(from * 3, from * 3 + 3), i * 3);
      mesh.pattern[i] = m.pattern[from]!;
      mesh.inkId[i] = m.inkId[from]!;
      mesh.edge[i] = v[6]!;
      mesh.sway[i] = v[7]!;
    });
    yield { mesh, x, y, z };
  }
}

/** All of them at once. */
export const stonesOf = (m: MeshData, top: number, courses: number, sides: number): Stone[] => [...cutting(m, top, courses, sides)].filter((s) => s !== undefined);
