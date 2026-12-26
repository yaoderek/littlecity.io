// What would hurt unseen: a save that no longer loads, a missile's gold taken twice or for nothing, a boss killed in one.
import { expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import gun from '../acts/gun.rules';
import { cloudFor } from './ahead';
import { launched } from './flight';
import missile, { MISSILE } from './missile.rules';

const HER = { x: 100, z: 100, heading: 0, craft: { kind: 'submersible' as const, ship: 2 } };

function sea(gold: number, bag: unknown = undefined) {
  const foes = { frigate: { x: 130, taken: 0, hits: 12 }, kraken: { x: 134, taken: 0, hits: 80 }, far: { x: 190, taken: 0, hits: 12 } };
  const name = (id: string) => id.split('-')[0] as keyof typeof foes;
  const foe = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimFoes('target', () => Object.entries(foes).filter(([, f]) => f.taken < f.hits).map(([k, f]) => ({ id: `${k}-1`, x: f.x, z: 100, hits: f.hits, taken: f.taken, afloat: true, heading: 0 })), (id) => void foes[name(id)].taken++);
      return {};
    },
  });
  const all = [gun, missile, foe], base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const ships = [{ id: 2, kind: 'submersible', state: 'idle', startedAt: 0, yard: 'y', route: null }];
  const e = createEmpire(3, { ...base, gold, chapter: 6, boatRepaired: true, ships, content: { missile: bag } }, 0, all);
  let play = 0;
  const run = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      contentOf(e, gun)!.her(HER);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
  };
  contentOf(e, gun)!.her(HER);
  e.tick(0, 0);
  return { e, m: contentOf(e, missile)!, foes, run };
}

it('a broken or missing bag loads as a boat with one aboard', () => {
  for (const bag of [undefined, null, 7, 'x', [], { next: 3, flown: 'no' }, { next: { a: 1, 2: 'soon' }, flown: -4 }]) expect(sea(0, bag).m.state()?.aboard).toBe(true);
});

it('one aboard; another for its gold, taken once, and only when her tube is empty', () => {
  const { e, m } = sea(MISSILE.price * 3);
  expect(m.buy()).toBe(false);
  expect(m.launch()).toBe(true);
  m.home();
  expect(m.launch()).toBe(false);
  const had = e.gold;
  expect(m.buy()).toBe(true);
  expect(m.buy()).toBe(false);
  expect(had - e.gold).toBeCloseTo(MISSILE.price, 0);
  expect(m.launch()).toBe(true);
  const poor = sea(MISSILE.price - 1);
  poor.m.launch();
  expect(poor.m.buy()).toBe(false);
  expect(poor.e.gold).toBeCloseTo(MISSILE.price - 1, 0);
});

it('its blast sinks a ship, bites a boss and never kills it, and leaves what is far', () => {
  const { m, foes, run } = sea(0);
  for (let i = 0; i < 9; i++) {
    m.blast({ x: 131, y: 1, z: 100 });
    run(3);
    if (i === 0) expect([m.sunk, foes.frigate.taken, foes.kraken.taken]).toEqual([1, 12, 20]);
  }
  expect(foes.kraken.taken).toBeLessThan(80);
  expect(foes.far.taken).toBe(0);
});

it('every launch has a cloud on its line, open again three seconds before a target, and none that hides a near one', () => {
  const to = (wall: number) => cloudFor(launched(100, 500, 0), { size: 1024, ground: () => 0, solid: (_x, _y, z) => z < 500 - wall, hulls: [] });
  const along = (wall: number): number => 500 - to(wall)!.z;
  expect(along(1e4)).toBeGreaterThan(70);
  expect(along(110)).toBeLessThan(50);
  expect(to(90)).toBeNull();
});
