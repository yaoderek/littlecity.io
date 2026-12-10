// Blocks' and gold's other sources (design 7.1, 9): felling and fishing with their taper; blocks and
// special pieces bought with gold at prices that rise.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { play, played } from './testing';
import { BLOCK_PRICE, FIRST_NIGHT, JOB, SPECIAL, TOWN_DAY, WRECK_BLOCKS } from './tuning';

const at = key(10, 1, 10);

describe('felling and fishing', () => {
  test('felling pays a block or two by how well it went, never none', () => {
    const e = createEmpire(1, null, 0);
    const got: EmpireEvents['blocks'][] = [];
    e.on('blocks', (p) => got.push(p));
    expect(e.jobPaid('felling', 0, at).blocks).toBe(1);
    const best = e.jobPaid('felling', 1, at).blocks;
    expect(best).toBe(Math.round(JOB.fellBlocks * 1.5));
    expect(best).toBeGreaterThan(1);
    expect(e.blocks).toBe(WRECK_BLOCKS + 1 + best);
    expect(got.map((g) => g.why)).toEqual(['felling', 'felling']);
  });

  test('after five goes in a town day each pays less, never under 1; the next day pays in full again', () => {
    const e = createEmpire(1, null, 0);
    const paid = Array.from({ length: 12 }, () => e.jobPaid('fishing', 1, at).gold);
    expect(paid.slice(0, JOB.fullGoes).every((g) => g === paid[0])).toBe(true);
    expect(paid[JOB.fullGoes]!).toBeLessThan(paid[0]!);
    for (let i = JOB.fullGoes; i < paid.length - 1; i++) expect(paid[i + 1]!).toBeLessThanOrEqual(paid[i]!);
    expect(Math.min(...paid)).toBeGreaterThanOrEqual(1);
    const fell = Array.from({ length: 30 }, () => e.jobPaid('felling', 0, at).blocks);
    expect(Math.min(...fell)).toBe(1);
    play(e, TOWN_DAY + 1);
    expect(e.jobPaid('fishing', 1, at).gold).toBe(paid[0]);
  });

  test('a job it does not know pays nothing', () => {
    expect(createEmpire(1, null, 0).jobPaid('juggling', 1, at)).toEqual({ gold: 0, blocks: 0 });
  });
});

describe('buying', () => {
  test('blocks cost more the more are bought', () => {
    let e = createEmpire(1, null, 0);
    expect(e.blockPrice(1)).toBe(BLOCK_PRICE.first);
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
    const e = createEmpire(1, null, 0);
    played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, FIRST_NIGHT + 1);
    for (let i = 0; i < 200; i++) e.jobPaid('fishing', 1, at);
    const price = () => e.specials().find((s) => s.piece === 'stall')!.price;
    expect(price()).toBe(SPECIAL.stall.price);
    expect(e.buySpecial('stall')).toBe(true);
    expect(price()).toBeGreaterThan(SPECIAL.stall.price);
  });
});
