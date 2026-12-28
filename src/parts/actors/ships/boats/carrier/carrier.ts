// (Fighting 48) Her aircraft carrier as the yard builds her and the fleet sails her: Look's drawing (../../carrier/carrier.ts, its
// numbers ../../carrier/plan.ts) on a rig. Owner: Fighting. Drawn at src/empire/voyage/sailing.ts CARRIER_SCALE.
import { translation } from '@/core/mat4';
import { drawCarrier, MID, SPEC } from '../../carrier/carrier';
import { CARRIER as C } from '../../carrier/plan';
import { shipShape } from '../../hull';
import type { Mast, ShipRig } from '../../rig';
import type { BoatDrawing } from '../define';

export const carrier: BoatDrawing = {
  rig() {
    const hull = shipShape(SPEC), [x] = C.light;
    const mast: Mast = { z: -0.42 + MID, foot: C.deck.y, head: C.top, r0: 0.085, r1: 0.06, rake: 0, top: null };
    const rig: ShipRig = {
      kind: 'carrier',
      spec: SPEC,
      hull,
      stern: Math.min(hull.z(0, 0.4), C.deck.z0 + MID),
      bow: Math.max(hull.z(1, 0.6), C.deck.z1 + MID),
      halfBeam: C.deck.half,
      masts: [mast],
      sails: [],
      pennant: { at: [x, C.top, mast.z], length: 1.6 },
      ensign: { at: [-C.deck.half + 0.5, C.deck.y + 1.1, C.deck.z0 + 0.2 + MID], length: 1 },
      gangway: [C.deck.half - 0.1, C.deck.y, -4 + MID],
      lanterns: [],
      oars: null,
      crew: [[-1.35, C.deck.y, 2.4 + MID], [1.9, C.deck.y, 6.2 + MID], [-1.2, C.deck.y, -8 + MID]],
      funnel: [x, C.deck.y + 3.3, -1.55 + MID],
    };
    return rig;
  },
  // (Her drawing brings its own paint; this is what the slip's stages are painted by.)
  livery: (her) => her,
  // (Look's frame has her middle at the origin; a rig's is her hull's own.)
  draw: (b) => b.at(translation(0, 0, MID), () => drawCarrier(b)),
  past: { stern: 0.05, bow: 0.1, beam: 0.05 },
  lastUp: ['house', 'skirt', 'house-eaves', 'bridge', 'bridge-eaves', 'gallery', 'tower', 'tower-band', 'tower-sill', 'tower-lamp', 'tower-bars', 'tower-cap', 'tower-knob', 'funnel-foot', 'funnel', 'funnel-band', 'funnel-top', 'mooring', 'mooring-ties', 'mooring-cup', 'sock', 'sock-post'],
};
