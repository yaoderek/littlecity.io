// `?empire=new&ready=great-lit` (Lighthouses 11): the Great Lighthouse lit (WRITTEN), seen from her helm off its island; best `&at=night`.
import { defineScene } from '@/app/ready/scene';
import { writeLit } from '../lighthouses/scenes';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { offWonder } from './world-tree.scene';

/** The mouse already moved up so far (degrees): all of it stands in the picture. */
const LOOK_UP = 34;

export default defineScene({
  id: 'great-lit',
  name: 'The Great Lighthouse, lit',
  sees: 'Her ship off the Great Lighthouse, at the helm: the tower bright, every window and its giant\'s lantern burning, a slow beam going round over the sea.',
  from: 'voyage',
  make: (kit) => {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    return offWonder(kit, 'great-lighthouse', 200) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, LOOK_UP),
});
