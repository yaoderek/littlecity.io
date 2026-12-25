// The opening film's one clock (Slice 07, 09). Pure. Owner: Slice.
//
//   0 to 14.7 s    the night: black water, one lantern; the great lamp's beam passes three times, and goes out
//   14.7 to 35      the storm, one unbroken way of the eye through twelve pictures (./way.ts), until one wave stands over her
//   35 to 39.6      it falls behind her and carries her in, and the game's own beach is there (./landing.ts)
//   to 44.9        the game's own morning; the title; down to the town
//
// The morning is the game's own beach and Home's own hand-over, on its own clock (../beats.ts OPENING, fourteen seconds): `shore` says
// where that clock stands. Under the night and the storm it waits as the last wash is about to come up the sand; that wash is the wave's own.

import { OPENING } from '../beats';
import { AT } from './way';

export const FILM = {
  night: AT.wind,
  /** The game's picture is drawn again under the film's, before any of it is seen. */
  under: AT.falls + 0.3,
  /** She touches the sand; her hull is the game's own; the last of what is drawn is gone. */
  touch: AT.falls + 2.7,
  hers: AT.falls + 3.55,
  sand: AT.falls + 4.6,
  /** The eye comes down to the town from here. */
  down: 42.2,
  length: 44.9,
  noSkip: 1,
} as const;
/** The beach's clock: before the wash; when it has left her where she lies; once the eye comes down. */
const LIES = [8.86, 10.15, 10.3] as const;
const between = (a: number, b: number, k: number): number => a + (b - a) * Math.min(1, Math.max(0, k));

export function shore(t: number): number {
  if (t < FILM.sand) return between(LIES[0], LIES[1], (t - FILM.touch) / (FILM.sand - FILM.touch));
  if (t < FILM.down) return between(LIES[1], LIES[2], (t - FILM.sand) / (FILM.down - FILM.sand));
  return between(LIES[2], OPENING.length, (t - FILM.down) / (FILM.length - FILM.down));
}

/** The two climb out of her from here, each so long after the other; and leave her side for the fire. */
export const OUT = { from: FILM.hers + 0.25, each: 0.3, long: 0.6 } as const;
export const LEAVE = 41.9;
/** The title is written from… to…; all of it is gone by. */
export const TITLE = { from: 39.7, to: 41, go: 42.8, gone: 43.6 } as const;

/** Reduced motion: the night, and no storm: it goes softly over (`paper` seconds) to the beach (from `on`). Where the film stands `s` seconds in; `white`: how far it has gone over. */
export const CALM = { hold: AT.wind - 0.1, out: 14.8, paper: 1.6, on: FILM.sand - 0.2 } as const;
export function calmly(s: number): { t: number; white: number } {
  if (s < CALM.out) return { t: Math.min(s, CALM.hold), white: 0 };
  if (s < CALM.out + CALM.paper) return { t: CALM.hold, white: (s - CALM.out) / CALM.paper };
  return { t: CALM.on + (s - CALM.out - CALM.paper), white: 1 };
}

/** A tap or a key (after the first second): seconds until what is drawn has gone softly over to the beach, and then until the eye stands over the town and the game is handed over. No title. */
export const SKIP = { over: 0.45, in: 1.15, town: 2.2 } as const;
/** Where the film stands `k` seconds after a tap at `from`; `white`: how far the beach has come through it. */
export function skipped(from: number, k: number): { t: number; white: number } {
  // (The beach is in the picture already: she is brought in, only sooner.)
  if (from >= FILM.under && from < FILM.sand) {
    const all = Math.min(SKIP.in, FILM.sand - from);
    if (k < all) return { t: from + ((FILM.sand - from) * k) / all, white: 0 };
    k -= all;
    from = FILM.sand;
  }
  const bare = from < FILM.sand;
  if (bare && k < SKIP.over) return { t: Math.min(from + k * 0.5, FILM.sand - 0.001), white: k / SKIP.over };
  // (Even on the beach's own clock, whose eye is slow to leave and slow to come to rest.)
  const b = shore(bare ? FILM.sand : from) + ((bare ? k - SKIP.over : k) * (OPENING.length - LIES[1])) / SKIP.town, white = bare ? 1 : 0;
  if (b >= OPENING.length) return { t: FILM.length, white };
  return { t: b < LIES[2] ? between(FILM.sand, FILM.down, (b - LIES[1]) / (LIES[2] - LIES[1])) : between(FILM.down, FILM.length, (b - LIES[2]) / (OPENING.length - LIES[2])), white };
}
