// The Colossus's prepared scene (World 03): `?empire=new&ready=colossus` (and `&at=dusk`). Chapter 3 (from the
// voyage's scene), her ship lying off the Colossus in the far sea, on the side toward home, her bow to it, the
// helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts `offWonder`). Its
// guns are not there yet: nothing is fought for.

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'colossus',
  name: 'The Colossus',
  sees: 'Her ship off the Colossus in the far sea, at the helm, by day: a giant of worn stone in green bronze armour and a crown of rays, asleep on its feet astride the mouth of a ring harbour, a foot on each headland, its chained fist at its side and its other hand raised high with the lighthouse in it.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'colossus', 40) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
