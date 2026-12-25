// `?empire=new&ready=item-sky-anchor` (Fighting 33): the Floating Isles, won in an older save, let their anchor down.
import { defineScene } from '@/app/ready/scene';
import { MIDDLE } from '../../wonder-fights/floating-isles/place';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'item-sky-anchor',
  name: 'The Sky Anchor comes down',
  sees: 'At the helm of her galleon off the Floating Isles, won before. In a few seconds a gilt anchor comes down out of the clouds ahead of her, hung from a little isle with a windmill, and floats there in a pale light. Sail through it: its card says what it does; E, or "Fit it", and cloud climbs over her: white and sky blue, wings at her bows, a great winch, and the isle comes down to ride over her on its chain. Then G sends it where the mouse points, and it drops its bomb.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'floating-isles', MIDDLE, { x: -15, z: -40 }, { x: -12, z: -14 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
