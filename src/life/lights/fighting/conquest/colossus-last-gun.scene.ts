// The Colossus's last gun: `?empire=new&ready=colossus-last-gun` (Fighting 13). As the Colossus's guns
// (../wonder-guns/colossus-guns.scene.ts): by day at the helm of her galleon off the mouth of its ring harbour, but
// every gun tower of it is already rubble save the one west of the mouth, the nearest her, its red pin over it
// (../pins). One shot of hers breaks it: the Colossus is conquered, its title said at the top with the bell
// (./conquest.show.ts), and on the map (M) its waters are washed in her gold.
// WRITTEN: as the Colossus's guns scene; every other cannon of the Colossus gone, the storey under it rubble.

import { defineScene } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { packRuin } from '@/world/damage';
import colossusGuns from '../wonder-guns/colossus-guns.scene';
import { gunsOf } from '../wonder-guns/off-guns';

export default defineScene({
  id: 'colossus-last-gun',
  name: "The Colossus's last gun",
  sees: "By day, at the helm of her galleon off the mouth of the Colossus's ring harbour, her bow on it. Every gun tower is rubble but the one west of the mouth, a red pin over its cannon. Fire on it: the tower falls, and 'The Colossus conquered' is said at the top with the ship's bell; on the map its waters are hers, washed in gold.",
  from: 'fleet',
  make(kit) {
    const look = colossusGuns.make(kit);
    const { st } = kit;
    const w = (st.g.plan.wonders ?? []).find((v) => v.id === 'colossus' && v.built);
    if (!w) return look;
    const guns = gunsOf('colossus', w.box);
    const west = { x: w.x - 11, z: w.z - 5 };
    const kept = guns.reduce<(typeof guns)[number] | null>((a, g) => (!a || Math.hypot(g.x - west.x, g.z - west.z) < Math.hypot(a.x - west.x, a.z - west.z) ? g : a), null);
    for (const g of guns) {
      if (g === kept) continue;
      const x = Math.floor(g.x), z = Math.floor(g.z);
      st.b.edit({ type: 'eraseBlock', cell: key(x, g.y, z) });
      st.b.edit({ type: 'setRuin', cell: key(x, g.y - 1, z), ruin: packRuin({ stage: 3, cause: 'blast' }) });
    }
    st.look();
    return look;
  },
  up: (lc) => colossusGuns.up?.(lc),
});
