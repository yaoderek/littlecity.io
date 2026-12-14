// `?empire=new&ready=raid-buckets`: the bucket chain (Fighting 07a). From the `raid` scene: the shore's Cannon
// taken away, a Fountain 5 columns from the Mill, played to midday: no other defence, the raiders' torches slow
// to catch near it and the first fire put out by the chain.

import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ } from '@/core/grid';
import { noCannon, raidAtMidday, raise, spotAt } from '../../raiders/scenes';

export default defineScene({
  id: 'raid-buckets',
  name: 'A raid: the bucket chain',
  sees: 'Midday: a Fountain 5 columns from the Mill and no other defence; striped sails out of the mist within ten seconds; the first fire near it put out.',
  from: 'raid-cannon',
  make({ st, look }) {
    noCannon(st);
    let mill = st.fire as { x: number; z: number };
    let best = Infinity;
    for (const [c, b] of st.b.world.blocks) {
      const d = Math.hypot(keyX(c) - st.fire.x, keyZ(c) - st.fire.z);
      if (b.kind === 'windmill' && d < best) [best, mill] = [d, { x: keyX(c), z: keyZ(c) }];
    }
    st.e.buySpecial('fountain');
    const at = raise(st, 'fountain', spotAt(st, mill, 5)) ?? mill;
    raidAtMidday(st, () => {});
    return { x: (at.x + mill.x) / 2 + 0.5, z: (at.z + mill.z) / 2 + 0.5, zoom: look?.zoom ?? 2 };
  },
});
