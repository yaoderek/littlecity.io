// Empire, the raid's gold left behind (design 6.6): sacks dropped where their raiders were beaten,
// lying in the street glinting, and a sunk longship's sacks floating in to the beach.
//
//   tools/turn.sh gpu npm run shots -- 'empire/sacks'

import { fakeEmpire } from '@/life/empire/testing/fake';
import { empireScenario } from '@/life/empire/testing/scenario';
import { sacksOf } from '@/life/raid/gold';
import { scenario } from '@/scenario';
import { grownTown } from '../core/grown-town';

const town = grownTown('harbour', 2, 2, 'harbour');
const beach = [14, 1, 31] as const;

const marker = empireScenario(
  'empire-sacks',
  () => fakeEmpire({ coins: 400 }),
  (_e, t, stage) => {
    if (t !== 0) return;
    const s = sacksOf(stage);
    const lay = (x: number, y: number, z: number, afloat: boolean): void => void s.list.push({ id: s.next++, coins: 30, x, y, z, afloat, age: 9, fromY: y });
    lay(beach[0] + 2.4, 0.8, beach[2] - 1.2, false);
    lay(beach[0] + 3.1, 0.8, beach[2] - 0.3, false);
    lay(beach[0] - 2.5, 0.4, beach[2] + 2.5, true);
    lay(beach[0] - 3.4, 0.4, beach[2] + 1.6, true);
  },
);

export default scenario({
  ...town,
  name: 'empire-sacks',
  about: 'Empire: sacks of gold dropped by beaten raiders, and a sunk ship’s sacks floating in.',
  rules: [...(town.rules ?? []), marker],
  cameras: [{ name: 'beach', yaw: 45, pitch: 35, zoom: 5, target: [...beach] }],
});
