// `?empire=new&ready=harbour-lit` (World 24): the town as it stands, its Docks not laid yet and the harbour in the dark. Four
// seconds after the page is up the first Dock goes down (the page's own edit), and the light runs out from it over the
// whole bay. `?empire=new&ready=harbour` has the harbour lit already.

import { layBeach } from '../beach';
import { defineScene } from '@/app/ready/scene';
import type { Block, Edit } from '@/core/world';
import { key, keyX, keyZ, type CellKey } from '@/core/grid';

/** Seconds after the page is up that her first Dock is laid. */
const LAID_AT = 4;
let pier: { cell: CellKey; block: Block }[] = [];

export default defineScene({
  id: 'harbour-lit',
  name: 'Her first Dock lights the harbour',
  sees: 'The town by its bay, the water and the far shore in the dark. Four seconds in, the first Dock is laid and the light runs out from it: the whole bay, its shores and the water past its mouth, with no dark patch left. Build another Dock anywhere on the bay.',
  from: 'town',
  make({ st, look, seed }) {
    const { fire, bay, cove } = st.g.plan.landing, wreck = layBeach(st.g.terrain, st.g.plan.landing, seed).wreck;
    pier = [...st.b.world.blocks]
      .filter(([c, b]) => b.kind === 'dock' && Math.hypot(keyX(c) - fire.x, keyZ(c) - fire.z) < 40)
      .map(([cell, block]) => ({ cell, block }));
    // (On most landings the town of the scenes has no pier: three Docks out from the shore nearest the fire.)
    if (!pier.length) {
      const wet = (x: number, z: number): boolean => st.g.terrain.height[x + z * st.g.plan.size] === 0;
      const spots = [];
      for (let z = fire.z - 14; z <= fire.z + 14; z++)
        for (let x = fire.x - 14; x <= fire.x + 14; x++)
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
            if (Math.hypot(x - wreck.x, z - wreck.z) > 7 && !wet(x - dx, z - dz) && [0, 1, 2, 3, 4, 5].every((k) => wet(x + dx * k, z + dz * k))) spots.push({ x, z, dx, dz, d: Math.hypot(x - cove.x, z - cove.z) });
      const s = spots.sort((a, b) => a.d - b.d)[0];
      if (s) pier = [0, 1, 2].map((k) => ({ cell: key(s.x + s.dx * k, 0, s.z + s.dz * k), block: { kind: 'dock', color: 0 } as Block }));
    } else for (const p of [...pier].reverse()) st.b.edit({ type: 'eraseBlock', cell: p.cell });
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
