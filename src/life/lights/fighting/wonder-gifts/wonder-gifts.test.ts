// The wonders' gifts (Fighting 31, 33): given where each was won, once, an older save's too; the items that change a ship, one of each and
// one a ship; a save with the two ships they used to be; and what each does and cannot do.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { dazedOf, tellHer } from '@/empire/lights/fighting/foes';
import { giftOffered, GIFTS } from '@/empire/lights/sea/gifts';
import { giftShipsToItems, type ItemId } from '@/empire/lights/sea/items';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { slotOf } from '@/world/big/chart';
import duel, { hurtShip } from '../duel/duel.rules';
import { fleetSea } from '../fleet/fleet.sea';
import { FIST } from './colossus/fist';
import { ISLE } from './floating-isles/isle';
import gifts from './wonder-gifts.rules';

const given = (w: string[], fist: { on: number | null; lost: boolean } = { on: null, lost: false }, on: Partial<Record<ItemId, number>> = {}) => ({ gun: { fitted: true }, 'wonder-gifts': { given: w, on, fist } });

/** Her at the helm of ship 1 at (x, z), others lying near; a foe if asked. */
function sea(kinds: string[], o: { given?: string[]; on?: Partial<Record<ItemId, number>>; fist?: { on: number | null; lost: boolean }; foe?: { x: number; z: number; hits: number; armed?: boolean; heading?: number } } = {}) {
  const w = fleetSea({ ships: kinds.map((kind, i) => ({ id: i + 1, kind })), more: [gifts as never], saved: { content: given(o.given ?? [], o.fist, o.on), gold: 9000 } });
  const g = contentOf(w.e, gifts)!, d = contentOf(w.e, duel)!, ctx = w.ctx();
  const foe = o.foe ? { taken: 0, ...o.foe } : null;
  if (foe) ctx.claimFoes('test', () => (foe.taken < foe.hits ? [{ id: 'test-1', x: foe.x, z: foe.z, r: 1, long: 6, beam: 2, heading: foe.heading ?? 0, hits: foe.hits, taken: foe.taken, afloat: true, moves: 'drift', ...(foe.armed ? { armed: { reach: 15, lay: 1.5, wait: 3, reload: 3 } } : {}) }] : []), () => void foe.taken++);
  w.f.moor(20.5, 20.5);
  const her = { x: 100.5, z: 100.5, heading: 270, craft: { kind: kinds[0]!, ship: 1 as number | null } };
  kinds.forEach((_, i) => i && w.f.lay(i + 1, 100.5 - 7 * i, 100.5, 270));
  return { ...w, g, d, foe, her, ctx, go: (seconds: number, each?: () => void) => w.run(seconds, () => (each?.(), tellHer(ctx, her))) };
}

describe('given where it was won', () => {
  const at = slotOf('world-tree')!;
  function tree(lit: boolean, saved?: Record<string, unknown>) {
    const w = fleetSea({ ships: [{ id: 1, kind: 'frigate' }], more: [gifts as never], saved: { content: { conquest: { won: lit ? ['world-tree', 'colossus'] : [] }, ...saved } } });
    w.e.setWater(() => true);
    const ctx = w.ctx(), g = contentOf(w.e, gifts)!;
    const her = { x: at.x + 50, z: at.z, heading: 0, craft: { kind: 'frigate', ship: 1 } };
    return { ...w, g, her, go: (s: number, each?: () => void) => w.run(s, () => (each?.(), tellHer(ctx, her))) };
  }

  test('a wonder won in an older save gives its item the next time she sails there: afloat till she sails through it, then hers, once', () => {
    const w = tree(true);
    w.go(3);
    expect(w.g.giving?.gift).toBe('living-heart');
    const p = { ...w.g.giving! };
    w.go(p.lasts + 0.2);
    expect(w.g.giving).toBeNull();
    expect(w.g.adrift).toMatchObject({ item: 'living-heart', x: p.x, z: p.z });
    expect(w.g.has('living-heart')).toBe(false);
    [w.her.x, w.her.z] = [p.x + 1, p.z];
    w.go(0.2);
    expect(w.g.adrift).toBeNull();
    expect(w.g.has('living-heart')).toBe(true);
    expect(w.g.last).toMatchObject({ gift: 'living-heart' });
    // There and then onto the ship she steers, far from any dock; later only at one.
    expect(w.g.fit('living-heart', 1)).toBe(false);
    expect(w.g.fit('living-heart', 1, true)).toBe(true);
    expect(w.g.worn(1)).toBe('living-heart');
    w.go(20);
    expect(w.g.adrift ?? w.g.giving).toBeNull();
    const again = createEmpire(1, w.e.snapshot() as never, 0, [gifts as never]);
    expect(contentOf(again, gifts)!.all().filter((x) => x.given).map((x) => x.wonder)).toEqual(['world-tree']);
    expect(contentOf(again, gifts)!.on('living-heart')).toBe(1);
  });

  test('left afloat it comes to her; left far behind it is given again another time', () => {
    const w = tree(true);
    w.go(9);
    const far = () => Math.hypot(w.g.adrift!.x - w.her.x, w.g.adrift!.z - w.her.z);
    const was = far();
    w.go(40);
    expect(w.g.adrift === null || far() < was - 4).toBe(true);
    const v = tree(true);
    v.go(9);
    v.her.z += 200;
    v.go(1);
    expect(v.g.adrift).toBeNull();
    expect(v.g.has('living-heart')).toBe(false);
    v.her.z -= 200;
    v.go(9);
    expect(v.g.adrift).not.toBeNull();
  });

  test('not before it is won, nor far from it', () => {
    const w = tree(false);
    w.go(12);
    expect(w.g.giving).toBeNull();
    const far = tree(true);
    far.her.x = at.x + 40 + 30;
    far.go(12);
    expect(far.g.giving).toBeNull();
  });

  test('the Colossus puts its fist on the bow of a big ship at the helm', () => {
    const c = slotOf('colossus')!, w = tree(true);
    [w.her.x, w.her.z] = [c.x, c.z - 40];
    w.go(12);
    expect(w.g.fist()).toMatchObject({ hers: true, on: 1, lost: false });
  });
});

test('a yard builds a wonder’s ship again only once she was given and is gone', () => {
  const bag = { 'wonder-gifts': { given: ['floating-isles'] } };
  expect(giftOffered(bag, [], 'isleship')).toBe(true);
  expect(giftOffered(bag, [{ kind: 'isleship' }], 'isleship')).toBe(false);
  expect(giftOffered(undefined, [], 'isleship')).toBe(false);
  expect(GIFTS.isleship.wonder).toBe('floating-isles');
  expect(SHIPS.isleship.price).toBeGreaterThan(0);
});

describe('the items', () => {
  test('one a ship, moved from ship to ship at a dock; none on a skiff; the fist counts as one', () => {
    const w = sea(['galleon', 'cog', 'skiff'], { given: ['world-tree', 'cathedral', 'colossus'], fist: { on: 1, lost: false } });
    w.go(0.2);
    for (const id of [1, 2, 3]) w.f.tie(id, 20.5 + id, 20.5, 0);
    w.her.craft = { kind: 'first' as never, ship: null };
    w.go(0.2);
    expect(w.g.fit('living-heart', 1)).toBe(true);
    expect(w.g.fist().on).toBeNull();
    expect(w.g.fit('drowned-bell', 1)).toBe(true);
    expect([w.g.on('living-heart'), w.g.on('drowned-bell')]).toEqual([null, 1]);
    expect(w.g.fit('drowned-bell', 2)).toBe(true);
    expect([w.g.worn(1), w.g.worn(2)]).toEqual([null, 'drowned-bell']);
    expect(w.g.itemWhy('living-heart', 3)).toBe('ship');
    expect(w.g.fit('drowned-bell', null)).toBe(true);
    expect(w.g.worn(2)).toBeNull();
  });

  test('its ship gone down, it is in the store again', () => {
    const w = sea(['galleon', 'cog'], { given: ['cathedral'], on: { 'drowned-bell': 1 } });
    w.go(0.2);
    w.ctx.loseShips([1]);
    w.go(0.2);
    expect(w.g.has('drowned-bell')).toBe(true);
    expect(w.g.on('drowned-bell')).toBeNull();
  });

  test('the price: the Heart’s ship slower, the Bell’s hull thinner, and a holed ship is not sunk by the fitting', () => {
    const hull = (on: Partial<Record<ItemId, number>>) => {
      const w = sea(['galleon'], { given: ['world-tree', 'cathedral'], on });
      w.go(0.2);
      return { w, of: w.d.hull(w.her.craft).of, pace: w.d.craftPace(w.her.craft) };
    };
    const plain = hull({}), heart = hull({ 'living-heart': 1 }), bell = hull({ 'drowned-bell': 1 });
    expect(heart.pace).toBeLessThan(plain.pace * 0.85);
    expect(heart.of).toBe(plain.of);
    expect(bell.of).toBeLessThan(plain.of * 0.8);
    expect(bell.pace).toBe(plain.pace);
    hurtShip(plain.w.ctx, plain.w.her.craft, plain.of - 1);
    expect(plain.w.g.fit('drowned-bell', 1, true)).toBe(true);
    const h = plain.w.d.hull(plain.w.her.craft);
    expect([h.sunk, h.of - h.hits]).toEqual([false, 1]);
  });
});

test('a save with the bell ship and the living ship: each a galleon with her name, damage and gear, her item in the store', () => {
  const base = createEmpire(1, null, 0, [duel, gifts] as never[]).snapshot() as Record<string, unknown>;
  const ship = (id: number, kind: string) => ({ id, kind, state: 'idle', startedAt: 0, yard: 'y', route: null });
  const saved = {
    ...base, chapter: 3, ships: [ship(4, 'bellship'), ship(5, 'greenship'), ship(6, 'cog')],
    content: { 'wonder-gifts': { given: ['cathedral', 'world-tree'], fist: { on: null, lost: false } }, duel: { hits: { 'bellship-4': 3, 'cog-6': 1 } }, shop: { open: ['long'], store: {}, on: { 4: ['long'] } }, raise: { lost: [{ id: 2, kind: 'greenship', x: 1, z: 1 }] } },
  };
  const e = createEmpire(1, structuredClone(saved) as never, 0, [duel, gifts] as never[]), g = contentOf(e, gifts)!;
  expect(e.ships().map((q) => [q.id, q.kind])).toEqual([[4, 'galleon'], [5, 'galleon'], [6, 'cog']]);
  expect(contentOf(e, duel)!.hull({ kind: 'galleon', ship: 4 }).hits).toBe(3);
  expect([g.has('drowned-bell'), g.has('living-heart'), g.on('drowned-bell'), g.on('living-heart')]).toEqual([true, true, null, null]);
  const out = e.snapshot() as { content: Record<string, { on?: unknown; lost?: { kind: string }[] }> };
  expect(out.content.shop!.on).toEqual({ 4: ['long'] });
  expect(out.content.raise!.lost![0]!.kind).toBe('galleon');
  expect(JSON.stringify(out)).not.toMatch(/bellship|greenship/);
  // Read again, nothing more is changed; and a save with neither is not touched.
  expect(giftShipsToItems(out)).toBe(out);
  expect(giftShipsToItems(base)).toBe(base);
});

test('the bell dazes an armed enemy near her for a while, then is silent till it is wound', () => {
  const w = sea(['cog'], { given: ['cathedral'], on: { 'drowned-bell': 1 }, foe: { x: 112, z: 100, hits: 999, armed: true } });
  let dazed = 0, n = 0;
  w.go(20, () => (n++, dazedOf(w.ctx, 'test-1') && dazed++));
  expect(dazed / n).toBeGreaterThan(0.3);
  expect(dazed / n).toBeLessThan(0.85);
  const quiet = sea(['cog'], { given: ['cathedral'], on: { 'drowned-bell': 1 }, foe: { x: 112, z: 100, hits: 999 } });
  quiet.go(5);
  expect(quiet.g.tolls).toHaveLength(0);
});

test('a dazed enemy’s ring stays wider than wide, and without the bell it closes tight', () => {
  const least = (on: Partial<Record<ItemId, number>>): number => {
    const w = sea(['galleon'], { given: ['cathedral'], on, foe: { x: 112, z: 100, hits: 9999, armed: true } });
    let r = Infinity;
    w.go(5, () => {
      const q = w.d.ring('test-1');
      if (q && q.closing) r = Math.min(r, q.r);
    });
    return r;
  };
  expect(least({})).toBeLessThan(2);
  expect(least({ 'drowned-bell': 1 })).toBeGreaterThan(5);
});

test('the Heart’s ship mends under fire, a hit every four seconds', () => {
  const w = sea(['galleon'], { given: ['world-tree'], on: { 'living-heart': 1 } });
  w.go(0.2);
  hurtShip(w.ctx, w.her.craft, 5);
  w.go(8.4);
  expect(w.d.hull(w.her.craft).hits).toBe(3);
});

describe('the isle', () => {
  test('of her fleet goes out by itself, drops one bomb, and is a long time coming again', () => {
    const w = sea(['cog', 'isleship'], { given: ['floating-isles'], foe: { x: 108, z: 100, hits: 999 } });
    w.go(9);
    const once = w.foe!.taken;
    expect(once).toBeGreaterThanOrEqual(ISLE.hits);
    expect(once).toBeLessThan(ISLE.hits + 4);
    w.go(4);
    expect(w.g.isle('isleship-2')!.phase).toBe('home');
  });
  test('at the helm it goes where she clicks, not too near, not before it is wound in', () => {
    const w = sea(['isleship'], { given: ['floating-isles'], foe: { x: 112.5, z: 100.5, hits: 999 } });
    w.go(5);
    expect(w.foe!.taken).toBe(0);
    expect(w.g.send({ x: 102, z: 100 })).toBe(false);
    expect(w.g.aim({ x: 200, z: 100.5 })!.x).toBeCloseTo(100.5 + ISLE.reach, 3);
    expect(w.g.send({ x: 112.5, z: 100.5 })).toBe(true);
    expect(w.g.send({ x: 112.5, z: 100.5 })).toBe(false);
    w.go(5);
    expect(w.foe!.taken).toBe(ISLE.hits);
  });
});

describe('the fist', () => {
  const ram = (pace: number, on: number | null = 1) => {
    const w = sea(['galleon'], { given: ['colossus'], fist: { on, lost: false }, foe: { x: 112, z: 100.5, hits: 99 } });
    w.go(12, () => void (w.her.x = Math.min(112 - 1 - drawnHullOf('galleon')[0] / 2 - 0.05, w.her.x + pace * 0.1)));
    return w;
  };
  test('sailed bow on into an enemy strikes it once, then must cool', () => {
    const w = ram(1.5);
    expect(w.foe!.taken).toBe(FIST.hits);
    expect(w.g.fist().heat).toBeGreaterThan(0.3);
  });
  test('not at a crawl, nor off the bow', () => {
    expect(ram(0.8).foe!.taken).toBe(0);
    expect(ram(1.5, null).foe!.taken).toBe(0);
  });
  test('goes down with its ship and is cast again for gold; never on a small ship', () => {
    const w = sea(['galleon', 'cog'], { given: ['colossus'], fist: { on: 1, lost: false } });
    expect(w.g.fistWhy(2)).toBe('ship');
    expect(w.g.putFist(2)).toBe(false);
    w.go(0.2);
    w.ctx.loseShips([1]);
    w.go(0.2);
    expect(w.g.fist()).toMatchObject({ on: null, lost: true });
    w.ctx.s.ships.push({ id: 7, kind: 'frigate', state: 'idle', startedAt: 0, yard: '', route: null });
    const gold = w.ctx.s.gold;
    expect(w.g.castFist(7)).toBe(true);
    expect(w.ctx.s.gold).toBe(gold - FIST.price);
    expect(w.g.fist()).toMatchObject({ on: 7, lost: false });
  });
});
