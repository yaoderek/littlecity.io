// `?empire=new&ready=last-far` (World 24): the last ring from far out on her way in (`&off=`: columns from its middle).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { seeWonder } from '../sea/first-sight/first-sight';
import { offWonder } from './world-tree.scene';

const OFF = 230;

export default defineScene({
  id: 'last-far',
  name: 'The last ring, from far',
  sees: 'At the helm in the far sea, the ring round the Great Lighthouse ahead, wider than the picture: its wall, its citadels, the gate toward her, the inner ring and the tower over them.',
  from: 'voyage',
  make: (kit) => {
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    // (Its first sight is farther out than this: from here on it stands in its colours. `&met=0`: not yet met.)
    const q = new URLSearchParams(globalThis.location?.search ?? ''), great = kit.st.g.plan.wonders?.find((w) => w.id === 'great-lighthouse');
    if (great && q.get('met') !== '0') seeWonder(kit.st.field, great);
    return offWonder(kit, 'great-lighthouse', Number(q.get('off')) || OFF) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, 32),
});
