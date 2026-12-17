// The deep's scene (Life 01): `?empire=new&ready=deep-whale`. Her ship at the helm in deep open water, and a whale
// surfacing at once well off her bow: its blow, its long back rolling over, its flukes as it sounds.

import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { sealifeSoon } from './sealife.show';

export default defineScene({
  id: 'deep-whale',
  name: 'A whale in the deep',
  sees: 'At the helm in deep blue water: a whale blows well off her bow, its long back rolls up and over, and its flukes rise as it sounds. The first time: "A whale, blowing off her side".',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'deep-whale', 150, 250, 300, 250) ?? kit.look,
  up: (lc) => {
    lc.sea?.takeHelm();
    sealifeSoon('whale');
  },
});
