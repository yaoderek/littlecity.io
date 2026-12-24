// The treasure maps (Sea 42; Derek, 2026-12-23: "treasure maps are good. have them like superimpose a route so you have
// somewhat guided exploration to specific things."). Owner: Sea. Pure: the table.
//
// Each map is a torn piece of the real chart: where it is found, what its route goes by, where its X is and what lies
// there. They are found one after another, each find showing where the next lies, from a short one just off her own
// harbour out to the chart's far corners. Four of them have a quarter of an older, greater chart under the thing itself:
// the four quarters laid together are the last map, the great one.
//
//   lies     how it is found (a bottle adrift, a chest among a wreck's timbers, a beaten captain's sea chest, a town's
//            gift) and off which place of the chart; the place's name is said, so she always knows where to look
//   by       what the route goes by on its way (a wonder, a wreck, a strait): worth the sail, and `off` columns clear of it
//   x        where the X is: the nearest shore (`shore`) or open water to this point her smallest ship can reach
//   hint     what the inked piece shows beside the X: a guard there, or what sort of place it is
//   thing    what is there: a thing she wears (`Keepsake`), a hidden place, or the old whale
//
// The hidden places and the great X are in quiet water, out of every lookout's sight; where an X is watched its map shows it.
//
// Points are columns of the chart (src/world/big/chart.ts), which is the same on every seed. `home`: laid round her own
// harbour (./lay.ts), as is any map whose point has no water she can reach (an old save's sea).

/** What she wears: drawn on the ship she steers (./keepsakes.ts, ../../ships/dress.ts), her sails by their cloth. */
export const KEEPSAKES = ['colours', 'fireflies', 'stripes', 'parrot', 'goldgun', 'ghost', 'goldhead', 'fishbowl', 'kite'] as const;
export type Keepsake = (typeof KEEPSAKES)[number];
/** Her canvas: one or the other, or her own. */
export const CLOTHS = ['stripes', 'ghost'] as const satisfies readonly Keepsake[];
export type Cloth = (typeof CLOTHS)[number];
export const isCloth = (k: string): k is Cloth => (CLOTHS as readonly string[]).includes(k);

export type Thing = Keepsake | 'moonpool' | 'whale';
export type Hint = 'palm' | 'tower' | 'sails' | 'tentacle' | 'rock' | 'moon' | 'whale';
export type How = 'bottle' | 'wreck' | 'captain' | 'gift';

export interface P {
  x: number;
  z: number;
}

export interface MapDef {
  id: string;
  lies: { how: How; at: P | 'home'; /** The place named: `<region>.<id>` of the regions' lines, or a wonder's id. */ place: string } | null;
  by: readonly (P & { off?: number })[];
  x: P | 'home';
  shore: boolean;
  hint: Hint;
  thing: Thing;
  /** A quarter of the great chart lies under it. */
  quarter?: true;
}

export const MAPS: readonly MapDef[] = [
  { id: 'colours', lies: { how: 'bottle', at: 'home', place: 'home' }, by: [], x: 'home', shore: true, hint: 'palm', thing: 'colours' },
  { id: 'fireflies', lies: { how: 'wreck', at: { x: 424, z: 200 }, place: 'greenwood.timber-barge' }, by: [{ x: 356, z: 180, off: 8 }], x: { x: 314, z: 150 }, shore: true, hint: 'rock', thing: 'fireflies' },
  { id: 'stripes', lies: { how: 'gift', at: { x: 224, z: 318 }, place: 'stilt-shallows.pelican-key' }, by: [{ x: 206, z: 398, off: 8 }], x: { x: 230, z: 446 }, shore: true, hint: 'palm', thing: 'stripes', quarter: true },
  { id: 'parrot', lies: { how: 'bottle', at: { x: 386, z: 232 }, place: 'greenwood.mossback' }, by: [{ x: 412, z: 96, off: 34 }], x: { x: 488, z: 34 }, shore: true, hint: 'palm', thing: 'parrot' },
  { id: 'goldgun', lies: { how: 'captain', at: { x: 290, z: 590 }, place: 'red-sails-waters.rust-cove' }, by: [{ x: 360, z: 740, off: 8 }], x: { x: 480, z: 740 }, shore: true, hint: 'rock', thing: 'goldgun', quarter: true },
  { id: 'ghost', lies: { how: 'wreck', at: { x: 420, z: 740 }, place: 'red-sails-waters.burnt-galley' }, by: [{ x: 300, z: 740, off: 26 }], x: { x: 150, z: 935 }, shore: true, hint: 'sails', thing: 'ghost' },
  { id: 'goldhead', lies: { how: 'bottle', at: { x: 480, z: 740 }, place: 'red-sails-waters.cinnabar' }, by: [{ x: 388, z: 904, off: 40 }], x: { x: 672, z: 802 }, shore: true, hint: 'rock', thing: 'goldhead', quarter: true },
  { id: 'moonpool', lies: { how: 'gift', at: { x: 468, z: 214 }, place: 'greenwood.alder-cove' }, by: [{ x: 628, z: 424, off: 40 }], x: { x: 580, z: 340 }, shore: false, hint: 'moon', thing: 'moonpool' },
  { id: 'fishbowl', lies: { how: 'bottle', at: { x: 488, z: 34 }, place: 'greenwood.fern-isle' }, by: [{ x: 610, z: 72, off: 24 }], x: { x: 652, z: 150 }, shore: false, hint: 'rock', thing: 'fishbowl' },
  { id: 'kite', lies: { how: 'captain', at: { x: 460, z: 560 }, place: 'red-sails-waters.red-harbour' }, by: [{ x: 650, z: 630, off: 40 }], x: { x: 937, z: 572 }, shore: true, hint: 'tower', thing: 'kite', quarter: true },
  { id: 'great', lies: null, by: [{ x: 650, z: 630, off: 60 }], x: { x: 772, z: 650 }, shore: false, hint: 'whale', thing: 'whale' },
];

export const GREAT = MAPS[MAPS.length - 1]!;
export const QUARTERS = MAPS.filter((m) => m.quarter).length;
export const mapOf = (id: string | null): MapDef | null => MAPS.find((m) => m.id === id) ?? null;
