// `?empire=new&ready=hulls` (Sea 22): the two new hulls beside the old. Chapter 5's yard of docks, its cog launched,
// and a galleon, a pathfinder and a frigate lying idle by it (WRITTEN: the slip of six could not build the big
// two), looked at from the yard.
import { defineScene } from '@/app/ready/scene';
import { clearSlip, writtenShip } from './yard-kit';

export default defineScene({
  id: 'hulls',
  name: 'The hulls side by side',
  sees: 'The shipyard with four ships at her berths: the cog, the galleon, the long low pathfinder with her tall lamp, and the frigate with her row of gun ports.',
  from: 'launch',
  make({ st, look }) {
    clearSlip(st);
    for (const kind of ['galleon', 'pathfinder', 'frigate'] as const) writtenShip(st, kind);
    // Drawn back from the slip so the berths along the quay are all in.
    return { ...look, zoom: 1.9 };
  },
});
