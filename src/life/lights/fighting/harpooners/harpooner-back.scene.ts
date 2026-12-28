// `?empire=new&ready=harpooner-back` (Sea 56): her ship under black sails, one hit from being hers again.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-back',
  name: 'Her taken ship won back',
  sees: 'Her galleon, just taken, comes round under black sails, all but beaten. One shot into it: the black sails drop, the lanterns go out, and it is hers again where it lies, badly hurt, back in her fleet with all that was fitted to it.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'back', ['galleon', 'frigate', 'frigate'], { hull: 1, guns: 1, sails: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
