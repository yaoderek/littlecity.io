// `?empire=new&ready=grey-limping` (Fighting 15): a beaten Grey Court frigate limping home. She at the helm of her
// frigate with her galleon and a frigate astern (as ./grey-patrol.scene.ts), and 14 columns off her bow a frigate of
// the Court's patrol, its mizzen and foremast shot away and two thirds of its hull gone, making for its harbour on the
// Grey Court's west coast at a crawl, firing back when she bears. Chase it down before it is home and mended: the
// rest of its patrol is away north on its route.

import { defineScene } from '@/app/ready/scene';
import { NAVY } from './grey-navy.rules';
import { layPatrol, PATROL_SCENE, patrolScene } from './grey-patrol.scene';

export default defineScene({
  id: 'grey-limping',
  name: 'A Grey Court frigate limping home',
  sees: 'At the helm of her frigate by day, her galleon and a frigate astern; 14 columns off her bow a Grey Court frigate with two masts shot away, its hull bar low on the patrol card ("limping home"), crawling for its harbour on the Court’s coast. Close and sink it before it gets there.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon', 'frigate']);
    if (!r) return kit.look;
    const of = NAVY.kinds.frigate.hits;
    // The limping frigate off her bow, its stern to her, bound for the harbour; the rest of its patrol far to the north.
    const toHarbour = (Math.atan2(-(PATROL_SCENE.harbour.x - r.her.x), -(PATROL_SCENE.harbour.z - r.her.z)) * 180) / Math.PI;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: -150 },
      { kind: 'frigate', across: -8, along: -158 },
      { kind: 'frigate', across: 0, along: 0, taken: Math.ceil(of * 0.72), mode: 'home', heading: (toHarbour + 360) % 360 },
    ], 14);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
