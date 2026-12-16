// The rules of "The lights went out" end to end (design 7): blocks, gold, people, the first chapter.

import { describe, expect, test } from 'vitest';
import { edgeKey, key } from '@/core/grid';
import type { Edit } from '@/core/world';
import { createEmpire } from '../lights-api';
import { coinOf, happinessFactor } from './empire';
import { fedStalls, knowingGold, play, played, town } from './testing';
import { BOAT_EVERY, BOAT_MAX, COIN_SUMS, FIRST_BOAT, RATE, SPECIAL, WRECK_BLOCKS } from './tuning';
import { FIRST_DAWN, FIRST_DARK } from './sky';

const placeHouse = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, z), kind: 'house', color: 0, from: null });

describe('landfall', () => {
  test("the wreck's blocks; no gold, nobody yet, happiness 50, chapter 1", () => {
    const e = createEmpire(1, null, 0);
    expect(e.blocks).toBe(WRECK_BLOCKS);
    expect(e.gold).toBe(0);
    expect(e.people).toBe(0);
    expect(e.happiness).toBe(50);
    expect(e.chapter).toBe(1);
    expect(e.goal.of).toBe(1); // (Slice 04) chapter 1 is a roof, no first night waited for
    expect(e.goal.done).toBe(0);
  });
});

describe('what pieces cost (allows)', () => {
  test('one block per structural piece: as many pass as there are blocks, the next is cut off', () => {
    const e = createEmpire(1, null, 0);
    const more = Array.from({ length: WRECK_BLOCKS + 1 }, (_, i) => placeHouse(10 + i, 10));
    const r = e.allows(more);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.edits.length).toBe(WRECK_BLOCKS);
  });

  test('ground is free; (Slice 04b) a tree costs a block, like the other pieces', () => {
    const { e } = played(() => {});
    const free: Edit[] = Array.from({ length: 20 }, (_, i): Edit => ({ type: 'placeFloor', cell: key(5 + i, 1, 5), floor: 'path' }));
    const r = e.allows(free);
    expect(r.ok && r.edits.length).toBe(20);
    const trees: Edit[] = Array.from({ length: 20 }, (_, i): Edit => ({ type: 'placeBlock', cell: key(5 + i, 1, 8), kind: 'tree', color: 0, from: null }));
    const t = e.allows(trees);
    expect(t.ok && t.edits.length).toBe(e.blocks);
  });

  test('fences and walls cost a block per three squares', () => {
    const { e } = played(() => {});
    const fence = Array.from({ length: 30 }, (_, i): Edit => ({ type: 'placeEdge', edge: edgeKey(5 + i, 1, 5, 'S'), kind: 'fence' }));
    const r = e.allows(fence);
    expect(r.ok && r.edits.length).toBe(WRECK_BLOCKS * 3);
  });

  test('a special piece only when bought; refused with why "special"', () => {
    const { e } = played(() => {});
    const stall: Edit = { type: 'placeBlock', cell: key(10, 1, 10), kind: 'stall', color: 0, from: null };
    expect(e.allows([stall])).toEqual({ ok: false, why: 'special' });
  });

  test('with no blocks left a house is refused with why "blocks"', () => {
    const { e } = played((b) => b.house(10, 10, { w: WRECK_BLOCKS / 2, d: 2 }));
    expect(e.blocks).toBe(0);
    expect(e.allows([placeHouse(20, 20)])).toEqual({ ok: false, why: 'blocks' });
  });
});

describe('spending is read from the world', () => {
  test('placing spends; erasing a sound piece gives it back; the world as first seen is free', () => {
    const e = createEmpire(1, null, 0);
    const before = town((b) => b.house(30, 30, { w: 3, d: 3, floors: 3 })); // 27 blocks already there
    e.see(before.world, before.shape, before.dressing, null);
    expect(e.blocks).toBe(WRECK_BLOCKS);
    const after = town((b) => {
      b.house(30, 30, { w: 3, d: 3, floors: 3 });
      b.house(10, 10, { w: 2, d: 2 });
    });
    e.see(after.world, after.shape, after.dressing, null);
    expect(e.blocks).toBe(WRECK_BLOCKS - 4);
    e.see(before.world, before.shape, before.dressing, null);
    expect(e.blocks).toBe(WRECK_BLOCKS);
  });
});

describe('gold', () => {
  // (Slice 04) A Stall with nothing reaching it sells nothing: this one is fed by an orchard.
  test('a stall fed by an orchard, staffed, earns its rate; coins rise in round sums already counted', () => {
    const e = createEmpire(1, null, 0);
    const coins: number[] = [];
    e.on('earned', (p) => coins.push(p.gold));
    played(fedStalls(), e);
    const stall = e.producers().find((p) => p.kind === 'stall');
    expect(stall).toBeDefined();
    // (Home 12) Nobody lives here yet, and it works at once: no worker is waited for.
    expect(stall!.staffed).toBe(true);
    expect(stall!.worker).not.toBeNull();
    const at = play(e, FIRST_BOAT + 2);
    expect(e.people).toBeGreaterThan(0);
    const fed = e.producers().find((p) => p.kind === 'stall')!;
    expect(fed.staffed).toBe(true);
    // Its apples make it earn above its own rate, by the town's happiness; the town's rate is its producers' sum.
    expect(fed.rate).toBeGreaterThan(RATE.stall * happinessFactor(e.happiness) - 1e-9);
    const r = e.producers().reduce((a, p) => a + p.rate, 0);
    expect(e.rate).toBeCloseTo(r);
    const g0 = e.gold;
    coins.length = 0;
    play(e, 60, at);
    // Its apples keep arriving: the rate may move a little within the minute, so the gold lies between the two.
    const lo = Math.min(r, e.rate);
    const hi = Math.max(r, e.rate);
    expect(e.gold - g0).toBeGreaterThanOrEqual(Math.floor(lo * 60) - coinOf(lo));
    // Each earning building counts its own whole gold: a gold over at most for each.
    expect(e.gold - g0).toBeLessThanOrEqual(Math.ceil(hi * 60) + e.producers().filter((p) => p.rate > 0).length - 1);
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
    const e = knowingGold();
    // Reach chapter 2 (where the stall joins the tray) and earn its price by fishing.
    const { t } = played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, FIRST_DAWN + 1);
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
  test('the first boat lands soon after homes stand empty, then one every so often, as many as there is room for, up to 4', () => {
    const e = createEmpire(1, null, 0);
    const boats: { n: number; at: number }[] = [];
    let t = 0;
    e.on('settlers', (p) => boats.push({ n: p.n, at: t }));
    played((b) => b.house(10, 10, { w: 4, d: 2, floors: 2 }), e); // 16 blocks: 8 people
    expect(e.homes).toBe(8);
    expect(e.boatDue).toBe(FIRST_BOAT);
    e.tick(0, 0);
    for (let i = 1; i <= 16 * BOAT_EVERY; i++) {
      t = i * 0.25;
      e.tick(i * 250, t);
    }
    expect(e.people).toBe(8);
    expect(boats.map((b) => b.n)).toEqual([BOAT_MAX, 8 - BOAT_MAX]);
    expect(boats[0]!.at).toBeCloseTo(FIRST_BOAT, 0);
    // The second waits its turn (faster when the town is happy: never sooner than two thirds of BOAT_EVERY).
    expect(boats[1]!.at - boats[0]!.at).toBeGreaterThanOrEqual((BOAT_EVERY * 2) / 3 - 0.5);
    expect(boats[1]!.at - boats[0]!.at).toBeLessThanOrEqual(BOAT_EVERY / 0.6 + 0.5);
    expect(e.boatDue).toBeNull();
  });
});

describe('chapter 1', () => {
  // (Slice 04) The roof ends chapter 1: no first night is waited for, and the night is counted passed.
  test('a house ends chapter 1 at once: chapter 2 begins, the night is over, no flag is given', () => {
    const e = createEmpire(1, null, 0);
    const chapters: number[] = [];
    e.on('chapter', (p) => chapters.push(p.n));
    expect(e.night).toBe(0);
    played((b) => b.house(10, 10, { w: 2, d: 1 }), e);
    play(e, 1);
    expect(chapters).toEqual([2]);
    expect(e.chapter).toBe(2);
    expect(e.night).toBe(1);
    expect(e.goal.of).toBe(1);
    play(e, FIRST_DAWN + 5);
    expect(chapters).toEqual([2]);
    expect(e.specials().some((s) => (s.piece as string) === 'flag')).toBe(false);
  });

  test('no house by dark loses nothing: the dawn alone ends nothing, and a house after it ends chapter 1 at once', () => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    play(e, FIRST_DAWN + 5);
    expect(e.night).toBe(1);
    expect(e.chapter).toBe(1);
    expect(e.goal.done).toBe(0);
    const t = town((b) => b.house(10, 10, { w: 2, d: 1 }));
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.chapter).toBe(2);
  });
});

describe('keep the fire in', () => {
  // (Slice 04) A roof ends the first night at once (chapter 2): the fire's night is only seen with no roof by dark.
  test('the fire burns down by thirds of the night; a spar makes it bright and brings the next thing; never to embers: +2 blocks at dawn', () => {
    const e = knowingGold();
    played(() => {}, e);
    const held: number[] = [];
    e.on('fireHeld', (p) => held.push(p.blocks));
    expect(e.spars).toBe(5);
    expect(e.feedSpar()).toBeNull(); // not dark yet
    let t = play(e, FIRST_DARK + 1);
    expect(e.glow).toBe(1);
    const third = (FIRST_DAWN - FIRST_DARK) / 3;
    t = play(e, third, t);
    expect(e.glow).toBeCloseTo(0.6);
    const gold = e.gold;
    expect(e.feedSpar()).toBe('barrel');
    expect(e.gold).toBe(gold + 10);
    expect(e.glow).toBe(1);
    t = play(e, third * 0.9, t);
    expect(e.feedSpar()).toBe('survivor');
    t = play(e, third * 0.9, t);
    expect(e.feedSpar()).toBe('chest');
    expect(e.spars).toBe(2);
    const blocks = e.blocks;
    play(e, FIRST_DAWN - t.play + 2, t);
    expect(held).toEqual([2]);
    expect(e.blocks).toBe(blocks + 2);
    expect(e.spars).toBe(0);
    expect(e.glow).toBe(1);
  });

  test('left to embers, no gift at dawn; a block burnt keeps it bright all night', () => {
    const a = createEmpire(1, null, 0);
    played(() => {}, a);
    const held: number[] = [];
    a.on('fireHeld', (p) => held.push(p.blocks));
    play(a, FIRST_DAWN + 2);
    expect(held).toEqual([]);
    const b = createEmpire(1, null, 0);
    played(() => {}, b);
    b.on('fireHeld', (p) => held.push(p.blocks));
    const t = play(b, FIRST_DARK + 1);
    const blocks = b.blocks;
    expect(b.feedBlock()).toBe(true);
    expect(b.blocks).toBe(blocks - 1);
    play(b, FIRST_DAWN - FIRST_DARK, t);
    expect(held).toEqual([2]);
  });

  test('an old save inside the timed night opens with the night passed', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const old = createEmpire(1, { ...base, night: undefined, houseAt: 30 }, 0);
    expect(old.night).toBe(1);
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
