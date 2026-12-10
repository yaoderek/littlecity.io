// The raid's lines (raid.ts, words.ts): who warned, and what the raid cost.

import { describe, expect, test } from 'vitest';
import type { Town, TownState } from './api';
import { lossOf, warnerOf } from './raid';
import { raidEndLine, raidLine } from './words';

const town = (id: string, name: string): Town => ({ id, name, x: 0, z: 0, landmass: 1, seed: 1, makes: 'wool', wants: 'fish' });
const state = (id: string, met: boolean, stance: TownState['stance']): TownState => ({ id, met, standing: 50, stance, route: false, visitDue: null });

describe('sails in the mist', () => {
  test('one plain line; a friendly town that warned is named', () => {
    expect(raidLine(null)).toBe('Sails in the mist! Raiders are coming.');
    expect(raidLine('Thornwick')).toBe('Thornwick warns: raiders are coming.');
  });
  test('the warner is the first friendly town met', () => {
    const towns = [town('a', 'Ashby'), town('b', 'Thornwick')];
    expect(warnerOf(towns, [state('a', true, 'neutral'), state('b', true, 'friendly')])).toBe('Thornwick');
    expect(warnerOf(towns, [state('a', false, 'friendly')])).toBeNull();
  });
});

describe('when it is over', () => {
  test('seen off, or what they burnt and took, and where to mend', () => {
    expect(raidEndLine({ stolen: 0, burnt: 0, seenOff: true })).toBe('Seen off.');
    expect(raidEndLine({ stolen: 12, burnt: 0, seenOff: true })).toBe('Seen off, but they took 12 gold.');
    expect(raidEndLine({ stolen: 40, burnt: 2, seenOff: false })).toBe('They burnt 2 buildings and took 40 gold. Mend them: Tools, Mend.');
    expect(raidEndLine({ stolen: 0, burnt: 1, seenOff: false })).toBe('They burnt 1 building. Mend it: Tools, Mend.');
  });
});

describe("the rules' raidEnded", () => {
  test('read as the end line reads it: seen off when nothing burnt', () => {
    expect(lossOf({ id: 3, repelled: true, burnt: 0, gold: 0 })).toEqual({ stolen: 0, burnt: 0, seenOff: true });
    expect(raidEndLine(lossOf({ id: 3, repelled: false, burnt: 2, gold: 40 }))).toBe('They burnt 2 buildings and took 40 gold. Mend them: Tools, Mend.');
  });
});
