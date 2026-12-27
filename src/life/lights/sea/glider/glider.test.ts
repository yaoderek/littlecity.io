// What would hurt unseen: a save that no longer loads, gold taken twice, a glider that never comes back; and that it stays up.
import { expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { GEAR } from '@/empire/lights/sea/gear';
import { contentOf } from '@/empire/lights/shared/content';
import gun from '../acts/gun.rules';
import shop from '../shop/shop.rules';
import { glideOn, lofted } from './glide';
import glider, { GLIDER } from './glider.rules';

const all = [gun, shop, glider];
function sea(gold: number, content: Record<string, unknown> = {}, kind = 'frigate') {
  const base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const ships = [{ id: 2, kind, state: 'idle', startedAt: 0, yard: 'y', route: null }];
  const e = createEmpire(3, { ...base, gold, chapter: 5, boatRepaired: true, ships, content }, 0, all);
  let play = 0;
  const run = (seconds: number): void => {
    for (let i = 0; i <= Math.round(seconds * 4); i++) {
      contentOf(e, gun)!.her({ x: 100, z: 100, heading: 0, craft: { kind: kind as 'frigate', ship: 2 } });
      e.tick(play * 1000, play);
      play += 0.25;
    }
  };
  run(0);
  return { e, run, g: contentOf(e, glider)!, shop: contentOf(e, shop)! };
}

it('bought once for its gold, and only then hers', () => {
  const { e, g, shop } = sea(GEAR.glider.unlock * 2);
  expect(g.launch()).toBe(false);
  const had = e.gold;
  expect(shop.unlock('glider')).toBe(null);
  expect(shop.unlock('glider')).toBe('open');
  expect(shop.buy('glider').why).toBe('locked');
  expect(had - e.gold).toBeCloseTo(GEAR.glider.unlock, 0);
  expect(g.launch()).toBe(true);
});

it('it always comes back, whatever the bag says, and not at once', () => {
  for (const bag of [undefined, 7, [], { ready: 'x' }, { ready: 1e12, flown: -2 }]) {
    const { g, run } = sea(0, { shop: { open: ['glider'] }, glider: bag });
    run(GLIDER.again.shot + 1);
    expect(g.launch()).toBe(true);
    expect(g.launch()).toBe(false);
    g.back('ship');
    run(GLIDER.again.ship + 1);
    expect(g.launch()).toBe(true);
    // (Closed in the air: nobody says it is back.)
    run(GLIDER.again.shot + 1);
    expect(g.launch()).toBe(true);
  }
});

it('from a small boat there is no deck for it', () => {
  expect(sea(0, { shop: { open: ['glider'] } }, 'cog').g.launch()).toBe(false);
});

it('stays up about a minute over open sea with no hand on it', () => {
  const g = lofted(300, 1.6, 300, 0), air = { size: 4000, ground: () => 0, solid: () => false, hulls: [] };
  g.x = g.z = 2000;
  let top = 0;
  while (!glideOn(g, { x: 0, y: 0, dx: 0, dy: 0, boost: false }, air, 0, 1 / 60) && g.age < 200) top = Math.max(top, g.y);
  expect(top).toBeGreaterThan(9);
  expect(g.age).toBeGreaterThan(40);
  expect(g.age).toBeLessThan(90);
});
