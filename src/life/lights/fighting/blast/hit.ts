// The hit and the big splash (Fighting 19, Derek 2026-12-16: "Where it lands on a ship, it should be a big hit effect.
// There should always be a hit effect… make the splashes in the water bigger: more obvious, almost cartoon-like").
// One look for every ball in the Empire, whoever fired it: her gun (../../sea/acts/gun.show.ts), her fleet's
// (../fleet/fleet.show.ts) and a foe's at her ships (../duel/duel.show.ts). Shared: the kraken's drawing may call
// these too. Owner: Fighting.
//
//   hitAt       a ball strikes something (a ship, a tower, the kraken): a cartoon star of light bursts there and
//               shrinks away, splinters of her planking fly and fall into the sea (none off flesh), a puff of powder
//               smoke rolls up, the struck ship shakes (`jolt`), and a golden "!" pops up over it and drops away.
//               A ball that sinks her (`kill`): all of it bigger, a second burst, more splinters and spray round her
//   splashAt    a ball into the sea (a miss): a tall chunky column of white water jumps up with a crown of fat drops
//               flying off its head, slumps back, a round of foam spreads at its foot and rings run out. Seen from
//               the helm at the gun's full reach
//   thudAt      a ball on land: a small burst, clods of earth and a puff of dust
//   stoneAt     a ball on stone that nothing breaks (a lighthouse; Lighthouses 11): a flash, chips of pale stone flying
//               off the face it struck, a roll of dust, and a black scorch that stays a while and fades
//   jolt        the struck ship's shake: told where a hit was (`joltShip`), each ship's drawing adds `joltOf` to its
//               swell (a quick roll and dip, gone in half a second). Ships within JOLT.reach of the hit shake, the
//               nearer the more
//
// Nothing here loops or stays: each piece plays once and is gone within two seconds (the Fx's pool keeps the
// handles). Per frame there is no allocation: the jolts are a short array per stage, read in place.

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import type { Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { fly, place } from '@/life/motion/pose';
import { facingCamera, rough } from '@/life/lights/view';
import { dustPuffMesh, powderSmokeMesh, timberMesh } from '@/parts/lights/battle';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import type { Stopped } from './arc';
import type { Face } from './solid';
import { LAID, laidOn, type Laid } from './stone';
import { bangMesh, burstMesh, chipMesh, clodMesh, columnMesh, dropMesh, foamMesh, scorchMesh } from './hit.art';

/** The hit's sizes (world units) and lives (seconds). */
export const HIT = {
  /** The burst's radius at its biggest, and its life; a kill's is `kill` times the size. */
  burst: 1.15,
  burstLife: 0.44,
  kill: 1.6,
  /** Splinters thrown (a kill: `killSplinters`), on the rough levels about half. */
  splinters: 9,
  killSplinters: 15,
  /** The "!": its height, how high over the hit it stands, its life. */
  bang: 0.85,
  bangUp: 2.1,
  bangLife: 1.05,
  /** Puffs of smoke a hit rolls up (a kill: twice). */
  puffs: 2,
} as const;

/** The big splash: the column's height and its life, the crown's drops, the foam's spread. */
export const SPLASH = { tall: 2.7, wide: 0.95, life: 1.35, drops: 9, foam: 2.4, foamLife: 1.8 } as const;

/** A struck ship's shake: ships within `reach` columns of the hit; its roll and dip (radians, units) at its strongest; its life. */
export const JOLT = { reach: 3.2, roll: 0.2, pitch: 0.07, dip: 0.12, life: 0.6 } as const;

const M2 = new Array<number>(16).fill(0);

/** A cheap repeatable spread from a place and an index (0 to 1). */
const spread = (x: number, z: number, i: number): number => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

/** Pops in past its size and settles (0 to 1 over `t` 0 to 1). */
const popIn = (t: number): number => (t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);

/** The burst: a star of light square to the eye, popping out past its size and shrinking away, turned a little as it goes. */
function burst(fx: Fx, x: number, y: number, z: number, size: number, life: number, turn: number, delay = 0): void {
  fx.play('hit-burst', burstMesh, life, (t, m) => {
    const grow = t < 0.28 ? popIn(t / 0.28) * 1.12 : 1.12 * (1 - ((t - 0.28) / 0.72) ** 1.6);
    const s = Math.max(0.01, size * 2 * grow);
    facingCamera(x, y, z, 1, M2);
    // (Turned about the eye's line as it goes: a cartoon flash spins a hair.)
    const a = turn + t * 0.9, c = Math.cos(a), sn = Math.sin(a);
    for (let i = 0; i < 3; i++) {
      const ux = M2[i]!, uy = M2[4 + i]!;
      m[i] = (ux * c + uy * sn) * s;
      m[4 + i] = (-ux * sn + uy * c) * s;
      m[8 + i] = M2[8 + i]! * s;
    }
    m[3] = 0; m[7] = 0; m[11] = 0;
    m[12] = x; m[13] = y; m[14] = z; m[15] = 1;
  }, delay);
}

/** A small star of light by itself: steel on steel (Fighting 27b). */
export function starAt(fx: Fx, x: number, y: number, z: number, size: number): void {
  burst(fx, x, y, z, size, HIT.burstLife * 0.6, spread(x, z, 5) * Math.PI);
}

/** Splinters of planking thrown up and out, tumbling, falling into the sea. */
function splinters(fx: Fx, x: number, y: number, z: number, n: number, power: number): void {
  for (let i = 0; i < n; i++) {
    const r = spread(x, z, i), q = spread(z, x, i + 7);
    const a = r * Math.PI * 2, sp = (1.1 + q * 1.6) * power, up = (2.6 + spread(x, z, i + 3) * 2.2) * power;
    const look = i % 3, size = 1.3 + (i % 4) * 0.35;
    fx.play(`timber${look}`, () => timberMesh(look), 1.25, (t, m) => {
      const s = t * 1.25;
      fly(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.3, y + up * s - 5.2 * s * s), z + Math.sin(a) * sp * s, a + s * 7, s * 9 * (q - 0.5), s * 6, size, m);
    });
  }
}

/** A puff of powder smoke rolling up off the hit and thinning. */
function puffs(fx: Fx, x: number, y: number, z: number, n: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const look = (i + Math.floor(spread(x, z, 11) * 4)) % 4;
    const ox = (spread(x, z, i + 20) - 0.5) * 0.6, oz = (spread(z, x, i + 21) - 0.5) * 0.6;
    fx.play(`smoke${look}`, () => powderSmokeMesh(look), 1.7 + i * 0.2, (t, m) => {
      const roll = 1 - (1 - Math.min(1, t * 1.8)) ** 3;
      const s = Math.max(0.01, size * (0.4 + 1.1 * roll) * (1 - Math.max(0, t - 0.65) * 2.6));
      place(x + ox * roll, y - 0.1 + t * 1.1, z + oz * roll, i * 1.7, s, s * 0.85, s, m);
    }, 0.05 + i * 0.06);
  }
}

/** The "!" over a struck ship: pops up, stands a moment, drops away shrinking. */
function bang(fx: Fx, x: number, y: number, z: number, size: number): void {
  fx.play('hit-bang', bangMesh, HIT.bangLife, (t, m) => {
    const k = t < 0.22 ? popIn(t / 0.22) : t > 0.78 ? 1 - ((t - 0.78) / 0.22) ** 2 : 1;
    const s = Math.max(0.01, size * k);
    facingCamera(x, y + 0.35 * Math.min(1, t * 4) - (t > 0.78 ? (t - 0.78) * 0.8 : 0), z, s, m);
  }, 0.06);
}

const ends = new WeakMap<LifeStage, Map<string, (x: number, z: number) => boolean>>();
/** (Fighting 48) What is sunk there goes down in a way of its own, blasts and all: the ball that did it bursts as any other. */
export function ownEnd(stage: LifeStage, who: string, at: (x: number, z: number) => boolean): void {
  let m = ends.get(stage);
  if (!m) ends.set(stage, (m = new Map()));
  m.set(who, at);
}

/**
 * A ball struck something at (x, y, z): the burst, splinters (none off `flesh`), smoke, the struck ship's shake and
 * the "!" over it. `kill`: the ball that sinks her (all bigger, a second burst, spray round her). `y`: the height it
 * struck at (her rail: about SEA_Y + 0.6).
 */
export function hitAt(fx: Fx, stage: LifeStage, x: number, y: number, z: number, o: { kill?: boolean; flesh?: boolean; ship?: boolean } = {}): void {
  if (o.kill) for (const at of ends.get(stage)?.values() ?? []) if (at(x, z)) o = { ...o, kill: false };
  const k = o.kill ? HIT.kill : 1;
  const low = rough();
  const turn = spread(x, z, 1) * Math.PI;
  burst(fx, x, y + 0.15, z, HIT.burst * k, HIT.burstLife * (o.kill ? 1.3 : 1), turn);
  if (o.kill) burst(fx, x + 0.4, y + 0.6, z - 0.3, HIT.burst * 1.1, HIT.burstLife * 1.2, turn + 0.7, 0.12);
  if (!o.flesh) splinters(fx, x, y, z, Math.round((o.kill ? HIT.killSplinters : HIT.splinters) * (low ? 0.5 : 1)), o.kill ? 1.25 : 1);
  puffs(fx, x, y + 0.2, z, (o.kill ? 2 : 1) * (low ? 1 : HIT.puffs), 0.55 * k);
  if (o.ship !== false) {
    joltShip(stage, x, z, k);
    bang(fx, x, Math.max(y, SEA_Y) + HIT.bangUp * (o.kill ? 1.15 : 1), z, HIT.bang * (o.kill ? 1.3 : 1));
  }
  if (o.kill) for (let i = 0; i < 3; i++) splashAt(fx, stage, x + Math.cos(turn + i * 2.1) * 1.3, z + Math.sin(turn + i * 2.1) * 1.3, 0.55);
}

/**
 * A ball into the sea at (x, z): the big splash. `size` 1 is a cannonball's (a wreck going down, a drop of
 * wreckage: smaller); at 0.6 and under it is a plain splash with no crown or foam.
 */
export function splashAt(fx: Fx, stage: LifeStage, x: number, z: number, size = 1): void {
  const tall = SPLASH.tall * size, wide = SPLASH.wide * size;
  const life = SPLASH.life * (0.75 + 0.25 * size);
  fx.play('hit-column', columnMesh, life, (t, m) => {
    // Up fast past its height, a moment held, then slumping back as its foot spreads.
    const up = t < 0.16 ? popIn(t / 0.16) : t < 0.42 ? 1 : Math.max(0, 1 - ((t - 0.42) / 0.58) ** 1.5);
    // Squash and stretch: thin as it shoots up, fat as it hangs, fatter as it slumps.
    const spreadOut = (t < 0.16 ? 0.7 + 0.3 * (t / 0.16) : 1) + Math.max(0, t - 0.3) * 0.9;
    place(x, SEA_Y - 0.04 - Math.max(0, t - 0.6) * 0.5 * size, z, spread(x, z, 4) * 6, wide * spreadOut, Math.max(0.01, tall * up), wide * spreadOut, m);
  });
  if (size <= 0.6) {
    wakeRing(stage, x, z, 0.4 * size + 0.2, 3, 1.4);
    return;
  }
  // The crown: fat drops thrown off the column's head, falling back into the sea.
  const drops = rough() ? Math.ceil(SPLASH.drops / 2) : SPLASH.drops;
  for (let i = 0; i < drops; i++) {
    const a = (i / drops) * Math.PI * 2 + spread(x, z, i) * 0.6;
    const out = (1.2 + spread(z, x, i) * 1.1) * size, up = (1.4 + spread(x, z, i + 5) * 1.4) * size;
    const s = (1 + spread(x, z, i + 9) * 0.9) * size;
    fx.play('hit-drop', dropMesh, 1.0, (t, m) => {
      const tt = t * 1.0;
      const y = SEA_Y + tall * 0.82 + up * tt - 6.5 * tt * tt;
      place(x + Math.cos(a) * out * tt, Math.max(SEA_Y - 0.2, y), z + Math.sin(a) * out * tt, 0, s, s * (1 + tt * 0.4), s, m);
    }, 0.1);
  }
  // A round of foam spreads on the water at its foot, sinking away as it goes.
  fx.play('hit-foam', foamMesh, SPLASH.foamLife, (t, m) => {
    const r = SPLASH.foam * size * (0.45 + 0.75 * (1 - (1 - t) ** 2));
    place(x, SEA_Y + 0.02 - t * 0.06, z, 0, r, Math.max(0.01, 1 - t), r, m);
  }, 0.08);
  wakeRing(stage, x, z, 0.55 * size, 3, 1.9);
  wakeRing(stage, x, z, 0.3 * size, 4.4, 2.5);
}

/** A ball on land at (x, y, z): a small burst, clods of earth thrown up, a puff of dust. */
export function thudAt(fx: Fx, x: number, y: number, z: number): void {
  burst(fx, x, y + 0.2, z, HIT.burst * 0.75, HIT.burstLife, spread(x, z, 2) * Math.PI);
  const n = rough() ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = spread(x, z, i) * Math.PI * 2, sp = 0.8 + spread(z, x, i) * 1.2, up = 2.2 + spread(x, z, i + 4) * 1.6;
    fx.play('hit-clod', clodMesh, 0.9, (t, m) => {
      const s = t * 0.9;
      fly(x + Math.cos(a) * sp * s, Math.max(y - 0.1, y + up * s - 6 * s * s), z + Math.sin(a) * sp * s, a, s * 5, s * 4, 1.4, m);
    });
  }
  fx.play('dust', dustPuffMesh, 1.4, (t, m) => {
    const s = (0.9 + t * 1.6) * (1 - t * 0.5);
    place(x, y + t * 0.6, z, 0.4, s, s, s, m);
  });
}

/** A ball on stone: the flash's radius, the chips thrown, the scorch's breadth and the seconds it stays. */
export const STONE = { burst: 1.35, chips: 11, scorch: 2.1, stays: 16 } as const;

/** A ball burst on stone at (x, y, z), on a face looking (nx, nz); `on`: the block of a wall its soot lies on (null: none; left out: a drawn tower's face). */
export function stoneAt(fx: Fx, x: number, y: number, z: number, { nx, nz, r = 9 }: Face, on?: Laid | null): void {
  const ox = x + nx * 0.35, oz = z + nz * 0.35, turn = spread(x, z, 1) * Math.PI;
  burst(fx, ox + nx * 0.5, y + 0.1, oz + nz * 0.5, STONE.burst, HIT.burstLife * 1.15, turn);
  const n = rough() ? 5 : STONE.chips;
  for (let i = 0; i < n; i++) {
    // Off the face, to both sides of it, up and then a long way down.
    const side = (spread(x, z, i) - 0.5) * 4.4, out = 1.6 + spread(z, x, i + 2) * 2.4, up = 1.2 + spread(x, z, i + 6) * 3.4;
    const s = 0.8 + spread(z, x, i + 9) * 1.3, a = spread(x, z, i + 12) * 6;
    fx.play('stone-chip', chipMesh, 1.5, (t, m) => {
      const q = t * 1.5;
      fly(ox + (nx * out - nz * side) * q, Math.max(SEA_Y - 0.4, y + up * q - 6.2 * q * q), oz + (nz * out + nx * side) * q, a + q * 6, q * 8, q * 5, s * (t > 0.85 ? (1 - t) / 0.15 : 1), m);
    });
  }
  for (let i = 0; i < (rough() ? 2 : 4); i++) {
    const side = (i - 1.5) * 0.55;
    fx.play('dust', dustPuffMesh, 1.9 + i * 0.15, (t, m) => {
      const s = Math.max(0.01, (0.9 + t * 2) * (1 - t ** 3));
      place(ox + nx * (0.3 + t * 1.3) - nz * side * (1 + t), y - 0.1 - t * (0.5 + i * 0.25), oz + nz * (0.3 + t * 1.3) + nx * side * (1 + t), i * 1.6, s, s * 0.9, s, m);
    }, 0.04 + i * 0.05);
  }
  // The scorch: flat on the face, turned as it looks; it shrinks to nothing at the last.
  // (No wider than the wall it is on has room for: its edges would stand off a slim tower.)
  // (Platform 37) On a wall of blocks: on its block, while that stands.
  if (on === null) return;
  const yaw = Math.atan2(nx, nz), wide = on?.wide ?? Math.min(STONE.scorch, r * 1.15), off = on ? 0.03 : r < 2 ? 0.07 : 0.16;
  const at = on ?? { x, y, z };
  fx.play(on ? LAID : 'stone-scorch', scorchMesh, STONE.stays, (t, m) => {
    const s = on && !on.stands() ? 0 : wide * Math.min(1, t * STONE.stays * 9) * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) ** 2 : 1);
    place(at.x + nx * off, at.y, at.z + nz * off, yaw, Math.max(0.01, s), Math.max(0.01, s), 1, m);
  });
}

/** A foe's or her fleet's ball stopped by what stood in its way (./arc.ts `stopBall`). */
export function stopAt(fx: Fx, stage: LifeStage, x: number, z: number, stop: Stopped): void {
  if (stop.stone) stoneAt(fx, x, stop.y, z, stop.stone, stop.stone.r === undefined ? laidOn(stage, x, stop.y, z, stop.stone) : undefined);
  else thudAt(fx, x, stop.y, z);
}

/** Everything a hit and a splash draw, made ready before the first (a drawing's first use costs a long frame). */
export function warmHits(fx: Fx): void {
  fx.warm('hit-burst', burstMesh);
  fx.warm('hit-bang', bangMesh);
  fx.warm('hit-column', columnMesh);
  fx.warm('hit-drop', dropMesh);
  fx.warm('hit-foam', foamMesh);
  fx.warm('stone-chip', chipMesh);
  fx.warm('stone-scorch', scorchMesh);
  fx.warm(LAID, scorchMesh);
}

// ── the struck ship's shake ──

interface Jolt {
  x: number;
  z: number;
  amp: number;
  /** The drawings' seconds when it struck (NaN until the first drawing to ask stamps it). */
  t: number;
}

const jolts = new WeakMap<object, Jolt[]>();

/** A hit at (x, z): the ships there shake (`amp` 1 a ball's; a kill's more). */
export function joltShip(stage: object, x: number, z: number, amp = 1): void {
  let list = jolts.get(stage);
  if (!list) jolts.set(stage, (list = []));
  if (list.length >= 8) list.shift();
  list.push({ x, z, amp, t: NaN });
}

/**
 * Adds the shake of any hit near (x, z) to a ship's swell, at the drawings' clock `seconds` (signals.time.seconds):
 * a quick roll, a nod and a dip, dying away over JOLT.life. And how far
 * a rope holds it over (`leanShips`). Nothing near: `out` as it was.
 */
export function joltOf(stage: object, x: number, z: number, seconds: number, out: Swell): Swell {
  leanOf(stage, x, z, out);
  const list = jolts.get(stage);
  if (!list || list.length === 0) return out;
  for (let i = 0; i < list.length; i++) {
    const j = list[i]!;
    if (Number.isNaN(j.t)) j.t = seconds;
    const age = seconds - j.t;
    if (age < 0 || age > JOLT.life) continue;
    const d = Math.hypot(x - j.x, z - j.z);
    if (d > JOLT.reach) continue;
    const k = j.amp * (1 - d / JOLT.reach) * Math.exp(-age * 6);
    out.roll += JOLT.roll * k * Math.sin(age * 24);
    out.pitch += JOLT.pitch * k * Math.sin(age * 19 + 1.2);
    out.heave -= JOLT.dip * k * Math.sin(Math.min(Math.PI, age * 14));
  }
  // (Old ones let go as they pass, so the list stays short.)
  while (list.length && !Number.isNaN(list[0]!.t) && seconds - list[0]!.t > JOLT.life) list.shift();
  return out;
}

// ── a ship dragged over (Fighting 27b) ──

/** A ship held over by something that pulls at it: told every frame while it is, by where it lies. */
export interface Lean {
  x: number;
  z: number;
  /** Radians, as a ship's drawing takes them (its own bow is +z). */
  roll: number;
  pitch: number;
  heave: number;
}
const leans = new WeakMap<object, readonly Lean[]>();
export function leanShips(stage: object, list: readonly Lean[]): void {
  leans.set(stage, list);
}
/** Within this of where it was said to lie, it is that ship (columns). */
const LEAN_NEAR = 1.2;
function leanOf(stage: object, x: number, z: number, out: Swell): void {
  const list = leans.get(stage);
  if (!list) return;
  for (const l of list) {
    if (Math.abs(l.x - x) > LEAN_NEAR || Math.abs(l.z - z) > LEAN_NEAR) continue;
    out.roll += l.roll;
    out.pitch += l.pitch;
    out.heave += l.heave;
    return;
  }
}

/** (Tests) The shakes told on a stage now. */
export function joltsOf(stage: object): readonly { x: number; z: number; amp: number }[] {
  return jolts.get(stage) ?? [];
}

