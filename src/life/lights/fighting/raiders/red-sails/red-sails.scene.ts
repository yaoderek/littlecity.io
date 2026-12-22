// `?empire=new&ready=raid-red`: the Red Sails come as a raid (Fighting 07a). From the `raid` scene: a keep raised
// by the shore's Cannon, the next raid asked of the Red Sails, played to midday: three red longships of four
// in sight as it opens, ashore within 20 s, their war horn, the Cannon and the keep's troop against them.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { cannonOf, keepAt, raidInSight, spotAt } from '../scenes';
import { beachOf } from '../../../raid/raid-scenes';
import redSails from './red-sails.rules';

export default defineScene({
  id: 'raid-red',
  name: 'A raid: the Red Sails',
  sees: 'Midday: three red longships off the shore as it opens, ashore within 20 s, a war horn; a Cannon on the shore and a keep behind it.',
  from: 'raid-cannon',
  make({ st, look }) {
    const gun = cannonOf(st) ?? st.fire;
    keepAt(st, spotAt(st, gun, 6, 2));
    raidInSight(st, () => contentOf(st.e, redSails)?.next());
    // (Fighting 26b) On the beach they land on, whatever the world.
    const at = beachOf(st) ?? { x: gun.x + 0.5, z: gun.z + 0.5 };
    return { x: at.x, z: at.z, zoom: look?.zoom ?? 2 };
  },
});
