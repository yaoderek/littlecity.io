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

/**
 * The entries of a pool a view sees, as runs. `slots`: the slot table's numbers, as the shaders read them; `margin`:
 * columns every ball is let out by. A slot that is hidden (a matrix of zeros) draws nothing and is left out.
 */
export function cullPool(pool: VertexPool, sides: Sides, slots: Float32Array, margin: number, out: Seen): void {
  const { solid, beams, cut } = out;
  solid.clear();
  beams.clear();
  cut.clear();
  for (const e of pool.inOrder()) {
    if (e.count === 0) continue;
    let x = e.x, y = e.y, z = e.z, r = e.r;
    let edge = false;
    if (e.slot > 0) {
      const o = e.slot * SLOT_FLOATS;
      const a = slots[o]!, b = slots[o + 1]!, c = slots[o + 2]!, d = slots[o + 4]!, f = slots[o + 5]!, g = slots[o + 6]!, h = slots[o + 8]!, i = slots[o + 9]!, j = slots[o + 10]!;
      // (The longest a step along one of its own axes can come out, by the columns' lengths together: never too short.)
      const s = a * a + d * d + h * h + b * b + f * f + i * i + c * c + g * g + j * j;
      if (s === 0) continue;
      const most = Math.max(a * a + d * d + h * h, b * b + f * f + i * i, c * c + g * g + j * j);
      const px = a * x + b * y + c * z + slots[o + 3]!, py = d * x + f * y + g * z + slots[o + 7]!, pz = h * x + i * y + j * z + slots[o + 11]!;
      x = px;
      y = py;
      z = pz;
      // (Turned and sized evenly, as nearly everything is, the ball grows by its size; else by the whole matrix's.)
      r *= s - 3 * most > -1e-3 * s ? Math.sqrt(most) : Math.sqrt(s);
      edge = slots[o + 15]! < -1.5;
    }
    if (inside(sides, x, y, z) < -r - margin) continue;
    if (e.solid) solid.add(e.offset, e.count);
    if (e.beams) beams.add(e.offset, e.count);
    if (edge) cut.add(e.offset, e.count);
  }
}

/** Whether a ball lies wholly inside the sides: everything in it is drawn, nothing in it need be looked at. */
export function wholly(sides: Sides, x: number, y: number, z: number, r: number): boolean {
  return inside(sides, x, y, z) >= r;
}
