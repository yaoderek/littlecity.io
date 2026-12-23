// `?empire=new&ready=harpoon-hers` (Fighting 27): the harpoon is hers. Her frigate at the helm with the Harpooners' gun on
// its bow, two Grey Court frigates before her to haul in.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol } from '../foes/grey-navy/grey-patrol.scene';
import { atSea, HARPOONER_SCENE } from './harpooner.scene';
import harpooners from './harpooners.rules';
import { headingOf } from '@/empire/voyage/sailing';

export default defineScene({
  id: 'harpoon-hers',
  name: 'Her own harpoon',
  sees: 'At the helm of her frigate, the Harpooners’ gun on her bow turning to where she points, two Grey Court frigates off her bow. Point at one and press F: the harpoon flies, bites, and hauls it in. Drag it into the other and both are stove in; bring it alongside and her crew swing over, fight on its deck and carry the gold back.',
  from: 'voyage',
  make(kit) {
    const look = atSea(kit, null, ['frigate'], { hull: 2, guns: 2, sails: 1 });
    contentOf(kit.st.e, harpooners)?.give();
    const { at, toward } = HARPOONER_SCENE;
    layPatrol(kit, { x: look.x, z: look.z, heading: headingOf(toward.x - at.x, toward.z - at.z) }, [
      { kind: 'frigate', across: -2, along: 0 },
      { kind: 'frigate', across: 4.5, along: 1 },
    ], 15);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
