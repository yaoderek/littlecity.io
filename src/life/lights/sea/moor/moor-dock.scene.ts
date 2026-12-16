// `?empire=new&ready=moor-dock` (Sea 23): the guide's dock step done, by day. Her boat mended and afloat at the
// landing's berth, and her pier of three Docks just built where the guide marks it: she lies still alongside it
// (never in it, never jittering). (A save moored at the landing's berth opens alongside her pier, Sea 16b; to watch
// her come round, open `ready=dock-guide` and lay the three Docks.)

import { defineScene } from '@/app/ready/scene';
import dockGuide from '@/app/ready/half-hour/dock-guide.scene';
import { herPier, homeBerth, tellSea } from '../scenes';

export default defineScene({
  id: 'moor-dock',
  name: 'Her boat at her new dock',
  sees: 'By day: her pier of three Docks just built, her boat lying still alongside it, clear of its planks.',
  from: 'voyage',
  make(kit) {
    const { st, state, seed } = kit;
    dockGuide.make(kit);
    tellSea(st);
    const run = herPier(st, seed);
    // (Moored at the landing's berth as the save has it: the page opens with her alongside her new pier.)
    const b = homeBerth(st, seed);
    state.voyage = { x: b.x, z: b.z, heading: b.heading };
    const at = run?.[1] ?? b;
    return { x: (at.x + 0.5 + b.x) / 2, z: (at.z + 0.5 + b.z) / 2, zoom: 2.6 };
  },
});
