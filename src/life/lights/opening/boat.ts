// The boat she came in (Home 04b): the hull the wreck is, whole, with a mast that can go over the side. Owner: Home.
//
// The same hull, paint and thwarts as the wreck on the beach (src/parts/lights/landfall.ts) and the mended
// boat (src/life/lights/sea/meshes.ts): her mast stands in two pieces, the foot to where it breaks and the
// top from there, so the top, its yard and sail (Sea's `sailMesh`) and her lantern (Sea's `lanternMesh`) go
// over together when she strikes.

import { scaling } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, spar, stick, thwart } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { cached } from '@/parts/lights/art';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { LIGHTS_LOOK as E } from '@/parts/lights/look';
import { PALETTE, RAMPS } from '@/style/palette';

/** Where her mast breaks (the hull's frame, world units), and how far above the break the yard and the masthead are. */
export const STORM_RIG = { breakY: 0, mastZ: 0, yardUp: 0, headUp: 0 };
/** The mast breaks this far above her sole (the wreck's stump), and stands this tall whole (hull units). */
const BREAK = 0.5, TALL = 0.74;

/** Her hull, thwarts and tiller, and the mast's foot up to the break. */
export function stormHullMesh(): MeshData {
  return cached('storm-hull-1', () => {
    const b = new MeshBuilder({ ink: 'storm-boat' });
    const S = WRECK_SCALE;
    b.at(scaling(S), () => {
      const spec = fishingBoatSpec();
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: E.hull, strake: RAMPS.roof[1]!, rail: RAMPS.wood[5]!, inside: E.hullDark, sole: RAMPS.wood[3]! });
      b.with({ color: RAMPS.wood[4]!, ink: 'thwarts' }, () => {
        for (const t of [0.3, 0.62]) thwart(b, hull, t, 0.06, hull.sheer(t) - 0.03);
      });
      const deckY = spec.sole;
      const mz = hull.z(0.58, deckY);
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => spar(b, 0, mz, deckY, deckY + BREAK, 0.024, 0.02));
      const sz = hull.z(0.04, deckY);
      b.with({ color: RAMPS.wood[5]!, ink: 'tiller' }, () => stick(b, [0, hull.sheer(0.04) + 0.01, sz], [0, hull.sheer(0.04) + 0.05, sz + 0.2], 0.012));
      STORM_RIG.breakY = (deckY + BREAK) * S;
      STORM_RIG.mastZ = mz * S;
      STORM_RIG.yardUp = (TALL - 0.09 - BREAK) * S;
      STORM_RIG.headUp = (TALL - BREAK) * S;
    });
    return b.build();
  });
}

/** The mast's top, from the break (the origin) up to the masthead. */
export function stormMastMesh(): MeshData {
  return cached('storm-mast-1', () => {
    const b = new MeshBuilder({ ink: 'storm-mast' });
    b.at(scaling(WRECK_SCALE), () => {
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => spar(b, 0, 0, 0, TALL - BREAK, 0.02, 0.016));
    });
    return b.build();
  });
}
