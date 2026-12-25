// Where the shipwrecked off the harbour's tip have everything (Sea 46): their wreck across the reef, the highest rock with
// the lantern, the two below it, their cannon, and where she comes alongside. Pure. Owner: Sea.

import { directionOf, headingOf, hullFits, type Solid } from '@/empire/voyage/sailing';

export interface RescueRocks {
  x: number;
  z: number;
  reef: readonly { x: number; z: number }[];
  high: { x: number; z: number };
  /** The way along the reef toward the channel (a yaw). */
  yaw: number;
}

export interface P {
  x: number;
  z: number;
}

export interface Lay {
  /** Along the reef toward the channel, and across it. */
  d: P;
  n: P;
  high: P;
  /** The two below, and their cannon beside the first. */
  low: [P, P];
  gun: P;
  /** The hull's middle, over the reef's far end; her fallen mast's foot. */
  hull: P & { yaw: number };
  mast: P & { yaw: number };
  /** Reef columns with nobody on them and no hull over them: heaped with rocks. */
  heaps: P[];
}

export function layRescue(f: RescueRocks): Lay {
  const d = { x: Math.sin(f.yaw), z: Math.cos(f.yaw) }, n = { x: d.z, z: -d.x };
  const high = { x: f.high.x + 0.5, z: f.high.z + 0.5 };
  const at = (along: number, across: number): P => ({ x: high.x + d.x * along + n.x * across, z: high.z + d.z * along + n.z * across });
  const hullAt = at(-3, 0.15), low: [P, P] = [at(-0.95, 1), at(-1, -0.95)], gun = at(-1.05, 0.2);
  const heaps = f.reef
    .map((c) => ({ x: c.x + 0.5, z: c.z + 0.5 }))
    .filter((c) => [high, ...low].every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 0.8) && Math.abs((c.x - hullAt.x) * n.x + (c.z - hullAt.z) * n.z) > 0.6);
  return { d, n, high, low, gun, hull: { ...hullAt, yaw: f.yaw + 0.32 }, mast: { ...at(-2.1, 0.1), yaw: f.yaw + 0.5 }, heaps };
}

/** Columns off the highest rock's middle she lies while they come aboard: near enough to step over, clear of the stones at its foot. */
const NEAR = 1.7, FAR = 5;

/**
 * Where she lies alongside, coming from `her` in one straight glide with nothing in her way; her side to them. Null: no such
 * place from here (she stays where she is).
 */
export function alongside(lay: Lay, solid: Solid, her: P & { heading: number }): (P & { heading: number }) | null {
  let best: (P & { heading: number }) | null = null, least = Infinity;
  const turn = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, u = { x: Math.sin(a), z: Math.cos(a) };
    // (Not across their own wreck.)
    if (u.x * lay.d.x + u.z * lay.d.z < -0.35) continue;
    for (let r = NEAR; r <= FAR; r += 0.25) {
      const x = lay.high.x + u.x * r, z = lay.high.z + u.z * r;
      const one = headingOf(u.z, -u.x), two = one + 180, heading = Math.abs(turn(her.heading, one)) <= Math.abs(turn(her.heading, two)) ? one : two;
      if (!hullFits(solid, x, z, heading)) continue;
      const t = turn(her.heading, heading), cost = Math.hypot(x - her.x, z - her.z) + r * 2.5 + Math.abs(t) / 60;
      let clear = cost < least;
      for (let i = 1; clear && i < 16; i++) clear = hullFits(solid, her.x + ((x - her.x) * i) / 16, her.z + ((z - her.z) * i) / 16, her.heading + (t * i) / 16);
      if (clear) [best, least] = [{ x, z, heading: her.heading + t }, cost];
      break;
    }
  }
  return best;
}

/** How far off the Great Lighthouse is drawn as it is seen from the rocks. */
export const GREAT_OFF = 46;
/**
 * The way to the Great Lighthouse as it is seen from the rocks: turned aside as little as it takes for its upper half to stand
 * clear of the land (`top`: a column's height in the world, its trees with it).
 */
export function clearWay(top: (x: number, z: number) => number, from: P, to: P): P {
  const a0 = Math.atan2(to.x - from.x, to.z - from.z);
  for (let k = 0; k <= 30; k++)
    for (const s of k ? [1, -1] : [1]) {
      const a = a0 + (k * s * 3 * Math.PI) / 180;
      let clear = true;
      for (let r = 5; clear && r < GREAT_OFF; r++) for (const w of [-0.04, 0, 0.04]) if ((top(from.x + Math.sin(a + w) * r, from.z + Math.cos(a + w) * r) - 2.2) / (r + 4) > 0.14) clear = false;
      if (clear) return { x: Math.sin(a), z: Math.cos(a) };
    }
  return { x: Math.sin(a0), z: Math.cos(a0) };
}

/** Where the barrels to try the cannon on float: open water off her, away from the land and clear of the rocks. */
export function barrelsBy(solid: Solid, her: P & { heading: number }, rocks: P, n: number): P[] {
  const out: P[] = [];
  const open = (x: number, z: number): boolean => [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => !solid(x + a!, z + b!));
  const away = Math.atan2(her.x - rocks.x, her.z - rocks.z), [hx, hz] = directionOf(her.heading), bow = Math.atan2(hx, hz);
  for (const off of [0.35, -0.35, 0.8, -0.8, 1.3, -1.3, 0])
    for (const from of [bow, away])
      for (const r of [7, 8.5, 6]) {
        if (out.length >= n) return out;
        const a = from + off, x = her.x + Math.sin(a) * r, z = her.z + Math.cos(a) * r;
        if (!open(x, z) || Math.hypot(x - rocks.x, z - rocks.z) < 4.5 || out.some((p) => Math.hypot(p.x - x, p.z - z) < 2)) continue;
        out.push({ x, z });
      }
  return out;
}
