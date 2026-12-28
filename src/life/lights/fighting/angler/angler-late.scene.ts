// `?empire=new&ready=angler-late` (Fighting 50): half its health gone; all of it comes up.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './angler-bait.scene';

export default defineScene({
  id: 'angler-late',
  name: 'All of the Angler',
  sees: 'At the helm of her frigate, a galleon and a frigate with her, the Angler half beaten ahead: all of it rises out of the sea again, and roars. Then it comes down its lane at her with its mouth wide: out of its way. After that its bite, its dark and its open mouth. Beaten, its lamp breaks off, gold floats up, and in a few seconds the lamp comes up for her bow.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'late'),
  up: (lc) => void lc.sea?.takeHelm(),
});
