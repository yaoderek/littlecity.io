// The bow chaser's prepared scene (order 08a): `?empire=new&ready=gun-chase`. The first boat out with the long gun
// and the bow chaser fitted, the wreckers' sloop 8 columns dead ahead running away from her.
import { defineScene } from '@/app/ready/scene';
import { lookAt, outWithSloop } from '../scenes';

export default defineScene({
  id: 'gun-chase',
  name: 'The bow chaser',
  sees: 'The first boat out with the long gun and the bow chaser fitted, the wreckers\' sloop 8 columns dead ahead, running. Take the helm: with the sloop ahead the word over it is "Fire the chaser" and the ring draws tight in 2 s; turn it off her bow past 35° and the long gun takes over.',
  from: 'voyage',
  make(kit) {
    const out = outWithSloop(kit, ['bow-chaser'], { ahead: 8, turn: 0 });
    return out ? lookAt(out, kit.look) : kit.look;
  },
});
