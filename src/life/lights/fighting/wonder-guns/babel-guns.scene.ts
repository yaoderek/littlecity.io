// The Babel Spire's guns, by the rules: `?empire=new&ready=babel-guns` (World 05). By day, at the helm of her galleon
// off the Babel Spire, her bow on one of its guns and within its reach, every other ship of hers astern (./off-guns.ts);
// the guns (./wonder-guns.rules.ts) lay on her and fire.

import { defineScene } from '@/app/ready/scene';
import { offGuns } from './off-guns';

export default defineScene({
  id: 'babel-guns',
  name: "The Babel Spire's guns",
  sees: 'By day, at the helm of her galleon off the Babel Spire, her bow on a gallery ledge high on the tower, her other ships astern. The gun tower on the ledge lays on her and fires down, each ball a blast by her ship. Fire on it: the blast breaks the tower, and a tower in rubble has lost its gun.',
  from: 'fleet',
  make: (kit) => offGuns(kit, 'babel') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
