// (Platform 36) How much of the picture and of its life a machine is given: one table, four levels. Owner: Platform.
// The Empire's only: the Free game never sets a level, and everything that asks gets what it always had (`detail()` is null).
//
// Each system that costs reads its own line here, each time it needs it, so a level takes hold in play: nothing asks about
// the machine by itself. High is the game as it was before there were levels. What tells the player something (rings on the
// water, health, the aim, a raid's sails) is in no line: it is the same at every level.
//
// Pure: no Three.js, no DOM, no clock.

import type { Quality } from './quality';

export const GRAPHICS = ['low', 'medium', 'high', 'ultra'] as const;
export type Graphics = (typeof GRAPHICS)[number];
/** What she may choose: a level, or the machine's own (`auto`). */
export type GraphicsChoice = 'auto' | Graphics;

export interface Detail {
  /** Samples a point of the screen each way, at most: super-sampling and the screen's own pixels together. */
  sharp: number;
  /** The fine pencil on open grass and water: tufts, flowers, hatching, the lesser waves (0 none, 1 all). */
  marks: number;
  /** Columns round her drawn in full; beyond, the simple picture. */
  near: number;
  /** How many times the usual error (CSS pixels) the far world's pieces may show. */
  coarse: number;
  /** The sky clouds' picture, as a share of the page's size; every cloud in the world, or one in two. */
  skyClouds: number;
  airClouds: 1 | 2;
  /** The clouds' shadows, sliding over the land and the sea. */
  cloudShade: boolean;
  /** The shade under things that move is drawn again every so many frames. */
  shadeEvery: number;
  /** Share of the rain's and snow's drops. */
  rain: number;
  /** People out of doors, at most. */
  people: number;
  /** Share of the small life that is only there to be looked at (birds, insects, leaves, grazing beasts). */
  life: number;
  /** Something alive that covers fewer screen pixels than this is not drawn. */
  tiny: number;
  /** Smoke, splashes, coins and shrapnel: which of a system's own three numbers (many, fewer, least), and how many times that. */
  amount: 'many' | 'fewer' | 'least';
  more: number;
  /**
   * What stands still, or is only read (yards, towers, a panel's rows), is looked at again every so many frames; what sails,
   * flies, falls or follows the view is moved in every one.
   */
  turns: number;
  /**
   * (Fighting 58) Far from where she is looking, what only lives there (smoke, birds, people, garrisons, ships about their own business) moves
   * in every so many frames, each in its turn. Near her, and whatever fights, in every one.
   */
  far: number;
  /** (Fighting 58) Milliseconds a frame, while anything is being blown up or burns, for what may wait: dressing anew what was hit, the world streamed in. */
  fight: number;
  /**
   * Sparing with memory: nothing is made long before it is asked for or kept long after (the map's painting, the sounds),
   * and the ground's shade and the rain are laid in smaller pictures. A phone always is.
   */
  spare: boolean;
  /** Megabytes of the far world's pieces kept for later. */
  keep: number;
  /** The sea's glitter, chop, crests and mirrored lights (1), or its colour and long swells alone (0): ./shaders/sea-look.ts. */
  sea: 0 | 1;
}

export const LEVELS: Readonly<Record<Graphics, Detail>> = {
  low: { sharp: 1, marks: 0, near: 44, coarse: 2.5, skyClouds: 0.35, airClouds: 2, cloudShade: false, shadeEvery: 12, rain: 0.35, people: 16, life: 0.25, tiny: 7, amount: 'least', more: 1, turns: 3, far: 4, fight: 6, spare: true, keep: 16, sea: 0 },
  medium: { sharp: 1.25, marks: 1, near: 56, coarse: 1.5, skyClouds: 0.5, airClouds: 2, cloudShade: true, shadeEvery: 6, rain: 0.6, people: 34, life: 0.6, tiny: 4, amount: 'fewer', more: 1, turns: 2, far: 2, fight: 10, spare: false, keep: 32, sea: 1 },
  high: { sharp: 1.5, marks: 1, near: 72, coarse: 1, skyClouds: 1, airClouds: 1, cloudShade: true, shadeEvery: 4, rain: 1, people: 60, life: 1, tiny: 3, amount: 'many', more: 1, turns: 1, far: 1, fight: Infinity, spare: false, keep: 48, sea: 1 },
  ultra: { sharp: 2, marks: 1, near: 104, coarse: 0.6, skyClouds: 1, airClouds: 1, cloudShade: true, shadeEvery: 2, rain: 1, people: 100, life: 1, tiny: 2, amount: 'many', more: 1.5, turns: 1, far: 1, fight: Infinity, spare: false, keep: 96, sea: 1 },
};

/** On a phone no more is held than this, whatever the level: its browser ends a page that takes too much (Platform 35). */
const PHONE = { near: 44, keep: 48, people: 30 } as const;
/** What a level gives on this device. */
export function detailFor(level: Graphics, phone: boolean): Detail {
  const d = LEVELS[level];
  return phone ? { ...d, spare: true, near: Math.min(d.near, PHONE.near), keep: Math.min(d.keep, PHONE.keep), people: Math.min(d.people, PHONE.people), sea: 0 } : d;
}

let now: Detail | null = null;

/** What the level now gives; null in the Free game, in tests and in the tools: everything as it always was. */
export const detail = (): Detail | null => now;
export function setDetail(to: Detail | null): void {
  now = to;
}

/** The sharpest of these (./quality.ts, sharpest first) that is no more than the level's own; never a soft one. */
export function sharpnessOf(qualities: readonly Quality[], d: Detail): number {
  const whole = (q: Quality): boolean => !q.halfInk && !q.rough;
  // (A screen with two and three pixels a point is as sharp at one and a half as a plain one super-sampled twice.)
  const fine = Math.max(1, qualities[0]?.pixelRatio ?? 1), most = fine >= 1.5 ? 1.5 + (fine - 1.5) * Math.min(1, (d.sharp - 1) / 0.5) : d.sharp;
  const at = qualities.findIndex((q) => whole(q) && q.pixelRatio * q.superSample <= most + 0.01);
  return at >= 0 ? at : Math.max(0, qualities.findLastIndex(whole));
}

/** The level a view opens at by its sharpness alone, until it finds its own (Platform 36, part 2). */
export function levelOfSharpness(qualities: readonly Quality[], at: number): Graphics {
  for (const g of ['ultra', 'high', 'medium'] as const) if (at <= sharpnessOf(qualities, LEVELS[g])) return g;
  return 'low';
}
