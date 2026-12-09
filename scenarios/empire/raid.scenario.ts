// Empire, a raid for real gold (design 6.6): the harbour town with purses at its earners and coins in
// the treasury; the empire says a raid is due, so one comes by itself: the horn and a sail on the
// horizon, the longship runs in, the looters go for the purses and the town hall and come back with
// sacks of gold that glint in their hands, piled at the landing.
//
//   tools/turn.sh gpu npm run shots -- 'empire/raid' --settle 20       the sail coming in
//   tools/turn.sh gpu npm run shots -- 'empire/raid' --settle 60       looters with sacks of gold

import { fakeEmpire } from '@/life/empire/testing/fake';
import { earnersOf, empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';
import { grownTown } from '../core/grown-town';

const town = grownTown('market', 3, 1, 'market');

const marker = empireScenario('empire-raid', (t) => {
  const earners = earnersOf(t);
  return fakeEmpire({ earners, purses: Object.fromEntries(earners.map((x, i) => [x.key, [60, 25, 110][i % 3]!])), coins: 900, raidDue: true, terms: { hull: 4, warning: 15, limit: 270 } });
});

export default scenario({
  ...town,
  name: 'empire-raid',
  about: 'Empire: a raid comes when due and loots purses and the treasury in sacks of gold (--settle 20, 55).',
  rules: [...(town.rules ?? []), marker],
  cameras: [town.cameras![0]!, { name: 'beach', yaw: 45, pitch: 35, zoom: 4, target: [35, 1, 13] }],
});
