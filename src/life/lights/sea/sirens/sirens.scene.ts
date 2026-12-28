// `?empire=new&ready=sirens` (Sea 55): the three of them, awake.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './sirens-call.scene';

export default defineScene({
  id: 'sirens',
  name: 'The Sirens fight',
  sees: 'At the helm of her frigate, a galleon and a frigate with her, the three Sirens ahead on their rocks. Who acts rears, wings wide: rings with gaps to sail through (dotted ways show them), two rings that cross, a cry in a cone that stills her guns, stones from the cracked rocks, a lullaby for one of her ships. Hit one while her wings are wide: twice the harm, and enough of it chokes her song. Each one beaten takes her voice out of the music and her attacks with her.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'fight', 33),
  up: (lc) => void lc.sea?.takeHelm(),
});
