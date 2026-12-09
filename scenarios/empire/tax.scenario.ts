// Empire, the tax collector (design 6.2): a Town-rank market town with a town hall; a resident with a
// satchel that glints walks from purse to purse, and each one's coins fly up to the count.
//
//   tools/turn.sh gpu npm run shots -- 'empire/tax' --settle 30

import { fakeEmpire } from '@/life/empire/testing/fake';
import { earnersOf, empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';
import { grownTown } from '../core/grown-town';

const town = grownTown('market', 3, 1, 'market');

const marker = empireScenario('empire-tax', (t) => {
  const earners = earnersOf(t);
  return fakeEmpire({ rank: 3, earners, purses: Object.fromEntries(earners.map((x, i) => [x.key, [40, 120, 70][i % 3]!])) });
});

export default scenario({
  ...town,
  name: 'empire-tax',
  about: 'Empire: the tax collector on his round of the purses (--settle 30).',
  rules: [...(town.rules ?? []), marker],
  cameras: (town.cameras ?? []).filter((c) => c.name === 'square'),
});
