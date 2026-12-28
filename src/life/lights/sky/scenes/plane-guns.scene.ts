// `?empire=new&ready=plane-guns` (Fighting 48): her biplane, and three of the Grey Court's frigates in the water off the runway.
import { runwayTown, cardUp } from '@/app/ready/runway-kit';
import { defineScene } from '@/app/ready/scene';
import { SIZE_X } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import navy from '@/life/lights/fighting/foes/grey-navy/grey-navy.rules';
import { raftAt } from '../lesson';
import { stripsOf } from '../strip';

export default defineScene({
  id: 'plane-guns',
  name: 'Planes under fire',
  sees: 'Her biplane on the strip, the card open: Fly (F). Three grey frigates lie in the water near by. Each gun that aims at her shows a red line, thin, then bright in the last half second: turn, and the shot passes. A hit costs a piece; the third brings her down.',
  from: 'shipyard-town',
  make(kit) {
    const look = runwayTown(kit, ['biplane', 'glider', 'blimp'], { gold: 3000, blocks: 120 }), s = stripsOf(kit.st.b.world)[0], h = kit.st.g.terrain.height;
    const at = s && raftAt(s, (x, z) => h[x + z * SIZE_X] ?? 0, SIZE_X);
    // (Their round is a small one off the strip's end, so they are there when she comes.)
    if (at) contentOf(kit.st.e, navy)?.lay('court', {
      route: [[-9, -6], [9, -6], [9, 6], [-9, 6]].map(([x, z]) => ({ x: at.x + x!, z: at.z + z! })),
      harbour: { ...at },
      ships: [[0, 0], [8, 3], [-8, 5]].map(([x, z]) => ({ kind: 'frigate' as const, x: Math.floor(at.x + x!) + 0.5, z: Math.floor(at.z + z!) + 0.5, heading: 90 })),
    });
    return look;
  },
  up: cardUp,
});
