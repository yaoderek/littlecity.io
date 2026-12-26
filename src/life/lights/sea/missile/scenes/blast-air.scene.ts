// `?empire=new&ready=blast-air` (Look 07): one click from the missile's blast high in the open air.
import { defineScene } from '@/app/ready/scene';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { slotOf } from '@/world/big/chart';
import { fliesItself } from './blast-wall.scene';
import { offMonument } from './missile-great.scene';
import { helmLookingOut } from './missile.scene';

export default defineScene({
  id: 'blast-air',
  name: 'The blast, in mid-air',
  sees: 'Click once: the missile climbs over the water by the Great Lighthouse and goes off high in the open air. A full round ball of fire first; then its foot falls as smoke and a thin stem reaches down to the water.',
  from: 'voyage',
  make(kit) {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    return offMonument(kit, 'great-lighthouse', 128);
  },
  up(lc) {
    helmLookingOut(lc, 34);
    const s = slotOf('great-lighthouse');
    if (s) fliesItself(lc, { x: s.x, y: 34, z: s.z }, 58);
  },
});
