// One race round the buoys (Sea 43): the count, her next buoy and her rival's, the time, who is ahead. The rival is sailed by the
// helm's own step (../../../../empire/voyage/sailing.ts `stepBoat`): the same wind, the same turn, the same hulls and shores as hers.
// Pure: nothing here reads the clock or the page. Owner: Sea.

import { boatOf } from '@/empire/lights/sea/boats';
import { headingOf, hullOf, stepBoat, turnFrom, type Boat, type HullBox, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import type { P2 } from './course';

export const RACE = {
  /** Seconds counted down. */
  count: 3,
  /** Columns from a buoy that round it. */
  pass: 5,
  /** The rival's share of a racing sloop's pace: the first time, once beaten, and from then on. */
  pace: [0.62, 0.8, 0.94],
  /** Gold for beating it each time, and then for every race won. */
  prize: [150, 300, 600], again: 40,
  /** Off the course this far from her next buoy, or after this long, it is called off. */
  lost: 70, long: 240,
} as const;

/** The helmsman of a boat that sails by itself: what it steers and how much way it asks for, making for (x, z). */
export function steerFor(b: Boat, to: P2): { steer: number; throttle: number } {
  const off = turnFrom(b.heading, headingOf(to.x - b.x, to.z - b.z));
  return { steer: -Math.max(-1, Math.min(1, off / 16)), throttle: Math.abs(off) > 75 ? 0.5 : 1 };
}

/** Sails `b`, a boat of `kind` at `pace` of its own, one tick toward `to`. */
export function sailTo(b: Boat, kind: string, pace: number, to: P2, wind: SeaWind, solid: Solid, hulls: readonly HullBox[], dt: number): void {
  const d = boatOf(kind)!, h = steerFor(b, to);
  b.throttle = h.throttle;
  stepBoat(b, h.steer, wind, solid, dt, { top: d.top * pace, turn: d.turn, hull: hullOf(kind as 'sloop'), hulls, momentum: true, engine: d.engine });
}

export interface RaceRun {
  readonly course: readonly P2[];
  /** Seconds since the start (under 0: the count). */
  readonly t: number;
  /** Buoys she has rounded, of `of` (the start again the last). */
  readonly done: number;
  readonly of: number;
  readonly next: P2 | null;
  readonly ahead: boolean;
  readonly rivalDone: boolean;
  readonly over: 'won' | 'lost' | 'off' | null;
  /** One tick: where she is, and her rival sailed on. */
  step(dt: number, her: P2, sail: (rival: Boat, to: P2, dt: number) => void): void;
}

export function startRace(course: readonly P2[], rival: Boat): RaceRun {
  const of = course.length, at = (n: number): P2 => course[(n + 1) % of]!;
  let t: number = -RACE.count, done = 0, theirs = 0, over: RaceRun['over'] = null, ahead = true;
  const off = (p: P2, n: number): number => Math.hypot(at(n).x - p.x, at(n).z - p.z);
  return {
    course, of,
    get t() { return t; },
    get done() { return done; },
    get next() { return done < of ? at(done) : null; },
    get ahead() { return ahead; },
    get rivalDone() { return theirs >= of; },
    get over() { return over; },
    step(dt, her, sail) {
      if (over) return;
      t += dt;
      if (t < 0) return;
      if (off(her, done) <= RACE.pass) done++;
      if (theirs < of) {
        sail(rival, at(theirs), dt);
        if (off(rival, theirs) <= RACE.pass) theirs++;
      }
      if (done >= of) over = theirs >= of ? 'lost' : 'won';
      else if (off(her, done) > RACE.lost || t > RACE.long) over = 'off';
      if (!over) ahead = done > theirs || (done === theirs && off(her, done) <= off(rival, theirs));
    },
  };
}
