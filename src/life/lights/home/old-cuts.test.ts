// A save of an earlier beta with everything Home 45 cut in it: it opens, the gold spent on it comes back once, the escort is free.
import { beforeAll, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import shop from '@/life/lights/sea/shop/shop.rules';
import stall from '@/life/lights/towns/stall/stall.rules';

beforeAll(async () => {
  await loadContentRules();
}, 60_000);

test('an empire with all of it opens; its gold comes back once; the escort lies idle', () => {
  const base = JSON.parse(JSON.stringify(createEmpire(3, null, 0).snapshot())) as Record<string, unknown> & { content: Record<string, unknown> };
  const ship = (id: number, route: string | null) => ({ id, kind: 'cog', state: route ? 'route' : 'idle', startedAt: 0, yard: '', route });
  const old = {
    ...base,
    chapter: 6,
    played: 9000,
    gold: 100,
    boatRepaired: true,
    ships: [ship(1, 'haverstock'), ship(2, 'guard@1')],
    nextShip: 3,
    // Two bolts bought and one a gift; both bombs gifts.
    powers: { lightning: 3, bomb: 2 },
    powersBought: { lightning: 2, 'big-one': 1 },
    content: {
      ...base.content,
      '@realm': { settled: [{ id: 1, cell: 4100, charter: 'fishing' }, { id: 2, cell: 9200, charter: null }], from: {}, robbed: { 1: 8990 }, traded: true },
      '@works': { level: {}, kept: null, sold: 17, eased: 8900 },
      '@powers': { held: { fog: 1, wave: 2 }, fogs: [{ x: 10, z: 10, till: 9500 }] },
      'raid-tools': { given: true, taught: true, guard: 'wanted' },
      'route-raid': { next: 9100, now: { ship: 1, t: 3 } },
      squall: { at: { x: 40, z: 40 }, spar: true },
      deck: { prepared: { name: 'squall', at: 9010 }, last: { squall: 8000 } },
      hunts: { now: { id: 'storm', from: 8000 } },
      shop: { open: ['net', 'lamp'], store: { net: 1, lamp: 2 }, on: { first: ['lamp', 'net'] }, spears: 0 },
      stall: { at: { home: { call: 1, goods: [{ kind: 'gear', id: 'lamp' }, { kind: 'map' }] } }, sold: [], plans: [] },
    },
  };
  const e = createEmpire(3, JSON.parse(JSON.stringify(old)), 0);
  // A charter, the lamp unlocked and three of it, and the two bolts at what they cost.
  const back = 1000 + 150 + 3 * 80 + 100 + 115;
  expect(e.gold).toBe(100 + back);
  expect(e.ships().find((s) => s.id === 2)).toMatchObject({ state: 'idle' });
  expect(e.ships().find((s) => s.id === 1)).toMatchObject({ state: 'route' });
  expect(contentOf(e, shop)).not.toBeNull();
  expect(contentOf(e, stall)).not.toBeNull();
  for (let i = 1; i <= 20; i++) e.tick(i * 1000, 9000 + i);
  const again = createEmpire(3, JSON.parse(JSON.stringify(e.snapshot())), 20_000);
  expect(again.gold).toBe(e.gold);
});
