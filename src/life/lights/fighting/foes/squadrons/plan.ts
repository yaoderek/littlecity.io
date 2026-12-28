// The enemy's squadrons of every size (Fighting 47): what each ship does, and who sails together. Pure. Owner: Fighting. The
// ships by number (guns, hit places): src/parts/actors/ships/warships/plan.ts, the Look's.
//
// Derek, 2026-12-27: "I like how you vary the size... actually fast craft that you need skill to shoot would be really fun...
// the Iron Fleet should have bigger boats, maybe like 1940 battleships."
//
//   dart         five columns a second and never straight: it swings in, spits one shot along its bow and is off again.
//                One or two good hits sink it, but only where it will be, never where it is
//   gunboat      quick, a gun that turns; it runs round her weaving, and turns about when she has learnt it
//   firstrate    the Red Sails' great ship of the line: slow; its side to her, nine balls fall in a row along her way.
//                Its masts shot away, it is slower
//   cruiser      three turrets of two; keeps off and lays three rounds about her
//   battleship   three great turrets of three, that turn on her for all to see, and small guns down its sides for what comes
//                close. The heaviest blow at sea, and told the longest. A turret beaten is silent for good; its bridge gone
//                it lays its guns slower; a funnel gone it sails slower
//
// They come by her fleet's strength (../../kraken/fair.ts), and never near home.

import type { WarshipKind, WarshipSide } from '@/parts/actors/ships/warships/plan';

export interface Fires {
  /** Middle to middle, at most and at least. */
  reach: number;
  least: number;
  /** Seconds its rounds lie on the water before the first ball falls; between two rounds. */
  sign: number;
  ripple: number;
  /** A round's size, and columns between two. */
  r: number;
  apart: number;
  /** A round's share of a ship's hull, and the most the whole blow takes. */
  share: number;
  most: number;
  /** Seconds to load. */
  load: number;
}

export interface WarKind {
  pace: number;
  turn: number;
  /** Middle to middle it fights from. */
  stands: number;
  /** Degrees it weaves either way, and seconds from side to side and back. */
  weaves: number;
  beat: number;
  /** Hits: against one gun, for each further gun in the fight, at the most. */
  one: number;
  more: number;
  most: number;
  fires: Fires;
  /** Its small guns' own blow. */
  light?: Fires;
}

export const KINDS: Readonly<Record<WarshipKind, WarKind>> = {
  dart: {
    pace: 5, turn: 135, stands: 8, weaves: 36, beat: 2.3, one: 1, more: 0.12, most: 3,
    fires: { reach: 11.5, least: 3, sign: 1.1, ripple: 0, r: 0.85, apart: 0, share: 0.04, most: 0.04, load: 4 },
  },
  gunboat: {
    pace: 4.3, turn: 80, stands: 11, weaves: 24, beat: 3.6, one: 4, more: 0.4, most: 16,
    fires: { reach: 15, least: 2, sign: 1.4, ripple: 0, r: 1.1, apart: 0, share: 0.06, most: 0.06, load: 4.4 },
  },
  firstrate: {
    pace: 2, turn: 22, stands: 11, weaves: 0, beat: 1, one: 40, more: 6, most: 420,
    fires: { reach: 15.5, least: 0, sign: 2.4, ripple: 0.1, r: 1.1, apart: 2, share: 0.06, most: 0.22, load: 7.5 },
  },
  cruiser: {
    pace: 2.4, turn: 24, stands: 15, weaves: 0, beat: 1, one: 36, more: 5, most: 320,
    fires: { reach: 20, least: 3, sign: 2.3, ripple: 0.3, r: 1.5, apart: 3.9, share: 0.11, most: 0.26, load: 6 },
  },
  battleship: {
    pace: 1.6, turn: 11, stands: 19, weaves: 0, beat: 1, one: 60, more: 10, most: 760,
    fires: { reach: 27, least: 5, sign: 3.1, ripple: 0.45, r: 2.1, apart: 5.6, share: 0.17, most: 0.36, load: 7.5 },
    light: { reach: 14, least: 0, sign: 1.6, ripple: 0.25, r: 0.95, apart: 2.8, share: 0.04, most: 0.08, load: 3.6 },
  },
};

/** A part's hits, as a share of its ship's; none: it cannot be shot off. */
export const partShare = (kind: WarshipKind, part: string): number =>
  part === 'gun' ? 0.45 : part.startsWith('turret-p') || part.startsWith('turret-s') ? 0.04 : part.startsWith('turret') ? (kind === 'battleship' ? 0.11 : 0.15) : part === 'bridge' ? 0.12 : part.startsWith('funnel') ? 0.09 : part.startsWith('mast') ? 0.12 : 0;

export const hitsOf = (kind: WarshipKind, guns: number): number => {
  const k = KINDS[kind];
  return Math.round(Math.min(k.most, k.one + k.more * Math.max(0, guns - 1)));
};

export const BIG: ReadonlySet<WarshipKind> = new Set(['firstrate', 'cruiser', 'battleship']);

/** Who sails together, the strongest fleet it takes first: `from` her strength. */
export const SQUADRONS = {
  red: [
    { from: 34, ships: ['firstrate', 'gunboat', 'gunboat', 'dart', 'dart'] },
    { from: 20, ships: ['firstrate', 'gunboat', 'dart', 'dart'] },
    { from: 12, ships: ['gunboat', 'dart', 'dart'] },
    { from: 9, ships: ['dart', 'dart', 'dart'] },
    { from: 6, ships: ['dart', 'dart'] },
  ],
  iron: [
    { from: 46, ships: ['battleship', 'cruiser', 'gunboat', 'gunboat'] },
    { from: 34, ships: ['battleship', 'gunboat', 'gunboat'] },
    { from: 22, ships: ['cruiser', 'gunboat', 'gunboat'] },
    { from: 12, ships: ['gunboat', 'gunboat'] },
  ],
} as const satisfies Record<WarshipSide, readonly { from: number; ships: readonly WarshipKind[] }[]>;

/** The squadron for a fleet of this strength, `lighter` steps under the strongest it could be; null: none comes yet. */
export function squadronFor(side: WarshipSide, strength: number, lighter = 0): readonly WarshipKind[] | null {
  const may = SQUADRONS[side].filter((q) => strength >= q.from);
  return may.length ? may[Math.min(may.length - 1, lighter)]!.ships : null;
}
