// A lookout tower taken (World 11): `?empire=new&ready=tower-taken`. The Needle's tower already hers (WRITTEN: the
// towers' bag and the places' `done`, as taking it writes them; its guns gone, as the world is laid again at load
// for a taken tower: @/world/big/relay.ts), her galleon 24 columns off it by day: its brazier out, her flag on its
// pole, its water lit, a gold dot on the map (./off-tower.scene.ts).

import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ, type CellKey } from '@/core/grid';
import { written } from '../fleet/scenes';
import { offTower, SCENE_TOWER, towerIn } from './off-tower.scene';

export default defineScene({
  id: 'tower-taken',
  name: 'A lookout tower, taken',
  sees: 'Her galleon at the helm by day 24 columns off the Needle’s lookout, taken: its brazier out, her flag on its pole, no guns on its bastions.',
  from: 'voyage',
  make: (kit) => {
    const id = SCENE_TOWER;
    written(kit.st, (s) => {
      const content = s.content as Record<string, unknown>;
      content.towers = { seen: [id], taken: [id], chests: 0 };
      const places = (content.places ?? { done: [], taken: [], named: [], charts: [] }) as { done: string[] };
      if (!places.done.includes(id)) places.done.push(id);
      content.places = places;
    });
    const p = towerIn(kit, id);
    if (p) {
      const [x0, z0, x1, z1] = p.box;
      for (const [c, b] of [...kit.st.b.world.blocks]) {
        const x = keyX(c as CellKey), z = keyZ(c as CellKey);
        if (b.kind === 'cannon' && x >= x0 && x < x1 && z >= z0 && z < z1) kit.st.b.edit({ type: 'eraseBlock', cell: c });
      }
      kit.st.look();
    }
    return offTower(kit, id) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
