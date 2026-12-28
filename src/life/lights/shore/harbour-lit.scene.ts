// `?empire=new&ready=harbour-lit` (World 24): the town as it stands, its Docks not laid yet and the harbour in the dark. Four
// seconds after the page is up the first Dock goes down (the page's own edit), and the light runs out from it over the
// whole bay. `?empire=new&ready=harbour` has the harbour lit already.

import { defineScene } from '@/app/ready/scene';
import type { Block, Edit } from '@/core/world';
import { keyX, keyZ, type CellKey } from '@/core/grid';

/** Seconds after the page is up that her first Dock is laid. */
const LAID_AT = 4;
let pier: { cell: CellKey; block: Block }[] = [];

export default defineScene({
  id: 'harbour-lit',
  name: 'Her first Dock lights the harbour',
  sees: 'The town by its bay, the water and the far shore in the dark. Four seconds in, the first Dock is laid and the light runs out from it: the whole bay, its shores and the water past its mouth, with no dark patch left. Build another Dock anywhere on the bay.',
  from: 'town',
  make({ st, look }) {
    const { fire, bay, cove } = st.g.plan.landing;
    pier = [...st.b.world.blocks]
      .filter(([c, b]) => b.kind === 'dock' && Math.hypot(keyX(c) - fire.x, keyZ(c) - fire.z) < 40)
      .map(([cell, block]) => ({ cell, block }));
    for (const p of [...pier].reverse()) st.b.edit({ type: 'eraseBlock', cell: p.cell });
    st.look();
    st.grant({ setGold: 2000, setBlocks: 60 });
    const at = bay ?? cove;
    return { ...look, x: (at.x + fire.x) / 2 + 0.5, z: (at.z + fire.z) / 2 + 0.5, zoom: 1.1 };
  },
  up(lc) {
    const edit = (lc as unknown as { edit(e: Edit): boolean }).edit;
    setTimeout(() => {
      for (const { cell, block } of pier) edit({ type: 'placeBlock', cell, kind: block.kind, color: block.color, rot: block.rot, from: null } as Edit);
    }, LAID_AT * 1000);
  },
});
