// A course of open water (Sea 43): a start buoy and six to round. The races are sailed in the Stacks now (Sea 44, ./courses.ts); this one is
// what the boats are timed against each other on (./balance.test.ts). Pure. Owner: Sea.
// The shape is always the one below, turned and shrunk to fit: a long reach, a hairpin, a zigzag, so neither the quickest boat
// nor the handiest has it all her own way.

export interface P2 {
  x: number;
  z: number;
}

/** The start, then the buoys in turn; from the last one back to the start. (In shares of its size.) */
const SHAPE: readonly (readonly [number, number])[] = [[0, 1], [0.8, 0.62], [0.3, 0.05], [1, -0.6], [0.05, -1], [-0.9, -0.6], [-0.55, 0.3]];
export const COURSE = {
  /** Its sizes tried, the biggest first (columns). */
  sizes: [19, 15, 12],
  /** Its middle at most this far from the yard, looked for in steps this long. */
  far: 64, step: 5,
  /** Water kept clear round a buoy and along the way between two. */
  buoy: 3.2, way: 2.2,
} as const;

/** How far round it is. */
export const roundOf = (c: readonly P2[]): number => c.reduce((n, p, i) => n + Math.hypot(c[(i + 1) % c.length]!.x - p.x, c[(i + 1) % c.length]!.z - p.z), 0);

/** Water all round within `r`, by what is `solid` (and, where asked, seen). */
export const openBy = (solid: (x: number, z: number) => boolean, seen?: (x: number, z: number) => boolean) => (x: number, z: number, r: number): boolean => {
  if (solid(x, z) || (seen && !seen(x, z))) return false;
  for (let i = 0; i < 8; i++) if (solid(x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r)) return false;
  return true;
};

/** The course nearest `from`, or null: no water for one. `open`: nothing but water within `r` of a point. */
export function layCourse(from: P2, open: (x: number, z: number, r: number) => boolean): P2[] | null {
  const fits = (c: readonly P2[]): boolean => {
    for (const p of c) if (!open(p.x, p.z, COURSE.buoy)) return false;
    for (let i = 0; i < c.length; i++) {
      const p = c[i]!, q = c[(i + 1) % c.length]!, n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 2.5);
      for (let k = 1; k < n; k++) if (!open(p.x + ((q.x - p.x) * k) / n, p.z + ((q.z - p.z) * k) / n, COURSE.way)) return false;
    }
    return true;
  };
  for (const size of COURSE.sizes) {
    let best: P2[] | null = null, near = Infinity;
    for (let d = size; d <= COURSE.far && !best; d += COURSE.step)
      for (let a = 0; a < 16; a++) {
        const cx = from.x + Math.cos((a / 8) * Math.PI) * d, cz = from.z + Math.sin((a / 8) * Math.PI) * d;
        if (!open(cx, cz, COURSE.buoy)) continue;
        for (let t = 0; t < 8; t++) {
          const c = Math.cos((t / 4) * Math.PI), s = Math.sin((t / 4) * Math.PI);
          const course = SHAPE.map(([x, z]) => ({ x: Math.round((cx + (x * c - z * s) * size) * 10) / 10, z: Math.round((cz + (x * s + z * c) * size) * 10) / 10 }));
          // (Its start as near the yard as may be.)
          const off = Math.hypot(course[0]!.x - from.x, course[0]!.z - from.z);
          if (off < near && fits(course)) [best, near] = [course, off];
        }
      }
    if (best) return best;
  }
  return null;
}
