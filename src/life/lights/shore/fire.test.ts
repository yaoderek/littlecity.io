import { describe, expect, test } from 'vitest';
import { fireOffer, firstNight, flameStrength, type FireEmpire } from './fire';

const e = (over: Partial<FireEmpire> = {}): FireEmpire => ({ chapter: 2, night: 1, gold: 0, blocks: 0, fire: { level: 0, reach: 10, price: 60 }, glow: 1, feedBlock: () => true, ...over });

describe('the fire tapped (proposals 1 and 5)', () => {
  test('by day: the next size at its price, short when the gold is not there', () => {
    expect(fireOffer(e({ gold: 100 }))).toEqual({ kind: 'feed', price: 60, short: false });
    expect(fireOffer(e({ gold: 59 }))).toEqual({ kind: 'feed', price: 60, short: true });
  });

  test('built to the top (the beacon basket): nothing more to offer', () => {
    expect(fireOffer(e({ gold: 9999, fire: { level: 3, reach: 19, price: null } }))).toBeNull();
  });

  test('through the first night: a block to throw on while blocks are held, never a price', () => {
    const night = { chapter: 1, night: 0.4, gold: 500 };
    expect(firstNight(e(night))).toBe(true);
    expect(fireOffer(e({ ...night, blocks: 2 }))).toEqual({ kind: 'block' });
    expect(fireOffer(e({ ...night, blocks: 0 }))).toBeNull();
    // Dusk before the first house, and chapter 2's nights, are not the first night.
    expect(firstNight(e({ chapter: 1, night: 0 }))).toBe(false);
    expect(firstNight(e({ chapter: 2, night: 0.4 }))).toBe(false);
  });

  test('the flames follow the rules glow through the first night, never out; full by day', () => {
    expect(flameStrength(e({ chapter: 1, night: 0.5, glow: 0.6 }), 1)).toBeCloseTo(0.6);
    expect(flameStrength(e({ chapter: 1, night: 0.9, glow: 0 }), 1)).toBeCloseTo(0.2);
    expect(flameStrength(e({ chapter: 2, night: 1, glow: 0.2 }), 1)).toBe(1);
    // Not yet lit: no flames, whatever the glow.
    expect(flameStrength(e({ chapter: 1, night: 0.5, glow: 1 }), 0)).toBe(0);
  });
});
