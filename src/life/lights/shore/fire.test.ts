import { describe, expect, test } from 'vitest';
import { fireOffer, firstNight, type FireEmpire } from './fire';

const e = (over: Partial<FireEmpire> = {}): FireEmpire => ({ chapter: 2, night: 1, gold: 0, blocks: 0, fire: { level: 0, reach: 10, price: 60 }, ...over });

describe('the fire tapped (proposal 1)', () => {
  test('by day: the next size at its price, short when the gold is not there', () => {
    expect(fireOffer(e({ gold: 100 }))).toEqual({ kind: 'feed', price: 60, short: false });
    expect(fireOffer(e({ gold: 59 }))).toEqual({ kind: 'feed', price: 60, short: true });
  });

  test('built to the top (the beacon basket): nothing more to offer', () => {
    expect(fireOffer(e({ gold: 9999, fire: { level: 3, reach: 19, price: null } }))).toBeNull();
  });

  test('(Platform 29) through the first night the fire asks nothing: no block to throw on, no price', () => {
    const night = { chapter: 1, night: 0.4, gold: 500 };
    expect(firstNight(e(night))).toBe(true);
    expect(fireOffer(e({ ...night, blocks: 2 }))).toBeNull();
    // Dusk before the first house, and chapter 2's nights, are not the first night.
    expect(firstNight(e({ chapter: 1, night: 0 }))).toBe(false);
    expect(firstNight(e({ chapter: 2, night: 0.4 }))).toBe(false);
  });
});
