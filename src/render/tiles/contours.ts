// (Tiles 3) The land of a square of the chart as contours (docs/performance/05-quadtree-tiles.md §4.9): for each
// terrace level ℓ, the outline of the columns at least ℓ high, traced along the columns' own edges (marching squares
// on the lattice of column corners, so the outline is exact before it is simplified: ./rdp.ts). The square is clipped:
// a column outside it counts as low, so an outline that reaches the square's border runs along it, and its corners
// there are where a neighbouring square's outline meets it (they are kept fixed when simplifying: no cracks).
//
// Land is joined by its sides only (4-connected): two columns touching at a corner are two pieces, and the outline
// turns right at such a corner (towards the land) to keep them apart. Each outline belongs to one piece; outer
// outlines wind with positive area (x·z′ − x′·z summed), holes with negative.
//
// Pure, and the same in a worker as on the main thread.

import { columnIndex } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';

/** A ground code as the far land's (../stream.ts farTerrain): 1 sand, 2 rock, 3 grass. */
export const groundOf = (mat: number): number => (mat === MAT.sand ? 1 : mat === MAT.rock ? 2 : 3);

export interface LevelContours {
  level: number;
  /** Each outline's corners, x z pairs in chart columns; the last joins the first. */
  rings: number[][];
  /** Per outline: the piece of land it bounds (an index into `ground`). */
  piece: number[];
  /** Per outline: whether most of the land along it is rock (its cliff is drawn rock, else earth). */
  rock: boolean[];
  /**
   * Per piece: the ground most of its columns at exactly this level have (1 sand, 2 rock, 3 grass), or 0 when none is
   * (every column of it is higher: the level above draws the same outline, so this one draws nothing).
   */
  ground: number[];
}

/** Directions on the lattice, clockwise seen from above (x east, z south): E, S, W, N. */
const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];

/** Scratch reused between calls (one square at a time per thread). */
let scratch: { n: number; mask: Uint8Array; label: Int32Array; stack: Int32Array; out: Uint8Array; orig: Uint8Array } | null = null;
function scratchFor(W: number, D: number) {
  const n = (W + 1) * (D + 1);
  if (!scratch || scratch.n < n) scratch = { n, mask: new Uint8Array(n), label: new Int32Array(n), stack: new Int32Array(n), out: new Uint8Array(n), orig: new Uint8Array(n) };
  return scratch;
}

/**
 * The contours of the square [x0, x1) × [z0, z1) of the chart, one entry per level from 1 up to its highest land
 * (levels with no land are left out).
 */
export function traceSquare(terrain: Terrain, x0: number, z0: number, x1: number, z1: number): LevelContours[] {
  const W = x1 - x0, D = z1 - z0;
  if (W <= 0 || D <= 0) return [];
  const s = scratchFor(W, D);
  const { mask, label, stack, out, orig } = s;
  // Heights and grounds of the square, row by row (local), and the box each height's columns lie in.
  const h = new Uint8Array(W * D), g = new Uint8Array(W * D);
  const box = new Int32Array(256 * 4);
  for (let k = 0; k < 256; k++) box.set([W, D, -1, -1], k * 4);
  let top = 0;
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const i = columnIndex(x0 + x, z0 + z);
      const v = terrain.height[i]!;
      h[x + z * W] = v;
      g[x + z * W] = groundOf(terrain.material[i]!);
      if (v > top) top = v;
      const b = v * 4;
      if (x < box[b]!) box[b] = x;
      if (z < box[b + 1]!) box[b + 1] = z;
      if (x > box[b + 2]!) box[b + 2] = x;
      if (z > box[b + 3]!) box[b + 3] = z;
    }
  }
  // The box of the columns at least each height high (from the top down: each takes in the one above).
  for (let v = top - 1; v >= 1; v--) {
    const b = v * 4, a = b + 4;
    box[b] = Math.min(box[b]!, box[a]!);
    box[b + 1] = Math.min(box[b + 1]!, box[a + 1]!);
    box[b + 2] = Math.max(box[b + 2]!, box[a + 2]!);
    box[b + 3] = Math.max(box[b + 3]!, box[a + 3]!);
  }
  const res: LevelContours[] = [];
  const VW = W + 1;
  for (let level = 1; level <= top; level++) {
    // Only the box of this level's land is looked at (a mountain's upper levels are a small part of the square).
    const bx0 = box[level * 4]!, bz0 = box[level * 4 + 1]!, bx1 = box[level * 4 + 2]!, bz1 = box[level * 4 + 3]!;
    if (bx1 < bx0) continue;
    // The land at this level, and its pieces (4-connected).
    for (let z = bz0; z <= bz1; z++)
      for (let i = z * W + bx0, e = z * W + bx1; i <= e; i++) {
        mask[i] = h[i]! >= level ? 1 : 0;
        label[i] = -1;
      }
    const counts: number[] = [];
    let pieces = 0;
    for (let z0_ = bz0; z0_ <= bz1; z0_++) {
      for (let i0 = z0_ * W + bx0, e0 = z0_ * W + bx1; i0 <= e0; i0++) {
        if (!mask[i0] || label[i0]! >= 0) continue;
        const p = pieces++;
        counts.push(0, 0, 0, 0);
        let sp = 0;
        stack[sp++] = i0;
        label[i0] = p;
        while (sp > 0) {
          const i = stack[--sp]!;
          if (h[i] === level) counts[p * 4 + g[i]!]!++;
          const x = i % W, z = (i - x) / W;
          if (x > bx0 && mask[i - 1] && label[i - 1]! < 0) {
            label[i - 1] = p;
            stack[sp++] = i - 1;
          }
          if (x < bx1 && mask[i + 1] && label[i + 1]! < 0) {
            label[i + 1] = p;
            stack[sp++] = i + 1;
          }
          if (z > bz0 && mask[i - W] && label[i - W]! < 0) {
            label[i - W] = p;
            stack[sp++] = i - W;
          }
          if (z < bz1 && mask[i + W] && label[i + W]! < 0) {
            label[i + W] = p;
            stack[sp++] = i + W;
          }
        }
      }
    }
    const ground: number[] = [];
    for (let p = 0; p < pieces; p++) {
      const sand = counts[p * 4 + 1]!, rock = counts[p * 4 + 2]!, grass = counts[p * 4 + 3]!;
      ground.push(sand + rock + grass === 0 ? 0 : grass >= sand && grass >= rock ? 3 : rock >= sand ? 2 : 1);
    }
    // The outline's unit edges, as bits of the lattice corner each starts at (land on the right going round).
    for (let z = bz0; z <= bz1 + 1; z++) out.fill(0, z * VW + bx0, z * VW + bx1 + 2);
    const inn = (x: number, z: number): boolean => x >= bx0 && z >= bz0 && x <= bx1 && z <= bz1 && mask[x + z * W] === 1;
    for (let z = bz0; z <= bz1; z++) {
      for (let x = bx0; x <= bx1; x++) {
        if (!mask[x + z * W] || ground[label[x + z * W]!] === 0) continue;
        if (!inn(x, z - 1)) out[x + z * VW]! |= 1; // E along the top
        if (!inn(x + 1, z)) out[x + 1 + z * VW]! |= 2; // S down the right
        if (!inn(x, z + 1)) out[x + 1 + (z + 1) * VW]! |= 4; // W along the bottom
        if (!inn(x - 1, z)) out[x + (z + 1) * VW]! |= 8; // N up the left
      }
    }
    for (let z = bz0; z <= bz1 + 1; z++) orig.set(out.subarray(z * VW + bx0, z * VW + bx1 + 2), z * VW + bx0);
    const rings: number[][] = [], piece: number[] = [], rocky: boolean[] = [];
    // The land cell on the right of the unit edge leaving corner (vx, vz) in direction d.
    const cellOf = (vx: number, vz: number, d: number): number => (d === 0 ? vx + vz * W : d === 1 ? vx - 1 + vz * W : d === 2 ? vx - 1 + (vz - 1) * W : vx + (vz - 1) * W);
    for (let vz_ = bz0; vz_ <= bz1 + 1; vz_++) {
      for (let v0 = vz_ * VW + bx0, ve = vz_ * VW + bx1 + 1; v0 <= ve; v0++) {
        while (out[v0]) {
          const d0 = 31 - Math.clz32(out[v0]! & -out[v0]!);
          const vx0 = v0 % VW, vz0 = (v0 - vx0) / VW;
          const ring: number[] = [];
          let vx = vx0, vz = vz0, d = d0, prev = -1, rock = 0, n = 0;
          const p = label[cellOf(vx0, vz0, d0)]!;
          for (;;) {
            const v = vx + vz * VW;
            out[v]! &= ~(1 << d);
            if (d !== prev) ring.push(x0 + vx, z0 + vz);
            if (g[cellOf(vx, vz, d)] === 2) rock++;
            n++;
            prev = d;
            vx += DX[d]!;
            vz += DZ[d]!;
            // The next edge: right turn first (towards the land), then straight on, then left; as the corner had them.
            const o = orig[vx + vz * VW]!;
            const r = (d + 1) & 3, l = (d + 3) & 3;
            const nd = o & (1 << r) ? r : o & (1 << d) ? d : l;
            if (!(out[vx + vz * VW]! & (1 << nd))) break; // back where it began
            d = nd;
          }
          // The first corner is no corner when the outline comes back into it going the same way.
          if (prev === d0 && ring.length > 2) ring.splice(0, 2);
          rings.push(ring);
          piece.push(p);
          rocky.push(rock * 2 > n);
        }
      }
    }
    res.push({ level, rings, piece, rock: rocky, ground });
  }
  return res;
}

/** Twice the signed area of a ring (x z pairs): positive for an outer outline, negative for a hole. */
export function ringArea2(r: ArrayLike<number>): number {
  let a = 0;
  const n = r.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    a += r[i]! * r[j + 1]! - r[j]! * r[i + 1]!;
  }
  return a;
}
