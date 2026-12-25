// (Home 32.7) A house turned before it is placed: its door on that side where one can stand, kept in Empire's save; a house
// nobody turned is saved, hashed and dressed as before.
import { describe, expect, test } from 'vitest';
import { key, type Dir4 } from '@/core/grid';
import type { Front, World } from '@/core/world';
import { resolveShape } from '@/resolve/index';
import { hashStructure } from '@/resolve/engine/hash';
import { applyEdit, emptyWorld } from '@/world/world';
import { flatTerrain } from '@/scenario';
import { readRecord, toRecord } from './save';

const t = flatTerrain(1);
const at = key(24, 1, 24);
const house = (front?: Front, w: World = emptyWorld(7), cell = at): World => applyEdit(w, t, { type: 'placeBlock', cell, kind: 'house', color: 2, from: null, ...(front ? { front } : {}) });
const door = (w: World): Dir4 | undefined => resolveShape(w, t).features.find((f) => f.type === 'door' && (f.params as { main?: number } | undefined)?.main === 1)?.dir;

describe('a front turned', () => {
  test('the door stands on the side chosen, unless none can', () => {
    for (const f of [1, 2, 3, 4] as const) expect(door(house(f))).toBe(f - 1);
    // A neighbour of another colour against the side chosen: the rules choose again.
    const w = applyEdit(house(2), t, { type: 'placeBlock', cell: key(25, 1, 24), kind: 'pillar', color: 0, from: null });
    expect(door(w)).not.toBe(1);
  });
  test('kept in the save; a house not turned is written as it was', () => {
    const read = (w: World) => readRecord(structuredClone(toRecord('a', w, 48, new Uint8Array(48 * 48), {}, 0)));
    const turned = read(house(3)), plain = toRecord('a', house(), 48, new Uint8Array(48 * 48), {}, 0);
    expect(turned.ok && turned.world.blocks.get(at)?.front).toBe(3);
    expect(plain.blocks[0]).toHaveLength(7);
    expect('front' in house().blocks.get(at)!).toBe(false);
  });
  test('turned, it is another structure to draw', () => {
    const h = (w: World): number => { const p = resolveShape(w, t); return hashStructure([...p.structures.values()][0]!, p); };
    expect(h(house(1))).not.toBe(h(house(2)));
  });
});
