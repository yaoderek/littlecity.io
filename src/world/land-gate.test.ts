// One world's locked land (docs/empire/requests/oneworld.md): canApply refuses the player's pieces on a
// territory not open to them, and nothing changes without a gate.
import { afterEach, describe, expect, test } from 'vitest';
import { edgeKey, key, SIZE_X } from '@/core/grid';
import { flatTerrain } from '@/scenario';
import { applyEdit, canApply, emptyWorld, LOCKED_LAND, setLandGate } from './world';

const t = flatTerrain(4); // height 1 on columns 4–43
afterEach(() => setLandGate(null));

/** Columns x < 24 are territory 1, the rest territory 2. */
const halves = (): Uint8Array => Uint8Array.from({ length: SIZE_X * SIZE_X }, (_, i) => (i % SIZE_X < 24 ? 1 : 2));

describe('locked land', () => {
  test('a piece on a territory not open is refused with the locked-land reason; opening it lets it in', () => {
    const w = emptyWorld(1);
    const house = { type: 'placeBlock', cell: key(30, 1, 10), kind: 'house', color: 'auto', from: null } as const;
    expect(canApply(w, t, house).ok).toBe(true);
    const gate = { of: halves(), open: new Set([1]) };
    setLandGate(gate);
    expect(canApply(w, t, house)).toEqual({ ok: false, reason: LOCKED_LAND });
    expect(canApply(w, t, { ...house, cell: key(10, 1, 10) }).ok).toBe(true);
    expect(canApply(w, t, { type: 'placeFloor', cell: key(30, 1, 12), floor: 'path' }).ok).toBe(false);
    // An edge piece on the border between open and locked land is refused.
    expect(canApply(w, t, { type: 'placeEdge', edge: edgeKey(23, 1, 10, 'E'), kind: 'fence' }).ok).toBe(false);
    expect(canApply(w, t, { type: 'land', up: [30 + 10 * SIZE_X], down: [] }).ok).toBe(false);
    gate.open.add(2);
    expect(canApply(w, t, house).ok).toBe(true);
  });
  test('what stands on locked land cannot be taken down, but damage and repairs still happen', () => {
    const w = applyEdit(emptyWorld(1), t, { type: 'placeBlock', cell: key(30, 1, 10), kind: 'house', color: 'auto', from: null });
    setLandGate({ of: halves(), open: new Set([1]) });
    expect(canApply(w, t, { type: 'eraseBlock', cell: key(30, 1, 10) }).ok).toBe(false);
    expect(canApply(w, t, { type: 'setRuin', cell: key(30, 1, 10), ruin: 1 }).ok).toBe(true);
  });
});
