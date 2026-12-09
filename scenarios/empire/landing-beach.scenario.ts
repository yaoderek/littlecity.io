// Empire, the landing with no pier (design 6.4): the settlers' cog lies at anchor off the beach and a
// rowing boat brings the crates in one at a time; the crew carry them up to the square.
//
//   tools/turn.sh gpu npm run shots -- 'empire/landing-beach' --settle 25

import { fakeEmpire } from '@/life/empire/testing/fake';
import { empireScenario } from '@/life/empire/testing/scenario';
import { scenario } from '@/scenario';

const marker = empireScenario('empire-landing-beach', () => fakeEmpire({ rank: 0, giftDue: 0, settled: true, people: 0 }));

export default scenario({
  name: 'empire-landing-beach',
  seed: 42,
  about: 'Empire: the settlers’ cog at anchor off a beach; a rowing boat brings the crates in (--settle 25).',
  terrain: (t) => {
    t.flat(1);
    t.water(0, 0, 47, 47);
    t.rect(6, 6, 34, 40, 1);
    t.rect(10, 10, 28, 36, 2);
  },
  rules: [marker],
  build(b) {
    b.plaza(20, 20, 23, 24);
    b.path([24, 22], [30, 22]);
    b.house(17, 19);
    b.house(17, 24, { color: 3 });
    b.house(21, 17, { color: 5, rot: 2 });
  },
  cameras: [
    { name: 'beach', yaw: 45, pitch: 35, zoom: 3.2, target: [31, 1, 24] },
    { name: 'whole', yaw: 45, pitch: 35, zoom: 1.4, target: [24, 1, 24] },
  ],
});
