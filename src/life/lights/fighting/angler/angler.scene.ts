// `?empire=new&ready=angler` (Fighting 50): the light has just gone out.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './angler-bait.scene';

export default defineScene({
  id: 'angler',
  name: 'The Angler comes',
  sees: 'At the helm of her frigate, a galleon and a frigate with her, a small lighthouse close ahead: its lamp goes out. Silence. The water goes dark under all her ships, two eyes open in it, the rock is lifted off the sea; the lighthouse hangs from a rod. Then the ring of its teeth: sail out of it. It bites, puts out the light and shows false ones (hit the one that sways), sucks the sea in (sail away, or fire into its mouth), swings its lamp round it. Its lamp, eyes and mouth are weak. At half its health all of it comes up.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'turn'),
  up: (lc) => void lc.sea?.takeHelm(),
});
