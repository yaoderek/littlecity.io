// `?empire=new&ready=town-guarded` (World 30).

import { defineScene } from '@/app/ready/scene';
import { inTheDay } from '@/life/lights/fighting/day';
import { aboard } from '../ports/scenes';
import { offTown } from './scenes';

export default defineScene({
  id: 'town-guarded',
  name: 'A small town and its guard',
  sees: 'At the helm of a cog off the second town: a cog of its own lies at anchor before it, two cannons on stone batteries on its shore, all at peace. Fire at any of it and all three answer; the mission counts what is left. All down, the town is yours, with some gold.',
  from: 'voyage',
  make(kit) {
    const at = offTown(kit.st, 24, 1);
    if (!at) return kit.look;
    inTheDay(kit.state);
    kit.state.voyage = at;
    return aboard(kit, 'cog', { x: at.x, z: at.z, zoom: 2.2, on: 'boat' }, 1);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
