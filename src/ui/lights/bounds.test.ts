// Where a card may stand (bounds.ts): under the count and over the tray; at the helm clear of Leave and the hint.
import { describe, expect, test } from 'vitest';
import { cardBand } from './bounds';

describe('a card beside a thing', () => {
  test('in the town: under the count, over the tray', () => {
    expect(cardBand(900, { tray: { top: 790, height: 96 } })).toEqual({ ceiling: 98, floor: 780 });
    expect(cardBand(900, {})).toEqual({ ceiling: 98, floor: 790 });
  });
  test('at the helm: the tray put away; clear of the hint line at the bottom and the Leave button at the top', () => {
    expect(cardBand(900, { tray: { top: 0, height: 0 }, hint: { top: 840, height: 34 }, leave: { bottom: 52, height: 40 } })).toEqual({ ceiling: 98, floor: 790 });
    // A phone: the hint line stands higher (over the stick), the Leave button lower.
    expect(cardBand(844, { hint: { top: 660, height: 40 }, leave: { bottom: 120, height: 44 } })).toEqual({ ceiling: 130, floor: 650 });
  });
});
