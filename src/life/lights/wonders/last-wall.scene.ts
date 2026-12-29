// `?empire=new&ready=last-wall` (World 24): her ship under the wall, before the gate toward home (`&off=`: columns from its middle).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { seeWonder } from '../sea/first-sight/first-sight';
import { offWonder } from './world-tree.scene';

const OFF = 122;

export default defineScene({
  id: 'last-wall',
  name: 'The last ring, under its wall',
  sees: 'Her ship close under the outer wall, before the gate toward home: the gate stands far over her masts, and the wall runs out of the picture on both sides.',
  from: 'voyage',
  make: (kit) => {
    // (Met before: it stands in its colours.)
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    const great = kit.st.g.plan.wonders?.find((w) => w.id === 'great-lighthouse');
    if (great) seeWonder(kit.st.field, great);
    return offWonder(kit, 'great-lighthouse', Number(new URLSearchParams(globalThis.location?.search ?? '').get('off')) || OFF) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, 30),
});
