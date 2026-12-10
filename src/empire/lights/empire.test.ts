// The rules of "The lights went out" end to end (design 7): blocks, gold, people, the first chapter.

import { describe, expect, test } from 'vitest';
import { edgeKey, key } from '@/core/grid';
import type { Edit } from '@/core/world';
import { resolveScenario, scenario } from '@/scenario';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../lights-api';
import { coinOf, happinessFactor } from './empire';
import { BOAT_EVERY, COIN_SUMS, FIRST_NIGHT, RATE, SPECIAL, WRECK_BLOCKS } from './tuning';

/** A town on flat land, resolved with its dressing. */
export function town(build: (b: TownBuilder) => void, seed = 1) {
  return resolveScenario(scenario({ name: 'lights.rules', seed, terrain: (t) => void t.flat(1), build }));
}
/** The empire sees an empty clearing first (so what is built next is the player's), then `build`. */
export function played(build: (b: TownBuilder) => void, e: Empire = createEmpire(1, null, 0)) {
  const empty = town(() => {});
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town(build);
  e.see(t.world, t.shape, t.dressing, null);
  return { e, t };
}
/** Plays `seconds` of the game in steps of a quarter second. */
export function play(e: Empire, seconds: number, from = { play: 0, now: 0 }): { play: number; now: number } {
  let { play: p, now } = from;
  e.tick(now, p);
  for (let i = 0; i < seconds * 4; i++) {
    p += 0.25;
    now += 250;
    e.tick(now, p);
  }
  return { play: p, now };
}

const placeHouse = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, z), kind: 'house', color: 0, from: null });

describe('landfall', () => {
  test('the wreck gives 8 blocks; no gold, nobody yet, happiness 50, chapter 1', () => {
    const e = createEmpire(1, null, 0);
    expect(e.blocks).toBe(WRECK_BLOCKS);
    expect(e.blocks).toBe(8);
    expect(e.gold).toBe(0);
    expect(e.people).toBe(0);
    expect(e.happiness).toBe(50);
    expect(e.chapter).toBe(1);
    expect(e.goal.of).toBe(2);
    expect(e.goal.done).toBe(0);
  });
});

describe('what pieces cost (allows)', () => {
  test('one block per structural piece: eight pass, the ninth is cut off', () => {
    const e = createEmpire(1, null, 0);
    const nine = Array.from({ length: 9 }, (_, i) => placeHouse(10 + i, 10));
    const r = e.allows(nine);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.edits.length).toBe(8);
  });

  test('ground and greenery are free', () => {
    const { e } = played(() => {});
    const free: Edit[] = [
      ...Array.from({ length: 20 }, (_, i): Edit => ({ type: 'placeFloor', cell: key(5 + i, 1, 5), floor: 'path' })),
      ...Array.from({ length: 20 }, (_, i): Edit => ({ type: 'placeBlock', cell: key(5 + i, 1, 8), kind: 'tree', color: 0, from: null })),
    ];
    const r = e.allows(free);
    expect(r.ok && r.edits.length).toBe(40);
  });

  test('fences and walls cost a block per three squares', () => {
    const { e } = played(() => {});
    const fence = Array.from({ length: 30 }, (_, i): Edit => ({ type: 'placeEdge', edge: edgeKey(5 + i, 1, 5, 'S'), kind: 'fence' }));
    const r = e.allows(fence);
    expect(r.ok && r.edits.length).toBe(24); // 8 blocks × 3
  });

  test('a special piece only when bought; refused with why "special"', () => {
    const { e } = played(() => {});
    const stall: Edit = { type: 'placeBlock', cell: key(10, 1, 10), kind: 'stall', color: 0, from: null };
    expect(e.allows([stall])).toEqual({ ok: false, why: 'special' });
  });

  test('with no blocks left a house is refused with why "blocks"', () => {
    const { e } = played((b) => b.house(10, 10, { w: 4, d: 2 }));
    expect(e.blocks).toBe(0);
    expect(e.allows([placeHouse(20, 20)])).toEqual({ ok: false, why: 'blocks' });
  });
});

describe('spending is read from the world', () => {
  test('placing spends; erasing a sound piece gives it back; the world as first seen is free', () => {
    const e = createEmpire(1, null, 0);
    const before = town((b) => b.house(30, 30, { w: 3, d: 3, floors: 3 })); // 27 blocks already there
    e.see(before.world, before.shape, before.dressing, null);
    expect(e.blocks).toBe(8);
    const after = town((b) => {
      b.house(30, 30, { w: 3, d: 3, floors: 3 });
      b.house(10, 10, { w: 2, d: 2 });
    });
    e.see(after.world, after.shape, after.dressing, null);
    expect(e.blocks).toBe(4);
    e.see(before.world, before.shape, before.dressing, null);
    expect(e.blocks).toBe(8);
  });
});

describe('gold', () => {
  test('a stall, staffed, earns its rate; coins rise in round sums already counted', () => {
    const e = createEmpire(1, null, 0);
    const coins: number[] = [];
    e.on('earned', (p) => coins.push(p.gold));
    const { t } = played((b) => {
      b.house(10, 10, { w: 2, d: 2 });
      b.put('stall', 14, 10);
    }, e);
    expect(t.world.blocks.size).toBe(5);
    const stall = e.producers().find((p) => p.kind === 'stall');
    expect(stall).toBeDefined();
    // Nobody lives here yet: nobody works it.
    expect(stall!.staffed).toBe(false);
    expect(e.rate).toBe(0);
    const at = play(e, 2);
    expect(e.people).toBeGreaterThan(0);
    expect(e.producers().find((p) => p.kind === 'stall')!.staffed).toBe(true);
    expect(e.rate).toBeCloseTo(RATE.stall * happinessFactor(50));
    const g0 = e.gold;
    coins.length = 0;
    play(e, 60, at);
    expect(e.gold - g0).toBeGreaterThanOrEqual(Math.floor(RATE.stall * 60) - coinOf(RATE.stall));
    expect(e.gold - g0).toBeLessThanOrEqual(Math.ceil(RATE.stall * 60));
    expect(coins.length).toBeGreaterThan(3);
    for (const c of coins) expect(COIN_SUMS as readonly number[]).toContain(c);
    expect(coins.reduce((a, b) => a + b, 0)).toBe(e.gold - g0);
  });

  test('happiness multiplies: ×0.6 at 0, ×1 at 50, ×1.5 at 100', () => {
    expect(happinessFactor(0)).toBeCloseTo(0.6);
    expect(happinessFactor(50)).toBeCloseTo(1);
    expect(happinessFactor(100)).toBeCloseTo(1.5);
    expect(happinessFactor(75)).toBeCloseTo(1.25);
  });

  test('a special is bought with gold and then may be placed', () => {
    const e = createEmpire(1, null, 0);
    // Reach chapter 2 (where the stall joins the tray) and earn its price by fishing.
    const { t } = played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, FIRST_NIGHT + 1);
    expect(e.chapter).toBe(2);
    for (let i = 0; i < 20; i++) e.jobPaid('fishing', 1, t.shape.world.blocks.keys().next().value!);
    expect(e.gold).toBeGreaterThanOrEqual(SPECIAL.stall.price);
    expect(e.specials().map((s) => s.piece)).toContain('stall');
    expect(e.buySpecial('stall')).toBe(true);
    expect(e.specials().find((s) => s.piece === 'stall')!.held).toBe(1);
    const stall: Edit = { type: 'placeBlock', cell: key(20, 1, 20), kind: 'stall', color: 0, from: null };
    expect(e.allows([stall]).ok).toBe(true);
  });
});

describe('people', () => {
  test('come by boat while homes are empty, a few at a time', () => {
    const e = createEmpire(1, null, 0);
    const boats: number[] = [];
    e.on('settlers', (p) => boats.push(p.n));
    played((b) => b.house(10, 10, { w: 4, d: 2 }), e); // 8 blocks: 4 people
    expect(e.homes).toBe(4);
    play(e, BOAT_EVERY * 3);
    expect(e.people).toBe(4);
    expect(boats.every((n) => n >= 1 && n <= 3)).toBe(true);
    expect(boats.length).toBe(2);
  });
});

describe('chapter 1', () => {
  test('a house and the first night passed: chapter 2 begins, and the home flag is given', () => {
    const e = createEmpire(1, null, 0);
    const chapters: number[] = [];
    e.on('chapter', (p) => chapters.push(p.n));
    expect(e.night).toBe(0);
    played((b) => b.house(10, 10, { w: 2, d: 1 }), e);
    expect(e.goal.done).toBe(1);
    play(e, FIRST_NIGHT / 2);
    expect(e.night).toBeGreaterThan(0.3);
    expect(e.chapter).toBe(1);
    play(e, FIRST_NIGHT / 2 + 1, { play: FIRST_NIGHT / 2, now: 0 });
    expect(chapters).toEqual([2]);
    expect(e.chapter).toBe(2);
    expect(e.goal.of).toBe(3);
    expect(e.specials().find((s) => s.piece === 'flag')!.held).toBe(1);
  });
});

describe('snapshot', () => {
  test('restores what was saved', () => {
    const e = createEmpire(7, null, 0);
    const { t } = played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, 60);
    const snap = JSON.parse(JSON.stringify(e.snapshot()));
    const r = createEmpire(7, snap, 60_000);
    r.see(t.world, t.shape, t.dressing, null);
    expect(r.blocks).toBe(e.blocks);
    expect(r.people).toBe(e.people);
    expect(r.chapter).toBe(e.chapter);
    expect(r.gold).toBe(e.gold);
  });

  test('a broken save opens as a new empire, never throws', () => {
    for (const bad of [null, 3, 'x', { v: 2 }, { v: 1, gold: 'lots', people: -4, made: 5 }]) {
      const e = createEmpire(1, bad, 0);
      expect(e.blocks).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(e.gold)).toBe(true);
    }
  });
});
