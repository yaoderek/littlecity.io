// Settlements, charters, routes and great works (Home 18, part 2; ./realm.ts), on a small sea with two islands.
import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { wholeCells, type HarbourKind } from '@/core/whole';
import type { World } from '@/core/world';
import { emptyWorld } from '@/world/world';
import type { Ctx } from '../shared/context';
import { HOME, installRealm, readRealm, REALM_BAG, routePay, sameIsland } from './realm';
import { CHARTER, GREAT, ROUTE, ROUTE_RAID } from './tuning';

/** Her landing's island round (20, 20), another round (120, 20), sea between; `ally` a friendly town at (20, 220). */
function make(content: Record<string, unknown> = {}) {
  const land = (x: number, z: number): boolean => Math.hypot(x - 20, z - 20) < 12 || Math.hypot(x - 120, z - 20) < 9;
  const found: { key: string; kind: string; anchor: number }[] = [];
  const s = { content, chapter: 5, baseSeq: null, laid: [], owned: {} as Record<string, number>, bought: { specials: {} as Record<string, number> }, fire: { x: 20, z: 20 }, gold: 10_000, played: 100, lost: { blocks: 0 }, ships: [] as { id: number; kind: string; state: string; route: string | null; inFleet?: boolean }[] };
  const standing: Record<string, number> = { ally: 60, cold: 10 };
  const ctx = {
    s, found, world: emptyWorld(4) as World, homeTownsAt: [] as { id: string; x: number; z: number }[],
    ground: (x: number, z: number) => (land(x, z) ? 1 : 0),
    isWater: (x: number, z: number) => !land(x, z),
    townList: [{ id: 'ally', x: 20, z: 220 }, { id: 'cold', x: 200, z: 220 }],
    townOf: (id: string) => ({ standing: standing[id], joined: false }),
    yardList: [{ slip: 3 }],
    boatyards: [],
    blocksLeft: () => 1000 - s.lost.blocks,
    restaff: () => undefined,
    emit: () => undefined,
  };
  const realm = installRealm(ctx as unknown as Ctx);
  const look = (): void => {
    ctx.homeTownsAt = [{ id: 'landing', x: 20, z: 20 }];
    realm.found({ x: 20, z: 20 });
    ctx.homeTownsAt.push(...realm.settlements());
  };
  const add = (kind: string, x: number, z: number): void => {
    found.push({ key: `${kind}@${x}`, kind, anchor: key(x, 1, z) });
    look();
  };
  const ship = (id: number, kind = 'cog'): void => void s.ships.push({ id, kind, state: 'idle', route: null });
  /** One of her harbour's buildings set down, its first square at (x, z), or in ruins. */
  const change = (f: (blocks: Map<number, NonNullable<ReturnType<World['blocks']['get']>>>) => void): void => {
    const blocks = new Map(ctx.world.blocks);
    f(blocks);
    ctx.world = { ...ctx.world, blocks, nextSeq: ctx.world.nextSeq + 100 };
  };
  const set = (kind: HarbourKind, x: number, z: number): void => change((b) => wholeCells(kind, key(x, 0, z), 0)!.forEach((c, color) => b.set(c, { kind, color, rot: 0, seq: ctx.world.nextSeq + color })));
  const spoil = (kind: HarbourKind): void => change((b) => { for (const [c, v] of b) if (v.kind === kind && v.color === 3) b.set(c, { ...v, ruin: true } as never); });
  look();
  return { s, realm, add, ship, look, found, set, spoil };
}

describe('settlements', () => {
  test('her first big building on another island founds one, once; a Stall there or a Shop at home founds none', () => {
    const t = make();
    t.add('shop', 25, 20);
    t.add('stall', 120, 20);
    expect(t.realm.settlements()).toEqual([]);
    t.add('shop', 121, 20);
    t.add('inn', 118, 22);
    expect(t.realm.settlements()).toHaveLength(1);
    // It stays when the building goes, and is read back.
    t.found.length = 0;
    t.look();
    expect(readRealm(JSON.parse(JSON.stringify(t.s.content[REALM_BAG]))).settled).toEqual(t.realm.settlements());
  });
  test('one island is one island, however far across; the sea parts two', () => {
    const strip = (x: number, z: number): boolean => z === 0 && x >= 0 && x <= 100;
    expect(sameIsland(strip, { x: 0, z: 0 }, { x: 90, z: 0 })).toBe(true);
    expect(sameIsland((x, z) => strip(x, z) && x !== 50, { x: 0, z: 0 }, { x: 90, z: 0 })).toBe(false);
  });
  test('a charter: free the first time, gold to change, and only what it says', () => {
    const t = make();
    t.add('shop', 121, 20);
    const id = t.realm.settlements()[0]!.id;
    expect(t.realm.share('sawpit', id)).toBe(1);
    expect(t.realm.setCharter(id, 'timber')).toBeNull();
    expect(t.s.gold).toBe(10_000);
    expect([t.realm.share('sawpit', id), t.realm.share('shop', id), t.realm.share('sawpit', 'landing')]).toEqual([CHARTER.timber, 1, 1]);
    expect(t.realm.setCharter(id, 'timber')).toBe('same');
    expect(t.realm.setCharter(id, 'harbour')).toBeNull();
    expect(t.s.gold).toBe(10_000 - CHARTER.change);
    expect(t.realm.shipPrice('cog', key(120, 0, 20))).toBeLessThan(t.realm.shipPrice('cog', key(20, 0, 20)));
    expect(t.realm.setCharter('landing', 'trade')).toBe('none');
  });
});

describe('routes', () => {
  test('the farther the more, never under what every route paid before', () => {
    const at = (x: number) => routePay({ x: 0, z: 0 }, { x, z: 0 });
    expect(at(10)).toBe(ROUTE.least);
    expect(at(200)).toBeGreaterThan(at(100));
    expect(at(5000)).toBe(ROUTE.most);
  });
  test('between any two harbours of hers or a friend; not a wary town, nor where no pier stands', () => {
    const t = make();
    t.add('shop', 121, 20);
    t.ship(1);
    const isle = t.realm.settlements()[0]!.id;
    expect(t.realm.whyNot(1, HOME, isle)).toBe('harbour');
    t.add('pier', 112, 20);
    expect(t.realm.whyNot(1, HOME, 'cold')).toBe('harbour');
    expect(t.realm.whyNot(1, isle, isle)).toBe('same');
    expect(t.realm.send(1, isle, 'ally')).toBe(true);
    expect(t.realm.routes()).toMatchObject([{ ship: 1, from: isle, to: 'ally', escort: null, robbed: 0 }]);
    expect(t.realm.routes()[0]!.pays).toBe(t.realm.pays(isle, 'ally', 1));
  });
  test('a harbour takes two, three with the great market; a save’s older routes sail on', () => {
    const t = make();
    t.add('shop', 121, 20);
    t.add('pier', 112, 20);
    const isle = t.realm.settlements()[0]!.id;
    for (const i of [1, 2, 3, 4]) t.ship(i);
    expect(t.realm.send(1, HOME, 'ally')).toBe(true);
    expect(t.realm.whyNot(2, HOME, 'ally')).toBe('full');
    expect(t.realm.send(2, HOME, isle)).toBe(true);
    expect(t.realm.harbours().find((h) => h.id === HOME)).toMatchObject({ routes: 2, most: 2 });
    t.set('greatmarket', 40, 22);
    expect(t.realm.harbours()[0]!.most).toBe(3);
    // Another, and another route.
    t.set('greatmarket', 40, 32);
    expect(t.realm.harbours()[0]!.most).toBe(4);
    // Three from her landing, as a save from before the rule may hold.
    [t.s.ships[2]!.state, t.s.ships[2]!.route] = ['route', 'gone'];
    expect(t.realm.routes()).toHaveLength(3);
    expect(t.realm.routes()[2]!.pays).toBe(ROUTE.least);
  });
  test('an escort needs guns, and is idle again when her ship comes off the route; a robbed ship mends and sails again', () => {
    const t = make();
    t.ship(1);
    t.ship(2, 'frigate');
    t.ship(3, 'skiff');
    t.realm.send(1, HOME, 'ally');
    expect(t.realm.escort(1, 2)).toBe(true);
    expect(t.realm.routes()).toHaveLength(1);
    expect(t.realm.routes()[0]!.escort).toBe(2);
    t.realm.rob(1);
    expect(t.realm.routes()[0]!.robbed).toBe(ROUTE_RAID.robbed);
    t.s.played += ROUTE_RAID.robbed;
    expect(t.realm.tick()).toBe(true);
    expect(t.realm.routes()[0]!.robbed).toBe(0);
    [t.s.ships[0]!.state, t.s.ships[0]!.route] = ['idle', null];
    expect(t.realm.tick()).toBe(true);
    expect(t.s.ships[1]).toMatchObject({ state: 'idle', route: null });
  });
});

describe('her harbour', () => {
  test('each does its work the moment it stands, and one more does as much again', () => {
    const t = make();
    const slow = t.realm.shipMinutes('galleon', null);
    t.set('drydock', 40, 22);
    expect(t.realm.shipMinutes('galleon', null)).toBeCloseTo(slow / 2);
    t.set('drydock', 40, 36);
    expect(t.realm.shipMinutes('galleon', null)).toBeCloseTo(slow / 3);
    expect(t.realm.open(43, 40)).toBe(true);
    t.set('seafort', 40, 40);
    const [f] = t.realm.standing('seafort');
    expect([t.realm.open(f!.x, f!.z), t.realm.open(f!.x + GREAT.seafort.guards + 1, f!.z)]).toEqual([false, true]);
  });
  test('taken up or in ruins it does nothing', () => {
    const t = make();
    t.set('drydock', 40, 22);
    expect(t.realm.count('drydock')).toBe(1);
    t.spoil('drydock');
    expect(t.realm.count('drydock')).toBe(0);
  });
  test('on the bar once there is a use for it (her yard is there from the first: the post; the dry dock from her second ship)', () => {
    const t = make();
    expect(['marketpost', 'greatmarket', 'drydock', 'seafort'].map((k) => t.realm.due(k as HarbourKind))).toEqual([true, false, false, false]);
    t.set('marketpost', 20, 20);
    expect(t.realm.due('greatmarket')).toBe(true);
    for (const i of [1, 2, 3]) t.ship(i);
    expect(t.realm.due('drydock')).toBe(true);
    expect(t.realm.due('seafort')).toBe(true);
  });
  test('a broken bag reads as nothing', () => {
    expect(readRealm({ settled: [{ id: 3 }, null], great: { dock: 'x', fort: 99 }, from: { 1: 2 }, robbed: 'no' })).toEqual({ settled: [], from: {}, robbed: {} });
  });
});
