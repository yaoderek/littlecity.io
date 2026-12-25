// The shipwrecked (Sea 46): what a save could lose. Their cannon and gold come once, a page closed in the middle included; an
// older world's boat, and one mended before they were thought of, keep the cannon they had.
import { expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { PAY } from '@/empire/lights/sea/pay';
import type { Find } from '@/world/big/finds';
import gun from '../acts/gun.rules';
import deck, { type Her } from '../met/deck/deck.rules';
import rescue from './rescue.rules';

const FIND = { id: 'rescue', kind: 'rescue', x: 530, z: 520 } as Find;
function game(saved: Record<string, unknown> | null, finds: readonly Find[] = [FIND]) {
  const e = createEmpire(3, saved, 0, [deck, gun, rescue]);
  e.setWater(() => true);
  e.setFinds(finds);
  for (let i = 1; i < 5; i++) e.tick(i * 1000, i);
  return { e, r: contentOf(e, rescue)!, g: contentOf(e, gun)!, d: contentOf(e, deck)!, save: () => JSON.parse(JSON.stringify(e.snapshot())) as Record<string, unknown> };
}

test('their cannon and gold are hers once, though the page closes as they come over', () => {
  const a = game(null);
  expect([a.r.state, a.g.fitted]).toEqual(['waiting', false]);
  const b = game({ ...a.save(), boatRepaired: true });
  expect([b.r.state, b.g.fitted]).toEqual(['waiting', false]);
  const gold = b.e.gold;
  expect(b.r.take()).toEqual({ gun: true });
  const c = game(b.save());
  expect([c.r.state, c.g.fitted, c.e.gold - gold]).toEqual(['aboard', true, PAY.sailors.gold]);
  c.r.give();
  expect(c.r.take()).toBeNull();
  expect(game(c.save()).e.gold).toBe(c.e.gold);
  const her: Her = { x: 500, z: 500, heading: 0, kind: 'first', helm: false, home: { x: 500, z: 500 }, docked: true, wind: { x: 0, z: 1 }, dark: () => 40 };
  c.d.step(0.1, her);
  c.d.step(0.1, her);
  // (No house here yet: they wait for beds, and a page closed meanwhile loses none of them.)
  expect((game(c.save()).save().content as { rescue: unknown }).rescue).toEqual({ state: 'home', beds: 3 });
});

test('an older world, and a boat mended before them, keep their cannon', () => {
  expect(game(null, []).g.fitted).toBe(true);
  const old = game(null, []).save();
  expect(game({ ...old, boatRepaired: true, content: {} }).g.fitted).toBe(true);
});
