// `?empire=new&ready=item-serpents-crest` (Fighting 33): the crest of a sea serpent, beaten in an older save, comes up out of the sea.
import { defineScene } from '@/app/ready/scene';
import { offBeast } from '../gift-scene';

export default defineScene({
  id: 'item-serpents-crest',
  name: 'The Serpent’s Crest comes up',
  sees: 'At the helm of her galleon on the open sea, a sea serpent beaten before. In a few seconds the sea ahead of her boils and a coral crest comes up out of it and floats there in a green light. Sail through it: its card says what it does; E, or "Fit it", and the change runs down her from her stem: scales, a crest along both her rails, fins, a tail, the serpent’s head at her bow. Then G, and she dashes.',
  from: 'launch',
  make: (kit) => offBeast(kit, 'serpent'),
  up: (lc) => void lc.sea?.takeHelm(),
});
