// The kraken's head up, its prepared scene: `?empire=new&ready=kraken-head`. As `kraken`, but dealt with its arms
// severed already (the last going under, its head hurt by each) and its head rearing up out of the sea off her bow: two
// hits drive it off.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from './kraken.rules';
import { armedAtSea } from './kraken.scene';

export default defineScene({
  id: 'kraken-head',
  name: "The kraken's head",
  sees: "At the helm out at sea, the kraken's arms severed: its last arm going under in a swirl of ink, its great head rearing up out of the sea off her bow, its glowing eyes on her, its beak snapping (\"Its head is up: shoot it!\"). Two hits kill it: it throws itself up in a last roar, topples and sinks, its hoard floats, \"The kraken is driven off\", \"New: Kraken hide\".",
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareHead();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
