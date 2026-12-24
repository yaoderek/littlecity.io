// `?empire=new&ready=film-storm` (Slice 06): the first storm begins to gather round her, and its film plays.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import roughSea from '../../sea/hostile/rough-sea/rough-sea.rules';
import { inRough } from '../../sea/hostile/rough-sea/rough-sea.scene';

export default defineScene({
  id: 'film-storm',
  name: 'Film: the first storm',
  sees: 'At the helm of her frigate in heavy weather, a first storm begins to gather and its film plays: the light goes, a far sheet of rain comes over the sea, lightning shows it, and it passes over her as her crew hold on. Any key skips. Then the helm as it was, the storm about to break: sail out of it, and once clear a short film of the storm left behind.',
  from: 'launch',
  make(kit) {
    const r = inRough(kit, 'film-storm', ['frigate']);
    if (!r) return kit.look;
    contentOf(kit.st.e, roughSea)?.prepareStorm({ x: r.her.x + 4, z: r.her.z - 3 });
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
