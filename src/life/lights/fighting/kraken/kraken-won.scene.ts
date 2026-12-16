// The kraken driven off, its prepared scene: `?empire=new&ready=kraken-won`. As `kraken`, but dealt at its last
// moment: every arm beaten, the last one going under, its head sinking, its hoard floating round where it went down,
// "The kraken is driven off" and the first time's "New: Kraken hide".

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from './kraken.rules';
import { armedAtSea } from './kraken.scene';

export default defineScene({
  id: 'kraken-won',
  name: 'The kraken driven off',
  sees: 'At the helm out at sea, the kraken at its last: its last arm going under with a splash, its head sinking, the water clearing; its hoard of wreckage floats off her bow (sail through it: gold and Blocks), "The kraken is driven off" and "New: Kraken hide. +1 Hull for every ship that fought".',
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareWon();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
