// (Sea 41) A sheet of rain about to reach her: `?empire=new&ready=rain-sheets`. The storm scene's ships, her bow into the
// wind the storm comes on: it breaks as the page comes up, and the first sheet comes down on her from ahead, is sailed
// through and passes astern, the next behind it.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { windFieldAt } from '@/life/signals';
import { inRough } from './rough-sea.scene';
import roughSea from './rough-sea.rules';

export default defineScene({
  id: 'rain-sheets',
  name: 'Rain in sheets',
  sees: 'At the helm of her frigate as a storm breaks, her bow into the wind: a sheet of rain comes over the sea toward her, the water white under it, what lies behind it grey. It passes over her, drops bursting on the deck and the sails, and it clears a little before the next.',
  from: 'launch',
  make(kit) {
    const w = windFieldAt(kit.seed, 4);
    const r = inRough(kit, 'rain-sheets', ['frigate', 'cog'], { x: -w.dirX, z: -w.dirZ });
    if (!r) return kit.look;
    contentOf(kit.st.e, roughSea)?.prepareStorm({ x: r.her.x - w.dirX * 6, z: r.her.z - w.dirZ * 6 }, true);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
