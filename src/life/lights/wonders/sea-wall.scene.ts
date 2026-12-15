// The Sea Wall's prepared scene (World 05): `?empire=new&ready=sea-wall` (and `&at=dusk`). Chapter 3 (from the
// voyage's scene), her ship lying west of the Sea Wall in the far sea, on the side toward home, her bow to its
// gate, the helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts `offWonder`).
// Nothing is fought for here: its guns are `?ready=sea-wall-guns`.

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'sea-wall',
  name: 'The Sea Wall',
  sees: 'Her ship west of the Sea Wall in the far sea, at the helm, by day: a wall of stone thirteen levels high along two cliffs and across the strait between them, gun towers standing out from its face, two great gate towers in the middle over a passage barred at the water by a low boom, the light on the north gate tower.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'sea-wall', 32, -50) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
