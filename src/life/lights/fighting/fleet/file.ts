// In narrow water her fleet goes in single file in her wake (Fighting 57). Pure.
//
// A beta player in the walled city: "ships get stuck in the tight spaces". Abreast of her in a canal there is no station that fits, and
// each of hers looked for a way of her own to a place beside a moving foe, was never done finding it, and lay where she was. Where the
// ship they follow has gone they can go: so there is no way to find, and none gets there before her.
//
//   Trail        where she has been, a column apart, the oldest first
//   narrow       the water there is a canal: shut on both sides within `across` columns, looked at along eight lines
//   asideOf      a ship lying where she is coming: which way, across her course, the ship goes to let her by

import { hyp } from '@/core/hyp';
import { directionOf, overlapOf, type HullBox } from '@/empire/voyage/sailing';

export const FILE = {
  /** Water this wide or less, along two of its eight lines, is narrow; seconds it is still held narrow after. */
  across: 16,
  held: 4,
  /** Columns between two in the file, hull to hull. */
  gap: 1.5,
  /** A ship this near her trail is on it, and steers for a point so far ahead along it. */
  on: 4.5,
  /** And this near with open water between, too (she stood aside for her). */
  by: 12,
  ahead: 4,
  /** Columns of trail kept. */
  most: 600,
  /** Seconds ahead of her bow her way is kept open, and how fast (columns a second) a ship goes aside for it. */
  before: 1.8,
  aside: 2.4,
  /** Held this long by a corner she went round, a ship longer than she is goes by with her ends over it. */
  squeeze: 1.5,
  /** And this long by another of hers: two in a hole in a wall held each other there for good. They go by each other. */
  through: 3,
  /** And this long by a ship of theirs, bow to bow in a canal where neither's guns bear, or still by the corner: her middle keeps to water, no more. */
  past: 7,
} as const;

interface Spot {
  x: number;
  z: number;
}

export class Trail {
  /** The oldest first. */
  private pts: Spot[] = [];

  add(p: Spot): void {
    const last = this.pts[this.pts.length - 1];
    const d = last ? hyp(last.x - p.x, last.z - p.z) : Infinity;
    if (d < 1) return;
    // (Set down elsewhere: it begins again there.)
    if (d > 12) this.pts = [];
    this.pts.push({ x: p.x, z: p.z });
    if (this.pts.length > FILE.most + 100) this.pts.splice(0, 100);
  }
  clear(): void {
    this.pts = [];
  }
  get length(): number {
    return this.pts.length;
  }
  at(i: number): Spot {
    return this.pts[Math.max(0, Math.min(this.pts.length - 1, i))]!;
  }
  /** Where along it a ship at `p` is: the last time she came by within `r` columns (she may have turned and come back past it), its nearest place then; -1: never. */
  by(p: Spot, r: number = FILE.on): number {
    let best = -1, bd = r;
    for (let i = this.pts.length - 1; i >= 0; i--) {
      const q = this.pts[i]!, d = hyp(q.x - p.x, q.z - p.z);
      if (d <= bd) [best, bd] = [i, d];
      else if (best >= 0 && d > r) break;
    }
    return best;
  }
  /** `by`, with open water between, and for a ship a little off it, the last place of it she can steer straight for over `water`. */
  from(p: Spot, water: (x: number, z: number) => boolean): number {
    const on = this.by(p);
    if (on >= 0 && openTo(water, p, this.pts[on]!)) return on;
    for (let i = this.pts.length - 1; i >= 0; i--) {
      const q = this.pts[i]!;
      if (hyp(q.x - p.x, q.z - p.z) <= FILE.by && openTo(water, p, q)) return i;
    }
    return on;
  }
  /** Where a ship at `p`, whose place on it is `i`, steers for: `FILE.ahead` on, or as far on as there is open water straight to it (round the end of a wall, its near side first). */
  aim(p: Spot, i: number, water: (x: number, z: number) => boolean): Spot {
    for (let a: number = FILE.ahead; a > 0; a--) if (openTo(water, p, this.at(i + a))) return this.at(i + a);
    return this.at(i);
  }
  /** Its place nearest `p`, however far. */
  nearest(p: Spot): Spot | null {
    let best: Spot | null = null, bd = Infinity;
    for (const q of this.pts) {
      const d = hyp(q.x - p.x, q.z - p.z);
      if (d < bd) [best, bd] = [q, d];
    }
    return best;
  }
}

function openTo(water: (x: number, z: number) => boolean, p: Spot, q: Spot): boolean {
  const d = hyp(q.x - p.x, q.z - p.z), n = Math.ceil(d * 2);
  for (let k = 1; k <= n; k++) if (!water(p.x + ((q.x - p.x) * k) / n, p.z + ((q.z - p.z) * k) / n)) return false;
  return true;
}

const LINES = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);
export function narrow(water: (x: number, z: number) => boolean, x: number, z: number): boolean {
  let shut = 0;
  for (const [ux, uz] of LINES) {
    let wide = 0;
    for (const s of [1, -1]) for (let d = 1; d <= FILE.across && wide <= FILE.across; d++, wide++) if (!water(x + ux * d * s, z + uz * d * s)) break;
    if (wide <= FILE.across && ++shut >= 2) return true;
  }
  return false;
}

/** Her hull, drawn out ahead of her as far as she goes in `FILE.before` seconds at `pace`, lies over `box`: the ways aside, the nearer side first; null: it is not in her way. */
export function asideOf(her: HullBox, pace: number, box: HullBox): readonly (readonly [number, number])[] | null {
  const on = Math.max(0, pace) * FILE.before, [fx, fz] = directionOf(her.heading);
  const way: HullBox = { ...her, x: her.x + (fx * on) / 2, z: her.z + (fz * on) / 2, long: her.long + on, beam: her.beam + 0.6 };
  if (overlapOf(way, box) <= 0) return null;
  // (Columns to starboard of her keel it lies.)
  const off = (box.x - her.x) * -fz + (box.z - her.z) * fx, side = off < 0 ? -1 : 1, sx = -fz * side, sz = fx * side;
  return [[sx, sz], [(sx + fx) * Math.SQRT1_2, (sz + fz) * Math.SQRT1_2], [-sx, -sz], [(fx - sx) * Math.SQRT1_2, (fz - sz) * Math.SQRT1_2], [fx, fz]];
}
