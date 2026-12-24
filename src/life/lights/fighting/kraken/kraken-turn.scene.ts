// (Fighting 28) The kraken at its turn, half way through the fight: `?empire=new&ready=kraken-turn`. As `kraken`, but dealt half beaten.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from './kraken.rules';
import { armedAtSea } from './kraken.scene';

export default defineScene({
  id: 'kraken-turn',
  name: 'The kraken turns',
  sees: 'At the helm out at sea, the kraken half beaten: all of it goes under at once, the sea falls still and its great shadow circles her ship; then it bursts up over her, roaring, fresh arms round it, its skin hot and its eyes burning ("Now it\'s angry!"). From here its slams come in twos and its lunges too.',
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareTurn();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
