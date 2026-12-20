// (Tiles 3) Ramer–Douglas–Peucker for the contours of a vector tile (docs/performance/05-quadtree-tiles.md §4.9):
// each closed outline is simplified to a tolerance, its corners on the tile's border kept where they are (a
// neighbouring tile's outline meets them there: no cracks), and the outlines of one level are checked for crossings
// afterwards. An outline that crosses another or itself is simplified again at half the tolerance, down to its exact
// corners (which never cross), as the Mapbox vector tile specification asks of simplified rings.
//
// Pure.

/** A simplified outline and the most any corner it dropped lies from it (columns). */
export interface Simplified {
  pts: number[];
  dev: number;
}

/** Distance from (px, pz) to the segment (ax, az)–(bx, bz). */
export function segDistance(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az;
  const L = dx * dx + dz * dz;
  let t = L > 0 ? ((px - ax) * dx + (pz - az) * dz) / L : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = ax + t * dx - px, ez = az + t * dz - pz;
  return Math.sqrt(ex * ex + ez * ez);
}

/**
 * Simplifies the closed outline `ring` (x z pairs) to `tol` columns. `fixed(x, z)`: a corner kept whatever the
 * tolerance (on the tile's border). Returns the corners kept, in order, and the largest distance of a dropped one
 * from the outline kept. An outline that comes down to fewer than three corners comes back empty (it lay within
 * `tol` of a line; `dev` says how far).
 */
export function simplifyRing(ring: readonly number[], tol: number, fixed: (x: number, z: number) => boolean): Simplified {
  const n = ring.length >> 1;
  if (n < 3 || tol <= 0) return { pts: ring.slice(), dev: 0 };
  const keep = new Uint8Array(n);
  const anchors: number[] = [];
  for (let i = 0; i < n; i++) if (fixed(ring[2 * i]!, ring[2 * i + 1]!)) anchors.push(i);
  // With fewer than two fixed corners, the first and the farthest from it hold the outline (as RDP on a closed ring).
  if (anchors.length < 2) {
    const a = anchors.length === 1 ? anchors[0]! : 0;
    let far = -1, fd = -1;
    for (let i = 0; i < n; i++) {
      const d = (ring[2 * i]! - ring[2 * a]!) ** 2 + (ring[2 * i + 1]! - ring[2 * a + 1]!) ** 2;
      if (d > fd) {
        fd = d;
        far = i;
      }
    }
    anchors.length = 0;
    anchors.push(Math.min(a, far), Math.max(a, far));
    if (anchors[0] === anchors[1]) return { pts: [], dev: 0 };
  }
  let dev = 0;
  const stack: number[] = [];
  for (let k = 0; k < anchors.length; k++) {
    const a = anchors[k]!, b = anchors[(k + 1) % anchors.length]!;
    keep[a] = 1;
    // The path a → b (going round past the end when b comes before a).
    const span = (b - a + n) % n || n;
    stack.push(0, span);
    while (stack.length > 0) {
      const j1 = stack.pop()!, j0 = stack.pop()!;
      if (j1 - j0 < 2) continue;
      const i0 = (a + j0) % n, i1 = (a + j1) % n;
      const ax = ring[2 * i0]!, az = ring[2 * i0 + 1]!, bx = ring[2 * i1]!, bz = ring[2 * i1 + 1]!;
      let worst = -1, wd = -1;
      for (let j = j0 + 1; j < j1; j++) {
        const i = (a + j) % n;
        const d = segDistance(ring[2 * i]!, ring[2 * i + 1]!, ax, az, bx, bz);
        if (d > wd) {
          wd = d;
          worst = j;
        }
      }
      if (wd > tol) {
        keep[(a + worst) % n] = 1;
        stack.push(j0, worst, worst, j1);
      } else if (wd > dev) dev = wd;
    }
  }
  const pts: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) pts.push(ring[2 * i]!, ring[2 * i + 1]!);
  // (Every corner lay within `tol` of the line between the two kept: the outline was thinner than 2·tol, and goes.)
  if (pts.length < 6) return { pts: [], dev };
  return { pts, dev };
}

const orient = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number): number => {
  const v = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  return v > 1e-9 ? 1 : v < -1e-9 ? -1 : 0;
};
/** Whether (px, pz) lies on the segment a–b strictly between its ends (collinear assumed). */
const between = (px: number, pz: number, ax: number, az: number, bx: number, bz: number): boolean =>
  Math.min(ax, bx) <= px && px <= Math.max(ax, bx) && Math.min(az, bz) <= pz && pz <= Math.max(az, bz) && !(px === ax && pz === az) && !(px === bx && pz === bz);

/**
 * Whether two segments cross or one touches the other inside it. Segments that only share an end do not count (two
 * outlines may meet at a corner where land touches land diagonally).
 */
export function segmentsMeet(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number): boolean {
  const o1 = orient(ax, az, bx, bz, cx, cz), o2 = orient(ax, az, bx, bz, dx, dz);
  const o3 = orient(cx, cz, dx, dz, ax, az), o4 = orient(cx, cz, dx, dz, bx, bz);
  if (o1 * o2 < 0 && o3 * o4 < 0) return true;
  if (o1 === 0 && between(cx, cz, ax, az, bx, bz)) return true;
  if (o2 === 0 && between(dx, dz, ax, az, bx, bz)) return true;
  if (o3 === 0 && between(ax, az, cx, cz, dx, dz)) return true;
  if (o4 === 0 && between(bx, bz, cx, cz, dx, dz)) return true;
  return false;
}

/**
 * The outlines (x z pairs, closed) that cross themselves or another: their indices. A grid of `cell` columns sorts the
 * segments, so it costs about the number of segments, not its square.
 */
export function crossings(rings: readonly (readonly number[])[], cell = 8): Set<number> {
  const bad = new Set<number>();
  // Segments: ring, index of its first corner.
  const segR: number[] = [], segI: number[] = [];
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  rings.forEach((r, ri) => {
    const n = r.length >> 1;
    for (let i = 0; i < n; i++) {
      segR.push(ri);
      segI.push(i);
      minX = Math.min(minX, r[2 * i]!);
      maxX = Math.max(maxX, r[2 * i]!);
      minZ = Math.min(minZ, r[2 * i + 1]!);
      maxZ = Math.max(maxZ, r[2 * i + 1]!);
    }
  });
  if (segR.length === 0) return bad;
  const gw = Math.floor((maxX - minX) / cell) + 1;
  const grid = new Map<number, number[]>();
  const end = (s: number): [number, number, number, number] => {
    const r = rings[segR[s]!]!, n = r.length >> 1, i = segI[s]!, j = (i + 1) % n;
    return [r[2 * i]!, r[2 * i + 1]!, r[2 * j]!, r[2 * j + 1]!];
  };
  for (let s = 0; s < segR.length; s++) {
    const [ax, az, bx, bz] = end(s);
    const gx0 = Math.floor((Math.min(ax, bx) - minX) / cell), gx1 = Math.floor((Math.max(ax, bx) - minX) / cell);
    const gz0 = Math.floor((Math.min(az, bz) - minZ) / cell), gz1 = Math.floor((Math.max(az, bz) - minZ) / cell);
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const k = gz * gw + gx;
        let list = grid.get(k);
        if (!list) grid.set(k, (list = []));
        for (const t of list) {
          // Next to each other on one outline: they share a corner by construction.
          const rs = segR[s]!, rt = segR[t]!;
          if (rs === rt) {
            const n = rings[rs]!.length >> 1, d = Math.abs(segI[s]! - segI[t]!);
            if (d === 1 || d === n - 1) continue;
          }
          if (bad.has(rs) && bad.has(rt)) continue;
          const [cx, cz, dx, dz] = end(t);
          if (segmentsMeet(ax, az, bx, bz, cx, cz, dx, dz)) {
            bad.add(rs);
            bad.add(rt);
          }
        }
        list.push(s);
      }
    }
  }
  return bad;
}

/**
 * The outlines of one level simplified to `tol`, none crossing: each that would cross is simplified again at half the
 * tolerance, and at last kept exact. Returns them (an empty one: dropped) and the largest deviation of any.
 */
export function simplifyLevel(rings: readonly number[][], tol: number, fixed: (x: number, z: number) => boolean): { rings: number[][]; dev: number; retried: number } {
  const t = rings.map(() => tol);
  const out = rings.map((r) => simplifyRing(r, tol, fixed));
  let retried = 0;
  for (let pass = 0; pass < 8; pass++) {
    const bad = crossings(out.map((s) => s.pts));
    if (bad.size === 0) break;
    for (const i of bad) {
      t[i] = t[i]! < 0.5 ? 0 : t[i]! / 2;
      out[i] = simplifyRing(rings[i]!, t[i]!, fixed);
      retried++;
    }
    if (pass === 6) for (const i of bad) out[i] = { pts: rings[i]!.slice(), dev: 0 };
  }
  let dev = 0;
  for (const s of out) dev = Math.max(dev, s.dev);
  return { rings: out.map((s) => s.pts), dev, retried };
}

/** A point (x, z). */
export type Pt = [number, number];

/**
 * (Platform 31) Ramer-Douglas-Peucker on an open run of points (a ship's route drawn on the screen, life/lights/ships/start.ts).
 * The ends kept, a point kept when the run strays more than eps.
 */
export function rdp(pts: readonly Pt[], eps: number): Pt[] {
  if (pts.length <= 2) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, az] = pts[a]!, [bx, bz] = pts[b]!;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    let far = -1, fd = eps;
    for (let i = a + 1; i < b; i++) {
      const [px, pz] = pts[i]!;
      const d = len > 0 ? Math.abs(dx * (az - pz) - dz * (ax - px)) / len : Math.hypot(px - ax, pz - az);
      if (d > fd) [far, fd] = [i, d];
    }
    if (far >= 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
