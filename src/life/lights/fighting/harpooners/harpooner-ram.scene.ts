// `?empire=new&ready=harpooner-ram` (Fighting 47): a big Harpooner that means to ram her first.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-ram',
  name: 'A big Harpooner rams',
  sees: 'At the helm of her frigate, a cog astern: a big black ship wins room, comes round bow on with a horn, and a broad lane lies on the water. Then it runs down it, white water at its stem. In the lane she is thrown aside and loses a good share of her hull; out of it the ship runs past and wallows: fire. Its broadside comes next: a row of rounds on the water that its balls fall into. Its winch shot away as it gathers itself, it breaks off.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'ram', ['frigate', 'cog'], { hull: 1, guns: 0, sails: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
