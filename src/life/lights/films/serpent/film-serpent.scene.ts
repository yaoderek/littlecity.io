// `?empire=new&ready=film-serpent` (Slice 06): the first sea serpent at its last breath; a few seconds on it is beaten
// (sooner if she shoots it) and its film plays.
import { defineScene } from '@/app/ready/scene';
import { atSea } from '../../fighting/serpent/serpent.scene';

export default defineScene({
  id: 'film-serpent',
  name: 'Film: the first sea serpent beaten',
  sees: 'At the helm of her cog, the first sea serpent at its last breath: three seconds on it is beaten and its film plays: it rears over her, lowers its great head beside her rail and bows, then all its length pours away under her keel, the leaf of its tail last. Any key skips. Then the helm as it was, its hoard floating.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'last'),
  up: (lc) => void lc.sea?.takeHelm(),
});
