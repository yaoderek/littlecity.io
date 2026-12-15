// The Star Fortress's guns, by the rules: `?empire=new&ready=star-fortress-guns` (World 05). By day, at the helm of her galleon
// off the Star Fortress, her bow on one of its guns and within its reach, every other ship of hers astern (./off-guns.ts);
// the guns (./wonder-guns.rules.ts) lay on her and fire.

import { defineScene } from '@/app/ready/scene';
import { offGuns } from './off-guns';

export default defineScene({
  id: 'star-fortress-guns',
  name: "The Star Fortress's guns",
  sees: "By day, at the helm of her galleon off the Star Fortress, her bow on a bastion's point, her other ships astern. The bastion's cannons lay on her and fire, each ball a blast by her ship. Fire on a bastion's gun: the blast breaks its stone, and a gun on rubble is lost.",
  from: 'fleet',
  make: (kit) => offGuns(kit, 'star-fortress') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
