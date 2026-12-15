// The Red Sails' Waters hers (World 08): `?empire=new&ready=red-sails-hers`. WRITTEN: its three outposts taken (the
// places bag's `taken`) and the Star Fortress's light lit (`relit`), so the region is hers at load (conquered
// quietly, the save's own: src/life/lights/fighting/conquest). The look is the map over the region: its whole block
// washed her gold and its name in gold (src/life/lights/places/marks.show.ts).

import { defineScene } from '@/app/ready/scene';
import { BLOCK, SLOTS } from '@/world/big/chart';
import { written } from '../../fighting/fleet/scenes';
import { intoRegion, RED_SAILS_START } from '../place.scene';

const OUTPOSTS = ['cinder-point', 'red-gate', 'tallow-rock'];

export default defineScene({
  id: 'red-sails-hers',
  name: 'The Red Sails’ Waters, hers',
  sees: 'The map over the Red Sails’ Waters, every outpost taken and the Star Fortress lit: the whole region washed gold, its name in gold, gold dots on its outposts.',
  from: 'voyage',
  make: (kit) => {
    const fort = SLOTS.find((s) => s.id === 'star-fortress')!;
    const id = `wonder-${fort.id}`;
    const foot = kit.st.e.lighthouses().find((l) => l.id === id) ?? fort;
    written(kit.st, (s) => {
      const content = s.content as Record<string, unknown>;
      const places = (content.places ?? { done: [], taken: [], named: [], charts: [] }) as { taken: string[] };
      for (const id of OUTPOSTS) if (!places.taken.includes(id)) places.taken.push(id);
      content.places = places;
      const relit = (s.relit ?? []) as { id: string; x: number; z: number }[];
      if (!relit.some((r) => r.id === id)) relit.push({ id, x: foot.x, z: foot.z });
      s.relit = relit;
    });
    // Its light in the field, as the shell gives it back at boot (as ../../lighthouses/firstlight/firstlight.scene.ts).
    const light = kit.st.e.lights().find((x) => x.id === `beacon:${id}`);
    if (light && !kit.st.great.some((g) => g.id === light.id)) kit.st.great.push(light);
    kit.st.look();
    intoRegion(kit, RED_SAILS_START, fort.id, 'red-sails');
    return { x: BLOCK * 1.5, z: BLOCK * 2.5, zoom: 0.2 };
  },
});
