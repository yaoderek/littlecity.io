// The opening film's one clock (Slice 07). Pure. Owner: Slice.
//
//   0 to 14.8 s    the night: black water, one lantern; the great lamp's beam passes three times, and goes out (./night.ts)
//   14.8 to 28.8   the storm, in cuts, until one wave stands over her and falls (./storm.ts)
//   28.8 to 35.4   the paper white, and silence; the game's own morning washed in over it; the title; down to the town
//
// The morning is the game's own beach and Home's own hand-over, on its own clock (../beats.ts OPENING, fourteen seconds): `shore` says
// where that clock stands. Under the night and the storm it waits at the moment the paper is taken off it.

import { NIGHT } from './night';
import { STORM_AT } from './storm';
import { OPENING } from '../beats';

export const FILM = {
  night: NIGHT.end,
  white: STORM_AT.end,
  /** The paper is washed away from… to… */
  wash: [29.5, 31.3],
  /** The eye comes down to the town from here. */
  down: 32.7,
  length: 35.4,
  noSkip: 1,
} as const;
/** The beach's clock while the paper is over it, and once the eye comes down. */
const LIES = [10.02, 10.3] as const;

export function shore(t: number): number {
  if (t <= FILM.wash[0]) return LIES[0];
  if (t < FILM.down) return LIES[0] + ((LIES[1] - LIES[0]) * (t - FILM.wash[0])) / (FILM.down - FILM.wash[0]);
  return Math.min(OPENING.length, LIES[1] + ((OPENING.length - LIES[1]) * (t - FILM.down)) / (FILM.length - FILM.down));
}
/** Reduced motion: the night from its second pass, no storm at all, the morning. Where the film stands `s` seconds in; `white`: the paper coming. */
export const CALM = { from: 6.6, out: 13.6, paper: 1.2 } as const;
export function calmly(s: number): { t: number; white: number } {
  const t = CALM.from + s;
  if (t < CALM.out) return { t, white: 0 };
  if (t < CALM.out + CALM.paper) return { t, white: (t - CALM.out) / CALM.paper };
  return { t: FILM.white + (t - CALM.out - CALM.paper), white: 0 };
}
