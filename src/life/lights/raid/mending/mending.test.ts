// What is broken in her town and Automend (Fighting 30): what it cost her is named till it earns again; the price of
// mending all; Automend bought once, switched, and one thing after another.
import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { Ctx } from '@/empire/lights/shared/context';
import { contentOf } from '@/empire/lights/shared/content';
import { pierBroken } from '@/empire/lights/neighbours/rules';
import { packRuin } from '@/world/damage';
import { townBySea } from '../../fighting/town-attack/harness';
import { billOf, brokenIn, type Broken } from './broken';
import rules, { AUTOMEND } from './mending.rules';
import { takeNext } from './mending.show';

const PLAN = { earners: [{ kind: 'stall', rate: 0.24 }, { kind: 'shop', rate: 0.38 }], houses: 2 };
const rig = (content: Record<string, unknown> = {}) => {
  const t = townBySea(PLAN, 1, [rules], content);
  return { ...t, m: contentOf(t.e, rules)! };
};
/** The place breaks as an attack leaves it, and (as `see` has it) earns nothing. */
function breakAt(ctx: Ctx, cell: CellKey, stage: 0 | 2): void {
  const blocks = new Map(ctx.world!.blocks), b = { ...blocks.get(cell)! };
  if (stage) b.ruin = packRuin({ stage, cause: 'blast' });
  else delete b.ruin;
  blocks.set(cell, b);
  ctx.world = { ...ctx.world!, blocks };
}

describe('what is broken', () => {
  test('its kind and what it earned are kept while it is broken, and gone once it earns again', () => {
    const { ctx, run, m } = rig();
    run(1);
    expect(m.lost).toEqual([]);
    const found = ctx.found, shop = found.find((f) => f.kind === 'shop')!;
    breakAt(ctx, shop.anchor, 2);
    ctx.found = found.filter((f) => f !== shop);
    run(1);
    expect(m.lost).toEqual([{ cell: shop.anchor, kind: 'shop', rate: 0.38 }]);
    expect(m.rate).toBeCloseTo(0.38);
    breakAt(ctx, shop.anchor, 0);
    ctx.found = found;
    run(1);
    expect(m.lost).toEqual([]);
    expect(m.rate).toBe(0);
  });

  test('a place she takes away herself is not told as broken', () => {
    const { ctx, run, m } = rig();
    run(1);
    ctx.found = ctx.found.filter((f) => f.kind !== 'shop');
    run(1);
    expect(m.lost).toEqual([]);
  });

  test('one entry a building, what earned most first; one with its scaffolding up is paid for', () => {
    const a = [key(1, 1, 1), key(1, 2, 1)], b = [key(5, 1, 5)], c = [key(9, 1, 9)];
    const ruin = packRuin({ stage: 2, cause: 'blast' });
    const blocks = new Map([...a, ...b, ...c].map((k) => [k, { kind: 'house', ruin: k === c[0] ? packRuin({ stage: 1, cause: 'blast' }) : ruin }]));
    const shape = {
      world: { blocks },
      structureAt: new Map([[a[0], 1], [a[1], 1], [b[0], 2], [c[0], 3]]),
      structures: new Map([[1, { kind: 'house' }], [2, { kind: 'house' }], [3, { kind: 'house' }]]),
    } as never;
    const got = brokenIn(shape, [...a, ...b, ...c], [{ cell: b[0]!, kind: 'shop', rate: 0.4 }]);
    // (The third is only scorched: it still works.)
    expect(got.map((q) => [q.kind, q.squares, q.rate, q.paid])).toEqual([['shop', 1, 0.4, false], ['house', 2, 0, false]]);
  });
});

const one = (cell: number, squares: number, paid = false): Broken => ({ id: cell as never, cell: cell as CellKey, kind: 'shop', x: 0, z: 0, top: 1, squares, paid, rate: 0 });

describe('mending', () => {
  test('all of it: Blocks while she has them, gold for the rest, and whether she has it', () => {
    const price = (n: number) => ({ blocks: n, gold: n * 10 });
    const list = [one(1, 2), one(2, 3), one(3, 1), one(4, 9, true)];
    expect(billOf(list, price, { blocks: 10, gold: 0 })).toEqual({ blocks: 6, gold: 0, enough: true });
    expect(billOf(list, price, { blocks: 3, gold: 29 })).toEqual({ blocks: 3, gold: 30, enough: false });
    expect(billOf(list, price, { blocks: 0, gold: 60 })).toEqual({ blocks: 0, gold: 60, enough: true });
  });

  test('Automend: the first she can pay for, and none while one is in hand', () => {
    const tried: number[] = [];
    const pays = (c: CellKey): boolean => (tried.push(c), c === (2 as CellKey));
    expect(takeNext([one(1, 9), one(2, 1), one(3, 1)], pays)).toBe(true);
    expect(tried).toEqual([1, 2]);
    expect(takeNext([one(1, 1), one(2, 1, true)], pays)).toBe(false);
    expect(tried).toEqual([1, 2]);
  });

  test('Automend is bought once for its price, may be switched off, and both are saved', () => {
    const { ctx, e, m } = rig();
    ctx.s.gold = AUTOMEND.price - 1;
    expect(m.buy()).toBe(1);
    expect(m.auto.owned).toBe(false);
    ctx.s.gold = AUTOMEND.price + 5;
    expect(m.buy()).toBeNull();
    expect([m.auto.owned, m.auto.on, ctx.s.gold]).toEqual([true, true, 5]);
    expect(m.buy()).toBeNull();
    expect(ctx.s.gold).toBe(5);
    m.turn(false);
    expect(m.auto).toMatchObject({ owned: true, on: false });
    const saved = JSON.parse(JSON.stringify((e.snapshot() as { content: Record<string, unknown> }).content));
    expect(rig(saved).m.auto).toMatchObject({ owned: true, on: false });
  });

  test('a save with nothing or nonsense in it loads', () => {
    for (const bad of [undefined, null, 7, { lost: [null, { cell: 'x' }], auto: 'yes' }]) expect(rig({ mending: bad }).m).toMatchObject({ lost: [], auto: { owned: false } });
  });
});

test('a broken dock of hers is a broken pier; one mended, or scorched only, is none', () => {
  const at = key(3, 0, 3);
  const ctx = (stage: 0 | 1 | 2) => ({ spent: { ruins: new Map([[at, 1]]) }, world: { blocks: new Map([[at, { kind: 'dock', ...(stage ? { ruin: packRuin({ stage, cause: 'blast' }) } : {}) }]]) } }) as never;
  expect([0, 1, 2].map((s) => pierBroken(ctx(s as 0 | 1 | 2)))).toEqual([false, false, true]);
});

test('a ship on the slip waits while its yard is broken, and goes on from there once it is mended', () => {
  const { ctx } = rig();
  const at = [...ctx.world!.blocks.keys()][0]!, yard = `yard@${at}`;
  const slip = (n: number): void => void (ctx.yardList = [{ key: yard, at, slip: n }]);
  ctx.s.ships.push({ id: 9, kind: 'cog', state: 'building', startedAt: ctx.s.now, yard, route: null } as never);
  const ship = ctx.s.ships.at(-1)!, wait = (min: number): boolean => ((ctx.s.now += min * 60_000), ctx.shipTick());
  slip(1);
  wait(0.001);
  const part = ctx.shipProgress(ship);
  breakAt(ctx, at, 2);
  slip(0);
  expect(wait(600)).toBe(false);
  expect(ship.state).toBe('building');
  expect(ctx.shipProgress(ship)).toBeCloseTo(part, 5);
  breakAt(ctx, at, 0);
  slip(1);
  expect(wait(600)).toBe(true);
  expect(ship.state).toBe('idle');
});
