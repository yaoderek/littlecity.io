// The kraken's head up, its prepared scene: `?empire=new&ready=kraken-head`. As `kraken`, but dealt with its arms
// beaten already (the last going under) and its head rearing up out of the sea off her bow: two hits drive it off.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from './kraken.rules';
import { armedAtSea } from './kraken.scene';

export default defineScene({
  id: 'kraken-head',
  name: "The kraken's head",
  sees: "At the helm out at sea, the kraken's arms beaten: its last arm going under, its great head rearing up out of the sea off her bow, its gold eyes on her (\"Its head is up: shoot it!\"). Two hits drive it under: its hoard floats, \"The kraken is driven off\", \"New: Kraken hide\".",
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareHead();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
