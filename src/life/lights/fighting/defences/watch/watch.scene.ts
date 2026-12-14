// `?empire=new&ready=raid-watch`: the watch (Fighting 07a). From the `raid` scene: a Tower raised by the shore's
// Cannon at the landing, played to midday: the bell rings 80 s before the keel, and the Cannon's first ball hits.

import { defineScene } from '@/app/ready/scene';
import { cannonOf, raidAtMidday, raise, spotAt } from '../../raiders/scenes';

export default defineScene({
  id: 'raid-watch',
  name: 'A raid: the watch',
  sees: 'Midday: a Tower and a Cannon by the landing; striped sails out of the mist within ten seconds, the bell rung early, the first ball a hit.',
  from: 'raid-cannon',
  make({ st, look }) {
    const gun = cannonOf(st) ?? st.fire;
    raise(st, 'tower', spotAt(st, gun, 4), 3);
    raidAtMidday(st, () => {});
    return { x: gun.x + 0.5, z: gun.z + 0.5, zoom: look?.zoom ?? 2 };
  },
});
