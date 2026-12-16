// Blocks' and gold's other sources (design 7.1, 9): felling and fishing (no taper; stumps grow back); blocks and
// special pieces bought with gold at prices that rise.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { fedStalls, knowingGold, play, played } from './testing';
import { BLOCK_PRICE, JOB, SPECIAL, TOWN_DAY, WRECK_BLOCKS } from './tuning';
import { FIRST_DAWN } from './sky';

const at = key(10, 1, 10);

describe('felling and fishing', () => {
  test('felling pays 2 blocks, 3 for a near-perfect go; the tree is a stump until it grows back', () => {
    const e = createEmpire(1, null, 0);
    const got: EmpireEvents['blocks'][] = [];
    e.on('blocks', (p) => got.push(p));
    expect(e.jobPaid('felling', 0, at).blocks).toBe(JOB.fellBlocks);
    expect(e.jobPaid('felling', 1, at).blocks).toBe(0); // a stump
    expect(e.stumps()).toEqual([{ at, back: JOB.regrow }]);
    expect(e.jobPaid('felling', 1, key(12, 1, 10)).blocks).toBe(JOB.fellPerfect);
    expect(e.blocks).toBe(WRECK_BLOCKS + JOB.fellBlocks + JOB.fellPerfect);
    expect(got.map((g) => g.why)).toEqual(['felling', 'felling']);
    play(e, JOB.regrow + 1);
    expect(e.stumps().some((t) => t.at === at)).toBe(false);
    expect(e.jobPaid('felling', 0, at).blocks).toBe(JOB.fellBlocks);
  });

  test('no taper: the world is the limit. Fishing pays 4 to 12 by the catch, the first fish of a town day 10 at least', () => {
    const e = createEmpire(1, null, 0);
    expect(e.jobPaid('fishing', 0, at).gold).toBe(JOB.firstFish);
    const paid = Array.from({ length: 12 }, () => e.jobPaid('fishing', 0, at).gold);
    expect(paid.every((g) => g === JOB.fishMin)).toBe(true);
    expect(e.jobPaid('fishing', 1, at).gold).toBe(JOB.fishMax);
    const trees = Array.from({ length: 30 }, (_, i) => e.jobPaid('felling', 0, key(5 + (i % 30), 1, 20)).blocks);
    expect(trees.every((b) => b === JOB.fellBlocks)).toBe(true);
    play(e, TOWN_DAY + 1);
    expect(e.jobPaid('fishing', 0, at).gold).toBe(JOB.firstFish);
  });

  test('a job it does not know pays nothing', () => {
    expect(createEmpire(1, null, 0).jobPaid('juggling', 1, at)).toEqual({ gold: 0, blocks: 0 });
  });
});

describe('buying', () => {
  test('blocks cost more the more are bought', () => {
    let e = createEmpire(1, null, 0);
    expect(e.blockPrice(1)).toBe(Math.ceil(BLOCK_PRICE.first * BLOCK_PRICE.ease.from)); // the first bought, eased in (Home 06a3)
    expect(e.buyBlocks(1)).toBe(false); // no gold
    const rich = createEmpire(1, { ...(e.snapshot() as object), gold: 5000 }, 0);
    void rich;
    e = rich;
    const p1 = e.blockPrice(1);
    const p5 = e.blockPrice(5);
    expect(p5).toBeGreaterThanOrEqual(5 * p1);
    const gold = e.gold;
    expect(e.buyBlocks(5)).toBe(true);
    expect(e.gold).toBe(gold - p5);
    expect(e.blocks).toBe(WRECK_BLOCKS + 5);
    expect(e.blockPrice(1)).toBeGreaterThan(p1);
  });

  test('each special bought makes the next dearer', () => {
    const e = knowingGold();
    played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, FIRST_DAWN + 1);
    for (let i = 0; i < 200; i++) e.jobPaid('fishing', 1, at);
    const price = () => e.specials().find((s) => s.piece === 'stall')!.price;
    expect(price()).toBe(SPECIAL.stall.price);
    expect(e.buySpecial('stall')).toBe(true);
    expect(price()).toBeGreaterThan(SPECIAL.stall.price);
  });
});

describe("what the town shows of gold coming in", () => {
  test("steady income is 'rate' (no coin drawn); one-time pay says what it was", () => {
    const e = createEmpire(1, null, 0);
    const whys = new Set<string | undefined>();
    e.on('earned', (p) => whys.add(p.why));
    played(fedStalls(), e); // (Slice 04) a Stall with nothing reaching it sells nothing
    play(e, 120);
    e.jobPaid('fishing', 1, at);
    expect([...whys].sort()).toEqual(['job', 'rate']);
  });
});
