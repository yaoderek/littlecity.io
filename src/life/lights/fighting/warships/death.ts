// (Look 10) How each of the enemy's warships takes its hurts and how it ends: pure numbers and curves, seconds since it was
// beaten (the whole of it lasts the plan's `down`). ./warship.draw.ts plays it. Owner: Look.
//
//   battleship  her turrets go one after another; her magazine; her back breaks between the bridge and the funnels. The after
//               half rolls over and is gone; the fore half stands up on end, taller than any ship, hangs there, and goes down
//   cruiser     a turret thrown off, the after magazine; she lies over on her side and goes stern first, her bow the last
//   firstrate   her masts go by the board, her powder catches; she heels over and slides under by the stern
//   gunboat     blown in two, the halves shut like a knife, stand a moment, and slip under
//   dart        thrown out of the water head over heels

import type { Vec3 } from '@/core/mat4';
import { WARSHIPS, type WarshipKind } from '@/parts/actors/ships/warships/plan';

/** Hurt all through (1): how far she lies over (radians), how deep she settles, how far her stern (over 0) or bow goes down; her fires' size. */
export const HURT: Record<WarshipKind, { list: number; settle: number; trim: number; flame: number }> = {
  dart: { list: 0.1, settle: 0.04, trim: 0.02, flame: 0.8 },
  gunboat: { list: 0.16, settle: 0.1, trim: -0.05, flame: 1.1 },
  cruiser: { list: 0.13, settle: 0.24, trim: -0.028, flame: 2.1 },
  battleship: { list: 0.1, settle: 0.34, trim: 0.018, flame: 3 },
  firstrate: { list: 0.13, settle: 0.26, trim: -0.02, flame: 2.2 },
};
/** Where she burns, in the order the fires start. */
export const FIRES: Record<WarshipKind, readonly Vec3[]> = {
  dart: [[0, 0.3, -0.3]],
  gunboat: [[0.2, 0.42, -1.3], [-0.2, 0.44, 0.5]],
  cruiser: [[-0.95, 0.95, -1.6], [0.9, 0.98, 1.9], [0.5, 0.88, -3.6], [-0.4, 1.05, 5.3]],
  battleship: [[1.55, 1.3, -1.2], [-1.5, 1.33, 2.4], [-0.9, 1.2, -5.95], [0.6, 1.5, 8.9]],
  firstrate: [[0.6, 1.62, -0.6], [-0.6, 1.62, 2.2], [0.5, 2.3, -3], [-0.4, 2.15, 4.7]],
};

/** How a part leaves her: thrown high on a blast of its own, thrown by hers, or simply over. */
export type Off = 'high' | 'low' | 'over';
export interface Beat {
  at: number;
  /** A blast there (her frame), `big` times a mortar's; `shake`: how hard it is felt. */
  blast?: Vec3;
  big?: number;
  shake?: number;
  /** How many times sooner than the great ships' its smoke clears: a small ship is hidden by its own. */
  clears?: number;
  off?: string;
  how?: Off;
  breaks?: boolean;
  splash?: Vec3;
}
export const DEATHS: Record<WarshipKind, readonly Beat[]> = {
  dart: [{ at: 0, blast: [0, 0.2, -0.6], big: 0.24, clears: 4, shake: 0.3 }, { at: 1.35, splash: [0, 0, 0], big: 0.9 }],
  gunboat: [
    { at: 0, blast: [0, 0.4, -0.4], big: 0.3, shake: 0.6, clears: 4, breaks: true },
    { at: 0.05, off: 'gun', how: 'low' },
    { at: 4.5, splash: [0, 0, 0.2], big: 0.9 },
  ],
  cruiser: [
    { at: 0, blast: [0, 1.4, 4.15], big: 0.6, shake: 0.5 },
    { at: 0.25, off: 'turret-b' },
    { at: 1.1, blast: [0, 1, -4], big: 1.15, shake: 1.2 },
    { at: 1.15, off: 'turret-y' },
    { at: 2, off: 'funnel-2', how: 'over' },
    { at: 2.9, off: 'funnel-1', how: 'over' },
    { at: 6.6, splash: [0, 0, 4], big: 1.6 },
  ],
  battleship: [
    { at: 0, blast: [0, 1.6, 6.5], big: 0.7, shake: 0.6 },
    { at: 0.25, off: 'turret-b' },
    { at: 0.8, blast: [0, 1.5, -7.3], big: 0.8, shake: 0.8 },
    { at: 0.85, off: 'turret-y' },
    // Her magazine.
    { at: 1.6, blast: [0, 1.6, -0.1], big: 1.75, shake: 2, breaks: true },
    { at: 1.7, off: 'turret-a' },
    { at: 1.8, off: 'turret-p1' },
    { at: 1.9, off: 'turret-s2' },
    { at: 2.7, off: 'funnel-1', how: 'over' },
    { at: 3.4, off: 'funnel-2', how: 'over' },
    { at: 4.3, off: 'bridge', how: 'over' },
    { at: 4.6, blast: [0, 1.4, -6.5], big: 0.6, shake: 0.4 },
    { at: 7.4, splash: [0, 0, -6], big: 1.8 },
    { at: 10.2, splash: [0, 0, 2.6], big: 2.6 },
  ],
  firstrate: [
    { at: 0, off: 'mast-2', how: 'over' },
    { at: 0.9, off: 'mast-3', how: 'over' },
    { at: 1.7, blast: [0, 1.8, -0.4], big: 1.25, shake: 1.3 },
    { at: 1.8, off: 'mast-1', how: 'over' },
    { at: 2.9, off: 'mast-4', how: 'over' },
    { at: 7.6, splash: [0, 0, 3.5], big: 1.7 },
  ],
};

const ease = (t: number, a: number, b: number): number => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** From nought at `a`, faster and faster: 1 at `b`, and on. */
const falls = (t: number, a: number, b: number): number => (Math.max(0, t - a) / (b - a)) ** 2;

interface Lie {
  drop: number;
  pitch: number;
  roll: number;
}
export interface End extends Lie {
  /** Her fore and after halves, once she has broken: each about a point `about` along her. */
  halves?: readonly [Lie & { about: number }, Lie & { about: number }];
}
const AFLOAT: End = { drop: 0, pitch: 0, roll: 0 };

/** How she lies `t` seconds into her end (below nought: she has not been beaten), beside how she lay. `side`: the way she goes over. */
export function poseOf(kind: WarshipKind, t: number, side: number): End {
  if (t < 0) return AFLOAT;
  const top = WARSHIPS[kind].top;
  switch (kind) {
    case 'dart': {
      const u = Math.min(1, t / 1.35);
      return { drop: -3.3 * 4 * u * (1 - u) + 1.4 * falls(t, 1.35, 2.8), pitch: 2.9 * u ** 0.8, roll: side * 0.9 * u };
    }
    case 'gunboat':
      return {
        ...AFLOAT,
        halves: [
          { about: 0.3, pitch: 1.3 * ease(t, 0.2, 2.2), roll: side * 0.3 * ease(t, 0, 2.4), drop: 3 * falls(t, 2.9, 4.9) },
          { about: -0.9, pitch: -1.15 * ease(t, 0.3, 2.4), roll: -side * 0.4 * ease(t, 0, 2.4), drop: 3 * falls(t, 2.4, 4.4) },
        ],
      };
    case 'cruiser':
      return { drop: 0.5 * ease(t, 1, 4) + 7.5 * falls(t, 3.6, 7.8), pitch: 0.95 * ease(t, 1.8, 6.6), roll: side * 1.1 * ease(t, 1.1, 5.2) };
    case 'firstrate':
      return { drop: 0.5 * ease(t, 1.5, 4) + (top * 0.62) * falls(t, 4, 8.8), pitch: 0.5 * ease(t, 2.4, 7.4), roll: side * 0.95 * ease(t, 1.2, 6) };
    case 'battleship': {
      const up = 1.36 * ease(t, 2.1, 6.4), hang = 0.05 * Math.sin((t - 6.4) * 1.9) * ease(t, 6.2, 6.9);
      return {
        ...AFLOAT,
        halves: [
          { about: 2.6, pitch: up + hang, roll: side * 0.4 * ease(t, 3, 8), drop: 1.2 * ease(t, 1.9, 5) + 10.5 * falls(t, 7.6, 10.7) },
          { about: -6, pitch: -0.52 * ease(t, 1.9, 4.6), roll: -side * 1.35 * ease(t, 2.6, 6.2), drop: 0.6 * ease(t, 1.9, 4) + 6 * falls(t, 4.2, 7.6) },
        ],
      };
    }
  }
}
