// Fishing's rules (design 10), without any drawing: the cast, the fish in the water, the wait, the
// nibbles and the bite, the strike, the fight and the landing. Pure and deterministic: time comes in
// through step(), chance from rand(seed, …). src/empire/jobs/fishing.ts draws it and makes its sounds.
//
//   ready   hold the button: the rod swings back. Let go: the float flies 2 to 9 squares (0.3 to 1.5
//           seconds of hold) the way the eye looks.
//   wait    the float sits 3 to 9 seconds (never longer, even while a fish swims up from far off),
//           half that when it landed within a square of a fish's shape; the fish that will take it
//           swims up. Nibbles dip the float: pulling then scares the
//           fish off. Holding at any other time reels the float back in to cast again.
//   bite    the float goes under with a splash: press within 0.7 seconds, or it is gone.
//   fight   hold to reel. The fish runs two to five times; reeling through a run strains the line,
//           and three seconds of strain (less what eases off between; a big fish strains it faster)
//           breaks it; letting go in a run gives the fish line. It will not come in close until it has
//           run itself out. Reeled in to the edge, it is landed.
//
// Positions are world x, z on the water; a bearing is a heading as the people's (0 looks along +z,
// π/2 along +x): the way (sin b, cos b).

import { rand } from '@/core/rand';
import { FISH, isFish, pickCatch, specOf, type CatchKind, type FishKind, type Waters } from './catch';

export const ANGLE = {
  /** Seconds of hold that throw the shortest and the longest cast, and how far those go (squares). */
  holdShort: 0.3,
  holdLong: 1.5,
  castShort: 2,
  castLong: 9,
  /** Seconds the float is in the air: this, plus this much a square. */
  flight: 0.35,
  flightPer: 0.06,
  /** The wait for a bite, seconds, and its share when the float lands within `near` squares of a fish. */
  waitLeast: 3,
  waitMost: 9,
  nearShare: 0.5,
  near: 1,
  /** The strike window after the bite, seconds. */
  strike: 0.7,
  /** A pull this soon after a nibble (seconds) scares the fish. */
  nibbleFor: 0.45,
  /** Reeling in the empty line, squares a second. */
  retrieve: 3.2,
  /** Seconds of strain that break the line, and how fast it eases off when not straining (per second). */
  strainBreak: 3,
  easeInRun: 0.15,
  easeOff: 0.5,
  /** A fish not yet tired (runs left in it) cannot be brought in closer than this (squares). */
  untired: 1.8,
  /** Squares of line out at which the reel is empty (the fish has it all). */
  lineOut: 14,
  /** Within this many squares of the eye the catch is lifted out. */
  landAt: 0.7,
  /** A finger's drag this far (CSS pixels) while holding is a look, not a cast. */
  lookNotCast: 60,
} as const;

/** How far a cast goes for a hold of `hold` seconds (squares). */
export function castDistance(hold: number): number {
  const k = Math.max(0, Math.min(1, (hold - ANGLE.holdShort) / (ANGLE.holdLong - ANGLE.holdShort)));
  return ANGLE.castShort + (ANGLE.castLong - ANGLE.castShort) * k;
}

export type AnglerPhase = 'ready' | 'swing' | 'flight' | 'wait' | 'reel' | 'bite' | 'fight' | 'landed';

/** A fish's dark shape in the water. */
export interface Shadow {
  id: number;
  kind: FishKind;
  x: number;
  z: number;
  heading: number;
  speed: number;
  /** roam about; come to the float (it will bite); flee (scared, missed or a line broke); hooked (on the line). */
  mode: 'roam' | 'come' | 'flee' | 'hooked';
}

export interface Fight {
  kind: CatchKind;
  /** 0 to 1 (an oddity is a dead weight: 0.5 and no runs). */
  power: number;
  /** Squares of line out (from the eye to the fish), and the way to it. */
  d: number;
  bearing: number;
  runsLeft: number;
  /** Seconds left in a run (0: none), and to the next run. */
  run: number;
  gap: number;
  /** The way the run turns (−1 or 1). */
  turn: number;
  pull: number;
  /** Seconds of strain on the line now. */
  strain: number;
  /** How hard the line is pulled now, 0 slack to 1 a fish running against the reel: the rod's bend. */
  tension: number;
}

export type AnglerEvent =
  | { type: 'swing' }
  | { type: 'cast'; d: number }
  | { type: 'plop'; x: number; z: number; water: boolean }
  | { type: 'nibble' }
  | { type: 'bite' }
  | { type: 'scared' }
  | { type: 'missed' }
  | { type: 'hooked'; kind: CatchKind }
  | { type: 'run' }
  | { type: 'runEnd' }
  | { type: 'snap' }
  | { type: 'lost' }
  | { type: 'landed'; kind: CatchKind }
  | { type: 'retrieved' };

export interface AnglerInput {
  held: boolean;
  pressed: boolean;
  released: boolean;
  /** Look movement this frame (CSS pixels), and whether it came from a finger. */
  dx: number;
  dy: number;
  touch: boolean;
}

export interface AnglerWorld {
  /** Open water at (x, z) (no land, nothing built, no boat). */
  water(x: number, z: number): boolean;
  /** Past the edge of what is drawn (a town with no open sea round it): a cast falls short of it, at the last water. */
  edge?(x: number, z: number): boolean;
  /** Where the angler stands (x, z) and the way they look now (bearing). */
  readonly x: number;
  readonly z: number;
  readonly bearing: number;
  readonly waters: Waters;
}

export interface Angler {
  phase: AnglerPhase;
  /** Seconds in this phase. */
  t: number;
  /** The swing's hold so far (seconds), and the finger's drag during it. */
  hold: number;
  drag: number;
  /** The cast under way or lying: where it was thrown from, its bearing and length, and the float. */
  cast: { x: number; z: number; bearing: number; d: number; flight: number } | null;
  float: { x: number; z: number; water: boolean } | null;
  /** What will take the bait, when, the nibbles before it (seconds into the wait), and the fish's shape coming. */
  waiting: { kind: CatchKind; biteAt: number; nibbles: number[]; shadow: number | null; lastNibble: number } | null;
  fight: Fight | null;
  shadows: Shadow[];
  /** Counts behind every seeded choice. */
  n: number;
  nextShadow: number;
  readonly seed: number;
}

/** A new angler with `count` fish about in the water round (x, z), looking `bearing`. */
export function createAngler(seed: number, world: AnglerWorld, count: number): Angler {
  const a: Angler = { phase: 'ready', t: 0, hold: 0, drag: 0, cast: null, float: null, waiting: null, fight: null, shadows: [], n: 0, nextShadow: 1, seed };
  for (let i = 0; i < count; i++) {
    const s = spawnShadow(a, world, false);
    if (s) a.shadows.push(s);
  }
  return a;
}

/** A fish that may be about here and now (no oddities: they have no shape in the water). */
function pickFish(a: Angler, w: Waters): FishKind {
  for (let k = 0; k < 6; k++) {
    const c = pickCatch(a.seed, 1000 + a.n++, w);
    if (isFish(c)) return c;
  }
  return 'sprat';
}

/**
 * A new fish's shape: somewhere in open water in front of the angler (`far`: out past nine squares, so
 * it is seen swimming in rather than appearing). Null if no water was found.
 */
function spawnShadow(a: Angler, world: AnglerWorld, far: boolean): Shadow | null {
  for (let k = 0; k < 10; k++) {
    const n = a.n++;
    const r = (w: string): number => rand(a.seed, 'shadow', w, n);
    const d = far ? 9.5 + r('d') * 2 : 2.5 + r('d') * 6.5;
    const b = world.bearing + (r('b') - 0.5) * (far ? 2.2 : 2.6);
    const x = world.x + Math.sin(b) * d, z = world.z + Math.cos(b) * d;
    if (!world.water(x, z)) continue;
    const kind = pickFish(a, world.waters);
    const id = a.nextShadow++;
    // Coming in from far: headed roughly toward the angler.
    const heading = far ? b + Math.PI + (r('h') - 0.5) * 0.8 : r('h') * Math.PI * 2;
    return { id, kind, x, z, heading, speed: 0.25 + r('s') * 0.25, mode: 'roam' };
  }
  return null;
}

/** The size a fish's shape is drawn (squares, nose to tail): bigger fish, bigger shapes, all of them easy to see. */
export function shadowLength(kind: FishKind): number {
  const [lo, hi] = specOf(kind).cm;
  return 0.22 + Math.min(1, (lo + hi) / 2 / 120) * 0.42;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Moves the fish in the water one step. */
function swim(a: Angler, world: AnglerWorld, dt: number, out: AnglerEvent[]): void {
  void out;
  for (let i = a.shadows.length - 1; i >= 0; i--) {
    const s = a.shadows[i]!;
    if (s.mode === 'hooked') continue;
    const r = (w: string): number => rand(a.seed, 'swim', w, s.id, Math.floor(a.t * 2 + i));
    if (s.mode === 'come' && a.float && a.waiting) {
      const dx = a.float.x - s.x, dz = a.float.z - s.z, d = Math.hypot(dx, dz);
      const left = Math.max(0.4, a.waiting.biteAt - a.t);
      if (d > 0.2) {
        s.heading = Math.atan2(dx, dz);
        s.speed = Math.min(1.6, Math.max(0.2, (d - 0.12) / left));
      } else {
        // Round the float, nosing at it.
        s.heading += dt * 1.6;
        s.speed = 0.12;
      }
    } else if (s.mode === 'flee') {
      s.speed = Math.min(2.6, s.speed + dt * 6);
    } else {
      s.heading += (r('turn') - 0.5) * dt * 1.4;
      s.speed += ((0.22 + r('pace') * 0.3) - s.speed) * Math.min(1, dt);
    }
    const nx = s.x + Math.sin(s.heading) * s.speed * dt, nz = s.z + Math.cos(s.heading) * s.speed * dt;
    const far = Math.hypot(nx - world.x, nz - world.z);
    if (s.mode === 'flee' && far > 11.5) {
      // Gone out of reach: another comes in from far off to take its place.
      a.shadows.splice(i, 1);
      const next = spawnShadow(a, world, true);
      if (next) a.shadows.push(next);
      continue;
    }
    if (s.mode === 'roam' && (!world.water(nx, nz) || far > 10.5 || far < 1.6)) {
      // Turned back by the shore, the pier or the open sea.
      s.heading = wrap(s.heading + Math.PI * (0.6 + r('back') * 0.6));
      continue;
    }
    if (s.mode === 'flee' && !world.water(nx, nz)) {
      s.heading = wrap(s.heading + 1.2);
      continue;
    }
    s.x = nx;
    s.z = nz;
  }
}

/** Sends a fish off, fast, away from the float or the angler. */
function scare(a: Angler, id: number | null, fromX: number, fromZ: number): void {
  const s = id === null ? undefined : a.shadows.find((x) => x.id === id);
  if (!s) return;
  s.mode = 'flee';
  s.heading = Math.atan2(s.x - fromX, s.z - fromZ);
  s.speed = 1.2;
}

/** The float is in the water: what will take it, and when. */
function schedule(a: Angler, world: AnglerWorld): void {
  const f = a.float!;
  const n = a.n++;
  const r = (w: string): number => rand(a.seed, 'wait', w, n);
  let wait = ANGLE.waitLeast + r('wait') * (ANGLE.waitMost - ANGLE.waitLeast);
  // A fish's shape within a square of the float: it is the one, and it comes at once.
  let near: Shadow | null = null;
  for (const s of a.shadows) {
    if (s.mode !== 'roam') continue;
    const d = Math.hypot(s.x - f.x, s.z - f.z);
    if (d <= ANGLE.near && (!near || d < Math.hypot(near.x - f.x, near.z - f.z))) near = s;
  }
  let kind: CatchKind;
  let shadow: number | null = null;
  if (near) {
    wait *= ANGLE.nearShare;
    kind = near.kind;
    near.mode = 'come';
    shadow = near.id;
  } else {
    kind = pickCatch(a.seed, n, world.waters);
    if (isFish(kind)) {
      // One swims up from somewhere about: the nearest of its kind, or a new one from far off.
      const same = a.shadows.filter((s) => s.mode === 'roam' && s.kind === kind).sort((p, q) => Math.hypot(p.x - f.x, p.z - f.z) - Math.hypot(q.x - f.x, q.z - f.z))[0];
      const s = same ?? spawnShadow(a, world, true);
      if (s) {
        if (!same) {
          s.kind = kind;
          a.shadows.push(s);
        }
        s.mode = 'come';
        shadow = s.id;
        // Time enough to swim there at a fish's pace, but never past the longest wait (the fish hurries).
        wait = Math.min(ANGLE.waitMost, Math.max(wait, Math.hypot(s.x - f.x, s.z - f.z) / 1.4 + 1.2));
      }
    }
  }
  const nibbles: number[] = [];
  const count = Math.floor(r('nibbles') * 3.6);
  let at = wait - 0.9 - r('first') * 0.6;
  for (let i = 0; i < count && at > 1; i++) {
    nibbles.unshift(at);
    at -= 0.8 + r(`gap${i}`) * 1.1;
  }
  a.waiting = { kind, biteAt: wait, nibbles, shadow, lastNibble: -9 };
}

/** The shape on the line follows the fish. */
function followHooked(a: Angler, world: AnglerWorld): void {
  const f = a.fight!;
  const s = a.shadows.find((x) => x.mode === 'hooked');
  if (!s) return;
  s.x = world.x + Math.sin(f.bearing) * f.d;
  s.z = world.z + Math.cos(f.bearing) * f.d;
  s.heading = f.run > 0 ? f.bearing + f.turn * 0.9 : f.bearing + Math.PI;
}

/** Open water `d` squares from the angler along `bearing` (and not past the edge). */
function openAt(world: AnglerWorld, bearing: number, d: number): boolean {
  const x = world.x + Math.sin(bearing) * d, z = world.z + Math.cos(bearing) * d;
  return world.water(x, z) && !world.edge?.(x, z);
}

/** Ends what the float was waiting for: the fish coming loses interest. */
function giveUp(a: Angler): void {
  const s = a.shadows.find((x) => x.id === a.waiting?.shadow);
  if (s && s.mode === 'come') s.mode = 'roam';
  a.waiting = null;
}

function setPhase(a: Angler, p: AnglerPhase): void {
  a.phase = p;
  a.t = 0;
}

/** One step: dt seconds with this input. Returns what happened (for the drawing and the sound). */
export function stepAngler(a: Angler, world: AnglerWorld, input: AnglerInput, dt: number): AnglerEvent[] {
  const out: AnglerEvent[] = [];
  a.t += dt;
  swim(a, world, dt, out);
  switch (a.phase) {
    case 'ready':
      if (input.pressed) {
        setPhase(a, 'swing');
        a.hold = 0;
        a.drag = 0;
        out.push({ type: 'swing' });
      }
      break;
    case 'swing': {
      a.hold += dt;
      if (input.touch) a.drag += Math.abs(input.dx) + Math.abs(input.dy);
      // A finger dragging is looking round, not casting.
      if (input.touch && a.drag > ANGLE.lookNotCast) {
        setPhase(a, 'ready');
        break;
      }
      if (!input.held || input.released) {
        const d = castDistance(a.hold);
        a.cast = { x: world.x, z: world.z, bearing: world.bearing, d, flight: ANGLE.flight + ANGLE.flightPer * d };
        a.float = null;
        setPhase(a, 'flight');
        out.push({ type: 'cast', d });
      }
      break;
    }
    case 'flight': {
      const c = a.cast!;
      if (a.t >= c.flight) {
        let x = c.x + Math.sin(c.bearing) * c.d, z = c.z + Math.cos(c.bearing) * c.d;
        if (world.edge?.(x, z)) {
          // Short of the edge of the world: back along the cast to the last open water.
          let d = c.d;
          while (d > 1 && (world.edge(x, z) || !world.water(x, z))) {
            d -= 0.25;
            x = c.x + Math.sin(c.bearing) * d;
            z = c.z + Math.cos(c.bearing) * d;
          }
          c.d = d;
        }
        const water = world.water(x, z);
        a.float = { x, z, water };
        setPhase(a, 'wait');
        out.push({ type: 'plop', x, z, water });
        if (water) schedule(a, world);
      }
      break;
    }
    case 'wait': {
      const w = a.waiting;
      const nibbling = w !== null && a.t - w.lastNibble < ANGLE.nibbleFor;
      if (input.pressed && nibbling) {
        // Pulled on a nibble: the fish is off.
        scare(a, w!.shadow, a.float!.x, a.float!.z);
        out.push({ type: 'scared' });
        a.waiting = null;
        schedule(a, world);
        a.t = 0;
        break;
      }
      if (input.held && !nibbling) {
        giveUp(a);
        setPhase(a, 'reel');
        break;
      }
      if (!w) break;
      while (w.nibbles.length > 0 && a.t >= w.nibbles[0]!) {
        w.nibbles.shift();
        w.lastNibble = a.t;
        out.push({ type: 'nibble' });
      }
      if (a.t >= w.biteAt) {
        setPhase(a, 'bite');
        out.push({ type: 'bite' });
      }
      break;
    }
    case 'reel': {
      const f = a.float!;
      if (!input.held) {
        // Let go: the float lies where it is now, and the waiting begins again.
        setPhase(a, 'wait');
        f.water = world.water(f.x, f.z);
        if (f.water) schedule(a, world);
        break;
      }
      const dx = world.x - f.x, dz = world.z - f.z, d = Math.hypot(dx, dz);
      const step = Math.min(d, ANGLE.retrieve * dt);
      f.x += (dx / (d || 1)) * step;
      f.z += (dz / (d || 1)) * step;
      if (d - step <= ANGLE.landAt) {
        a.float = null;
        a.cast = null;
        setPhase(a, 'ready');
        out.push({ type: 'retrieved' });
      }
      break;
    }
    case 'bite': {
      const w = a.waiting!;
      if (input.pressed) {
        const f = a.float!;
        const d = Math.hypot(f.x - world.x, f.z - world.z);
        const power = isFish(w.kind) ? specOf(w.kind).power : 0.5;
        const runs = isFish(w.kind) ? 2 + Math.round(power * 3) : 0;
        a.fight = { kind: w.kind, power, d, bearing: Math.atan2(f.x - world.x, f.z - world.z), runsLeft: runs, run: 0, gap: 0.25, turn: 1, pull: 0, strain: 0, tension: 0.5 };
        const s = a.shadows.find((x) => x.id === w.shadow);
        if (s) s.mode = 'hooked';
        a.waiting = null;
        setPhase(a, 'fight');
        out.push({ type: 'hooked', kind: a.fight.kind });
        break;
      }
      if (a.t > ANGLE.strike) {
        scare(a, w.shadow, a.float!.x, a.float!.z);
        out.push({ type: 'missed' });
        a.waiting = null;
        setPhase(a, 'wait');
        schedule(a, world);
      }
      break;
    }
    case 'fight': {
      const f = a.fight!;
      const reel = isFish(f.kind) ? 2 - 0.9 * f.power : 0.9;
      // A fish with runs left in it stays down: it cannot be brought in closer than this until it tires.
      const floor = f.runsLeft > 0 ? ANGLE.untired : 0;
      if (f.run > 0) {
        f.run -= dt;
        const was = f.bearing;
        f.bearing += f.turn * (0.25 + 0.35 * f.power) * dt;
        f.bearing = a.cast ? a.cast.bearing + Math.max(-1.1, Math.min(1.1, wrap(f.bearing - a.cast.bearing))) : f.bearing;
        // A fish keeps to open water: turned by the shore, a pier or the edge of the world, it runs the other way.
        if (!openAt(world, f.bearing, f.d + f.pull * dt)) {
          f.bearing = was;
          f.turn = -f.turn;
        }
        if (input.held) {
          // A big fish strains the line faster than a small one.
          f.strain += dt * (0.5 + f.power);
          f.d = Math.max(Math.min(f.d, floor), f.d - reel * 0.1 * dt);
          f.tension = 1;
        } else {
          if (openAt(world, f.bearing, f.d + f.pull * dt)) f.d += f.pull * dt;
          f.strain = Math.max(0, f.strain - ANGLE.easeInRun * dt);
          f.tension = 0.55;
        }
        if (f.run <= 0) {
          f.run = 0;
          f.runsLeft--;
          f.gap = 1.3 + rand(a.seed, 'gap', a.n++) * 1.3;
          out.push({ type: 'runEnd' });
        }
      } else {
        f.gap -= dt;
        f.strain = Math.max(0, f.strain - ANGLE.easeOff * dt);
        if (input.held) {
          f.d = Math.max(Math.min(f.d, floor), f.d - reel * dt);
          f.tension = isFish(f.kind) ? 0.3 + 0.3 * f.power : 0.75;
        } else f.tension = 0.12;
        if (f.gap <= 0 && f.runsLeft > 0) {
          const n = a.n++;
          f.run = 0.6 + f.power * 1.0 * (0.7 + rand(a.seed, 'run', n) * 0.6);
          f.pull = 0.7 + 1.3 * f.power;
          f.turn = rand(a.seed, 'turn', n) < 0.5 ? -1 : 1;
          out.push({ type: 'run' });
        }
      }
      followHooked(a, world);
      if (f.strain >= ANGLE.strainBreak) {
        endFight(a, world);
        out.push({ type: 'snap' });
      } else if (f.d >= ANGLE.lineOut) {
        endFight(a, world);
        out.push({ type: 'lost' });
      } else if (f.d <= ANGLE.landAt) {
        const kind = f.kind;
        a.shadows = a.shadows.filter((s) => s.mode !== 'hooked');
        a.float = null;
        a.cast = null;
        setPhase(a, 'landed');
        out.push({ type: 'landed', kind });
        // Another fish comes in from far off to take its place.
        const next = spawnShadow(a, world, true);
        if (next) a.shadows.push(next);
      }
      break;
    }
    case 'landed':
      // The job shows the catch and then calls ready().
      break;
  }
  return out;
}

/** The line broke or ran out: the fish is off with the hook, the float gone with it. */
function endFight(a: Angler, world: AnglerWorld): void {
  const s = a.shadows.find((x) => x.mode === 'hooked');
  if (s) {
    s.mode = 'flee';
    s.heading = Math.atan2(s.x - world.x, s.z - world.z);
    s.speed = 1.5;
  }
  a.fight = null;
  a.float = null;
  a.cast = null;
  setPhase(a, 'ready');
}

/** After a catch has been shown: ready to cast again. */
export function readyAgain(a: Angler): void {
  a.fight = null;
  setPhase(a, 'ready');
}

/** For tests: the kinds of fish there are. */
export const FISH_KINDS: readonly FishKind[] = FISH.map((f) => f.kind);
