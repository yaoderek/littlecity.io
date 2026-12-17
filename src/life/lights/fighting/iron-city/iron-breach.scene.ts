// `?empire=new&ready=iron-breach` (World 13): the Iron City's outer wall breached. As the city's scene
// (./iron-city.scene.ts), by day at the helm of her frigate with her upgraded fleet astern, but nearer, off the harbour
// mouth with her bow in it: both gate towers' guns are rubble and the boom across the mouth blown apart (WRITTEN:
// `breakIron`), so the way into the lagoon is open. The wall's other guns still stand, the inner ring's over the
// lagoon; the Missions say to sink the ironclads, then to silence the inner ring.

import { defineScene } from '@/app/ready/scene';
import { breakIron, HER_FLEET, ironScene } from './iron-city.scene';

/** How far off the city's middle she lies (the boom is 48 west of it), at what bearing. */
export const BREACH = { off: 62, bearing: 180 } as const;

export default defineScene({
  id: 'iron-breach',
  name: 'The Iron City breached',
  sees: 'By day at the helm of her frigate, her upgraded fleet astern, off the Iron City’s harbour mouth: both gate towers broken, the boom across the mouth blown apart, the lagoon open beyond. The wall’s other bastions still fire; sail in, and the inner ring’s guns open from above.',
  from: 'launch',
  make(kit) {
    breakIron(kit, ['gate'], true);
    return ironScene(kit, 'iron-breach', HER_FLEET, BREACH.off, BREACH.bearing)?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
