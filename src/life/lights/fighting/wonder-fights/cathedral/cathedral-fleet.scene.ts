// `?empire=new&ready=cathedral-fleet` (Wonders 01): the Drowned Cathedral with a fleet of six: "your fleet can't barely fit in the middle of it".

import { defineScene } from '@/app/ready/scene';
import { atCathedral, unseen } from './cathedral-fight.scene';

export default defineScene({
  id: 'cathedral-fleet',
  name: 'The Drowned Cathedral, with a fleet of six',
  sees: 'At the helm of her galleon off the Drowned Cathedral, five ships astern. The bell hangs over the open sea, so none of them need go in among the walls: they lie off it with her. They leave the bell alone till she has shot it, or picked it as their target; then they fire on it too. Three rings light the cathedral.',
  from: 'voyage',
  make(kit) {
    const look = atCathedral(kit, { x: 52, z: 0 }, {}, ['galleon', 'frigate', 'frigate', 'galleon', 'cog', 'cog']);
    unseen(kit);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
