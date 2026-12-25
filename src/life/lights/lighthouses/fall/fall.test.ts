// What would hurt unseen: a tower that never comes to rest (it would never stand again), or loses stones as it is cut.
import { expect, it } from 'vitest';
import { towerCut, towerMesh } from '@/parts/lights/lighthouse';
import { cutTower, type Stone } from './cut';
import { OVER, RISE, riseAt, towerFall, type Hit } from './fall';

function cut(): Stone[] {
  const g = cutTower(towerMesh('pharos', 'lit'), towerCut('pharos'), 3);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
const at = (y: number, dir: [number, number] = [0, -1]): Hit => ({ x: -dir[0] * 8, y, z: -dir[1] * 8, dir, reach: 6.5 });

it('hit anywhere, twice, at any time, it comes to rest, and every stone goes back to its place', () => {
  const stones = cut();
  expect(stones.length).toBeGreaterThan(100);
  for (const [first, second, wait] of [[8, 30, 3], [40, 5, 5], [60, 60, 0.2]] as const) {
    const f = towerFall(stones, towerCut('pharos'), { ground: (x, z) => (Math.hypot(x, z) < 29 ? -4 : null), sea: -12 }, 5);
    f.blow(at(first));
    for (let t = 0; t < wait; t += 0.05) f.step(0.05, () => {});
    f.blow(at(second, [1, 0]));
    let t = 0;
    for (; !f.still; t += 0.05) f.step(0.05, () => {});
    expect(t).toBeLessThanOrEqual(OVER + 0.1);
    stones.forEach((s, i) => {
      const q = riseAt(s, 1, f.lay(i), RISE.all);
      q.at.forEach((v, k) => expect(v).toBeCloseTo(s.from[k]!, 6));
    });
  }
});
