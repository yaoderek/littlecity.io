// What of a pool an eye sees (Platform 33). A pool is one draw of everything it holds: the movers' was 1.2 million
// vertices worked out every frame for the 110 thousand in view from the helm. Every entry has a ball round it as it was
// made (./pool.ts), and its slot says where that ball stands now; here the entries whose ball the view's four sides let
// in are gathered into runs of vertices side by side, which ./poolmesh.ts draws with one call. Pure: no Three.js.

import type { VertexPool } from './pool';

/** Columns an entry's ball is let out by: lifted structures bounce and trees sway a little outside their rest bounds. */
export const CULL_MARGIN = 2;
/** Two runs with no more vertices than this between them are drawn as one: a run costs about as much as they do. */
export const CULL_GAP = 768;
/** Numbers a slot has in the table (./slots.ts: three rows of a matrix, then its params). */
const SLOT_FLOATS = 16;

/** The view's four sides as planes, inside positive: a x + b y + c z + d, (a, b, c) of length one. */
export type Sides = Float64Array;

/** The sides of a view, from its projection times view matrix (sixteen numbers, column by column), into `out`. */
export function sidesOf(m: ArrayLike<number>, out: Sides = new Float64Array(16)): Sides {
  for (let i = 0; i < 4; i++) {
    const row = i >> 1, s = i & 1 ? -1 : 1;
    const a = m[3]! + s * m[row]!, b = m[7]! + s * m[row + 4]!, c = m[11]! + s * m[row + 8]!, d = m[15]! + s * m[row + 12]!;
    const l = Math.hypot(a, b, c) || 1;
    out[i * 4] = a / l;
    out[i * 4 + 1] = b / l;
    out[i * 4 + 2] = c / l;
    out[i * 4 + 3] = d / l;
  }
  return out;
}

/** The least distance of a point inside the sides (negative outside one). */
const inside = (s: Sides, x: number, y: number, z: number): number =>
  Math.min(s[0]! * x + s[1]! * y + s[2]! * z + s[3]!, s[4]! * x + s[5]! * y + s[6]! * z + s[7]!, s[8]! * x + s[9]! * y + s[10]! * z + s[11]!, s[12]! * x + s[13]! * y + s[14]! * z + s[15]!);

/** Runs of vertices to draw: `n` of them, `total` vertices in all. */
export class Runs {
  starts = new Int32Array(16);
  counts = new Int32Array(16);
  n = 0;
  total = 0;

  clear(): void {
    this.n = 0;
    this.total = 0;
  }

  /** The entry's vertices, joined to the run before when they lie close behind it. Entries come in their order in the pool. */
  add(start: number, count: number): void {
    const n = this.n;
    if (n > 0) {
      const end = this.starts[n - 1]! + this.counts[n - 1]!;
      if (start - end <= CULL_GAP) {
        this.total += start + count - end;
        this.counts[n - 1] = start + count - this.starts[n - 1]!;
        return;
      }
    }
    if (n === this.starts.length) {
      const grow = (a: Int32Array<ArrayBuffer>): Int32Array<ArrayBuffer> => {
        const b = new Int32Array(a.length * 2);
        b.set(a);
        return b;
      };
      this.starts = grow(this.starts);
      this.counts = grow(this.counts);
    }
    this.starts[n] = start;
    this.counts[n] = count;
    this.n = n + 1;
    this.total += count;
  }
}

/** What a pool's passes draw of it: what the page draws, the beams and mist of the overlay, and what is cut at the map's edge. */
export interface Seen {
  solid: Runs;
  beams: Runs;
  cut: Runs;
}
export const seenRuns = (): Seen => ({ solid: new Runs(), beams: new Runs(), cut: new Runs() });

/** A ball in the world. */
export interface Ball {
  x: number;
  y: number;
  z: number;
  r: number;
}

/**
 * Where an entry's ball stands in the world now, by its slot, into `out` (x, y, z, r: a typed array, so that nothing is
 * made for the thousands asked about each frame). False if the slot is hidden (a matrix of zeros).
 */
export function ballAt(e: Ball & { slot: number }, slots: Float32Array, out: Float64Array): boolean {
  if (e.slot === 0) {
    out[0] = e.x;
    out[1] = e.y;
    out[2] = e.z;
    out[3] = e.r;
    return true;
  }
  const o = e.slot * SLOT_FLOATS, { x, y, z } = e;
  const a = slots[o]!, b = slots[o + 1]!, c = slots[o + 2]!, d = slots[o + 4]!, f = slots[o + 5]!, g = slots[o + 6]!, h = slots[o + 8]!, i = slots[o + 9]!, j = slots[o + 10]!;
  const p = a * a + d * d + h * h, q = b * b + f * f + i * i, r = c * c + g * g + j * j, s = p + q + r;
  if (s === 0) return false;
  out[0] = a * x + b * y + c * z + slots[o + 3]!;
  out[1] = d * x + f * y + g * z + slots[o + 7]!;
  out[2] = h * x + i * y + j * z + slots[o + 11]!;
  // (Turned and sized evenly, as nearly everything is, the ball grows by its size; else by no more than the whole matrix's.)
  const most = Math.max(p, q, r);
  out[3] = e.r * (3 * most - s < 1e-3 * s ? Math.sqrt(most) * 1.001 : Math.sqrt(s));
  return true;
}

/**
 * The entries of a pool a view sees, as runs. `slots`: the slot table's numbers, as the shaders read them; `margin`:
 * columns every ball is let out by. A slot that is hidden (a matrix of zeros) draws nothing and is left out. `moves` (SlotTable's):
 * (Fighting 57) where a thing lies is kept until its slot moves. Nearly all of a town's thousands stand still, and were laid out again at every look.
 */
export function cullPool(pool: VertexPool, sides: Sides, slots: Float32Array, margin: number, out: Seen, moves?: Uint32Array): void {
  const { solid, beams, cut } = out;
  solid.clear();
  beams.clear();
  cut.clear();
  // (Thousands of entries at every frame: flat numbers, `ballAt` written out, and no side asked once one has shut it out.)
  const { n, ball, what, lies, as } = pool.laid();
  const a0 = sides[0]!, b0 = sides[1]!, c0 = sides[2]!, d0 = sides[3]! + margin, a1 = sides[4]!, b1 = sides[5]!, c1 = sides[6]!, d1 = sides[7]! + margin;
  const a2 = sides[8]!, b2 = sides[9]!, c2 = sides[10]!, d2 = sides[11]! + margin, a3 = sides[12]!, b3 = sides[13]!, c3 = sides[14]!, d3 = sides[15]! + margin;
  for (let k = 0; k < 4 * n; k += 4) {
    let x = ball[k]!, y = ball[k + 1]!, z = ball[k + 2]!, r = ball[k + 3]!;
    const slot = what[k + 2]!, o = slot * SLOT_FLOATS, now = moves && slot !== 0 ? moves[slot]! : 0;
    if (now !== 0 && as[k >> 2] === now) {
      r = lies[k + 3]!;
      if (r < 0) continue;
      x = lies[k]!;
      y = lies[k + 1]!;
      z = lies[k + 2]!;
    } else if (slot !== 0) {
      const a = slots[o]!, b = slots[o + 1]!, c = slots[o + 2]!, d = slots[o + 4]!, f = slots[o + 5]!, g = slots[o + 6]!, h = slots[o + 8]!, i = slots[o + 9]!, j = slots[o + 10]!;
      const p = a * a + d * d + h * h, q = b * b + f * f + i * i, t = c * c + g * g + j * j, s = p + q + t;
      as[k >> 2] = now;
      lies[k + 3] = -1;
      if (s === 0) continue;
      const bx = x, by = y, bz = z;
      x = a * bx + b * by + c * bz + slots[o + 3]!;
      y = d * bx + f * by + g * bz + slots[o + 7]!;
      z = h * bx + i * by + j * bz + slots[o + 11]!;
      const most = p > q ? (p > t ? p : t) : q > t ? q : t;
      r *= 3 * most - s < 1e-3 * s ? Math.sqrt(most) * 1.001 : Math.sqrt(s);
      lies[k] = x;
      lies[k + 1] = y;
      lies[k + 2] = z;
      lies[k + 3] = r;
    }
    if (a0 * x + b0 * y + c0 * z + d0 < -r || a1 * x + b1 * y + c1 * z + d1 < -r || a2 * x + b2 * y + c2 * z + d2 < -r || a3 * x + b3 * y + c3 * z + d3 < -r) continue;
    const start = what[k]!, count = what[k + 1]!, is = what[k + 3]!;
    if (is & 1) solid.add(start, count);
    if (is & 2) beams.add(start, count);
    if (slot > 0 && slots[o + 15]! < -1.5) cut.add(start, count);
  }
}

/** Whether a ball lies wholly inside the sides: everything in it is drawn, nothing in it need be looked at. */
export function wholly(sides: Sides, x: number, y: number, z: number, r: number): boolean {
  return inside(sides, x, y, z) >= r;
}
