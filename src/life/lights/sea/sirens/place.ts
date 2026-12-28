// Where the Sirens sit (Sea 55): a ring of jagged black rocks with open water in it, three of them high, a Siren on each, and other
// fleets' ships hung up on the rest. Pure: columns from the ring's middle, +z the side she first comes from (the ring is turned so,
// `turned`): the middle one sits back between the other two, and none hides another. The place itself is ./sirens.rules.ts's to choose.

/** The three, by their voices: the low one (an owl's wings, plum and ink), the middle one (a swan's, coral), the high one (a tern's, white and sea green). */
export const VOICES = ['low', 'mid', 'high'] as const;
export type Voice = (typeof VOICES)[number];

export interface Rock {
  x: number;
  z: number;
  /** How far it reaches from its middle at the water, and how high it stands (world units). */
  r: number;
  h: number;
  /** Which way it leans (radians, sin x cos z), and its own shape. */
  lean: number;
  n: number;
}
/** The three high rocks, a Siren on each: the low voice, the middle one, the high one. */
export const PERCHES: readonly (Rock & { voice: Voice })[] = [
  { voice: 'low', x: -6.4, z: 3.4, r: 2.9, h: 5.6, lean: -1.2, n: 1 },
  { voice: 'mid', x: 0.6, z: -6.6, r: 3.1, h: 7.6, lean: 3, n: 2 },
  { voice: 'high', x: 6.6, z: 3.8, r: 2.5, h: 6.6, lean: 1, n: 3 },
];
const at = (deg: number, d: number, r: number, h: number, n: number): Rock => ({ x: Math.sin((deg * Math.PI) / 180) * d, z: Math.cos((deg * Math.PI) / 180) * d, r, h, lean: (deg * Math.PI) / 180 + 2.6 + n, n });
/** The rest of the ring: broken teeth, with gaps no wider than a boat between most, and three where a ship may pass. */
export const TEETH: readonly Rock[] = [
  at(8, 12.4, 1.5, 3.1, 4), at(24, 13.2, 1.1, 1.7, 5), at(62, 13.4, 1.7, 4.1, 6), at(78, 12.2, 1.2, 2.1, 7), at(98, 13.6, 1.4, 2.9, 8), at(140, 12.6, 1.8, 3.9, 9),
  at(155, 13.8, 1.0, 1.5, 10), at(178, 13.1, 1.5, 2.7, 11), at(196, 12.3, 1.2, 1.9, 12), at(232, 13.4, 1.7, 3.7, 13), at(249, 12.4, 1.1, 1.6, 14), at(270, 13.3, 1.6, 3.4, 15),
  at(287, 12.6, 1.1, 2.0, 16), at(318, 13.0, 1.5, 3.0, 17), at(338, 13.6, 1.2, 2.2, 18),
];
/** Other fleets' ships, thrown on the teeth: whose, how far she has rolled and pitched. */
export interface Hung {
  what: 'frigate' | 'cog' | 'galleon';
  x: number;
  z: number;
  /** Which way her bow points (radians, sin x cos z), her pitch and her roll, how high her middle lies. */
  yaw: number;
  pitch: number;
  roll: number;
  y: number;
}
export const HUNG: readonly Hung[] = [
  { what: 'frigate', x: 12.2, z: 4.2, yaw: 2.3, pitch: 0.42, roll: 0.5, y: 0.55 },
  { what: 'cog', x: -12.0, z: -5.6, yaw: 0.6, pitch: 0.3, roll: -0.75, y: 0.5 },
  { what: 'galleon', x: -3.0, z: 13.4, yaw: -1.9, pitch: -0.24, roll: 0.62, y: 0.25 },
];
/** The ring's outer edge, wrecks and all (columns), and the open water it needs round it. */
export const RING = 16;
export const ROOM = 34;

/** A point of the ring in the world, the ring at (x, z) turned by `turn` (radians, as every yaw). */
export function turned(p: Readonly<{ x: number; z: number }>, turn: number, x = 0, z = 0): { x: number; z: number } {
  const s = Math.sin(turn), c = Math.cos(turn);
  return { x: x + p.x * c + p.z * s, z: z - p.x * s + p.z * c };
}
