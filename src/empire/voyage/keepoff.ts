// (Sea 18) A craft that sails by herself keeps off every other hull, pure. Owner: Voyage.
//
// Her ships on their routes or making for a mooring, and the trader's cog, each sail a way of their own (a `Lane`:
// where she lies `s` columns along it) by their own model (ships/ply.ts, towns/trader.ts), which says how far along
// she would be now. The Keeper says how far she may go and where she lies:
//
//   looking ahead  her own rectangle, widened by KEEP.room, is carried along her way past her bow; a hull it would
//                  lie in (hers at a helm or lying still, another ship, the trader, a foe, a prize) is in her way
//   round it       she eases off her way to the side (starboard first, then the nearer, at most KEEP.most columns),
//                  where the water ahead is clear of every hull and no more of her lies over land than now; back
//                  onto her way once it is clear. At each end (a berth) she comes back onto it and the water she
//                  leaves narrows to HULL_GAP: berths are kept, and ships berthed side by side are no hindrance
//   waiting        when no side is clear she goes on only as far as the water is free, lies there clear of the
//                  other, and goes on when it moves; nothing holds her for good but a hull that never moves
//   never through  no step is taken that lays her rectangle (widened by HULL_GAP) deeper in any hull than it lies
//                  now: a hull that moved into her (a foe) she only leaves
//
// Headings are the helm's degrees (0 toward −z); `s` is columns along her lane.

import { directionOf, HULL_GAP, overlapOf, turnFrom, type HullBox, type Solid } from './sailing';

/** Where she would lie `s` columns along her way (her middle), and the way she faces there (degrees). */
export interface LanePose {
  x: number;
  z: number;
  heading: number;
}
export type Lane = (s: number) => LanePose;

/**
 * A lane on a drawn way (a SeaRoute's `at`: where along it and its yaw, radians, bow +Z), from `from` columns along
 * it; `back`: she sails it stern first in the lane's sense (coming home), so she faces the other way.
 */
export function laneOf(way: { at(s: number): { x: number; z: number; yaw: number } }, from = 0, back = false): Lane {
  return (s) => {
    const p = way.at(from + s);
    return { x: p.x, z: p.z, heading: ((((p.yaw * 180) / Math.PI + (back ? 0 : 180)) % 360) + 360) % 360 };
  };
}

export const KEEP = {
  /** Water she leaves between her and another hull as she passes or waits (columns, each side). */
  room: 0.35,
  /** How far past her bow she looks along her way for a hull (columns). */
  look: 6,
  /** The furthest she goes off her way to pass one (columns), tried in steps of `step`. */
  most: 6,
  step: 0.5,
  /** Columns a second she moves across her way. */
  across: 1.2,
  /** Over this many columns at each end of her way she is brought back onto it (her berths). */
  ends: 3,
  /** Looked along her way in steps of this (columns). */
  sample: 0.4,
} as const;

export interface Kept {
  /** How far along her way she is now (columns). */
  s: number;
  x: number;
  z: number;
  heading: number;
  /** She made less way than her model asked: something is in her way. */
  held: boolean;
}

interface Pose {
  x: number;
  z: number;
  heading: number;
}

const OFFS: number[] = [];
for (let o = KEEP.step; o <= KEEP.most + 1e-9; o += KEEP.step) OFFS.push(o);

export class Keeper {
  /** Columns along her way, and how far off it to port (+) or starboard (−) of the way's own direction. */
  s: number;
  off = 0;
  x: number;
  z: number;
  heading: number;
  /** Seconds she has been held so far (0 once she makes her way again). */
  waited = 0;

  constructor(
    public long: number,
    public beam: number,
    lane: Lane,
    s: number,
    heading?: number,
  ) {
    const p = lane(s);
    this.s = s;
    this.x = p.x;
    this.z = p.z;
    this.heading = heading ?? p.heading;
  }

  /** A new way (a new leg): she is where she is, at `s` along it, on it. */
  onto(s: number): void {
    this.s = s;
    this.off = 0;
  }

  private box(p: Pose, pad: number): HullBox {
    return { x: p.x, z: p.z, heading: p.heading, long: this.long + 2 * pad, beam: this.beam + 2 * pad };
  }

  /**
   * One step: her model would have her `want` columns along her way (`length` long). `hulls`: every other craft
   * afloat (never her own). `solid`: land, if her way runs near it. `turn`: how quickly her bow comes round to her way
   * (1/s; Infinity: at once). Returns where she is now; `s` is what her model should take as made.
   */
  step(lane: Lane, length: number, want: number, dt: number, hulls: readonly HullBox[], solid: Solid | null = null, turn = Infinity): Kept {
    const reach = Math.hypot(this.long, this.beam) / 2 + KEEP.room + KEEP.look + Math.abs(want - this.s) + KEEP.most;
    const near = hulls.filter((o) => Math.hypot(o.x - this.x, o.z - this.z) <= reach + Math.hypot(o.long, o.beam) / 2);
    const now: Pose = { x: this.x, z: this.z, heading: this.heading };
    const deep = (pad: number) => near.map((o) => overlapOf(this.box(now, pad), o));
    const deepGap = deep(HULL_GAP);
    const ashore = (p: Pose): number => (solid ? this.landPoints(p).filter(([x, z]) => solid(x, z)).length : 0);
    const landNow = ashore(now);
    /** No deeper in any hull than now (widened by `pad`), and no more of her on land. */
    const fine = (p: Pose, pad: number, ref: readonly number[]): boolean => {
      for (let i = 0; i < near.length; i++) if (overlapOf(this.box(p, pad), near[i]!) > ref[i]! + 1e-9) return false;
      return !solid || ashore(p) <= landNow;
    };
    const taper = (s: number): number => Math.max(0, Math.min(1, Math.min(s, length - s) / KEEP.ends));
    // At her berths the water she leaves narrows to HULL_GAP: ships berthed side by side are not in each other's way.
    const roomAt = (s: number): number => HULL_GAP + (KEEP.room - HULL_GAP) * taper(s);
    const refs = new Map<number, number[]>();
    const refAt = (pad: number): number[] => {
      const key = Math.round(pad * 1000);
      let r = refs.get(key);
      if (!r) refs.set(key, (r = deep(pad)));
      return r;
    };
    const along = (s: number, off: number, heading?: number): Pose => {
      const p = lane(s);
      const a = lane(Math.max(0, s - 0.05)), b = lane(Math.min(length, s + 0.05));
      const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const k = off * taper(s);
      // Port of the way's own direction (s growing): the tangent turned a quarter to the left.
      const nx = (b.z - a.z) / tl, nz = -(b.x - a.x) / tl;
      return { x: p.x + nx * k, z: p.z + nz * k, heading: heading ?? p.heading };
    };
    const dir = Math.sign(want - this.s);
    const dist = Math.abs(want - this.s);
    const look = this.long / 2 + KEEP.look;
    /** Columns she may go along her way at an offset before the first hull it would take her into (Infinity: clear). */
    const freeAt = (off: number): number => {
      if (dir === 0) return Infinity;
      for (let d = KEEP.sample; d <= look + 1e-9; d += KEEP.sample) {
        const s = Math.max(0, Math.min(length, this.s + dir * d));
        const pad = roomAt(s);
        if (!fine(along(s, off), pad, refAt(pad))) return d;
        if (s <= 0 || s >= length) break;
      }
      return Infinity;
    };
    // ── the side she makes for ──
    let target = this.off;
    if (near.length > 0 || this.off !== 0) {
      const here = freeAt(this.off);
      if (here === Infinity) {
        if (this.off !== 0 && freeAt(0) === Infinity) target = 0;
      } else {
        // Starboard first (her own right as she sails), then port, the nearer off her way first.
        const star = -dir || -1;
        const tries = [0, ...OFFS.flatMap((o) => [star * o, -star * o])].sort((a, b) => Math.abs(a - this.off) - Math.abs(b - this.off) || Math.abs(a) - Math.abs(b));
        let best = here;
        for (const o of tries) {
          if (o === this.off) continue;
          const f = freeAt(o);
          if (f === Infinity) {
            target = o;
            break;
          }
          if (f > best + KEEP.step) [best, target] = [f, o];
        }
      }
    }
    // ── the step: across toward that side, along as far as the water is free, her bow brought round ──
    const sideways = Math.max(-KEEP.across * dt, Math.min(KEEP.across * dt, target - this.off));
    const off1 = this.off + sideways;
    const free = dir === 0 ? 0 : freeAt(off1);
    const go = dir === 0 ? 0 : Math.min(dist, Math.max(0, free - KEEP.sample));
    const s1 = Math.max(0, Math.min(length, this.s + dir * go));
    const wantHeading = lane(s1).heading;
    const k = turn === Infinity ? 1 : Math.min(1, dt * turn);
    const h1 = this.heading + turnFrom(this.heading, wantHeading) * k;
    const tries: [number, number, number][] = [
      [s1, off1, h1],
      [this.s, off1, h1],
      [s1, this.off, h1],
      [this.s, this.off, h1],
      [s1, off1, this.heading],
      [this.s, off1, this.heading],
      [s1, this.off, this.heading],
    ];
    // (None fits: nowhere she can go without lying deeper in a hull; she stays where she is, it is the other that moved.)
    for (const [s, off, h] of tries) {
      const p = along(s, off, h);
      if (!fine(p, HULL_GAP, deepGap)) continue;
      [this.s, this.off, this.x, this.z, this.heading] = [s, off, p.x, p.z, ((h % 360) + 360) % 360];
      break;
    }
    const held = Math.abs(want - this.s) > 1e-6;
    this.waited = held ? this.waited + dt : 0;
    return { s: this.s, x: this.x, z: this.z, heading: this.heading, held };
  }

  /** Her outline's points at a pose (bow, stern, the corners, the sides' middles): what may not be more on land. */
  private landPoints(p: Pose): [number, number][] {
    const [fx, fz] = directionOf(p.heading);
    const l = this.long / 2, w = this.beam / 2;
    return [[l, 0], [-l, 0], [l * 0.7, w], [l * 0.7, -w], [-l * 0.7, w], [-l * 0.7, -w], [0, w], [0, -w]].map(([a, c]) => [p.x + fx * a! - fz * c!, p.z + fz * a! + fx * c!] as [number, number]);
  }
}
