// Under the Colossus (World 03): `?empire=new&ready=colossus-under` (and `&at=dusk`). Chapter 3 (from the voyage's
// scene), her ship in the channel between the Colossus's legs, sailing in to its harbour, the helm taken; the
// mist cleared round it and its water lit as in ./world-tree.scene.ts `offWonder` (WRITTEN, nothing paid or
// fought for).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { channelOf } from './colossus';
import { CLEARED } from './world-tree.scene';

/** Her ship in the middle of the Colossus's channel, at its legs, her bow to the harbour. Null: it is not standing. */
function underColossus(kit: SceneKit): { x: number; z: number; zoom: number; on: 'boat' } | null {
  const { st, state } = kit;
  const w = (st.g.plan.wonders ?? []).find((v) => v.id === 'colossus' && v.built);
  if (!w) return null;
  st.field.look(w.x, w.z, CLEARED);
  st.e.addSeaLight({ id: 'wonder:colossus', x: w.x, z: w.z, reach: CLEARED });
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const { x0, x1, z1 } = channelOf();
  const heading = headingOf(0, 1);
  // Its legs stand a third of the way down the channel; her ship there, or the nearest water down it.
  for (const dz of [0, 2, -2, 4, -4, 6]) {
    const x = w.box[0] + (x0 + x1 + 1) / 2, z = w.box[1] + Math.round(z1 * 0.8) + dz;
    if (!hullFits(solid, x, z, heading)) continue;
    st.field.look(Math.floor(x), Math.floor(z));
    st.look();
    state.voyage = { x, z, heading };
    return { x, z, zoom: 2.4, on: 'boat' };
  }
  return null;
}

export default defineScene({
  id: 'colossus-under',
  name: 'Under the Colossus',
  sees: 'Her ship at the helm in the channel between the Colossus’s legs, by day, sailing in to its ring harbour: its legs on the headlands either side of her, the arch at its hips and its body over her, its raised hand holding the light.',
  from: 'voyage',
  make: (kit) => underColossus(kit) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
