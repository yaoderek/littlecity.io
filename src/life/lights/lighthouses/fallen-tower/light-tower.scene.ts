// The Fallen Tower: `?empire=new&ready=light-tower`. Firstlight lit (WRITTEN), the helm taken off the tower's stones.
import { defineScene } from '@/app/ready/scene';
import { lieOff } from '../scenes';
import { N } from './fallen-tower.rules';

export default defineScene({
  id: 'light-tower',
  name: 'Light 2: the Fallen Tower',
  sees: 'At the helm off the Fallen Tower, its drums lying round the stump: "Raise it: 300 gold". E once: each piece in its turn swings up and settles, the lantern last. Then "Light it", and she can travel between lit lights from the map.',
  from: 'voyage',
  make: (kit) => {
    kit.st.grant({ setGold: 900 });
    return lieOff(kit, { n: N, lit: [1] });
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
