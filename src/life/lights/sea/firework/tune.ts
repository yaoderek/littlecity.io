// How the firework rocket flies (Fighting 41): the missile's own flight and pilot (../missile), with these numbers. A third
// of its speed and nimbler, it throws its own nose about, and burns out in under six seconds. Pure. Owner: Fighting.

import { SEA_Y } from '@/core/grid';
import { FLIGHT, type Tune } from '../missile/flight';

export const ROCKET: Tune = {
  ...FLIGHT,
  speed: 20,
  boost: 29,
  gather: 0.3,
  kick: { speed: 27, until: 0.9, gather: 0.12 },
  surge: 0.25,
  // (Never the speed of sound.)
  boom: { at: 999, again: 998 },
  turn: 150,
  lift: 118,
  answer: 0.07,
  mouse: 0.15,
  mouseMost: 210,
  bank: 1.3,
  fuel: 5.6,
  thirst: 1.25,
  drop: 60,
  climb: 0.45,
  rise: 74,
  high: 34,
  wobble: 15,
};

/** Where it stands lit on her deck: this share of her length aft of her middle, this far outboard of her side, this high (world units). */
export const RAIL = { aft: 0.18, out: 0.12, y: SEA_Y + 0.85 } as const;

/** The pilot's part (../missile/pilot.ts `PILOT` is the missile's). */
export const RIDE = {
  /** The fuse: this long, and at most this much more while what lies ahead is made ready. */
  breath: 1,
  hold: 2,
  join: 0.5,
  dip: { back: 5.6, up: 3.1, pitch: -17 },
  back: 2.5,
  over: 0.5,
  fov: 66,
  wide: 80,
  left: 1.2,
  slow: 0.55,
  /** Its shell is watched so long, from so far off and so high. */
  watch: 3.5,
  off: 21,
  up: 3.2,
} as const;

/** The colours of its shell, one after another: the great round, its heart, the crackle after. */
export const SHELLS = [
  ['#ffb347', '#fff1b8', '#ff6a5a'],
  ['#ff6f9f', '#ffe27a', '#ffffff'],
  ['#6fd6ff', '#ffffff', '#ffd45e'],
  ['#8fe07a', '#fff0a0', '#ff8f5a'],
  ['#c79bff', '#ffd1ea', '#8fe9ff'],
] as const;
