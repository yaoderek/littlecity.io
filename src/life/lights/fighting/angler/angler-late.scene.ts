// `?empire=new&ready=angler-late` (Fighting 50): half its health gone; all of it comes up.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './angler-bait.scene';

export default defineScene({
  id: 'angler-late',
  name: 'All of the Angler',
  sees: 'At the helm of her frigate, a galleon and a frigate with her, the Angler half beaten ahead: it rears out of the sea, all of it, and stays up. It comes down on her with its mouth wide: out of its lane. Then its lamp, its breath, its bite and its dark, quicker. Beaten, its lamp breaks off, gold floats up, and in a few seconds the lamp comes up for her bow.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'late'),
  up: (lc) => void lc.sea?.takeHelm(),
});
