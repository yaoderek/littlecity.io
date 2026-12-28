// The Shop's rules (Sea 29): unlock once, buy a piece, fit it to a ship (one of each, her slots by kind), take it off;
// a sunk ship's pieces go with her; the bag saves and loads, and a broken one reads as nothing.
import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { createEmpire } from '@/empire/lights/empire';
import { COUNTED, GEAR, GEAR_FX, GEAR_IDS, hasNet, hitShare, lampShare, readGear, reachMore, shotFxOf, SLOTS, STOCKED } from '@/empire/lights/sea/gear';
import { isSold } from '@/empire/lights/sea/items';
import { askFor, backFor, FINDS, ITEMS_PAY, OWN, OWN_IDS, ownPay, payFor, STALL } from '../../towns/stall/goods';
import stall, { HOME } from '../../towns/stall/stall.rules';
import { play, TOWNS } from '@/empire/lights/testing';
import { TRADE } from '@/empire/lights/tuning';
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
    expect(readGear({ open: ['net', 'nope', 3], store: { net: 2.7, x: 1, lamp: -1 }, on: { first: ['lamp', 'lamp', 'zz'], bad: ['net'] } })).toEqual({ open: ['net'], store: { net: 2 }, on: { first: ['lamp'] }, spears: {}, looks: {}, rare: [], own: [] });
    expect(readGear('junk')).toEqual({ open: [], store: {}, on: {}, spears: {}, looks: {}, rare: [], own: [] });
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

describe('a trader\'s stall (Sea 54): the gold', () => {
  const at = (saved: Record<string, unknown> = {}) => {
    const both = [shop, stall], base = createEmpire(1, null, 0, both).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 6, boatRepaired: true, gold: 50_000, ships: [ship(1, 'cog'), ship(2, 'frigate')], ...saved }, 0, both);
    e.setTowns(TOWNS);
    play(e, TRADE.firstCall + 2);
    return { e, api: contentOf(e, stall)!, s: contentOf(e, shop)! };
  };

  test('nothing is ever sold back for what it costs', () => {
    for (const id of GEAR_IDS) for (const open of [true, false]) if (payFor(id)) expect(askFor(id, open), id).toBeGreaterThan(payFor(id) * (STOCKED.includes(id) || COUNTED.includes(id) ? STALL.lot : 1));
    for (const id of OWN_IDS) expect(ownPay(id), id).toBeLessThan(OWN[id].price);
    for (const n of [...Object.values(FINDS), ...Object.values(ITEMS_PAY), ...OWN_IDS.map(ownPay)]) expect(backFor(n)).toBeGreaterThan(n);
  });

  test('bought: paid once and hers; short of gold: nothing taken; the same stall when the save is opened again', () => {
    const { e, api } = at();
    const goods = api.goods(HOME);
    expect(goods.length).toBeGreaterThanOrEqual(3);
    const i = goods.findIndex((g) => g.kind === 'own'), g = goods[i]!, price = api.price(g)!, had = e.gold;
    expect(g).toMatchObject({ kind: 'own' });
    expect(api.buy(HOME, i).why).toBeNull();
    expect(e.gold).toBe(had - price);
    expect(api.buy(HOME, i).why).toBe('got');
    expect(e.gold).toBe(had - price);
    const again = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [shop, stall]);
    again.setTowns(TOWNS);
    expect(contentOf(again, stall)!.goods(HOME)).toEqual(goods);
    const poor = at({ gold: 0 }), left = poor.e.gold;
    expect(poor.api.goods(HOME).map((_, k) => poor.api.buy(HOME, k).why)).toEqual(poor.api.goods(HOME).map(() => 'gold'));
    expect(poor.e.gold).toBe(left);
  });

  test('sold: only what is on no ship, once; it is remembered, and nothing is sold with no trader in', () => {
    const { e, api, s } = at({ content: { shop: { open: ['mortar', 'net'], store: { mortar: 1, net: 2, spear: 2 }, on: { 2: ['heavy'] }, looks: { 1: { dye: 7 } }, rare: ['cat', 'patched'] } } });
    expect(api.finds().map((f) => f.id)).toEqual(['mortar', 'cat']); // (the patched sails are on a ship, heavy shot too)
    let gold = e.gold;
    expect(api.sell(HOME, { kind: 'rare', id: 'cat' })).toBe(FINDS.cat);
    expect(api.sell(HOME, { kind: 'rare', id: 'cat' })).toBe(0);
    expect(api.sell(HOME, { kind: 'gear', id: 'heavy' })).toBe(0);
    expect(api.sellRest(HOME)).toBe(payFor('net') * 2);
    expect(e.gold).toBe((gold += FINDS.cat + payFor('net') * 2));
    expect([s.stock('spear'), s.stock('net')]).toEqual([2, 0]);
    expect(isSold((e.snapshot() as { content: Record<string, unknown> }).content, 'cat')).toBe(true);
    play(e, TRADE.waits + 1, { play: TRADE.firstCall + 2, now: (TRADE.firstCall + 2) * 1000 });
    expect(e.traderHere()).toBeNull();
    gold = e.gold;
    expect(api.sell(HOME, { kind: 'gear', id: 'mortar' })).toBe(0);
    expect(e.gold).toBe(gold);
  });
});
