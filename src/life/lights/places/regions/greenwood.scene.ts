// The Greenwood's prepared scene (World 07): `?empire=new&ready=greenwood`. Her first boat on the Greenwood's open
// water just over the near sea's edge, her bow to the World Tree, the water lit and the mist cleared along the way
// out to it, the helm taken (../place.scene.ts `intoGreenwood`). For sailing out among its places.

import { defineScene } from '@/app/ready/scene';
import { intoGreenwood } from '../place.scene';

export default defineScene({
  id: 'greenwood',
  name: 'The Greenwood',
  sees: 'Her boat at the helm by day just past the near sea, heading for the World Tree: the Greenwood\'s wooded isles, a trading post and a hermit\'s house on the way.',
  from: 'voyage',
  make: (kit) => intoGreenwood(kit) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
