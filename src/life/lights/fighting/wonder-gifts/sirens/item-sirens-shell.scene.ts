// `?empire=new&ready=item-sirens-shell` (Sea 55): the shell of the Sirens, beaten in an older save, comes up out of the sea.
import { defineScene } from '@/app/ready/scene';
import { offBeast } from '../gift-scene';

export default defineScene({
  id: 'item-sirens-shell',
  name: 'The Sirens’ Shell comes up',
  sees: 'At the helm of her galleon on the open sea, the Sirens beaten before. In a few seconds the sea ahead of her boils and a great conch comes up out of it and floats there. Sail through it: its card says what it does; E, or "Fit it": the shell lies on her bow, a wing folded along each side of her, pearl and rose.',
  from: 'launch',
  make: (kit) => offBeast(kit, 'sirens'),
  up: (lc) => void lc.sea?.takeHelm(),
});
