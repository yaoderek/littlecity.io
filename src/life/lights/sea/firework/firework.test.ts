// What would hurt unseen: a save that no longer loads, a rocket burnt for nothing, one that breaks what is hers.
import { expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import gun from '../acts/gun.rules';
import shop from '../shop/shop.rules';
import firework, { PRICE } from './firework.rules';

const HER = { x: 100, z: 100, heading: 0, craft: { kind: 'sloop' as const, ship: 2 } };

function sea(gold: number, content: Record<string, unknown> = {}) {
  const foes = { brig: { x: 130, taken: 0, hits: 12 }, near: { x: 134, taken: 0, hits: 12 }, kraken: { x: 126, taken: 0, hits: 80 }, far: { x: 190, taken: 0, hits: 12 } };
  const name = (id: string) => id.split('-')[0] as keyof typeof foes;
  const foe = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimFoes('target', () => Object.entries(foes).filter(([, f]) => f.taken < f.hits).map(([k, f]) => ({ id: `${k}-1`, x: f.x, z: 100, hits: f.hits, taken: f.taken, afloat: true, heading: 0 })), (id) => void foes[name(id)].taken++);
      return {};
    },
  });
  const all = [gun, shop, firework, foe], base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const ships = [{ id: 2, kind: 'sloop', state: 'idle', startedAt: 0, yard: 'y', route: null }];
  const e = createEmpire(3, { ...base, gold, chapter: 3, boatRepaired: true, ships, content }, 0, all);
  contentOf(e, gun)!.her(HER);
  e.tick(0, 0);
  return { e, f: contentOf(e, firework)!, shop: contentOf(e, shop)!, foes, all };
}

it('broken or missing bags load; none is hers until bought, and an older save\'s unflown present is taken back', () => {
  for (const bag of [undefined, null, 7, 'x', [], { given: 'no', flown: 'x' }]) {
    const { f } = sea(0, { firework: bag, shop: bag });
    expect(f.left).toBe(0);
  }
  expect(sea(0, { firework: { given: true, flown: 0 }, shop: { store: { firework: 1 } } }).f.left).toBe(0);
  expect(sea(0, { firework: { given: true, flown: 0 }, shop: { store: { firework: 3 } } }).f.left).toBe(3);
  const { e, f, all } = sea(0, { shop: { store: { firework: 1 } } });
  expect(f.light()).toBe(true);
  const again = contentOf(createEmpire(3, JSON.parse(JSON.stringify(e.snapshot())), 0, all), firework)!;
  expect([again.left, again.flown]).toEqual([0, 1]);
});

it('another for its gold, taken once; none is lit that she has not', () => {
  const { e, f, shop } = sea(PRICE * 1.5);
  expect(f.light()).toBe(false);
  const had = e.gold;
  shop.buy('firework');
  expect(had - e.gold).toBeCloseTo(PRICE, 0);
  expect(f.left).toBe(1);
  shop.buy('firework');
  expect(f.left).toBe(1);
  expect(had - e.gold).toBeCloseTo(PRICE, 0);
  expect(f.light()).toBe(true);
  expect(f.light()).toBe(false);
});

it('a ship it runs into is struck, those near singed, a boss barely, and what is far left alone', () => {
  const { f, foes } = sea(0);
  const did = f.burst({ x: 130, y: 1.5, z: 100, struck: 'hull' });
  expect(did.foe).toBe('brig-1');
  expect(foes.brig.taken).toBe(7);
  expect(foes.near.taken).toBe(2);
  expect(foes.kraken.taken).toBeLessThanOrEqual(3);
  expect(foes.far.taken).toBe(0);
});
