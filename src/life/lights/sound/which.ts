// Which music plays when (Look 05): plain rules, no sound in them. Owner: Look.
//
//   the place    home, sailing, each by day or by night, the deep (or a storm). A change is believed only once it has lasted a while,
//                so a look away or a hop across a shelf's edge does not turn the music over.
//   the fight    is only tension while a gun is laid on her and nobody has fired; the first shot, a blade, a beast, and it
//                is a battle; its second layer comes in when she is hurt, hard pressed, or the foe is nearly beaten, and
//                stays; it has an end of its own won and another lost, and fades on an escape.
//                Sailing in and out of a foe's reach never starts and stops it: it goes on through a quiet, and a foe
//                that comes back while it fades finds it where it was.

import type { FightId, Place } from './pieces';

export interface Scene {
  helm: boolean;
  night: boolean;
  /** Over the deep, or in rough water or a storm. */
  deep: boolean;
}

/** Where she is, now. */
export function placeOf(s: Scene): Place {
  if (s.helm) return s.deep ? 'deep' : s.night ? 'stars' : 'sail';
  return s.night ? 'night' : 'home';
}

/** How long a new place must last before the music believes it (seconds). */
export const STAY: Readonly<Record<Place, number>> = { home: 5, sail: 4, deep: 14, night: 12, stars: 8 };

export interface PlaceKeeper {
  readonly place: Place;
  /** The place the music is for, after `dt` more seconds of the scene being so. */
  step(dt: number, s: Scene): Place;
}
export function keepPlace(first: Scene): PlaceKeeper {
  let place = placeOf(first), next = place, held = 0;
  return {
    get place() {
      return place;
    },
    step(dt, s) {
      const now = placeOf(s);
      if (now === place) {
        next = place;
        held = 0;
      } else {
        if (now !== next) {
          next = now;
          // (Out of the deep into the night, the night into the deep: one long change, not two.)
          held = place === 'deep' || next === 'deep' ? 0 : held;
        }
        held += dt;
        if (held >= STAY[next]) {
          place = next;
          held = 0;
        }
      }
      return place;
    },
  };
}

/** What the fight hears of the game. */
export interface Threat {
  /** Something is after her now: a gun laid on her, a ball in the air at her, grapnels, a beast up, raiders ashore. */
  on: boolean;
  /** … and it has come to blows: a shot in the air, hers or theirs, grapnels, a beast, raiders ashore. */
  blows: boolean;
  /** How many have her under their guns now. */
  foes: number;
  /** … and it is a great one: a kraken, a serpent, the Iron Fleet, whatever claims the boss's music. */
  boss: boolean;
  /** How hurt she is, 0 whole to 1 gone. */
  hurt: number;
  /** How near beaten the foe is, 0 whole to 1 beaten. */
  nearly: number;
  /** Fights won so far, counted: it going up is a win. */
  wins: number;
  /** She is going down. */
  lost: boolean;
}

export const FIGHT = {
  /** A threat is real once it has lasted this long (seconds). */
  sure: 0.15,
  /** With nothing after her this long, she has got away. */
  quiet: 9,
  /** … and with never a shot, this long. */
  calmed: 4,
  /** A win counts for this long; the close comes once nothing else has been after her for `clear`. */
  won: 12,
  clear: 1.2,
  /** An escape's fade. */
  fade: 5,
  /** The second layer: she is this hurt, the foe this near beaten, or this many after her at once. */
  hurt: 0.5,
  nearly: 0.6,
  foes: 3,
} as const;

export type FightEnd = 'win' | 'away' | 'lost';
export interface FightNow {
  phase: 'calm' | 'fight' | 'fading';
  piece: FightId | null;
  /** Nobody has fired yet. */
  tense: boolean;
  /** The second layer is in. */
  second: boolean;
  /** This step: a gun was laid on her, a fight began, a greater foe took the music over, it came back out of its fade, or how it ended. */
  did: 'tense' | 'start' | 'swap' | 'back' | FightEnd | null;
}

export interface FightKeeper {
  readonly now: FightNow;
  /** The fight the next lesser foe will have (to have it ready). */
  readonly next: FightId;
  step(dt: number, t: Threat): FightNow;
}

/** `turn`: which of the two fights is next (they take turns). */
export function keepFight(turn = 0): FightKeeper {
  let phase: FightNow['phase'] = 'calm';
  let piece: FightId | null = null;
  let second = false, tense = false;
  let sure = 0, quiet = 0, fade = 0, wins = 0, wonFor = Infinity;
  let now: FightNow = { phase, piece, tense, second, did: null };
  const lesser = (): FightId => (turn % 2 ? 'fight-2' : 'fight-1');
  const over = (): void => {
    phase = 'calm';
    piece = null;
    second = tense = false;
    sure = quiet = fade = 0;
    wonFor = Infinity;
  };
  return {
    get now() {
      return now;
    },
    get next() {
      return lesser();
    },
    step(dt, t) {
      let did: FightNow['did'] = null;
      if (phase === 'calm') {
        wins = t.wins;
        sure = t.on && !t.lost ? sure + dt : 0;
        if (sure >= FIGHT.sure) {
          phase = 'fight';
          piece = t.boss ? 'boss' : lesser();
          if (!t.boss) turn++;
          quiet = 0;
          wonFor = Infinity;
          tense = !t.blows;
          did = tense ? 'tense' : 'start';
        }
      } else {
        if (t.wins > wins) wonFor = 0;
        else wonFor += dt;
        wins = t.wins;
        quiet = t.on ? 0 : quiet + dt;
        if (t.lost) {
          over();
          did = 'lost';
        } else if (phase === 'fading') {
          fade += dt;
          if (t.on) {
            phase = 'fight';
            did = 'back';
          } else if (fade >= FIGHT.fade) over();
        } else if (wonFor <= FIGHT.won && quiet >= FIGHT.clear) {
          over();
          did = 'win';
        } else if (quiet >= (tense ? FIGHT.calmed : FIGHT.quiet)) {
          phase = 'fading';
          fade = 0;
          did = 'away';
        }
        if (phase === 'fight' && t.on) {
          if (t.boss && piece !== 'boss') {
            piece = 'boss';
            if (!tense) did = 'swap';
          }
          if (tense && t.blows) {
            tense = false;
            did = 'start';
          }
        }
      }
      // Once in, it stays till the fight is over: a hull patched, a second foe still whole, do not take it out again.
      if (phase === 'fight' && !tense && t.on && (t.hurt >= FIGHT.hurt || t.nearly >= FIGHT.nearly || t.foes >= FIGHT.foes)) second = true;
      return (now = { phase, piece, tense, second, did });
    },
  };
}
