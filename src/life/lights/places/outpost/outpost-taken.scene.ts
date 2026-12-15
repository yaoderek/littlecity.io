// A Red Sails outpost taken (World 08): `?empire=new&ready=place-outpost-taken`. Cinder Point already hers (WRITTEN:
// the places bag's `taken`, as winning its fight writes it; conquered quietly at load, the save's own), her galleon
// 30 columns off it by day: her flag on its pole, no guns on its walls (as the world is laid again at load for a
// taken place, src/world/big/relay.ts), its dot gold on the map (../place.scene.ts `fleetOff`).

import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ, type CellKey } from '@/core/grid';
import { written } from '../../fighting/fleet/scenes';
import { fleetOff } from '../place.scene';

export default defineScene({
  id: 'place-outpost-taken',
  name: 'A Red Sails outpost, taken',
  sees: 'Her galleon at the helm by day 30 columns off Cinder Point, taken: her own flag flies over the walled rock and its guns are gone.',
  from: 'voyage',
  make: (kit) => {
    written(kit.st, (s) => {
      const content = s.content as Record<string, unknown>;
      const places = (content.places ?? { done: [], taken: [], named: [], charts: [] }) as { taken: string[] };
      if (!places.taken.includes('cinder-point')) places.taken.push('cinder-point');
      content.places = places;
    });
    const look = fleetOff(kit, 'cinder-point', 'red-sails-waters', 30, 'galleon', true, 2) ?? kit.look;
    const p = (kit.st.g.plan.places ?? []).find((q) => q.id === 'cinder-point');
    if (p) {
      const [x0, z0, x1, z1] = p.box;
      const guns = [...kit.st.b.world.blocks].filter(([c, b]) => {
        const x = keyX(c as CellKey), z = keyZ(c as CellKey);
        return b.kind === 'cannon' && x >= x0 && x < x1 && z >= z0 && z < z1;
      });
      for (const [c] of guns) kit.st.b.edit({ type: 'eraseBlock', cell: c });
      kit.st.look();
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
