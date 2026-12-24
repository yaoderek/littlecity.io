// What a Boatyard boat's drawing is (Sea 43): her rig, her paint, her hull and what stands on it. One folder a boat beside this
// file, gathered in ./index.ts. Owner: Sea. Never drawn in Free build.
//
// Frame: afloat, +Z the bow, +Y up, y = 0 the waterline.

import type { Vec3 } from '@/core/mat4';
import type { MeshBuilder } from '@/gen/mesh';
import type { Livery } from '../empire/livery';
import { onMast, type Mast, type SailDef, type ShipRig } from '../rig';
import type { ShipHull } from '../hull';

export interface BoatDrawing {
  rig(look: number): ShipRig;
  /** Her own paint, from the side's (every boat of the yard has bright colours of her own). */
  livery(hers: Livery): Livery;
  draw(b: MeshBuilder, rig: ShipRig, liv: Livery): void;
  /** What her drawing shows past her rig's ends and side (the rudder, the wale): as src/empire/voyage/sailing.ts PAST_RIG. */
  past: { stern: number; bow: number; beam: number };
  /** The inks that are put up last on the slip, with her masts, besides `mast`, `rigging`, `bowsprit` and the lanterns. */
  lastUp?: readonly string[];
}

/** A mast standing at station t of a hull, on `foot` (the deck there unless said). */
export function boatMast(hull: ShipHull, t: number, head: number, r0: number, rake: number, foot = hull.deck(t), top: number | null = null): Mast {
  return { z: hull.z(t, foot), foot, head, r0, r1: r0 * 0.5, rake, top };
}

/**
 * A fore-and-aft sail cut to its corners (from `at`, in the ship's frame): its luff runs up the mast from the tack to the
 * head, its foot along a boom to the clew; `top` a square head this wide (a catamaran's). It swings about `at` with the wind.
 */
export function mainsail(m: Mast, boomY: number, o: { up: number; aft: number; top?: number; belly?: number; order?: number; roach?: number; lift?: number }): SailDef {
  const at = onMast(m, boomY), head = onMast(m, boomY + o.up);
  const back = head[2] - at[2], top = o.top ?? 0;
  return fore(at, {
    tack: [0, 0, -0.05],
    head: [0, o.up, back - 0.05],
    peak: [0, o.up + top * 0.45, back - 0.05 - top],
    clew: [0, o.lift ?? 0.04, -o.aft],
    roach: o.roach ?? 0.12,
  }, o.belly ?? 0.2, o.order ?? 1);
}

/** A sail set on a stay from the bow (`at`) up to a mast: it stands along its stay, its clew sheeted out to the lee side. */
export function headsail(at: Vec3, m: Mast, headY: number, clew: Vec3, belly = 0.18, order = 0): SailDef {
  const h = onMast(m, headY);
  const head: Vec3 = [0, h[1] - at[1], h[2] - at[2] + 0.06];
  return fore(at, { tack: [0, 0, 0], head, peak: head, clew, roach: 0, stay: true }, belly, order);
}

function fore(at: Vec3, cut: NonNullable<SailDef['cut']>, belly: number, order: number): SailDef {
  // (A lateen's frame turned upright: its yard along the keel, so the cloth comes down to its boom as it is furled.)
  return { kind: 'lateen', mast: 0, at, head: 0, foot: 0, drop: 0, belly, yardFore: [0, 0, 1], yardAft: [0, 0, -1], cut, order };
}
