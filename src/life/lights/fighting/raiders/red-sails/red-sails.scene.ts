// `?empire=new&ready=raid-red`: the Red Sails come as a raid (Fighting 07a). From the `raid` scene: a keep raised
// by the shore's Cannon, the next raid asked of the Red Sails, played to midday: three red longships of four
// out of the mist within ten seconds, their war horn, the Cannon and the keep's troop against them.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { cannonOf, keepAt, raidAtMidday, spotAt } from '../scenes';
import redSails from './red-sails.rules';

export default defineScene({
  id: 'raid-red',
  name: 'A raid: the Red Sails',
  sees: 'Midday: three red longships out of the mist within ten seconds, a war horn; a Cannon on the shore and a keep behind it.',
  from: 'raid-cannon',
  make({ st, look }) {
    const gun = cannonOf(st) ?? st.fire;
    keepAt(st, spotAt(st, gun, 6, 2));
    raidAtMidday(st, () => contentOf(st.e, redSails)?.next());
    return { x: gun.x + 0.5, z: gun.z + 0.5, zoom: look?.zoom ?? 2 };
  },
});
