// A find's name and line (finds.ts): what the paper tag and the card say for each kind, before and after.

import { describe, expect, test } from 'vitest';
import type { Find } from '@/life/lights/finds/finds';
import { findLine, findName } from './finds';

const f = (kind: Find['kind'], id = `${kind}@1,1`): Find => ({ id, kind, x: 1, z: 1, landmass: 1 });

describe("a find's words", () => {
  test('each kind has a name, a beacon its lit one, the hut its own', () => {
    expect(findName(f('wreck'), false)).toBe('A wreck');
    expect(findName(f('ruin'), false)).toBe('Old ruins');
    expect(findName(f('ruin', 'hut'), false)).toBe('A ruined hut');
    expect(findName(f('beacon'), false)).toBe('A dead beacon');
    expect(findName(f('beacon'), true)).toBe('A beacon, burning again');
    expect(findName(f('timber', 'timber'), false)).toBe('Good timber');
    expect(findName(f('shoal'), false)).toBe('A shoal');
    expect(findName(f('fragment', 'fragment'), false)).toBe('A bottle with a chart in it');
  });
  test('one line each, changing once it is done', () => {
    expect(findLine(f('wreck'), false)).not.toBe(findLine(f('wreck'), true));
    expect(findLine(f('ruin'), true)).toBe('Mended, and yours now.');
    expect(findLine(f('beacon'), true)).toBe('Its light keeps this shore clear of mist.');
  });
});
