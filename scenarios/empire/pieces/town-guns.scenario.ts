// Her town's guns side by side (Fighting 40): the Cannon, the Long gun, the Great gun, the Mortar and the Great mortar, by a
// house and a tower for their size, on the ground and up on a tower.

import { GUN_KINDS } from '@/core/guns';
import { scenario } from '@/scenario';

export default scenario({
  name: 'empire.town-guns',
  seed: 12,
  about: 'Every gun of her town in a row by the shore, a house and a tower behind them, one on the tower.',
  terrain(t) {
    t.flat(1);
    t.water(0, 26, 47, 47);
  },
  build(b) {
    GUN_KINDS.forEach((kind, i) => b.put(kind, 18 + i * 2, 24));
    b.house(19, 21, { floors: 2, color: 3 });
    b.house(24, 21, { color: 1 });
    b.tower(27, 21, { floors: 2 });
    b.block('greatgun', 27, 3, 21);
  },
  cameras: [
    { name: 'town', yaw: 45, pitch: 35, zoom: 2.4, target: [23, 1, 23] },
    { name: 'close', yaw: 30, pitch: 28, zoom: 7, target: [21, 1.3, 24] },
    { name: 'close-b', yaw: 30, pitch: 28, zoom: 7, target: [25, 1.3, 24] },
    { name: 'back', yaw: 215, pitch: 32, zoom: 6, target: [22.5, 1.3, 24] },
  ],
  expect(plan, _dressing, check) {
    check.equal([...plan.structures.values()].filter((s) => s.kind === 'mortar' || s.kind === 'greatgun').length, 3, 'guns');
  },
});
