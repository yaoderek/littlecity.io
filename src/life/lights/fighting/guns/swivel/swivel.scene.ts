// The swivel gun's prepared scene (order 08a): `?empire=new&ready=gun-swivel`. The first boat out with the long gun
// and the swivel fitted, the wreckers' sloop 4 columns off her right side, coming on to board.
import { defineScene } from '@/app/ready/scene';
import { lookAt, outWithSloop } from '../scenes';

export default defineScene({
  id: 'gun-swivel',
  name: 'The swivel gun',
  sees: 'The first boat out with the long gun and the swivel fitted, the wreckers\' sloop 4 columns off her right side. Take the helm: the swivel bears all round, its ring tight in 1 s; two of its hits make one; when the grapnels are on her, one swivel hit cuts them and holds the sloop off 10 s.',
  from: 'voyage',
  make(kit) {
    const out = outWithSloop(kit, ['swivel'], { ahead: 1, right: 4, turn: 270 });
    return out ? lookAt(out, kit.look) : kit.look;
  },
});
