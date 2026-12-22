// `?empire=new&ready=patrol-bar` (Fighting 24): the one health bar on a group. Her frigate, a galleon and a frigate of hers
// close on a Grey Court patrol already fought: one frigate hurt, the ship of the line hurt, all in reach.

import { defineScene } from '@/app/ready/scene';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';

export default defineScene({
  id: 'patrol-bar',
  name: 'The health bar: a patrol',
  sees: 'At the helm of her frigate, two ships of hers with her, a Grey Court patrol close ahead. Top middle one bar: the ship under her aim (turn the view: it goes to another), a pip a ship under it, dark when sunk. T marks one: the bar stays on it. Bottom middle her own hull, her fleet a pip each beside it.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon', 'frigate']);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0, taken: 6 },
      { kind: 'frigate', across: 0, along: 9 },
      { kind: 'frigate', across: -8, along: 1, taken: 5 },
      { kind: 'frigate', across: 8, along: 1 },
    ], 22);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
