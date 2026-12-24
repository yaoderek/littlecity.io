// The wonders' gifts (Fighting 31): given where each was won, once, an older save's too; one of each, built again when lost; and what each
// does and cannot do.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { dazedOf, tellHer } from '@/empire/lights/fighting/foes';
import { giftOffered, GIFTS } from '@/empire/lights/sea/gifts';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { slotOf } from '@/world/big/chart';
import duel, { hurtShip } from '../duel/duel.rules';
import { fleetSea } from '../fleet/fleet.sea';
import { FIST } from './colossus/fist';
import { ISLE } from './floating-isles/isle';
import { WONDER_GIFTS } from './gifts';
import gifts from './wonder-gifts.rules';

const given = (w: string[], fist: { on: number | null; lost: boolean } = { on: null, lost: false }) => ({ gun: { fitted: true }, 'wonder-gifts': { given: w, fist } });

/** Her at the helm of ship 1 at (x, z), others lying near; a foe if asked. */
function sea(kinds: string[], o: { given?: string[]; fist?: { on: number | null; lost: boolean }; foe?: { x: number; z: number; hits: number; armed?: boolean; heading?: number } } = {}) {
  const w = fleetSea({ ships: kinds.map((kind, i) => ({ id: i + 1, kind })), more: [gifts as never], saved: { content: given(o.given ?? [], o.fist), gold: 9000 } });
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

  test('a wonder won in an older save gives its ship the next time she sails there, once, into her line', () => {
    const w = tree(true);
    w.go(3);
    expect(w.g.giving?.gift).toBe('greenship');
    const p = { ...w.g.giving! };
    w.go(p.lasts + 0.2);
    const ships = () => w.ctx().s.ships.filter((s) => s.kind === 'greenship');
    expect(ships()).toHaveLength(1);
    expect(w.f.where(ships()[0]!.id)).toMatchObject({ x: expect.closeTo(p.x, 0), z: expect.closeTo(p.z, 0) });
    w.go(2);
    expect(w.f.ships().find((s) => s.kind === 'greenship')!.lies).toBe('with');
    w.go(20);
    expect(ships()).toHaveLength(1);
    // Kept in the save: not given again.
    const again = createEmpire(1, w.e.snapshot() as never, 0, [gifts as never]);
    expect(contentOf(again, gifts)!.all().filter((x) => x.given).map((x) => x.wonder)).toEqual(['world-tree']);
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
  const bag = { 'wonder-gifts': { given: ['cathedral'] } };
  expect(giftOffered(bag, [], 'bellship')).toBe(true);
  expect(giftOffered(bag, [{ kind: 'bellship' }], 'bellship')).toBe(false);
  expect(giftOffered(bag, [], 'isleship')).toBe(false);
  expect(giftOffered(undefined, [], 'bellship')).toBe(false);
  for (const g of WONDER_GIFTS) {
    if (g.gift === 'fist') continue;
    expect(GIFTS[g.gift].wonder).toBe(g.wonder);
    expect(SHIPS[g.gift].price).toBeGreaterThan(0);
  }
});

test('the bell dazes an armed enemy near her for a while, then is silent till it is wound', () => {
  const w = sea(['bellship'], { given: ['cathedral'], foe: { x: 112, z: 100, hits: 999, armed: true } });
  let dazed = 0, n = 0;
  w.go(42, () => (n++, dazedOf(w.ctx, 'test-1') && dazed++));
  expect(dazed / n).toBeGreaterThan(0.3);
  expect(dazed / n).toBeLessThan(0.7);
  const quiet = sea(['bellship'], { given: ['cathedral'], foe: { x: 112, z: 100, hits: 999 } });
  quiet.go(5);
  expect(quiet.g.tolls).toHaveLength(0);
});

test('a dazed enemy’s ring stays wider than wide, and without the bell it closes tight', () => {
  const least = (kind: string): number => {
    const w = sea([kind], { given: ['cathedral'], foe: { x: 112, z: 100, hits: 9999, armed: true } });
    let r = Infinity;
    w.go(5, () => {
      const q = w.d.ring('test-1');
      if (q && q.closing) r = Math.min(r, q.r);
    });
    return r;
  };
  expect(least('galleon')).toBeLessThan(2);
  expect(least('bellship')).toBeGreaterThan(5);
});

test('the living ship mends under fire, a hit every four seconds', () => {
  const w = sea(['greenship'], { given: ['world-tree'] });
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
