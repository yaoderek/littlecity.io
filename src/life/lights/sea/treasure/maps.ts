// The treasure maps (Sea 42; Derek, 2026-12-23: "treasure maps are good. have them like superimpose a route so you have
// somewhat guided exploration to specific things."). Owner: Sea. Pure: the table.
//
// They are found one after another. (World 25) A map drifts in her way as she sails, is in a wreck or a hermit's hands, or in
// a beaten captain's sea chest; its X is laid then, a little past the edge of what she has explored, on the side she sails to
// (./lay.ts): no fixed place, no way drawn. Four of them have a quarter of an older, greater chart under the thing itself:
// the four quarters laid together are the last map, the great one.
//
//   how      what it lies in on the water (a bottle, a chest among a wreck's timbers, a gift on a raft), or a captain's: any she
//            beats has it too. Null: put together from the quarters
//   shore    its X is on a shore, where there is one; else on open water
//   hint     what the parchment draws beside the X
//   thing    what is there: a thing she wears (`Keepsake`), a hidden place, or the old whale

/** What she wears: drawn on the ship she steers (./keepsakes.ts, ../../ships/dress.ts), her sails by their cloth. */
export const KEEPSAKES = ['colours', 'fireflies', 'stripes', 'parrot', 'goldgun', 'ghost', 'goldhead', 'fishbowl', 'kite'] as const;
export type Keepsake = (typeof KEEPSAKES)[number];
/** Her canvas: one or the other, or her own. */
export const CLOTHS = ['stripes', 'ghost'] as const satisfies readonly Keepsake[];
export type Cloth = (typeof CLOTHS)[number];
export const isCloth = (k: string): k is Cloth => (CLOTHS as readonly string[]).includes(k);

export type Thing = Keepsake | 'moonpool' | 'whale';
export type Hint = 'palm' | 'sails' | 'rock' | 'moon' | 'whale';
export type How = 'bottle' | 'wreck' | 'captain' | 'gift';

export interface P {
  x: number;
  z: number;
}

export interface MapDef {
  id: string;
  how: How | null;
  shore: boolean;
  hint: Hint;
  thing: Thing;
  /** A quarter of the great chart lies under it. */
  quarter?: true;
  /** (Sea 45) Wreckers' sloops lying by the X, for one whose ships can beat them (./treasure.rules.ts `guard`): the most there are. */
  guards?: number;
}

export const MAPS: readonly MapDef[] = [
  { id: 'colours', how: 'bottle', shore: true, hint: 'palm', thing: 'colours' },
  { id: 'fireflies', how: 'wreck', shore: true, hint: 'rock', thing: 'fireflies' },
  { id: 'stripes', how: 'gift', shore: true, hint: 'palm', thing: 'stripes', quarter: true },
  { id: 'parrot', how: 'bottle', shore: true, hint: 'palm', thing: 'parrot', guards: 1 },
  { id: 'goldgun', how: 'captain', shore: true, hint: 'rock', thing: 'goldgun', quarter: true, guards: 1 },
  { id: 'ghost', how: 'wreck', shore: true, hint: 'sails', thing: 'ghost', guards: 1 },
  { id: 'goldhead', how: 'bottle', shore: true, hint: 'rock', thing: 'goldhead', quarter: true, guards: 1 },
  { id: 'moonpool', how: 'gift', shore: false, hint: 'moon', thing: 'moonpool' },
  { id: 'fishbowl', how: 'bottle', shore: true, hint: 'rock', thing: 'fishbowl', guards: 2 },
  { id: 'kite', how: 'captain', shore: true, hint: 'palm', thing: 'kite', quarter: true, guards: 2 },
  { id: 'great', how: null, shore: false, hint: 'whale', thing: 'whale' },
];

export const GREAT = MAPS[MAPS.length - 1]!;
export const QUARTERS = MAPS.filter((m) => m.quarter).length;
export const mapOf = (id: string | null): MapDef | null => MAPS.find((m) => m.id === id) ?? null;
