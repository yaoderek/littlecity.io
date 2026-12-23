// (Platform 33) `hullsRound` gives a sailing hull just those `hullsNear(hullsOf(ctx), …)` does, in the same order and
// where they lie that moment, though it lists every hull but once a tick: asked for every hull there is, after each tick
// and after foes were moved within one, while a navy comes on against her and her fleet.
import { beforeAll, expect, test } from 'vitest';
import { foesOf, moveFoe, tellHer } from '@/empire/lights/fighting/foes';
import { hullsNear, hullsOf, hullsRound } from '@/empire/lights/fighting/hulls';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { fleetSea } from './fleet/fleet.sea';
import navy from './foes/grey-navy/grey-navy.rules';

beforeAll(async () => {
  await loadContentRules();
});

test('the hulls near one are those of the whole list, at every tick and within it', () => {
  const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], seed: 3, more: [navy], dt: 0.2, saved: { content: { gun: { fitted: true } } } });
  contentOf(w.e, navy)!.lay('p', {
    route: [{ x: 140.5, z: 100.5 }, { x: 170.5, z: 100.5 }],
    harbour: { x: 185.5, z: 20.5 },
    water: { x: 120, z: 100, r: 75 },
    ships: [{ kind: 'line', x: 140.5, z: 100.5, heading: 90 }, { kind: 'frigate', x: 132.5, z: 94.5, heading: 90 }, { kind: 'frigate', x: 132.5, z: 106.5, heading: 90 }],
  });
  w.f.lay(1, 118.5, 94.5, 270);
  w.f.lay(2, 116.5, 106.5, 270);
  const ctx = w.ctx();
  let met = 0;
  const check = (): void => {
    for (const me of hullsOf(ctx)) {
      const want = hullsNear(hullsOf(ctx), me.what, me, 9);
      expect(hullsRound(ctx, me.what, me, 9)).toEqual(want);
      met += want.length;
    }
  };
  for (let i = 0; i < 150; i++) {
    tellHer(ctx, { x: 108.5, z: 100.5, heading: 270, craft: { kind: 'first', ship: null } });
    w.run(0.2);
    check();
    const f = foesOf(ctx).find((q) => q.id.startsWith('grey-navy-'));
    if (f && i % 5 === 0 && moveFoe(ctx, f.id, f.x + 0.4, f.z, f.heading ?? 0)) check();
  }
  expect(met).toBeGreaterThan(300);
});
