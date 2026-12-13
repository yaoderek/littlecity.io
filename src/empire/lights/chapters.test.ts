// Chapters 1 and 2 (design 4): their goals and progress, what each brings to the tray, the chapter event.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire } from '../lights-api';
import { bringsTo, goalOf } from './shared/chapters';
import { play, played, town as townOf } from './testing';
import { BOAT_EVERY } from './tuning';
import { FIRST_DAWN } from './sky';

const facts = { houseBuilt: false, nightPassed: false, people: 0, stallEarning: false, flags: 0, boatRepaired: false, beaconsRelit: 0 };

describe('the goals', () => {
  test('chapter 1: a house built and the first night passed', () => {
    expect(goalOf(1, facts)).toMatchObject({ done: 0, of: 2 });
    expect(goalOf(1, { ...facts, houseBuilt: true })).toMatchObject({ done: 1, of: 2 });
    expect(goalOf(1, { ...facts, houseBuilt: true, nightPassed: true })).toMatchObject({ done: 2, of: 2 });
  });

  test('chapter 2: 12 people, a stall earning, the flag raised', () => {
    expect(goalOf(2, facts)).toMatchObject({ done: 0, of: 3 });
    expect(goalOf(2, { ...facts, people: 11, stallEarning: true })).toMatchObject({ done: 1 });
    expect(goalOf(2, { ...facts, people: 12, stallEarning: true, flags: 1 })).toMatchObject({ done: 3, of: 3 });
  });

  test('each goal has its line', () => {
    expect(goalOf(1, facts).line).toMatch(/roof/);
    expect(goalOf(2, facts).line).toMatch(/flag/);
  });
});

describe('the tray', () => {
  test('Stall, Windmill and Fountain join in chapter 2; Lighthouse in 3; Cannon in 4; Flag and Monument in 5', () => {
    expect(bringsTo(1)).toEqual([]);
    expect(bringsTo(2).sort()).toEqual(['fountain', 'stall', 'windmill']);
    expect(bringsTo(3)).toEqual(['lighthouse']);
    expect(bringsTo(4)).toEqual(['cannon']);
    expect(bringsTo(5).sort()).toEqual(['flag', 'monument']);
  });

  test("chapter 1's tray has no special pieces; chapter 2's has the fountain and the home flag, the stall once apples are eaten", () => {
    const e = createEmpire(1, null, 0);
    expect(e.specials()).toEqual([]);
    played((b) => b.house(10, 10, { w: 2, d: 2 }), e);
    play(e, FIRST_DAWN + 1);
    expect(e.chapter).toBe(2);
    // Offered in turn (Home 03): the stall once `orchard` is known, the windmill once `buying`.
    expect(e.specials().map((s) => s.piece).sort()).toEqual(['flag', 'fountain']);
    e.teach('orchard');
    const tray = e.specials();
    expect(tray.map((s) => s.piece).sort()).toEqual(['flag', 'fountain', 'stall']);
    expect(tray.find((s) => s.piece === 'flag')!.held).toBe(1);
    expect(e.buySpecial('flag')).toBe(false); // flags for sale only from chapter 5
    expect(e.buySpecial('lighthouse')).toBe(false);
  });
});

describe('through chapter 2', () => {
  const town = (flag: boolean) => (b: TownBuilder) => {
    b.house(10, 10, { w: 4, d: 2, floors: 2 }).house(10, 16, { w: 2, d: 2 }); // 8 + 2 people… and more below
    b.house(20, 16, { w: 2, d: 2 });
    for (let x = 10; x <= 19; x++) b.put('tree', x, 13);
    b.put('stall', 16, 10);
    if (flag) b.put('flag', 18, 10);
  };

  test('12 people, a stall earning and the flag raised: chapter 3 begins, once', () => {
    const e = createEmpire(1, null, 0);
    const chapters: number[] = [];
    e.on('chapter', (p) => chapters.push(p.n));
    played(town(false), e);
    let at = play(e, FIRST_DAWN + 1);
    expect(chapters).toEqual([2]);
    at = play(e, BOAT_EVERY * 8, at);
    expect(e.people).toBe(12);
    expect(e.goal).toMatchObject({ done: 2, of: 3 });
    expect(e.chapter).toBe(2);
    const t = townOf(town(true));
    e.see(t.world, t.shape, t.dressing, null);
    play(e, 1, at);
    expect(chapters).toEqual([2, 3]);
    expect(e.chapter).toBe(3);
  });
});
