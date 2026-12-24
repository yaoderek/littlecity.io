// `?empire=new&ready=film-kraken` (Slice 06): the first kraken at its last hit; a few seconds on it is beaten (sooner if she
// shoots it) and its film plays.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from '../../fighting/kraken/kraken.rules';
import { armedAtSea } from '../../fighting/kraken/kraken.scene';

export default defineScene({
  id: 'film-kraken',
  name: 'Film: the first kraken beaten',
  sees: 'At the helm, the first kraken at its last hit: three seconds on it is beaten, the paper closes and its film plays: an arm slides off her deck, its great eye looks at her once and shuts, the sea closes and her crew cheer. Any key skips. Then the helm as it was, its hoard floating.',
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareLast();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
