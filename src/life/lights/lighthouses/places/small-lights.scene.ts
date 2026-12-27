// `?empire=new&ready=small-lights` (World 22; Derek, 2026-12-26: "the individual small lighthouses kind of are neglected"):
// her first boat a little way off Firstlight, dark, its whole island before her. E beside it wakes the place.
import { defineScene } from '@/app/ready/scene';
import { before } from './scenes';

export default defineScene({
  id: 'small-lights',
  name: 'The small lights: Firstlight on its headland',
  sees: 'By day, at the helm off Firstlight: the dead tower on its rock at the end of a green island, the keeper’s cottage shut up over a cove, a boat drawn up. Sail in and light it: the windows go on, the washing is out, and the keeper comes out to look at the sea.',
  from: 'voyage',
  make: (kit) => before(kit, 1, 'day', 0.3, [], { off: 17, round: -0.95 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
