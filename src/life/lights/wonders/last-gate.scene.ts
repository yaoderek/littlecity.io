// `?empire=new&ready=last-gate` (World 24): her ship off the gate toward home, its two citadels either side (`&off=`: columns from its middle).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { seeWonder } from '../sea/first-sight/first-sight';
import { offWonder } from './world-tree.scene';

const OFF = 208;

export default defineScene({
  id: 'last-gate',
  name: 'The last ring, one gate and its citadels',
  sees: 'Her ship off the gate toward home: the two stone watchers beside it, the wall, and the two citadels that hold it, each its own shape.',
  from: 'voyage',
  make: (kit) => {
    // (Met before: it stands in its colours.)
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    const great = kit.st.g.plan.wonders?.find((w) => w.id === 'great-lighthouse');
    if (great) seeWonder(kit.st.field, great);
    return offWonder(kit, 'great-lighthouse', Number(new URLSearchParams(globalThis.location?.search ?? '').get('off')) || OFF) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, 32),
});
