// `?empire=new&ready=kraken-bar` (Fighting 24): the one health bar on the kraken. As `kraken`, dealt half fought: two arms
// severed (their segments broken off), a third hurt, her own hull hit, so every state of the bar is on the screen.
// Shoot the last arms off and the bar fills again for the head.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from '../kraken/kraken.rules';
import { armedAtSea } from '../kraken/kraken.scene';

export default defineScene({
  id: 'kraken-bar',
  name: 'The health bar: the kraken',
  sees: 'At the helm, the kraken half fought: top middle one bar, "Kraken", in a segment an arm and its head last; two broken off, a third half drained. Hit any arm: its segment drains with a chip of white; severed, it cracks and drops off. All arms gone, the bar fills again: "The head". Bottom middle, her own slim bar.',
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareHalf();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
