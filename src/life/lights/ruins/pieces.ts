// A mesh taken apart into the stones it goes up in (Home 35): its triangles sorted by course (how high) and by side (how far
// round), each stone about its own middle. Pure. Owner: Home.

import type { MeshData } from '@/gen/mesh';

export interface Stone {
  mesh: MeshData;
  /** Its middle in the building's frame. */
  x: number;
  y: number;
  z: number;
}

const FIELDS = [['position', 3], ['normal', 3], ['color', 3], ['pattern', 1], ['inkId', 1], ['edge', 1], ['sway', 1]] as const;

/** `courses` over its height (from the ground up; all below it in the first), `sides` round it. Lowest first. */
export function stonesOf(m: MeshData, top: number, courses: number, sides: number): Stone[] {
  const p = m.position, tris = p.length / 9;
  const bins = new Map<number, number[]>();
  for (let t = 0; t < tris; t++) {
    const mid = (k: number): number => (p[t * 9 + k]! + p[t * 9 + 3 + k]! + p[t * 9 + 6 + k]!) / 3;
    const x = mid(0), y = mid(1), z = mid(2);
    const c = Math.max(0, Math.min(courses - 1, Math.floor((y / top) * courses)));
    const side = Math.floor(((Math.atan2(x, z) / (Math.PI * 2) + 1 + (c % 2) * (0.5 / sides)) % 1) * sides);
    const at = c * sides + side;
    let list = bins.get(at);
    if (!list) bins.set(at, (list = []));
    list.push(t);
  }
  return [...bins].sort((a, b) => a[0] - b[0]).map(([, list]) => {
    const out = {} as Record<string, Float32Array | Uint8Array | Uint16Array>;
    for (const [name, n] of FIELDS) {
      const from = m[name], to = new (from.constructor as new (n: number) => Float32Array)(list.length * 3 * n);
      list.forEach((t, i) => to.set(from.subarray(t * 3 * n, (t + 1) * 3 * n), i * 3 * n));
      out[name] = to;
    }
    const q = out.position as Float32Array, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    q.forEach((v, i) => {
      lo[i % 3] = Math.min(lo[i % 3]!, v);
      hi[i % 3] = Math.max(hi[i % 3]!, v);
    });
    const c = lo.map((v, k) => (v + hi[k]!) / 2);
    q.forEach((v, i) => (q[i] = v - c[i % 3]!));
    return { mesh: out as unknown as MeshData, x: c[0]!, y: c[1]!, z: c[2]! };
  });
}
