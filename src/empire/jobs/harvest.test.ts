import { describe, expect, it } from 'vitest';
import { WHEAT_ROWS } from '@/gen/floor/gardens';
import { mowRows, type Field } from '@/life/town/chains/harvest';
import { fieldKey, slide, standing } from './harvest';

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

describe('walking in the field', () => {
  it('a step at an angle moves along both axes, and slides along a wall', () => {
    const open = () => true;
    expect(slide({ x: 5, z: 5 }, 4.9, 5.1, open)).toEqual({ x: 4.9, z: 5.1 });
    // A wall east of x = 5: the x part is refused, the z part still goes.
    const wall = (x: number) => x <= 5;
    expect(slide({ x: 5, z: 5 }, 5.1, 5.1, wall)).toEqual({ x: 5, z: 5.1 });
    // z checked from the new x: a step into a corner is refused on z only there.
    const corner = (x: number, z: number) => !(x < 4.95 && z > 5.05);
    expect(slide({ x: 5, z: 5 }, 4.9, 5.1, corner)).toEqual({ x: 4.9, z: 5 });
  });
});
