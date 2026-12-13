import { describe, expect, it } from 'vitest';
import { type CellKey, key } from '@/core/grid';
import type { Block } from '@/core/world';
import { findPieceYards, onPieceSlip, slipOf } from './yard';

/** A shore: land where z < 10, water from z = 10 (turned a quarter for `turn`). */
type Turn = (x: number, z: number) => [number, number];
const turns: Record<string, Turn> = {
  north: (x, z) => [x, z],
  east: (x, z) => [z, 40 - x],
  south: (x, z) => [40 - x, 40 - z],
  west: (x, z) => [40 - z, x],
};

function world(turn: Turn, put: (b: (kind: 'dock' | 'house', x: number, y: number, z: number) => void) => void) {
  const blocks = new Map<CellKey, Block>();
  let seq = 1;
  put((kind, x, y, z) => {
    const [tx, tz] = turn(x, z);
    blocks.set(key(tx, y, tz), { kind, color: 0, rot: 0, seq: seq++ } as Block);
  });
  // Water where the unturned z ≥ 10.
  const inv = (x: number, z: number): [number, number] => {
    for (let ux = -5; ux <= 45; ux++) for (let uz = -5; uz <= 45; uz++) {
      const [a, b] = turn(ux, uz);
      if (a === x && b === z) return [ux, uz];
    }
    return [x, z];
  };
  const water = (x: number, z: number) => inv(x, z)[1] >= 10;
  return { blocks, water };
}

const rect = (b: (kind: 'dock' | 'house', x: number, y: number, z: number) => void, kind: 'dock' | 'house', x0: number, z0: number, w: number, l: number, storeys = 1, y0 = 0) => {
  for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + l; z++) for (let s = 0; s < storeys; s++) b(kind, x, y0 + s, z);
};

/** The four pieces: the slip out from the shore, the quay beside its head, the shed and the loft ashore. */
function four(b: (kind: 'dock' | 'house', x: number, y: number, z: number) => void, slipLong = 6) {
  rect(b, 'dock', 5, 10, 2, slipLong);
  rect(b, 'dock', 7, 10, 4, 2);
  rect(b, 'house', 5, 8, 2, 2, 1, 1);
  rect(b, 'house', 7, 8, 2, 2, 2, 1);
}

describe('the shipyard of four pieces', () => {
  for (const [name, turn] of Object.entries(turns))
    it(`is one yard on a shore facing ${name}`, () => {
      const w = world(turn, (b) => four(b));
      const yards = findPieceYards(w, w.water);
      expect(yards).toHaveLength(1);
      expect(new Set(yards[0]!.pieces.map((p) => p.kind))).toEqual(new Set(['slip', 'quay', 'shed', 'loft']));
      expect(yards[0]!.slip).toBe(6);
      expect(yards[0]!.key).toBe(`yard@${yards[0]!.at}`);
    });

  it('is a yard in another arrangement: the quay on the other side, the houses in a row behind it', () => {
    const w = world(turns.north!, (b) => {
      rect(b, 'dock', 12, 10, 2, 6);
      rect(b, 'dock', 8, 10, 4, 2);
      rect(b, 'house', 6, 8, 2, 2, 2, 1);
      rect(b, 'house', 8, 8, 2, 2, 1, 1);
    });
    expect(findPieceYards(w, w.water)).toHaveLength(1);
  });

  it('is no yard with a piece missing, or with a piece set apart', () => {
    const noLoft = world(turns.north!, (b) => {
      rect(b, 'dock', 5, 10, 2, 6);
      rect(b, 'dock', 7, 10, 4, 2);
      rect(b, 'house', 5, 8, 2, 2, 1, 1);
    });
    expect(findPieceYards(noLoft, noLoft.water)).toHaveLength(0);
    const apart = world(turns.north!, (b) => {
      rect(b, 'dock', 5, 10, 2, 6);
      rect(b, 'dock', 7, 10, 4, 2);
      rect(b, 'house', 5, 8, 2, 2, 1, 1);
      rect(b, 'house', 7, 4, 2, 2, 2, 1);
    });
    expect(findPieceYards(apart, apart.water)).toHaveLength(0);
  });

  it('a second slip end to end with the first is the long slip a galleon needs', () => {
    const w = world(turns.east!, (b) => four(b, 12));
    const y = findPieceYards(w, w.water)[0]!;
    expect(y.slip).toBe(12);
    expect(slipOf(y).n).toBe(12);
  });

  it('a three-wide dock (an old yard\'s) is not a slip, and cells taken by an old yard are left to it', () => {
    const w = world(turns.north!, (b) => {
      rect(b, 'dock', 4, 10, 3, 6);
      rect(b, 'dock', 7, 10, 4, 2);
      rect(b, 'house', 5, 8, 2, 2, 1, 1);
      rect(b, 'house', 7, 8, 2, 2, 2, 1);
    });
    expect(findPieceYards(w, w.water)).toHaveLength(0);
    const ok = world(turns.north!, (b) => four(b));
    const taken = new Set([...ok.blocks.keys()]);
    expect(findPieceYards(ok, ok.water, () => true, taken)).toHaveLength(0);
  });

  it('counts only the player\'s pieces', () => {
    const w = world(turns.north!, (b) => four(b));
    expect(findPieceYards(w, w.water, () => false)).toHaveLength(0);
  });

  it('a point on the slip: its middle line, from its land end out', () => {
    const w = world(turns.north!, (b) => four(b));
    const s = slipOf(findPieceYards(w, w.water)[0]!);
    const head = onPieceSlip(s, 0, 0);
    const end = onPieceSlip(s, 0, 6);
    expect(head).toEqual({ x: 6, z: 10 });
    expect(end).toEqual({ x: 6, z: 16 });
  });
});
