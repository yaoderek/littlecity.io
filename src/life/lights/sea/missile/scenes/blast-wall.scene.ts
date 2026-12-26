// `?empire=new&ready=blast-wall` (Look 07): one click from the missile's blast on the side of a tower.
import { defineScene } from '@/app/ready/scene';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { slotOf } from '@/world/big/chart';
import { offMonument } from './missile-great.scene';
import { helmLookingOut } from './missile.scene';
import { fliesItself } from './self-flown';

export default defineScene({
  id: 'blast-wall',
  name: 'The blast, on the side of a tower',
  sees: 'Click once: the missile flies itself into the side of the Great Lighthouse. A white star, a ball of fire to every side and back along the wall, burning stones trailing smoke, smoke pouring down and out over the water, then the stem and the cloud.',
  from: 'voyage',
  make(kit) {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    return offMonument(kit, 'great-lighthouse', 128);
  },
  up(lc) {
    helmLookingOut(lc, 34);
    const s = slotOf('great-lighthouse');
    if (s) fliesItself(lc, { x: s.x, y: 30, z: s.z });
  },
});
