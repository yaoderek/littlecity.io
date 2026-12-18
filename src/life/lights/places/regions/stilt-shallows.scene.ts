// The way west from home (World 15): `?empire=new&ready=stilt-shallows`. Home's harbour lies in the chart's middle now;
// her first boat at the helm by day a short way west of home's island, her bow to the Sky Village, the water lit and
// the mist cleared along the way (../place.scene.ts `intoRegion`): Pelican Key's houses on the Stilt Keys ahead, the
// Driftwood House and Gull Key to the south-west. For seeing that the way west finds something.

import { defineScene } from '@/app/ready/scene';
import { intoRegion } from '../place.scene';

/** Where she starts, from home's fire: west, past the island's shore, in the near sea's own water. */
export const WEST_OF_HOME = { dx: -66, dz: 0 } as const;

export default defineScene({
  id: 'stilt-shallows',
  name: 'The way west from home',
  sees: 'Her boat at the helm by day just west of home’s island, heading for the Sky Village: Pelican Key’s stilt houses on the keys ahead, a hermit’s house and a wooded key to the south-west.',
  from: 'voyage',
  make: (kit) => {
    const f = kit.st.g.plan.landing.fire;
    return intoRegion(kit, { x: f.x + WEST_OF_HOME.dx, z: f.z + WEST_OF_HOME.dz }, 'sky-village', 'way-west') ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
