// The storm's prepared scene: `?empire=new&ready=storm`. Her frigate at the helm by day with a galleon and a cog of hers
// astern, in rough water, a storm all but gathered round them: "Watch out: a storm is coming", the light going, the
// rain coming down hard; then lightning, each strike told first by a glow gathering at a masthead, then the bolt onto
// that ship (a hit: her sails torn). The Missions say get out of the storm, and which way from her bow clear water lies.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { inRough } from './rough-sea.scene';
import roughSea from './rough-sea.rules';

export default defineScene({
  id: 'storm',
  name: 'A storm at sea',
  sees: 'At the helm of her frigate, a galleon and a cog astern, in heavy weather: "Watch out: a storm is coming", the light goes, the rain comes down hard. Lightning strikes her ships, each told first by a glow at a masthead, then the bolt (a hit, sails torn). The Missions: "Get out of the storm", which way clear water lies from her bow.',
  from: 'launch',
  make(kit) {
    const r = inRough(kit, 'storm', ['frigate', 'galleon', 'cog']);
    if (!r) return kit.look;
    contentOf(kit.st.e, roughSea)?.prepareStorm({ x: r.her.x + 4, z: r.her.z - 3 }, true);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
