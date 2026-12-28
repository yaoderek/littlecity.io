// `?empire=new&ready=item-anglers-lamp` (Fighting 50): the lamp of an Angler, beaten in an older save, comes up out of the sea.
import { defineScene } from '@/app/ready/scene';
import { offBeast } from '../gift-scene';

export default defineScene({
  id: 'item-anglers-lamp',
  name: 'The Angler’s Lamp comes up',
  sees: 'At the helm of her galleon on the open sea, an Angler beaten before. In a few seconds the sea ahead of her boils and a little lighthouse on a lump of rock comes up out of it and floats there, lit. Sail through it: its card says what it does; E, or "Fit it": a rod grows over her bow with the lamp at its end, teeth under her stem, small lamps along her sides. Then G near an enemy: it cannot take its eyes off it.',
  from: 'launch',
  make: (kit) => offBeast(kit, 'angler'),
  up: (lc) => void lc.sea?.takeHelm(),
});
