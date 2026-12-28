// (Fighting 47) What the Harpooners do besides the harpoon. Pure numbers and shapes; done by ./harpooners.rules.ts, drawn by
// ./harpooners.show.ts. Owner: Fighting.
//
// Derek, 2026-12-27: "ridiculously weak... actually a formidable opponent that you're scared of... they look like boss ships".
//
//   the ram        it stands off, comes round bow on, and its lane lies on the water while it gathers itself; then it runs down
//                  it, faster than anything sails. Struck, a ship loses a good share of its hull and is thrown aside; missed, it
//                  runs past and wallows: her chance. Its winch broken as it comes, it breaks off
//   the broadside  the big ones': lying side on it lays a row of rounds along the water where she will be; its guns go down its
//                  side one after another, and the balls fall into the rounds as they close
//
// Each has its turn (`TURNS`), one thing at a time on her, whoever of them does it, and never one she could not sail out of.

import { directionOf, type HullBox } from '@/empire/voyage/sailing';
import type { PirateKind } from './band';

export const RAM = {
  /** Water between the hulls it needs for its run, and the most it runs from; seconds it tries to win that room. */
  from: 7,
  most: 17,
  tries: 7,
  /** Seconds its lane lies on the water (times ../wonder-fights/fights.ts `slowness`). */
  sign: 2.4,
  /** Columns a second down the lane, how fast it gathers that (seconds), and how far past her it runs. */
  pace: 10,
  gathers: 0.5,
  past: 7,
  /** Most degrees off its bow the lane is laid. */
  bow: 24,
  /** Of the struck ship's hull. */
  share: { hunter: 0.22, big: 0.28, flagship: 0.34 } as Readonly<Record<PirateKind, number>>,
  /** She is thrown: columns a second, degrees a second, seconds. */
  throws: 6,
  spin: 34,
  lasts: 0.55,
  /** Seconds it wallows: after a miss, after a hit, run aground. */
  missed: 3.6,
  struck: 1.6,
  aground: 5.5,
} as const;

export const SALVO = {
  /** Its balls, columns between two rounds, and a round's size. */
  balls: { hunter: 0, big: 4, flagship: 6 } as Readonly<Record<PirateKind, number>>,
  apart: 2.1,
  r: 1.2,
  /** Middle to middle it fires from, and most degrees off its beam. */
  reach: 17,
  beam: 38,
  /** Seconds from the rounds on the water to the first ball down; its guns go this long before; between two balls. */
  sign: 2.2,
  flies: 1,
  ripple: 0.11,
  /** A ball's share of her hull (a hit at the least), and the most a whole broadside takes of it. */
  share: 0.09,
  most: 0.3,
} as const;

/** What each does, in turn. */
export type Turn = 'lance' | 'ram' | 'salvo';
export const TURNS: Readonly<Record<PirateKind, readonly Turn[]>> = {
  hunter: ['lance', 'ram'],
  big: ['lance', 'salvo', 'ram', 'salvo'],
  flagship: ['salvo', 'lance', 'salvo', 'ram'],
};
/** Seconds near her in which its turn does not come off, before it goes on to the next. */
export const TRIES = 11;
/** Seconds of calm on her after a blow lands, before the next is laid. */
export const CALM = 0.9;

export interface Ram {
  /** Seconds its lane has lain, of how many; then how far it has run, of how far. */
  pt: number;
  for: number;
  run: number;
  of: number;
  /** Its middle as the lane was laid, the way it runs, and half the lane's width. */
  x: number;
  z: number;
  ux: number;
  uz: number;
  half: number;
  on: string;
}
export interface Fall {
  x: number;
  z: number;
  /** Seconds after the rounds were laid it falls. */
  at: number;
  /** Where its gun stands down its side (−1 stern to 1 bow). */
  gun: number;
  fired: boolean;
  down: boolean;
}
export interface Salvo {
  pt: number;
  on: string;
  falls: Fall[];
  /** Hits it has done, by ship. */
  struck: Record<string, number>;
}

/** The rounds of a broadside about (x, z), in a row along `heading`: what she sails along, or its own keel. */
export function rowAt(x: number, z: number, heading: number, n: number, sign: number): Fall[] {
  const [fx, fz] = directionOf(heading);
  return Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * SALVO.apart;
    return { x: x + fx * d, z: z + fz * d, at: sign + i * SALVO.ripple, gun: n > 1 ? (i / (n - 1)) * 2 - 1 : 0, fired: false, down: false };
  });
}

/** Whether a round's edge touches a hull. */
export function roundOn(b: Readonly<HullBox>, x: number, z: number, r: number): boolean {
  const [fx, fz] = directionOf(b.heading), dx = x - b.x, dz = z - b.z;
  const along = Math.max(0, Math.abs(dx * fx + dz * fz) - b.long / 2), across = Math.max(0, Math.abs(dz * fx - dx * fz) - b.beam / 2);
  return Math.hypot(along, across) <= r;
}
