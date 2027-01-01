// The ways through the walled city's water (Fighting 55): for his ships to come at her down its canals and through any hole in its walls,
// hers or his; and for the battle to know whether there is a way in for her yet. Pure.
//
// The water is looked over a strip at a time, again whenever something of the city has come down, and the way from every place to her
// is worked out once a second, all of it at once: a dozen ships ask it for nothing. (../foes/way-round.ts finds one ship's way to one
// place, and where there is none it looks through the whole sea for it.)

import { ACROSS, ORIGIN } from '../../wonders/great-lighthouse.plan';
import { sideAt } from './city';

type Sea = (x: number, z: number) => boolean;
export interface Spot {
  x: number;
  z: number;
}
/** Columns of sea round the slot that are looked at too; columns to a square. */
const MARGIN = 28, CELL = 2;
const X0 = ORIGIN.x - MARGIN, Z0 = ORIGIN.z - MARGIN, N = ACROSS + MARGIN * 2, G = N / CELL;
/** Rows looked over in a tick; seconds between two looks at a changed sea, and between two of the ways to her. */
const LOOK = { rows: 24, every: 0.8, ways: 1 } as const;
const FAR = 65535;
/** Water either side of its middle a hull wants (columns): a small one's, a great one's. */
export const NEEDS = { small: 1.7, great: 3 } as const;
/** Less water than this either side, between two squares, is a slit no ship goes through. */
const SLIT = 1.4;
export type Size = keyof typeof NEEDS;

/** Shut: no way from there to her. */
export type Lane = Spot | 'shut' | null;

export class Lanes {
  private wet = new Uint8Array(N * N);
  private readonly next = new Uint8Array(N * N);
  /** How far each column lies from what is not water. */
  private readonly room = new Float32Array(N * N);
  private readonly ways: Record<Size, Uint16Array> = { small: new Uint16Array(G * G).fill(FAR), great: new Uint16Array(G * G).fill(FAR) };
  private of: Sea | null = null;
  private row = -1;
  private lookAt = -Infinity;
  private wayAt = -Infinity;
  private her: Spot | null = null;
  known = false;
  /** The square the ways were last laid from; -1: none. */
  private from = -1;

  /** One tick, `t` seconds of play, she at `her`. `all`: the whole of it now. */
  step(sea: Sea | null, her: Spot, t: number, all = false): void {
    if (!sea) return;
    if (this.row < 0 && sea !== this.of && (all || t - this.lookAt >= LOOK.every || t < this.lookAt)) [this.of, this.row, this.lookAt] = [sea, 0, t];
    if (this.row >= 0) {
      const end = all || !this.known ? N : Math.min(N, this.row + LOOK.rows), at = this.of!;
      for (; this.row < end; this.row++) for (let x = 0; x < N; x++) this.next[x + this.row * N] = at(X0 + x, Z0 + this.row) ? 1 : 0;
      if (this.row >= N) {
        this.row = -1;
        this.wet.set(this.next);
        this.measure();
        this.known = true;
        this.wayAt = -Infinity;
        this.from = -1;
      }
    }
    if (!this.known || (t - this.wayAt < LOOK.ways && t >= this.wayAt)) return;
    [this.wayAt, this.her] = [t, { x: her.x, z: her.z }];
    // (Fighting 57) From the same square over the same water the ways are as they were.
    const from = this.cellAt(her);
    if (from === this.from && from >= 0) return;
    this.from = from;
    for (const s of ['small', 'great'] as const) this.flood(s, her);
  }

  private measure(): void {
    this.wide.fill(-1);
    this.between.fill(-1);
    const { wet, room } = this, D = Math.SQRT2;
    for (let i = 0; i < room.length; i++) room[i] = wet[i] ? 99 : 0;
    const near = (i: number, j: number, d: number): void => {
      const v = room[j]! + d;
      if (v < room[i]!) room[i] = v;
    };
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const i = x + z * N;
      if (!room[i]) continue;
      near(i, i - 1, 1); near(i, i - N, 1); near(i, i - N - 1, D); near(i, i - N + 1, D);
    }
    for (let z = N - 2; z > 0; z--) for (let x = N - 2; x > 0; x--) {
      const i = x + z * N;
      if (!room[i]) continue;
      near(i, i + 1, 1); near(i, i + N, 1); near(i, i + N + 1, D); near(i, i + N - 1, D);
    }
  }
  /** Water about a point of the chart (columns to what is not); beyond what is looked at, the open sea. */
  roomAt(x: number, z: number): number {
    const cx = Math.floor(x) - X0, cz = Math.floor(z) - Z0;
    return cx < 1 || cz < 1 || cx >= N - 1 || cz >= N - 1 ? 99 : this.room[cx + cz * N]!;
  }
  /** (Fighting 57) Each square's water and, toward each of its eight neighbours, the least between them: asked tens of thousands of times a flood, worked out once after `measure` (below 0: not yet). */
  private wide = new Float32Array(G * G).fill(-1);
  private between = new Float32Array(G * G * 9).fill(-1);
  private roomOf(c: number): number {
    const had = this.wide[c]!;
    if (had >= 0) return had;
    const x = (c % G) * CELL, z = Math.floor(c / G) * CELL, r = this.room;
    return (this.wide[c] = Math.max(r[x + z * N]!, r[x + 1 + z * N]!, r[x + (z + 1) * N]!, r[x + 1 + (z + 1) * N]!));
  }
  /** The least water on the way between the widest columns of a square and of its neighbour (i, j) off. */
  private leastTo(a: number, i: number, j: number): number {
    const key = a * 9 + (j + 1) * 3 + i + 1, had = this.between[key]!;
    if (had >= 0) return had;
    const [p, q] = [a, a + i + j * G].map((c) => {
      let best = 0;
      const at = [0, 1, N, N + 1].map((k) => (c % G) * CELL + Math.floor(c / G) * CELL * N + k);
      at.forEach((v, k) => (best = this.room[v]! > this.room[at[best]!]! ? k : best));
      return { x: at[best]! % N, z: Math.floor(at[best]! / N) };
    }) as [Spot, Spot];
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 3);
    let least = Infinity;
    for (let k = 0; k <= n; k++) least = Math.min(least, this.room[Math.round(p.x + ((q.x - p.x) * k) / (n || 1)) + Math.round(p.z + ((q.z - p.z) * k) / (n || 1)) * N]!);
    return (this.between[key] = least);
  }
  private cellAt(p: Spot): number {
    const x = Math.floor((p.x - X0) / CELL), z = Math.floor((p.z - Z0) / CELL);
    return x < 1 || z < 1 || x >= G - 1 || z >= G - 1 ? -1 : x + z * G;
  }
  /** Out from her over the water, the middle of a canal before its sides. */
  private flood(size: Size, her: Spot): void {
    const way = this.ways[size].fill(FAR), need: number = NEEDS[size], from = this.cellAt(her);
    if (from < 0) return;
    const rings: number[][] = Array.from({ length: 12 }, () => []);
    way[from] = 0;
    rings[0]!.push(from);
    for (let d = 0, idle = 0; idle < 12; d++) {
      const ring = rings[d % 12]!;
      idle = ring.length ? 0 : idle + 1;
      for (let k = 0; k < ring.length; k++) {
        const c = ring[k]!;
        if (way[c] !== d) continue;
        const cx = c % G, cz = Math.floor(c / G), here = this.roomOf(c);
        if (cx < 1 || cz < 1 || cx >= G - 1 || cz >= G - 1) continue;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          if (!i && !j) continue;
          const n = c + i + j * G, room = this.roomOf(n);
          // (Her own ship, and his at a pier, may lie closer than they would sail.)
          if (room < need && !(d < 6 && room >= 1 && here < need && room >= here)) continue;
          // (But only out from where she lies, never into a slit or over a wall she is close under: it is two columns thick, and would read as a way in.)
          if (Math.min(here, room) < need + 1.3 && this.leastTo(c, i, j) < (here < need ? 0.5 : SLIT)) continue;
          const v = d + (i && j ? 3 : 2) + (room < need + 1 ? 4 : room < need + 2 ? 1 : 0);
          if (v < way[n]!) {
            way[n] = v;
            rings[v % 12]!.push(n);
          }
        }
      }
      ring.length = 0;
    }
  }
  /** Open water in a straight line, wide enough all along. */
  clear(a: Spot, b: Spot, need: number): boolean {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d);
    for (let i = 1; i < n; i++) if (this.roomAt(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n) < need) return false;
    return true;
  }
  /** The square of the way to her at or next to a place; −1: none. */
  private begin(p: Spot, size: Size): number {
    const c = this.cellAt(p), way = this.ways[size];
    if (c < 0) return -1;
    let best = -1, bd = FAR;
    for (let r = 0; r <= 3 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const x = (c % G) + i, z = Math.floor(c / G) + j;
      if (x < 0 || z < 0 || x >= G || z >= G) continue;
      const n = x + z * G;
      // (Not over a wall she lies close to.)
      if (way[n]! < bd && (r === 0 || this.clear(p, this.mid(n), 0.5))) [best, bd] = [n, way[n]!];
    }
    return best;
  }
  private down(c: number, size: Size): number {
    const way = this.ways[size];
    const x = c % G, z = Math.floor(c / G);
    let best = c;
    if (x < 1 || z < 1 || x >= G - 1 || z >= G - 1) return c;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (way[c + i + j * G]! < way[best]!) best = c + i + j * G;
    return best;
  }
  private readonly mid = (c: number): Spot => ({ x: X0 + (c % G) * CELL + 1, z: Z0 + Math.floor(c / G) * CELL + 1 });

  /** Where a ship at `p` steers for to come at her: null: straight on, the water is open. */
  toHer(p: Spot, size: Size): Lane {
    if (!this.known || !this.her) return null;
    if (this.cellAt(p) < 0) return null;
    if (this.clear(p, this.her, size === 'small' ? 1 : 1.8)) return null;
    let c = this.begin(p, size);
    if (c < 0) return 'shut';
    let to = this.mid(c);
    for (let i = 0; i < 14; i++) {
      const n = this.down(c, size);
      if (n === c) break;
      c = n;
      const q = this.mid(c);
      if (i > 1 && !this.clear(p, q, NEEDS[size] * 0.75)) break;
      to = q;
    }
    return to;
  }
  /** Whether there is water from her to a place. */
  reaches(p: Spot): boolean {
    return this.known && this.begin(p, 'small') >= 0;
  }
  /** The place where the way from her to `p` first goes over from the side of a wall she is on (its hole); null: there is none, or she is there. */
  crossing(p: Spot): Spot | null {
    let c = this.known && this.her ? this.begin(p, 'small') : -1;
    if (c < 0) return null;
    const side = sideAt(this.her!.x, this.her!.z);
    let at: Spot | null = null;
    for (let i = 0; i < 900; i++) {
      const q = this.mid(c), n = this.down(c, 'small');
      if (n === c) break;
      if (sideAt(q.x, q.z) !== side) at = q;
      c = n;
    }
    return at;
  }
}
