// Chapters 1 to 3 (design 4; Slice 04's first half hour): their goals and progress, what each brings to the tray, the chapter event.

import { describe, expect, test } from 'vitest';
import { createEmpire } from '../lights-api';
import { bringsTo, goalOf } from './shared/chapters';
import { play, played } from './testing';

const facts = { houseBuilt: false, nightPassed: false, people: 0, stallEarning: false, boatRepaired: false, beaconsRelit: 0 };

describe('the goals', () => {
  test('(Slice 04) chapter 1: a roof (no first night waited for)', () => {
    expect(goalOf(1, facts)).toMatchObject({ done: 0, of: 1 });
    expect(goalOf(1, { ...facts, houseBuilt: true })).toMatchObject({ done: 1, of: 1 });
  });

  test('(Slice 04) chapter 2: a stall earning (no twelve people)', () => {
    expect(goalOf(2, facts)).toMatchObject({ done: 0, of: 1 });
    expect(goalOf(2, { ...facts, people: 2, stallEarning: true })).toMatchObject({ done: 1, of: 1 });
  });

  test('(Slice 04) chapter 3: the boat mended and a ship launched', () => {
    expect(goalOf(3, { ...facts, boatRepaired: true })).toMatchObject({ done: 1, of: 2 });
    expect(goalOf(3, { ...facts, boatRepaired: true, launched: true })).toMatchObject({ done: 2, of: 2 });
  });
});

describe('the tray', () => {
  test('(Slice 04) the Stall from chapter 1; Windmill and Fountain in 2; Lighthouse in 3; Cannon in 4; Monument in 5', () => {
    expect(bringsTo(1)).toEqual(['stall']);
    expect(bringsTo(2).sort()).toEqual(['fountain', 'windmill']);
    expect(bringsTo(3)).toEqual(['lighthouse']);
    expect(bringsTo(4)).toEqual(['cannon']);
    expect(bringsTo(5)).toEqual(['monument']);
  });

  test('(Slice 04, 04d) the Stall is on the tray from the start, for one Block; the roof ends chapter 1 at once', () => {
    const e = createEmpire(1, null, 0);
    expect(e.specials().map((s) => s.piece)).toEqual(['stall']);
    expect(e.priceInBlocks('stall')).toBe(1);
    played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, 2);
    expect(e.chapter).toBe(2);
    expect(e.night).toBe(1);
    expect(e.buySpecial('lighthouse')).toBe(false);
  });
});
