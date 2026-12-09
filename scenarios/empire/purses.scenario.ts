// Empire, the town that pays (design 6.2): purses at the earners of a grown market town. Pouches by
// the doors and on the counters, fat sacks (full) that glint and hop, one orphan sack lying where an
// earner stood, "hands wanted" signs at the earners nobody works at, and a sale's jingle every few
// seconds. A fake empire (src/life/empire/testing) stands in for the real one.
//
//   tools/turn.sh gpu npm run shots -- 'empire/purses'

import { key } from '@/core/grid';
import { fakeEmpire } from '@/life/empire/testing/fake';
import { earnersOf, empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';
import { grownTown } from '../core/grown-town';

const town = grownTown('market', 3, 1, 'market');

const marker = empireScenario(
  'empire-purses',
  (t) => {
    const earners = earnersOf(t, ['inn', 'barn', 'smithy']);
    const purses: Record<string, number> = {};
    earners.forEach((e, i) => {
      purses[e.key] = [30, 120, 60, 3, 140, 22, 90][i % 7]!;
    });
    // An orphan: an earner that was pulled down, its purse lying on the ground by the square.
    const sq = town.cameras?.find((c) => c.name === 'square')?.target ?? [24, 1, 24];
    const orphanAt = key(Math.round(sq[0]) + 2, Math.round(sq[1]), Math.round(sq[2]) + 1);
    return fakeEmpire({ earners, purses, orphans: { 'shop@orphan': [orphanAt, 45] }, cap: 100 });
  },
  (e, t) => {
    // A sale every couple of seconds at one stall or another: the pouch jingles.
    const list = e.earners().filter((x) => x.kind === 'stall');
    if (list.length === 0) return;
    const i = Math.floor(t / 0.7);
    if (Math.floor((t - 1 / 30) / 0.7) !== i) e.sale(list[i % list.length]!.key);
  },
);

export default scenario({
  ...town,
  name: 'empire-purses',
  about: 'Empire: purses at the earners (pouches, full sacks, an orphan), hands-wanted signs, a sale jingling.',
  rules: [...(town.rules ?? []), marker],
  cameras: [
    ...(town.cameras ?? []).filter((c) => c.name === 'overview' || c.name === 'square'),
    { name: 'close', yaw: 45, pitch: 35, zoom: 8, target: town.cameras?.find((c) => c.name === 'square')?.target ?? [24, 1, 24] },
  ],
});
