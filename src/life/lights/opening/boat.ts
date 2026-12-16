// The boat she came in (Home 04b): the hull the wreck is, whole, with a mast that can go over the side. Owner: Home.
//
// The same hull, paint and thwarts as the wreck on the beach (src/parts/lights/landfall.ts) and the mended
// boat (src/life/lights/sea/meshes.ts): her mast stands in two pieces, the foot to where it breaks and the
// top from there, so the top, its yard and sail (Sea's `sailMesh`) and her lantern (Sea's `lanternMesh`) go
// over together when she strikes.

import { scaling } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { spar } from '@/parts/actors/boats/hull';
import { drawHope, HOPE, hopeWeathered } from '@/parts/lights/hope';
import { cached } from '@/parts/lights/art';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { RAMPS } from '@/style/palette';

/** Where her mast breaks (the hull's frame, world units), and how far above the break the yard and the masthead are. */
export const STORM_RIG = { breakY: 0, mastZ: 0, yardUp: 0, headUp: 0 };
/** The mast breaks this far above her sole (the wreck's stump), and stands this tall whole (hull units). */
const BREAK = 0.5, TALL = 0.74;

/** Her hull, thwarts and tiller, and the mast's foot up to the break. */
export function stormHullMesh(): MeshData {
  return cached('storm-hull-2', () => {
    const b = new MeshBuilder({ ink: 'storm-boat' });
    const S = WRECK_SCALE;
    b.at(scaling(S), () => {
      // (Look 01) Her own hull and fittings (src/parts/lights/hope.ts), in the paint the wreck has.
      drawHope(b, hopeWeathered());
      const deckY = HOPE.sole;
      const mz = HOPE.mastZ;
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => spar(b, 0, mz, deckY, deckY + BREAK, 0.02, 0.017));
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
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => spar(b, 0, 0, 0, TALL - BREAK, 0.017, 0.013));
    });
    return b.build();
  });
}
