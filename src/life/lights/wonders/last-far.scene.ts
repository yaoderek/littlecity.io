// `?empire=new&ready=last-far` (World 24): the last ring from far out on her way in (`&off=`: columns from its middle).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { offWonder } from './world-tree.scene';

const OFF = 230;

export default defineScene({
  id: 'last-far',
  name: 'The last ring, from far',
  sees: 'At the helm in the far sea, the ring round the Great Lighthouse ahead, wider than the picture: its wall, its citadels, the gate toward her, the inner ring and the tower over them.',
  from: 'voyage',
  make: (kit) => {
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    return offWonder(kit, 'great-lighthouse', Number(new URLSearchParams(globalThis.location?.search ?? '').get('off')) || OFF) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, 32),
});
