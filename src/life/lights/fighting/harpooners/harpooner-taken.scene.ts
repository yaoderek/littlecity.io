// `?empire=new&ready=harpooner-taken` (Sea 56): the count is out, and her ship is theirs.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-taken',
  name: 'Her ship taken by the Harpooners',
  sees: 'Her galleon has just been taken: black sails drop over hers, a skull and red lanterns are hung on it, their men swarm over it, a horn. The helm passes to the frigate by it. Then the galleon comes round and fires on her. Beat it down and it is hers again on the spot, badly hurt, with all that was fitted to it.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'taken', ['galleon', 'frigate', 'frigate'], { hull: 1, guns: 1, sails: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
