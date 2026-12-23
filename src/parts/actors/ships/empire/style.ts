// (Look 02) The Empire's ship styles: which livery a ship of the Empire is drawn in. Owner: Look.
//
// A ship body spawned with `style` (src/life/ships/body.ts) draws every piece (hull, sails, flags) in the Empire's
// one ship style (./draw.ts, ./cloth.ts), painted in that style's livery (./livery.ts). Free build never spawns a
// style, so nothing of a Free ship's drawing changes. The Grey Court's and the Red Sails' own looks (../rig.ts
// GREY_LOOK, RED_LOOK) are always drawn in their style; (World 13) the Iron Fleet's (IRON_LOOK) in the iron livery;
// (Fighting 27) the Harpooners' (HARPOONER_LOOK) in tar and bone.

import { isGreyLook, isHarpoonerLook, isIronLook, isRedLook } from '../rig';

export const EMPIRE_STYLE = {
  /** Hers: blue topsides and cream, the Hope's own paint, red bottom. */
  hers: 1,
  /** The Red Sails: red and cream. */
  red: 2,
  /** The Grey Court: slate and white. */
  grey: 3,
  /** A town's trader: plain oiled wood, an ochre strake, cream canvas. */
  merchant: 4,
  /** The man-o'-war that hunts the sea: tar black and oxblood, a gilt wale. */
  war: 5,
  /** The Iron Fleet: iron, rust and brass. */
  iron: 6,
  /** (Fighting 27) The Harpooners: tar, bone and a dull red. */
  harpooner: 7,
} as const;
export type EmpireStyle = (typeof EMPIRE_STYLE)[keyof typeof EMPIRE_STYLE];

/** The style a ship's spawn params ask for (0: the Free game's drawing). */
export function styleOf(params: Readonly<Record<string, number>> | undefined): number {
  const s = Math.round(params?.style ?? 0);
  return s >= 1 && s <= 7 ? s : 0;
}

/** As `styleOf`, and the Grey Court's and Red Sails' own looks always in theirs (Empire-only looks: ../rig.ts). */
export function empireStyleOf(params: Readonly<Record<string, number>> | undefined, look: number): number {
  const s = styleOf(params);
  if (s) return s;
  return isGreyLook(look) ? EMPIRE_STYLE.grey : isRedLook(look) ? EMPIRE_STYLE.red : isIronLook(look) ? EMPIRE_STYLE.iron : isHarpoonerLook(look) ? EMPIRE_STYLE.harpooner : 0;
}
