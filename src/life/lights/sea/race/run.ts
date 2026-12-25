// One race (Sea 44): the count, every boat's way along the course, the gates she has sailed through, her place and time, and the
// rocks that come down on it. The rivals are sailed by the helm's own step (./pilot.ts), so they are held by the same wind, rock and
// hulls as she is, and nothing ever hurries one that has fallen behind. Pure: nothing here reads the clock or the page. Owner: Sea.

import { directionOf, headingOf, hullOf, type Boat, type HullBox, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import type { P2 } from './course';
import { grid, marks, type Course, type Fall, type Mark, type Rival } from './courses';
import { startMaw, type MawRun } from './maw';
import { onLine, pilot, pilotAt, type Pilot } from './pilot';

export const RACE = {
  /** Seconds counted down. */
  count: 3,
  /** Off her next gate this far, or after this long, it is called off. */
  lost: 75, long: 300,
  /** Seconds a rock is told ahead of its breaking off, and it falls. */
  told: 1.7, falls: 0.75,
  /** Seconds a boat struck by one is slowed, to this share of its pace. */
  hurt: 2.4, slowed: 0.35,
  /** In the lee of a boat ahead: columns behind it, to either side, degrees off its heading, and the pace it gives. */
  lee: 9, leeSide: 1.5, leeTurn: 28, draught: 1.13,
  /** Struck by a ball (a race with guns): seconds she is slowed, a rival is, and to what share. */
  shot: 1.3, shotThem: 4, holed: 0.6,
  /** Seconds after the gun before any rival fires. */
  peace: 5,
  /** Seconds a beaten boat takes to go under. */
  sinks: 4.5,
} as const;

/** A rival out on the course. */
export interface Sailed {
  readonly rival: Rival;
  readonly boat: Boat;
  readonly pilot: Pilot;
  /** Seconds it took, once home. */
  time: number | null;
  /** Once home: its way off the line to where it lies. */
  off: readonly P2[] | null;
  /** Seconds it is slowed yet, and to what share of its pace. */
  hurt: number;
  slow: number;
  /** Hits it has taken (a race with guns), and when it was sunk. */
  taken: number;
  sunk: number | null;
}
/** A rock: told and not yet down (`down` false, `t` seconds since it was told), or lying in the water. */
export interface Rock {
  readonly fall: Fall;
  t: number;
  down: boolean;
  /** Going under again: seconds since. */
  gone: number;
}
/** Five boats at the most. */
export type Place = 1 | 2 | 3 | 4 | 5;
export type RaceEnd = 'home' | 'off';

export interface RaceRun {
  readonly course: Course;
  /** Seconds since the gun (under 0: the count). */
  readonly t: number;
  readonly marks: readonly Mark[];
  /** Gates she has sailed through. */
  readonly done: number;
  readonly lap: number;
  readonly next: Mark | null;
  /** How far along the line she is, in points. */
  readonly at: number;
  /** 1 the first. */
  readonly place: Place;
  readonly rivals: readonly Sailed[];
  readonly rocks: readonly Rock[];
  /** Her share of her pace now: held at the count, struck, in another's lee. */
  readonly pace: number;
  /** 0 to 1: how well she lies in another boat's lee. */
  readonly lee: number;
  readonly over: RaceEnd | null;
  /** What wakes under the course, or null. */
  readonly maw: MawRun | null;
  /** A ball struck a rival: 'sunk' if it was the last it could take. */
  shoot(s: Sailed): 'hit' | 'sunk' | null;
  /** A ball struck her. */
  holed(): void;
  /** A rival's gun may be laid at her now: past the first seconds, afloat, no rock between. */
  aims(s: Sailed, her: P2, solid: Solid): boolean;
  /** One tick. What came of it: a rock down (`down`), one that struck her or a rival, a gate sailed through, one missed. */
  step(dt: number, her: Boat & { long: number; beam: number }, sea: { wind(x: number, z: number): SeaWind; solid: Solid; hulls: readonly HullBox[]; torn?(s: Sailed): number }): RaceTick;
}
export interface RaceTick {
  told: Rock[];
  down: Rock[];
  struck: ('her' | Sailed)[];
  /** Of those, whom an arm of the Maw's struck. */
  lashed: ('her' | Sailed)[];
  gate: boolean;
}

/** The rock as a hull meets it. */
export const boxOfFall = (f: Fall): HullBox => ({ x: f.x, z: f.z, heading: ((f.x * 37 + f.z * 11) % 60) + 15, long: f.r * 1.9, beam: f.r * 1.7 });
export const boxOfRival = (s: { boat: Boat; rival: Rival }): HullBox => {
  const [long, beam] = hullOf(s.rival.kind);
  return { x: s.boat.x, z: s.boat.z, heading: s.boat.heading, long, beam };
};

/** 0 to 1: how well `b` lies in the lee of `o`: behind it, near its line, going its way. */
export function leeOf(b: Boat, o: Boat): number {
  if (o.speed < 2) return 0;
  const r = (o.heading * Math.PI) / 180, fx = -Math.sin(r), fz = -Math.cos(r), dx = o.x - b.x, dz = o.z - b.z;
  const ahead = dx * fx + dz * fz, side = Math.abs(dx * -fz + dz * fx), turn = Math.abs(((o.heading - b.heading + 540) % 360) - 180);
  if (ahead < 1.5 || ahead > RACE.lee || side > RACE.leeSide || turn > RACE.leeTurn) return 0;
  return Math.min(1, (RACE.lee - ahead) / 3) * Math.min(1, (RACE.leeSide - side) / 0.6);
}

/** The way to where the `n`th boat home lies: the line to its turning-off, and straight there. */
function offTo(c: Course, n: number): readonly P2[] {
  const to = c.rest[Math.min(n, c.rest.length - 1)]!, a = c.line[to.from]!, l = Math.hypot(to.x - a.x, to.z - a.z), k = Math.max(1, Math.round(l / 3));
  return [...c.line.slice(0, to.from + 1), ...Array.from({ length: k }, (_, i) => ({ x: a.x + ((to.x - a.x) * (i + 1)) / k, z: a.z + ((to.z - a.z) * (i + 1)) / k }))];
}

export function startRace(course: Course): RaceRun {
  const all = marks(course), slots = grid(course, course.rivals.length + 1), last = all[all.length - 1]!;
  const rivals: Sailed[] = course.rivals.map((rival, i) => {
    const s = slots[i]!, boat: Boat = { x: s.x, z: s.z, heading: headingOf(...s.heading), speed: 0, throttle: 0 };
    return { rival, boat, pilot: pilotAt(course.line, 0), time: null, off: null, hurt: 0, slow: RACE.slowed, taken: 0, sunk: null };
  });
  const rocks: Rock[] = [];
  let t: number = -RACE.count, done = 0, at = 0, over: RaceEnd | null = null, lee = 0, hurt = 0, slow: number = RACE.slowed, place = rivals.length + 1;
  let was: P2 | null = null;
  const fallen = new Set<Fall>(), maw = course.maw ? startMaw(course.maw) : null;
  /** Gone under, or nearly: no hull to keep off. */
  const under = (s: Sailed): boolean => s.sunk !== null && t - s.sunk > RACE.sinks * 0.6;
  /** How far ahead of a gate's line a point lies (over 0: past it). */
  const past = (m: Mark, p: P2): number => (p.x - m.x) * m.ux + (p.z - m.z) * m.uz;
  const lapOf = (n: number): number => {
    let k = 0, seen = 0;
    while (k < course.way.length - 1 && n >= seen + course.way[k]!.length) seen += course.way[k++]!.length;
    return k + 1;
  };
  return {
    course, marks: all, rivals, rocks, maw,
    shoot(s) {
      if (!course.guns || s.sunk !== null || s.time !== null || t < 0) return null;
      s.taken++;
      if (s.taken < course.guns) {
        [s.hurt, s.slow] = [RACE.shotThem, RACE.holed];
        return 'hit';
      }
      s.sunk = t;
      return 'sunk';
    },
    holed() {
      if (hurt <= 0) slow = RACE.holed;
      hurt = Math.max(hurt, RACE.shot);
    },
    aims(s, her, solid) {
      if (!course.guns || !s.rival.gun || over || t < RACE.peace || s.sunk !== null || s.time !== null) return false;
      const d = Math.hypot(her.x - s.boat.x, her.z - s.boat.z), n = Math.ceil(d);
      for (let i = 1; i < n; i++) if (solid(s.boat.x + ((her.x - s.boat.x) * i) / n, s.boat.z + ((her.z - s.boat.z) * i) / n)) return false;
      return true;
    },
    get t() { return t; },
    get done() { return done; },
    get lap() { return lapOf(done); },
    get next() { return all[done] ?? null; },
    get at() { return at; },
    get place() { return place as Place; },
    get lee() { return lee; },
    get pace() { return t < 0 ? 0.02 : (hurt > 0 ? slow : 1) * (1 + (RACE.draught - 1) * lee); },
    get over() { return over; },
    step(dt, her, sea) {
      const out: RaceTick = { told: [], down: [], struck: [], lashed: [], gate: false };
      if (over === 'off') return out;
      t += dt;
      if (t < 0) {
        was = { x: her.x, z: her.z };
        return out;
      }
      hurt = Math.max(0, hurt - dt);
      const herBox: HullBox = { x: her.x, z: her.z, heading: her.heading, long: her.long, beam: her.beam };
      if (!over) {
        // Her way: no further along the line than the gate she still owes.
        const m = all[done]!;
        at = Math.min(m.at, onLine(course.line, at, her, 7));
        if (was && past(m, was) < 0 && past(m, her) >= 0 && Math.abs((her.x - m.x) * -m.uz + (her.z - m.z) * m.ux) <= m.half + 1.2) {
          done++;
          at = m.at;
          out.gate = true;
        }
        // The rocks, by how far along she is: the same beats every time.
        for (const f of course.falls) if (at >= f.on && !fallen.has(f)) {
          fallen.add(f);
          const r: Rock = { fall: f, t: 0, down: false, gone: 0 };
          rocks.push(r);
          out.told.push(r);
        }
      }
      was = { x: her.x, z: her.z };
      // (Under again for the first boat to come round to it, once she herself has been shown another way, or is a lap behind it.)
      const lead = Math.max(at, ...rivals.map((q) => q.pilot.at));
      for (let i = rocks.length - 1; i >= 0; i--) {
        const r = rocks[i]!;
        r.t += dt;
        if (!r.down && r.t >= RACE.told + RACE.falls) {
          r.down = true;
          out.down.push(r);
          const near = (b: P2, more: number): boolean => Math.hypot(b.x - r.fall.x, b.z - r.fall.z) < r.fall.r + more;
          if (near(her, her.beam / 2 + 0.9)) {
            [hurt, slow] = [RACE.hurt, RACE.slowed];
            out.struck.push('her');
          }
          for (const s of rivals) if (near(s.boat, 1.4)) {
            [s.hurt, s.slow] = [RACE.hurt, RACE.slowed];
            out.struck.push(s);
          }
        }
        if (lead > r.fall.till && (at > r.fall.till - 30 || lead > r.fall.till + 9) && r.down) r.gone += dt;
        if (r.gone > 3) rocks.splice(i, 1);
      }
      const afloat = rivals.filter((s) => s.sunk === null);
      for (const n of maw?.step(dt, at, her, [her, ...afloat.map((s) => s.boat)]) ?? []) {
        const s = n === 0 ? null : afloat[n - 1]!;
        if (s) [s.hurt, s.slow] = [RACE.hurt, RACE.slowed];
        else [hurt, slow] = [RACE.hurt, RACE.slowed];
        out.struck.push(s ?? 'her');
        out.lashed.push(s ?? 'her');
      }
      const limbs = maw?.hulls() ?? [], shun = maw?.shun() ?? [];
      const lying = rocks.filter((r) => r.gone === 0).map((r) => boxOfFall(r.fall)).concat(limbs);
      const boxes = rivals.map(boxOfRival);
      rivals.forEach((s, i) => {
        s.hurt = Math.max(0, s.hurt - dt);
        if (s.sunk !== null) {
          s.boat.throttle = 0;
          s.boat.speed *= Math.exp(-dt * 1.2);
          s.boat.x += directionOf(s.boat.heading)[0] * s.boat.speed * dt * 0.3;
          s.boat.z += directionOf(s.boat.heading)[1] * s.boat.speed * dt * 0.3;
          if (sea.solid(s.boat.x, s.boat.z)) s.boat.speed = 0;
          boxes[i] = boxOfRival(s);
          return;
        }
        const others = [...boxes.filter((_, k) => k !== i && !under(rivals[k]!)), ...sea.hulls, herBox];
        const share = (s.hurt > 0 ? s.slow : 1) * (sea.torn?.(s) ?? 1) * (1 + (RACE.draught - 1) * Math.max(0, leeOf(s.boat, her), ...rivals.map((o) => (o === s || o.sunk !== null ? 0 : leeOf(s.boat, o.boat)))));
        // (Home, it runs on easily past the line and lies to beside it, out of the others' way.)
        const lies = s.off?.[s.off.length - 1];
        if (lies && Math.hypot(lies.x - s.boat.x, lies.z - s.boat.z) < 2.2) {
          s.boat.throttle = 0;
          s.boat.speed *= Math.exp(-dt * 1.5);
        } else pilot(s.boat, s.pilot, s.rival, s.off ?? course.line, sea.wind(s.boat.x, s.boat.z), sea.solid, lying, others, s.time === null ? herBox : null, dt, share * (s.time === null ? 1 : 0.6), s.time === null ? all : [], shun);
        boxes[i] = boxOfRival(s);
        if (s.time === null && s.pilot.at >= last.at - 1 && past(last, s.boat) >= 0) {
          s.off = offTo(course, rivals.filter((q) => q.time !== null).length);
          s.time = t;
        }
      });
      lee = Math.max(0, ...rivals.map((s) => (s.sunk !== null ? 0 : leeOf(her, s.boat))));
      if (!over) {
        place = 1 + rivals.filter((s) => s.sunk === null && (s.time !== null || s.pilot.at > at)).length;
        const m = all[done];
        if (!m) {
          over = 'home';
          place = 1 + rivals.filter((s) => s.time !== null && s.time <= t).length;
        } else if (Math.hypot(m.x - her.x, m.z - her.z) > RACE.lost || t > RACE.long) over = 'off';
      }
      return out;
    },
  };
}
