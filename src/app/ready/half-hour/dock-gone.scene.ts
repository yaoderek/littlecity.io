// `?empire=new&ready=dock-gone` (Slice 04f): her boat mended, her dock built and then taken up again, as a player did
// (Derek, 2026-12-16: "a player built a dock, then deleted the old dock and the boat, and the tutorial says build
// another dock in the same spot"). Her boat lies afloat where she was, her wheel's tag over her; no dock is asked for
// and no square is marked: the note says "Set sail and get exploring!", the Missions lead with it.

import { columnIndex, keyX, keyY, keyZ } from '@/core/grid';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { defineScene } from '../scene';

export default defineScene({
  id: 'dock-gone',
  name: 'Her dock taken up',
  sees: 'The boat mended, her dock built and taken up again: she lies afloat with her wheel’s tag; the note says set sail, no dock asked.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 12, setBlocks: 6 });
    // Taken up, as her right-click takes it up (the guide had seen it built: the step is taught): every Dock within
    // five columns of where she lies alongside it.
    // (The water as the shell tells the rules it, src/app/lights.ts `setWater`: without it no pier is judged.)
    const size = st.g.plan.size;
    const H = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? -1 : (st.g.terrain.height[columnIndex(x, z)] ?? -1));
    st.e.setWater((x, z) => H(x, z) === 0, (x, z) => Math.max(0, H(x, z)));
    for (let round = 0; round < 4 && st.e.boat.pier; round++) {
      const b = st.e.pierBerth();
      if (!b) break;
      for (const k of [...st.b.world.blocks.keys()]) {
        const x = keyX(k), z = keyZ(k);
        if (keyY(k) === 0 && st.b.world.blocks.get(k)?.kind === 'dock' && Math.hypot(x + 0.5 - b.x, z + 0.5 - b.z) < 6) st.b.erase(x, 0, z);
      }
      st.look();
    }
    if (st.e.boat.pier) throw new Error('dock-gone: her dock still stands');
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'boat-mend', 'dock', 'bread-sold']), showing: null, shownFor: 0 }, false);
    return { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: Math.min(look.zoom, 2.2) };
  },
});
