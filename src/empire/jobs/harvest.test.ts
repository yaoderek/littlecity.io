import { describe, expect, it } from 'vitest';
import { WHEAT_ROWS } from '@/gen/floor/gardens';
import { mowRows, type Field } from '@/life/town/chains/harvest';
import { fieldKey, standing } from './harvest';

const field = (): Field => ({ id: '1', structure: 1, cells: [], mill: undefined, cut: new Map(), from: new Map(), stooks: new Map(), going: new Set(), mowing: new Map(), hands: [null, null], lifted: null, mesh: null, drawn: '' });

describe("the player's mowing writes the field's real cut state", () => {
  it('rows fall from the side begun, never past the last', () => {
    const f = field();
    expect(mowRows(f, 5, 2, 2)).toBe(2);
    expect(f.from.get(5)).toBe(2);
    // Begun from the south: a later swing from the north keeps the side.
    expect(mowRows(f, 5, 1, 0)).toBe(3);
    expect(f.from.get(5)).toBe(2);
    expect(mowRows(f, 5, 20, 2)).toBe(WHEAT_ROWS);
  });
  it('counts what still stands, and keys the field as its earner', () => {
    const f = field();
    mowRows(f, 7, WHEAT_ROWS, 0);
    expect(standing(f, [7, 9, 11])).toBe(2);
    expect(fieldKey([11, 7, 9])).toBe('wheat-field@7');
  });
});
