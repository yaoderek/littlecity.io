// Empire, a rank reached (design 6.4): a festival on the square (bunting, the town gathered round it
// cheering, hats in the air) while the gift ship comes in from the edge of the map; its crates come
// ashore and open into the rank's new pieces. A grown harbour town; the fake empire reaches Hamlet.
//
//   tools/turn.sh gpu npm run shots -- 'empire/gift'                  the festival, the cog coming in
//   tools/turn.sh gpu npm run shots -- 'empire/gift' --settle 45      the crates coming ashore
//   tools/turn.sh gpu npm run shots -- 'empire/gift' --settle 90      the crates opening on the square

import { fakeEmpire } from '@/life/empire/testing/fake';
import { empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';
import { grownTown } from '../core/grown-town';

const town = grownTown('market', 3, 1, 'market');

const marker = empireScenario(
  'empire-gift',
  () => fakeEmpire({ rank: 0 }),
  (e, t) => {
    if (t === 0) e.setRank(1, 1);
  },
);

export default scenario({
  ...town,
  name: 'empire-gift',
  about: 'Empire: Hamlet reached: the festival on the square and the gift ship coming in (--settle 45, 90 for the crates).',
  rules: [...(town.rules ?? []), marker],
  cameras: (town.cameras ?? []).filter((c) => c.name === 'overview' || c.name === 'square' || c.name === 'harbour'),
});
