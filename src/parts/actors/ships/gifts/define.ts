// What a wonder's ship is drawn from (Fighting 31): her rig, her paint, her hull and what stands on it. One folder a ship beside
// this file, gathered in ./index.ts. Owner: Fighting. Never drawn in Free build.
//
// Frame: afloat, +Z the bow, +Y up, y = 0 the waterline. What moves on her (the bell, the isle on its chain) is drawn apart,
// by src/life/lights/fighting/wonder-gifts, and stands where her folder says (`BELL_AT`, `WINCH_AT`).

import type { MeshBuilder } from '@/gen/mesh';
import type { ShipHull } from '../hull';
import type { Livery } from '../empire/livery';
import type { Mast, ShipRig } from '../rig';

export interface GiftDrawing {
  rig(look: number): ShipRig;
  /** Her own paint, from the side's (her flags stay the side's). */
  livery(hers: Livery): Livery;
  draw(b: MeshBuilder, rig: ShipRig, liv: Livery): void;
  /** What her drawing shows past her rig's ends and side, at the rail and below: as src/empire/voyage/sailing.ts PAST_RIG. */
  past: { stern: number; bow: number; beam: number };
  /** The inks put up last on the slip with her masts, besides the masts, rigging and lanterns every ship has. */
  lastUp?: readonly string[];
}

/** A mast standing at station t of a hull, on the deck there. */
export function giftMast(hull: ShipHull, t: number, head: number, r0: number, top: number | null, rake: number): Mast {
  const foot = hull.deck(t);
  return { z: hull.z(t, foot), foot, head, r0, r1: r0 * 0.5, rake, top };
}
