// The chain's second scene: `?empire=new&ready=chain-off`. The chain's save (./chain.scene.ts: three lit, 1,500
// gold) with the fitted first boat lying beside number 4's stone steps, the helm taken: the ring on Wreckers'
// Rock and the one word "Relight Wreckers' Rock · 1,200 gold". E: a settler rows to the steps and climbs to the lamp.

import { defineScene } from '@/app/ready/scene';
import { hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { landingFor } from '@/life/lights/sea/landfall';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { FIND_REACH } from '@/world/big/finds';
import { CHAIN_SCENE, chainAt } from './chain.scene';

export default defineScene({
  id: 'chain-off',
  name: "The chain: lying off Wreckers' Rock",
  sees: "At the helm beside number 4's steps with 1,500 gold: the ring on it and the word \"Relight Wreckers' Rock · 1,200 gold\". E: the rower lands at the steps.",
  from: 'voyage',
  make(kit) {
    const look = chainAt(kit);
    const { st, state, seed } = kit;
    const me = st.e.lighthouses().find((l) => l.n === CHAIN_SCENE.n);
    if (!me) return look;
    const height = st.g.terrain.height;
    const { solid } = solidOf(EMPIRE_SIZE, height, []);
    const berth = berthOf(st.g.plan, solid, layBeach(st.g.terrain, st.g.plan.landing, seed).wreck);
    // Its landing as the sea draws it (src/life/lights/sea/start.ts `stepsOf`), and the water a column and a half off it.
    const others = st.g.plan.finds.filter((f) => f.id !== me.id).map((f) => ({ x: f.x + 0.5, z: f.z + 0.5 }));
    const steps = landingFor({ x: me.x + 0.5, z: me.z + 0.5 }, berth, { size: EMPIRE_SIZE, height }, FIND_REACH, others);
    if (!steps) return look;
    const dx = Math.round(Math.sin(steps.yaw)), dz = Math.round(Math.cos(steps.yaw));
    const x = steps.x + dx * 1.5, z = steps.z + dz * 1.5;
    // Along the shore if her hull fits so, else as she can.
    const along = (Math.atan2(-dx, -dz) * 180) / Math.PI + 90;
    for (const turn of [0, 180, 30, -30, 60, -60, 90, -90]) {
      const heading = (((along + turn) % 360) + 360) % 360;
      if (!hullFits(solid, x, z, heading)) continue;
      state.voyage = { x, z, heading };
      return { x, z, zoom: 2.6, on: 'boat' };
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
