// The Floating Isles' guns, by the rules: `?empire=new&ready=floating-isles-guns` (World 05). By day, at the helm of her galleon
// off the Floating Isles, her bow on one of its guns and within its reach, every other ship of hers astern (./off-guns.ts);
// the guns (./wonder-guns.rules.ts) lay on her and fire.

import { defineScene } from '@/app/ready/scene';
import { offGuns } from './off-guns';

export default defineScene({
  id: 'floating-isles-guns',
  name: "The Floating Isles' guns",
  sees: "By day, at the helm of her galleon under the Floating Isles, her bow on an isle with a gun tower on its rim, her other ships astern. The guns on the isles' rims lay on her and fire down, each ball a blast by her ship. Fire on a tower: the blast breaks it, and a tower in rubble has lost its gun.",
  from: 'fleet',
  make: (kit) => offGuns(kit, 'floating-isles') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
