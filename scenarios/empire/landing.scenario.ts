// Empire, the landing (design 6.4): the settlers' cog lies at the island's pier with its crates on
// deck; the Flag is planted (the fake empire says the region is settled) and the crew carry the crates
// ashore to the little square, where each opens with a puff into a picture of the piece it held.
//
//   tools/turn.sh gpu npm run shots -- 'empire/landing'                 the crew stepping ashore
//   tools/turn.sh gpu npm run shots -- 'empire/landing' --settle 40     crates carried and set down
//   tools/turn.sh gpu npm run shots -- 'empire/landing' --settle 70     the crates opening

import { fakeEmpire } from '@/life/empire/testing/fake';
import { empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';

const marker = empireScenario('empire-landing', () => fakeEmpire({ rank: 0, giftDue: 0, settled: true, people: 0 }));

/** Flat land on columns 4–43; the pier runs east from x = 43 at z = 24, the square inland of it. */
export default scenario({
  name: 'empire-landing',
  seed: 41,
  about: 'Empire: the settlers’ cog at the pier; the crew carry the crates ashore and they open into the starting pieces (--settle 40, 70).',
  rules: [marker],
  build(b) {
    for (let x = 44; x <= 46; x++) b.put('dock', x, 24);
    b.path([40, 24], [43, 24]);
    b.plaza(36, 22, 39, 26);
    b.house(33, 21);
    b.house(33, 25, { color: 2 });
    b.house(37, 19, { color: 4, rot: 2 });
    for (const [x, z] of [[31, 18], [30, 28], [35, 29], [41, 20], [28, 23]] as const) b.put('tree', x, z);
  },
  cameras: [
    { name: 'pier', yaw: 45, pitch: 35, zoom: 4.2, target: [41, 1, 24] },
    { name: 'whole', yaw: 45, pitch: 35, zoom: 1.6, target: [26, 1, 26] },
  ],
});
