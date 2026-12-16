// `?empire=new&ready=grey-patrol-lone` (Fighting 15): her first boat alone meets a Grey Court patrol. The same
// water and patrol as ./grey-patrol.scene.ts, she at the helm of her first boat, its long gun fitted, nothing with
// her: their broadsides outrange her one gun and a single one can sink her. She must turn and run (her boat is
// faster than their ships), and the patrol gives up once she is out of its sight.

import { defineScene } from '@/app/ready/scene';
import { layPatrol, PATROL_SCENE, patrolScene } from './grey-patrol.scene';

export default defineScene({
  id: 'grey-patrol-lone',
  name: 'The Grey Court’s patrol against her first boat',
  sees: 'At the helm of her first boat alone in the Grey Court’s waters by day, a Grey Court patrol (a ship of the line and three frigates) coming down on her from the north. "The Grey Court’s navy!", their pins with a "!", a Missions line at the helm; their broadsides outrange her gun: turn and run.',
  from: 'voyage',
  make(kit) {
    const r = patrolScene(kit, []);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'frigate', across: 0, along: 10 },
      { kind: 'frigate', across: -7, along: -5 },
      { kind: 'frigate', across: 7, along: -5 },
    ], PATROL_SCENE.ahead);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
