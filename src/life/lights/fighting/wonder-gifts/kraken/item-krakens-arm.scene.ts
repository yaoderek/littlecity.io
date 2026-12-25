// `?empire=new&ready=item-krakens-arm` (Fighting 33): an arm of a kraken, beaten in an older save, comes up out of the sea.
import { defineScene } from '@/app/ready/scene';
import { offBeast } from '../gift-scene';

export default defineScene({
  id: 'item-krakens-arm',
  name: 'The Kraken’s Arm comes up',
  sees: 'At the helm of her galleon on the open sea, a kraken beaten before. In a few seconds the sea ahead of her boils and an arm of the kraken comes up out of it, curled, and floats there in a warm light. Sail through it: its card says what it does; E, or "Fit it", and the change climbs over her: dark violet, eyes at her bow, feelers up her masts, two great arms along her sides. Then G near an enemy, and they seize it.',
  from: 'launch',
  make: (kit) => offBeast(kit, 'kraken'),
  up: (lc) => void lc.sea?.takeHelm(),
});
