// `?empire=new&ready=angler` (Fighting 50): the light has just gone out.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './angler-bait.scene';

export default defineScene({
  id: 'angler',
  name: 'The Angler comes',
  sees: 'At the helm of her frigate, a galleon and a frigate with her, a small lighthouse close ahead: its lamp goes out. A breath of silence. The rock is lifted off the sea on a rod, and behind it all of the Angler comes up, till it stands over her masts and roars. Back at her helm it is still there; then it sinks, slowly, and the first bite comes: sail out of the ring of its teeth. Then the dark, its one lamp coming for her (shoot it, or out of its way), and its mouth open to the sea (sail away, or fire into it). Its lamp, eyes and mouth are weak. At half its health all of it comes up again, and it charges.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'turn'),
  up: (lc) => void lc.sea?.takeHelm(),
});
