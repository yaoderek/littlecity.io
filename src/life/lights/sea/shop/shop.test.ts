// The Shop's rules (Sea 29): unlock once, buy a piece, fit it to a ship (one of each, her slots by kind), take it off;
// a sunk ship's pieces go with her; the bag saves and loads, and a broken one reads as nothing.
import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { createEmpire } from '@/empire/lights/empire';
import { GEAR, GEAR_FX, hasNet, hitShare, lampShare, readGear, reachMore, shotFxOf, SLOTS } from '@/empire/lights/sea/gear';
import shop from './shop.rules';

const ship = (id: number, kind: string) => ({ id, kind, state: 'idle', startedAt: 0, yard: 'y', route: null });
function game(saved: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, [shop]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 6, boatRepaired: true, gold: 50_000, ships: [ship(1, 'cog'), ship(2, 'frigate')], ...saved }, 0, [shop]);
  return { e, s: contentOf(e, shop)! };
}

describe('the shop', () => {
  test('an item is unlocked once for its unlock gold, then bought a piece at a time', () => {
    const { e, s } = game();
    expect(s.buy('net').why).toBe('locked');
    const g0 = e.gold;
    expect(s.unlock('net')).toBeNull();
    expect(e.gold).toBe(g0 - GEAR.net.unlock);
    expect(s.unlock('net')).toBe('open');
    expect(s.buy('net')).toEqual({ why: null, fitted: false });
    expect(s.stock('net')).toBe(1);
    expect(e.gold).toBe(g0 - GEAR.net.unlock - GEAR.net.price);
  });

  test('short of gold: nothing taken', () => {
    const { e, s } = game({ gold: 10 });
    expect(s.unlock('lamp')).toBe('gold');
    expect(e.gold).toBe(10);
  });

  test('bought from her card it goes straight on her; one of each; her slots by kind', () => {
    const { s } = game();
    for (const id of ['net', 'lamp', 'long', 'heavy'] as const) s.unlock(id);
    expect(SLOTS.cog).toBe(2);
    expect(s.buy('net', 1).fitted).toBe(true);
    expect(s.buy('net', 1)).toEqual({ why: null, fitted: false }); // one of each: kept in the store
    expect(s.stock('net')).toBe(1);
    expect(s.buy('lamp', 1).fitted).toBe(true);
    expect(s.fit('long', 1)).toBe('none');
    s.buy('long');
    expect(s.fit('long', 1)).toBe('full');
    expect(s.on(1)).toEqual(['net', 'lamp']);
    expect(s.unfit('lamp', 1)).toBe(true);
    expect(s.stock('lamp')).toBe(1);
    expect(s.fit('long', 1)).toBeNull();
    expect(s.on(1)).toEqual(['net', 'long']);
    expect(s.fit('net', 'first')).toBeNull();
    expect(s.fit('lamp', 'first')).toBe('full'); // the first boat: one slot
  });

  test('the mortar fits a frigate or a galleon only', () => {
    const { s } = game();
    s.unlock('mortar');
    s.buy('mortar');
    expect(s.fit('mortar', 1)).toBe('kind');
    expect(s.fit('mortar', 2)).toBeNull();
  });

  test('a ship no longer hers loses what was fitted; the bag saves and loads', () => {
    const { e, s } = game();
    s.unlock('net');
    s.buy('net', 2);
    const snap = e.snapshot() as Record<string, unknown>;
    const back = contentOf(createEmpire(1, snap, 0, [shop]), shop)!;
    expect(back.on(2)).toEqual(['net']);
    const gone = createEmpire(1, { ...snap, ships: [ship(1, 'cog')] }, 0, [shop]);
    for (let i = 0; i < 4; i++) gone.tick(i * 1000, i);
    expect(contentOf(gone, shop)!.on(2)).toEqual([]);
  });

  test('a broken bag reads as nothing; the effects read the bag', () => {
    expect(readGear({ open: ['net', 'nope', 3], store: { net: 2.7, x: 1, lamp: -1 }, on: { first: ['lamp', 'lamp', 'zz'], bad: ['net'] } })).toEqual({ open: ['net'], store: { net: 2 }, on: { first: ['lamp'] }, spears: {}, looks: {}, rare: [] });
    expect(readGear('junk')).toEqual({ open: [], store: {}, on: {}, spears: {}, looks: {}, rare: [] });
    // (Sea 43) How she looks: a colour there is, her lanterns; anything else her own canvas.
    expect(readGear({ looks: { first: { dye: 2, lanterns: true }, 3: { dye: 99 }, 4: { dye: 1.5, lanterns: 1 }, bad: { dye: 1 } } }).looks).toEqual({ first: { dye: 2, lanterns: true } });
    const bag = { on: { '3': ['net', 'lamp', 'long', 'heavy', 'chain'] } };
    expect(hasNet(bag, '3')).toBe(true);
    expect(lampShare(bag, '3')).toBe(GEAR_FX.lamp);
    expect(reachMore(bag, '3')).toBe(GEAR_FX.long);
    expect(hitShare(bag, '3')).toBe(GEAR_FX.heavy);
    expect(shotFxOf(bag, '3')).toEqual({ chain: true, fire: false });
    expect(hasNet(undefined, '3')).toBe(false);
    expect(lampShare(bag, 'first')).toBe(1);
  });
});

describe("the Shop's Missions", () => {
  test('"Buy a fishing net" once a fishing spot is seen, until a net is fitted; "Unlock the mortar" with a frigate and the gold', async () => {
    const { shopTodos, fishingSpotSeen } = await import('./shop.show');
    const { addLines } = await import('@/i18n');
    const lines = (await import('./shop.lines')).default;
    addLines(lines.byLang);
    const stage = {} as Parameters<typeof shopTodos>[0];
    const { e, s } = game({ gold: 100 });
    expect(shopTodos(stage, e).map((r) => r.id)).toEqual([]);
    fishingSpotSeen(stage);
    expect(shopTodos(stage, e).map((r) => [r.id, r.text, r.hint])).toEqual([['shop-net', 'Buy a fishing net', 'Right-click your ship, then Shop']]);
    s.unlock('net');
    s.buy('net', 1);
    expect(shopTodos(stage, e)).toEqual([]);
    const rich = game({ gold: GEAR.mortar.unlock });
    expect(shopTodos({} as typeof stage, rich.e).map((r) => r.id)).toEqual(['shop-mortar']);
    rich.s.unlock('mortar');
    expect(shopTodos({} as typeof stage, rich.e)).toEqual([]);
  });
});
