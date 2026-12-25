// `?empire=new&ready=great-far` (Lighthouses 11): the Great Lighthouse from 250 columns off, over the mist, dark.
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { offWonder } from './world-tree.scene';

/** Columns from its middle (500 is the furthest it was looked at from). */
const OFF = 250;

/** The mouse already moved up so far (degrees): all of it stands in the picture. */
const LOOK_UP = 30;

export default defineScene({
  id: 'great-far',
  name: 'The Great Lighthouse, from far',
  sees: 'At the helm in the far sea, the Great Lighthouse 250 squares ahead: its tower stands over the mist and over everything else, and is known at once by its shape.',
  from: 'voyage',
  make: (kit) => {
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    return offWonder(kit, 'great-lighthouse', Number(new URLSearchParams(globalThis.location?.search ?? '').get('off')) || OFF) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, LOOK_UP),
});
