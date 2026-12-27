// The way over the water to the mission chosen: where the pin at the edge of the helm's view points (./goal-arrow.show.ts).
// Owner: Sea. Pure but for the clock.
//
//   the way      laid once for a mission, from its place outward over the water until it comes to her, a slice of a
//                frame at a time (`lay`): every column then knows how far it is by water, so wherever she steers the way
//                on is read, never searched for again. It keeps off the shore where there is room.
//   the turning  the furthest point of the way she could sail straight to (`from`). It is kept while the way by it is
//                still as good, and only moves on along the way: it does not jump about as she steers.
//   in sight     nothing but water from her to the place's own shore: the place itself.

import { SIZE_X } from '@/core/grid';
import type { Solid } from '@/empire/voyage/sailing';

interface P2 {
  x: number;
  z: number;
}

/** Milliseconds a slice may take, columns between looks at the clock. */
const SLICE = { ms: 1, each: 128 } as const;
/** A straight and a slant step. Beside something solid a step costs many times as much (a gap no hull has room in is gone round), a column off it twice. */
const STRAIGHT = 5, SLANT = 7, BESIDE = 12, NEAR = 2;
const SHUT = 99;
/** More than any step costs: the open columns wait in this many heaps, by cost. */
const RINGS = SLANT * BESIDE + 1;
/** Columns past the nearest water to a place that are its shore too, how far from it water is looked for. */
const SHORE = 5, INLAND = 48;
/** Room to either side (columns) on a line to a turning, and the least of it; how much longer (columns) the way by the one kept may be. */
const ROOM = 2.2, HULL = 0.8, KEEP = 8;
/** Where no turning this far (columns) is in sight with room, she lies hard by a shore: the way's next few columns first, which lead off it. */
const LEAST = 6;
/** How far a place may move (columns) before the way to it is laid again. */
export const MOVED = 10;

const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];

export class GoalWay {
  private readonly n = SIZE_X;
  /** Each column's way to the place, plus one (0: not come to). New arrays take no memory where they are not written. */
  private readonly cost = new Int32Array(SIZE_X * SIZE_X);
  /** What a step into a column costs (times), SHUT: solid, 0: not looked at yet. */
  private readonly ground = new Uint8Array(SIZE_X * SIZE_X);
  private readonly rings: number[][] = Array.from({ length: RINGS }, () => []);
  private now = 0;
  private waiting = 0;
  /** The water round the place not begun from yet, the nearest first. */
  private readonly shores: { c: number; d: number }[] = [];
  /** How far from the place its own shore reaches (columns). */
  private shore = 0;
  private turning: number | null = null;
  private straight = false;

  /** `reach`: how near the place she must come (columns), as near as the water lets her. Left out: to its shore. */
  constructor(readonly goal: P2, readonly solid: Solid, readonly reach = Infinity) {
    const gx = Math.floor(goal.x), gz = Math.floor(goal.z), n = this.n;
    for (let z = Math.max(0, gz - INLAND); z <= Math.min(n - 1, gz + INLAND); z++)
      for (let x = Math.max(0, gx - INLAND); x <= Math.min(n - 1, gx + INLAND); x++) {
        const d = Math.hypot(x - gx, z - gz);
        if (d <= INLAND && !solid(x + 0.5, z + 0.5)) this.shores.push({ c: x + z * n, d });
      }
    this.shores.sort((a, b) => a.d - b.d);
  }

  /** What a step into a column costs, times; SHUT: no way. */
  private times(c: number): number {
    const had = this.ground[c]!;
    if (had) return had;
    const x = (c % this.n) + 0.5, z = Math.floor(c / this.n) + 0.5;
    let t = 1;
    if (this.solid(x, z)) t = SHUT;
    else for (let r = 1; r <= 2 && t === 1; r++) for (let k = 0; k < 8 && t === 1; k++) if (this.solid(x + DX[k]! * r, z + DZ[k]! * r)) t = r === 1 ? BESIDE : NEAR;
    return (this.ground[c] = t);
  }

  private put(c: number, cost: number): void {
    this.cost[c] = cost + 1;
    this.rings[cost % RINGS]!.push(c);
    this.waiting++;
  }

  /** The place's shore: all its nearest water. If that was a pond of its own, the next. */
  private begin(): boolean {
    let k = 0;
    while (k < this.shores.length && this.cost[this.shores[k]!.c]) k++;
    if (k >= this.shores.length) return false;
    const near = this.shores[k]!.d;
    this.shore = Math.min(near + SHORE, Math.max(near + 0.5, this.reach));
    const all: number[] = [];
    for (; k < this.shores.length && this.shores[k]!.d <= this.shore; k++) if (!this.cost[this.shores[k]!.c]) all.push(this.shores[k]!.c);
    // (All one ring: a few columns nearer or further on the same shore are nothing.)
    for (const c of all) this.put(c, this.now);
    return true;
  }

  /** Lays the way on toward her for a slice of a frame. True: it has come to her, or there is none. */
  lay(her: P2, clock: () => number = () => performance.now()): boolean {
    const n = this.n, till = clock() + SLICE.ms;
    for (let left = SLICE.each; ; ) {
      if (this.beside(her) >= 0) return true;
      if (!this.waiting && !this.begin()) return true;
      const ring = this.rings[this.now % RINGS]!;
      while (ring.length && left > 0) {
        const c = ring.pop()!;
        this.waiting--;
        if (this.cost[c] !== this.now + 1) continue; // (come to more cheaply since)
        left--;
        const x = c % n, z = (c - x) / n;
        for (let k = 0; k < 8; k++) {
          const xx = x + DX[k]!, zz = z + DZ[k]!;
          if (xx < 0 || zz < 0 || xx >= n || zz >= n) continue;
          const m = xx + zz * n, t = this.times(m);
          if (t === SHUT) continue;
          const to = this.now + (k < 4 ? STRAIGHT : SLANT) * t, had = this.cost[m]!;
          if (!had || to + 1 < had) this.put(m, to);
        }
      }
      if (!ring.length) this.now++;
      if (left <= 0) {
        if (clock() >= till) return false;
        left = SLICE.each;
      }
    }
  }

  /** The best column of the way she is at or beside; −1: it has not come to her. */
  private beside(her: P2): number {
    const n = this.n, hx = Math.floor(her.x), hz = Math.floor(her.z);
    let best = -1;
    for (let z = Math.max(0, hz - 2); z <= Math.min(n - 1, hz + 2); z++)
      for (let x = Math.max(0, hx - 2); x <= Math.min(n - 1, hx + 2); x++) {
        const c = x + z * n, w = this.cost[c]!;
        if (w && w <= this.now && (best < 0 || w < this.cost[best]!)) best = c;
      }
    return best;
  }

  /** Whether a line over the water is open from `a` to `b`, but the last `short` columns; `room` to either side. */
  private open(a: P2, b: P2, short: number, room: number): boolean {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d <= short) return true;
    const ux = dx / d, uz = dz / d;
    for (let s = 1; s < d - short; s += 0.7) {
      // (She may lie close to a pier or a shore herself: the room opens out from her.)
      const x = a.x + ux * s, z = a.z + uz * s, r = Math.min(room, s * 0.25);
      if (this.solid(x, z) || (r > 0 && (this.solid(x - uz * r, z + ux * r) || this.solid(x + uz * r, z - ux * r)))) return false;
    }
    return true;
  }

  private middle(c: number): P2 {
    return { x: (c % this.n) + 0.5, z: Math.floor(c / this.n) + 0.5 };
  }

  /** The next column of the way after `c`, or −1 at its end. */
  private next(c: number): number {
    const n = this.n, x = c % n, z = (c - x) / n;
    let best = -1, least = this.cost[c]!;
    for (let k = 0; k < 8; k++) {
      const xx = x + DX[k]!, zz = z + DZ[k]!;
      if (xx < 0 || zz < 0 || xx >= n || zz >= n) continue;
      const w = this.cost[xx + zz * n]!;
      if (w && w < least) [best, least] = [xx + zz * n, w];
    }
    return best;
  }

  /** Where to sail now from where she is: the next turning, or null: the place itself is in sight (or there is no way). */
  from(her: P2, goal: P2 = this.goal): P2 | null {
    this.straight = this.open(her, goal, this.shore + 1, this.straight ? 0 : ROOM);
    if (this.straight) return ((this.turning = null), null);
    const at = this.beside(her);
    if (at < 0) return ((this.turning = null), null);
    let c = at;
    if (this.turning !== null) {
      const t = this.middle(this.turning);
      const by = Math.hypot(t.x - her.x, t.z - her.z) * STRAIGHT + this.cost[this.turning]!;
      if (by <= this.cost[at]! + KEEP * STRAIGHT && this.open(her, t, 0, 0)) c = this.turning;
    }
    c = this.along(her, c, ROOM);
    const m = this.middle(c);
    if (Math.hypot(m.x - her.x, m.z - her.z) < LEAST) c = this.along(her, c, HULL, LEAST);
    this.turning = c;
    return this.middle(c);
  }

  /** On along the way from `c` while it is in sight of her, by longer steps the further off, to `most` columns off. */
  private along(her: P2, c: number, room: number, most = Infinity): number {
    for (;;) {
      const p = this.middle(c), step = Math.max(2, Math.round(Math.hypot(p.x - her.x, p.z - her.z) * 0.05));
      let on = c;
      for (let k = 0; k < step; k++) {
        const m = this.next(on);
        if (m < 0) break;
        on = m;
      }
      if (on === c || Math.hypot(p.x - her.x, p.z - her.z) >= most || !this.open(her, this.middle(on), 0, room)) return c;
      c = on;
    }
  }
}
