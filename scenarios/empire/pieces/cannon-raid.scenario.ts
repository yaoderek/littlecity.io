// Empire's cannons in a raid (design 6.6, 7; pieces owner): the grown harbour town with a gun every
// few squares along its shore, where a raid's longship comes in. The guns only fire in Empire (an
// empire attached to the stage, and a raid): as a scenario it is the guns standing ready, and the
// town for a browser check of the firing (attach an empire to the stage and summon a raid).

import { columnIndex } from '@/core/grid';
import { scenario } from '@/scenario';
import harbour from '../../core/grown-harbour.scenario';

export default scenario({
  ...harbour,
  name: 'empire.cannon-raid',
  about: 'The grown harbour town with guns along its shore, for a raid.',
  build(b) {
    harbour.build(b);
    const h = b.terrain.height;
    for (let z = 1; z < 47; z += 3) {
      for (let x = 1; x < 47; x += 3) {
        if (h[columnIndex(x, z)] === 0) continue;
        if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => h[columnIndex(x + dx!, z + dz!)] === 0)) continue;
        try {
          b.put('cannon', x, z);
        } catch {
          // Something stands there: no gun.
        }
      }
    }
  },
  expect(_plan, _dressing, check) {
    check.ok(check.applied('R-C01.cannon') > 6, 'guns along the shore');
  },
});
