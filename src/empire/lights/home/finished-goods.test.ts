// (Home 06e, line 1) A home eats finished things: grain and flour, only ever an ingredient, are never wished for
// and never count among a home's goods (for its happiness, or for the Flag).

import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { Good, ProducerKind } from '../../lights-api';
import { eaten, INGREDIENTS, WISH_GOODS, wishesOf } from './goods';
import type { Found } from './gold';
import type { Home, Walks } from './staff';

const at = (x: number, z: number): CellKey => key(x, 1, z);
const piece = (kind: ProducerKind, x: number, z: number, age = 0): Found => ({ key: `${kind}@${x},${z}`, kind, anchor: at(x, z), at: at(x, z), base: 1, age, cells: [at(x, z)], structure: null });
const noWalks: Walks = { nav: null, at: new Map(), door: new Map() };
const home: Home = { id: 1, door: at(10, 10), cap: 4 };

describe('finished goods only', () => {
  test('the ingredients found are grain and flour; every other good is finished', () => {
    expect([...INGREDIENTS].sort()).toEqual(['flour', 'grain']);
    expect(WISH_GOODS).toEqual(['apples', 'fish', 'loaves', 'wool', 'herbs', 'honey']);
  });

  test('a staffed field and Windmill by the door, and a Stall stocked with grain and flour, give a home nothing; an orchard gives it apples', () => {
    const found = [piece('wheat-field', 11, 10), piece('windmill', 12, 10), piece('stall', 10, 11), piece('orchard', 10, 12)];
    const staffed = new Set(found.map((p) => p.key));
    const stocked = new Map<string, Set<Good>>([[found[2]!.key, new Set<Good>(['grain', 'flour'])]]);
    const [h] = eaten({ homes: [home], found, staffed, stocked, walks: noWalks, green: new Set() });
    expect([...h!.goods]).toEqual(['apples']);
    // Its happiness counts that one good only.
    const [bare] = eaten({ homes: [home], found: found.slice(0, 3), staffed, stocked, walks: noWalks, green: new Set() });
    expect(bare!.goods.size).toBe(0);
    expect(h!.happy - bare!.happy).toBeGreaterThan(0);
  });

  test('a home beside a field and a Windmill wishes for a finished good, never grain or flour', () => {
    const found = [piece('wheat-field', 30, 30), piece('windmill', 31, 30)];
    const homes = eaten({ homes: [home], found, staffed: new Set(found.map((p) => p.key)), stocked: new Map(), walks: noWalks, green: new Set() });
    const wishes = wishesOf(homes, found, () => true, 3);
    expect(wishes).toHaveLength(1);
    expect(INGREDIENTS.has(wishes[0]!.good)).toBe(false);
    expect(wishes[0]).toMatchObject({ good: 'apples', why: 'unmade', build: 'orchard' });
  });
});
