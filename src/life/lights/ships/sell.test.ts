// (Home 32.6) A ship sold: half her price back, her gear in the store; never the last, nor one at sea.
import { beforeAll, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { SHIPS } from '@/empire/lights/sea/tuning';
import shop from '@/life/lights/sea/shop/shop.rules';
import { fleetSea, HOME } from '../fighting/fleet/fleet.sea';
import sell from './sell.rules';

beforeAll(async () => {
  await loadContentRules();
});

test('sold: half of what she cost, her gear in the store, her kind still hers to build; never at sea, never the last', () => {
  const w = fleetSea({ ships: [{ id: 1, kind: 'frigate' }, { id: 2, kind: 'cog' }], more: [shop, sell], saved: { boatRepaired: false, content: { fleet: { home: HOME }, shop: { open: ['net'], store: { net: 1 } } } } });
  const s = contentOf(w.e, sell)!, gear = contentOf(w.e, shop)!;
  expect(gear.fit('net', 1)).toBe(null);
  expect(gear.stock('net')).toBe(0);
  w.f.lay(1, HOME.x + 60, HOME.z, 90);
  expect(s.why(1)).toBe('sea');
  w.f.settle(1);
  expect(s.why(1)).toBe(null);
  const gold = w.e.gold, blocks = w.e.blocks;
  expect(s.sell(1, w.e)).toBe(true);
  expect([w.e.gold - gold, w.e.blocks - blocks]).toEqual([SHIPS.frigate.build / 2, Math.floor(SHIPS.frigate.blocks / 2)]);
  expect(gear.stock('net')).toBe(1);
  expect(w.e.ships().map((x) => x.id)).toEqual([2]);
  expect(w.ctx().s.sea.unlocked).toContain('frigate');
  expect(s.why(2)).toBe('last');
  expect(s.sell(2, w.e)).toBe(false);
});
