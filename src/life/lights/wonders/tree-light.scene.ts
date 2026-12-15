// `?empire=new&ready=tree-light`: the World Tree's light, dark, and E at its foot (Slice 01c, "the wonders' lights
// to win"). Her fitted first boat at the helm beside the tree's light (`wonder-world-tree`, src/world/big/
// lighthouses.ts `wonderLights`), her bow to the tree, with 4,000 gold: the tag "Light it · 2,800 gold" over the
// water at its foot. E: it is lit at once and its light clears the whole tree. WRITTEN into the save the scene
// starts from: the light seen, the gold, and a little lit water round her (her lamp alone would founder her out
// here). The tree itself is dark: nothing of the mist is cleared round it.

import { defineScene } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted } from '../sea/scenes';

/** The light she lies beside, and her gold. */
export const TREE_LIGHT = { id: 'wonder-world-tree', gold: 4000 } as const;

export default defineScene({
  id: 'tree-light',
  name: "The World Tree's light",
  sees: 'At the helm beside the World Tree\'s dark light, at its foot on the side toward home, 4,000 gold: the tag "Light it · 2,800 gold". E lights it and its light clears the whole tree.',
  from: 'voyage',
  make({ st, state, look }) {
    fitted(st);
    const me = st.e.lighthouses().find((l) => l.id === TREE_LIGHT.id);
    const tree = (st.g.plan.wonders ?? []).find((w) => w.id === 'world-tree' && w.built);
    if (!me || !tree) return look;
    st.grant({ setGold: TREE_LIGHT.gold });
    st.e.found(me.id);
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
    for (let r = 0; r <= 3; r += 0.5) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const x = me.x + 0.5 + r * Math.cos(a), z = me.z + 0.5 + r * Math.sin(a);
        const heading = headingOf(tree.x - x, tree.z - z);
        if (!hullFits(solid, x, z, heading)) continue;
        st.field.look(Math.floor(x), Math.floor(z));
        st.e.addSeaLight({ id: 'tree-light', x: Math.floor(x), z: Math.floor(z), reach: 10 });
        st.look();
        state.voyage = { x, z, heading };
        return { x, z, zoom: 2.4, on: 'boat' };
      }
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
