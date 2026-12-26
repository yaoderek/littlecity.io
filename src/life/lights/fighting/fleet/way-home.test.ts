// (Sea 48) The way home from ten far places of the real world: over water all the way, and outside every gun's reach.
import '@/life/lights/towns/grow';
import { expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { tellSea } from '@/app/ready/harbour-town';
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { homeBerth } from '@/life/lights/sea/scenes';
import wonderGuns, { WGUN } from '../wonder-guns/wonder-guns.rules';
import homeward from './homeward.rules';

const FAR: readonly [number, number][] = [[589, 345], [745, 454], [573, 721], [500, 928], [230, 751], [39, 865], [12, 237], [12, 45], [639, 12], [919, 190]];

test('home from ten far places', { timeout: 120_000 }, async () => {
  await loadContentRules();
  let looked = 0;
  readyScene('fleet', 7, 1_700_000_000_000, [], defineScene({
    id: 'far', name: '', sees: '', from: 'fleet',
    make({ st, look }: SceneKit) {
      tellSea(st);
      for (let i = 1; i < 4; i++) st.e.tick(i * 1000, i * 5);
      const h = contentOf(st.e, homeward)!, guns = contentOf(st.e, wonderGuns)!.standing(), b = homeBerth(st, 7), H = st.g.terrain.height;
      expect(guns.length).toBeGreaterThan(50);
      for (const [x, z] of FAR) {
        const more = h.way({ x, z }, b, 2.6);
        let way = more();
        while (way === undefined) way = more();
        expect(way, `${x},${z}`).not.toBeNull();
        let a = { x, z }, land = 0, shot = 0;
        for (const q of way!) {
          const n = Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) * 2);
          for (let k = 1; k <= n; k++) {
            const px = a.x + ((q.x - a.x) * k) / n, pz = a.z + ((q.z - a.z) * k) / n;
            if (H[Math.floor(px) + Math.floor(pz) * 1024] !== 0) land++;
            if (guns.some((g) => Math.hypot(g.x - px, g.z - pz) < (g.arms?.reach ?? WGUN.reach))) shot++;
          }
          a = q;
        }
        expect([land, shot], `${x},${z}`).toEqual([0, 0]);
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(6);
        looked++;
      }
      return look;
    },
  }));
  expect(looked).toBe(FAR.length);
});
