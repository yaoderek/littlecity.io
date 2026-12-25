// `?empire=new&ready=rescue` (Sea 46): her first sail, just off her berth: the shipwrecked and their lantern ahead at the tip.
import type { Ready } from '@/app/lights-ready';
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { boatAt } from '../chart/found';
import { layRescue, type RescueRocks } from './lay';

/** Her boat mended honestly, then laid (WRITTEN) `off` columns from the rocks on the bay's side, her cannon still with them. */
export function offRocks({ st, state, look }: SceneKit, off: number): Ready['look'] {
  const f = st.g.plan.finds.find((q) => q.kind === 'rescue') as unknown as RescueRocks | undefined;
  if (!f) return look;
  st.grant({ gold: st.e.boat.cost + 40 });
  st.e.repairBoat();
  const { high } = layRescue(f), home = st.fire, dx = home.x - high.x, dz = home.z - high.z, d = Math.hypot(dx, dz) || 1;
  const her = boatAt(st, { x: high.x + (dx / d) * off, z: high.z + (dz / d) * off }, high);
  if (!her) return look;
  state.voyage = her;
  return { x: her.x, z: her.z, zoom: 2.6, on: 'boat' };
}

export default defineScene({
  id: 'rescue',
  name: 'Leaving the bay for the first time',
  sees: 'At the helm in the bay: a lantern swings on the rocks at the harbour’s tip, over a broken ship. Sail out to it (W), and Talk (E).',
  from: 'town',
  make: (kit) => offRocks(kit, 19),
  up: (lc) => void lc.sea?.takeHelm(),
});
