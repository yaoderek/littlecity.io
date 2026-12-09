// Empire, the town asks (design 6.3): three residents stand where their requests make sense, each with
// a picture bubble: a house to build on the square, fish at the pier, coins from a stall. After a few
// seconds the stall's request is done: its resident cheers and the reward flies up to the count.
//
//   tools/turn.sh gpu npm run shots -- 'empire/requests' --settle 12
//   tools/turn.sh gpu npm run shots -- 'empire/requests' --settle 17      the cheer and the reward

import type { OpenRequest } from '@/empire/api';
import { HOME } from '@/empire/api';
import { fakeEmpire } from '@/life/empire/testing/fake';
import { earnersOf, empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';
import { grownTown } from '../core/grown-town';

const town = grownTown('market', 3, 1, 'market');

const requests: OpenRequest[] = [
  { n: 1, region: HOME, want: { type: 'build', entry: 'chapel' }, reward: { coins: 40, stock: { blocks: 6 } }, done: false },
  { n: 2, region: HOME, want: { type: 'job', job: 'fishing', count: 3, done: 0 }, reward: { coins: 30 }, done: false },
  { n: 3, region: HOME, want: { type: 'collect', from: 'stall', coins: 50, done: 20 }, reward: { coins: 60, stock: { garden: 4, tree: 2 } }, done: false },
];

const marker = empireScenario(
  'empire-requests',
  (t) => fakeEmpire({ earners: earnersOf(t), requests }),
  (e, t) => {
    if (t >= 14 && !e.requests().find((r) => r.n === 3)?.done) e.setRequests(e.requests().map((r) => (r.n === 3 ? { ...r, done: true } : r)));
  },
);

export default scenario({
  ...town,
  name: 'empire-requests',
  about: 'Empire: residents with request bubbles; one done at 14 s (cheer, reward flying out).',
  rules: [...(town.rules ?? []), marker],
  cameras: (town.cameras ?? []).filter((c) => c.name === 'overview' || c.name === 'square' || c.name === 'harbour'),
});
