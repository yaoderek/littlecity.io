// `?empire=new&ready=film-kraken` (Slice 06): the first kraken at its last hit; a few seconds on it is beaten (sooner if she
// shoots it) and its film plays.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import kraken from '../../fighting/kraken/kraken.rules';
import { armedAtSea } from '../../fighting/kraken/kraken.scene';

export default defineScene({
  id: 'film-kraken',
  name: 'Film: the first kraken beaten',
  sees: 'At the helm, the first kraken at its last hit: three seconds on it is beaten, the view flies from her helm into its film: its last arm falls across her deck and slides off, its great eye looks at her once and shuts, the sea closes and her crew cheer. Any key skips. Then the view flies home to the helm, its hoard floating.',
  from: 'voyage',
  make(kit) {
    const look = armedAtSea(kit);
    contentOf(kit.st.e, kraken)?.prepareLast();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
