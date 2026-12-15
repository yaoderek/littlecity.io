// The Sea Wall's guns, by the rules: `?empire=new&ready=sea-wall-guns` (World 05). By day, at the helm of her galleon
// off the Sea Wall, her bow on one of its guns and within its reach, every other ship of hers astern (./off-guns.ts);
// the guns (./wonder-guns.rules.ts) lay on her and fire.

import { defineScene } from '@/app/ready/scene';
import { offGuns } from './off-guns';

export default defineScene({
  id: 'sea-wall-guns',
  name: "The Sea Wall's guns",
  sees: "By day, at the helm of her galleon off the Sea Wall, her bow on one of its gun towers, her other ships astern. The guns on the wall's towers and bastions lay on her and fire, each ball a blast by her ship. Fire on a tower: the blast breaks it, and a tower in rubble has lost its gun.",
  from: 'fleet',
  make: (kit) => offGuns(kit, 'sea-wall') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
