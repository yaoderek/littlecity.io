// The opening film's one clock (Slice 07, 09). Pure. Owner: Slice.
//
//   0 to 14.7 s    the night: black water, one lantern; the great lamp's beam passes three times, and goes out
//   14.7 to 36.5    the storm, one unbroken way of the eye through twelve pictures (./way.ts), until one wave stands over her
//   36.5 to 40.9    it falls and carries her: through the foam, up the sand, and back off it
//   to 47.4        the game's own morning; the words; down to the town
//
// The morning is the game's own beach and Home's own hand-over, on its own clock (../beats.ts OPENING, fourteen seconds): `shore` says
// where that clock stands. Under the night and the storm it waits at the moment the foam is taken off it.

import { OPENING } from '../beats';
import { AT } from './way';

export const FILM = {
  night: AT.wind,
  /** The foam is over everything. */
  white: AT.white,
  /** It draws back from… to… */
  wash: [38.1, 40.9],
  /** The eye comes down to the town from here. */
  down: 44.7,
  length: 47.4,
  noSkip: 1,
} as const;
/** The beach's clock while the foam is over it, and once the eye comes down. */
const LIES = [10.02, 10.3] as const;

export function shore(t: number): number {
  if (t <= FILM.wash[0]) return LIES[0];
  if (t < FILM.down) return LIES[0] + ((LIES[1] - LIES[0]) * (t - FILM.wash[0])) / (FILM.down - FILM.wash[0]);
  return Math.min(OPENING.length, LIES[1] + ((OPENING.length - LIES[1]) * (t - FILM.down)) / (FILM.length - FILM.down));
}

/** The two leave her side for the fire: their line has gone. */
export const LEAVE = 44.1;
/** The title is written from… to…; all of it is gone by. */
export const TITLE = { from: 41.7, to: 43.1, go: 45.3, gone: 46.1 } as const;

/** The words: when each begins to be written, how long the hand takes, when it is washed away. */
export const WORDS = [
  { key: 'opening.light', from: 1.5, write: 1.5, gone: 6.9 },
  { key: 'opening.from', from: 7.7, write: 1, gone: 11.4 },
  { key: 'opening.out', from: 13.1, write: 0.5, gone: 15.2 },
  { key: 'opening.ashore', from: 39.9, write: 0.9, gone: 43.4 },
  { key: 'opening.again', from: 44, write: 0.6, gone: 45.75 },
] as const;

/** Reduced motion: the night, no storm and no rushing foam: it goes softly over (`paper` seconds) to the beach (from `on`); the words are the film. Where the film stands `s` seconds in; `white`: how far it has gone over. */
export const CALM = { hold: AT.wind - 0.1, out: 16.4, paper: 1.6, on: 39.5 } as const;
export function calmly(s: number): { t: number; white: number } {
  if (s < CALM.out) return { t: Math.min(s, CALM.hold), white: 0 };
  if (s < CALM.out + CALM.paper) return { t: CALM.hold, white: (s - CALM.out) / CALM.paper };
  return { t: CALM.on + (s - CALM.out - CALM.paper), white: 0 };
}

/**
 * A tap or a key (after the first second): seconds until the foam is over the picture, until it is drawn off the beach, and then until the
 * eye stands over the town and the game is handed over. No words, no title.
 */
export const SKIP = { close: 0.35, off: 1.45, town: 1.95 } as const;
/** Where the film stands `k` seconds after a tap at `from`; `white`: how far the foam (less motion: the beach) has come over it. */
export function skipped(from: number, k: number, less = false): { t: number; white: number } {
  const first = FILM.white + 0.2, [, bare] = FILM.wash, pace = (bare - first) / (SKIP.off - SKIP.close);
  if (from < FILM.white) {
    if (k < SKIP.close) return { t: Math.min(from + k, FILM.white - 0.001), white: k / SKIP.close };
    k -= SKIP.close;
    from = less ? bare : first;
  }
  if (from < bare) {
    if (from + k * pace < bare) return { t: from + k * pace, white: 0 };
    k -= (bare - from) / pace;
    from = bare;
  }
  // (Even on the beach's own clock, whose eye is slow to leave and slow to come to rest.)
  const b = shore(from) + (k * (OPENING.length - shore(bare))) / SKIP.town;
  if (b >= OPENING.length) return { t: FILM.length, white: 0 };
  return { t: b < LIES[1] ? FILM.wash[0] + ((b - LIES[0]) / (LIES[1] - LIES[0])) * (FILM.down - FILM.wash[0]) : FILM.down + ((b - LIES[1]) / (OPENING.length - LIES[1])) * (FILM.length - FILM.down), white: 0 };
}
