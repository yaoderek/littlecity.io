import { describe, expect, it } from 'vitest';
import { type CellKey, key } from '@/core/grid';
import type { Block } from '@/core/world';
import { isGift } from './gifts';
import { findPieceYards, growOf, onPieceSlip, slipOf, TOP_TIER } from './yard';
import { SHIP_KINDS, SHIPS } from './tuning';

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
      expect(yards[0]!.tier).toBe(TOP_TIER);
      expect(yards[0]!.slip).toBe(TOP_TIER);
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

  it('a missing piece, or one set apart, stops it at the tier before', () => {
    const noLoft = world(turns.north!, (b) => {
      rect(b, 'dock', 5, 10, 2, 6);
      rect(b, 'dock', 7, 10, 4, 2);
      rect(b, 'house', 5, 8, 2, 2, 1, 1);
    });
    expect(findPieceYards(noLoft, noLoft.water).map((y) => y.tier)).toEqual([4]);
    const apart = world(turns.north!, (b) => {
      rect(b, 'dock', 5, 10, 2, 6);
      rect(b, 'dock', 7, 10, 4, 2);
      rect(b, 'house', 5, 8, 2, 2, 1, 1);
      rect(b, 'house', 7, 4, 2, 2, 2, 1);
    });
    expect(findPieceYards(apart, apart.water).map((y) => y.tier)).toEqual([4]);
    // (Each tier needs the one before: no shed, a tier-1 yard however much else stands.)
    const noShed = world(turns.north!, (b) => {
      rect(b, 'dock', 5, 10, 2, 6);
      rect(b, 'dock', 7, 10, 4, 2);
      rect(b, 'house', 7, 8, 2, 2, 2, 1);
    });
    expect(findPieceYards(noShed, noShed.water).map((y) => y.tier)).toEqual([1]);
  });

  it('a slip run out end to end is still one slip', () => {
    const w = world(turns.east!, (b) => four(b, 12));
    const y = findPieceYards(w, w.water)[0]!;
    expect(y.tier).toBe(TOP_TIER);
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

describe('(Sea 24) the small first yard, grown tier by tier', () => {
  /** The tiers built one by one, as the layout lays them: slip, shed, long slip, quay, loft. */
  const upTo = (tier: number) => (b: (kind: 'dock' | 'house', x: number, y: number, z: number) => void) => {
    rect(b, 'dock', 5, 10, 2, tier >= 3 ? 6 : 2);
    if (tier >= 2) rect(b, 'house', 5, 8, 2, 2, 1, 1);
    if (tier >= 4) rect(b, 'dock', 7, 10, 4, 2);
    if (tier >= 5) rect(b, 'house', 7, 8, 2, 2, 2, 1);
  };

  for (const [name, turn] of Object.entries(turns))
    it(`four Docks out from the shore are a yard, and each piece built onto it is the next tier (facing ${name})`, () => {
      const keys = new Set<string>();
      for (let tier = 1; tier <= TOP_TIER; tier++) {
        const w = world(turn, upTo(tier));
        const yards = findPieceYards(w, w.water);
        expect(yards.map((y) => y.tier)).toEqual([tier]);
        keys.add(yards[0]!.key);
      }
      // (Its key never moves as it grows: the ships saved with it keep their yard.)
      expect(keys.size).toBe(1);
    });

  it('each tier builds a bigger ship: the skiff, the cog, the pathfinder, the frigate, the galleon', () => {
    const first = (tier: number) => SHIP_KINDS.filter((k) => SHIPS[k].slip === tier && !isGift(k));
    expect([1, 2, 3, 4, 5].map(first)).toEqual([['skiff'], ['cog'], ['pathfinder'], ['frigate'], ['galleon']]);
  });

  it('a short slip with a dock beside it (her pier, a quay) is no slip; a quay alone is no yard', () => {
    const byPier = world(turns.north!, (b) => {
      rect(b, 'dock', 5, 10, 2, 2);
      rect(b, 'dock', 7, 10, 1, 3);
    });
    expect(findPieceYards(byPier, byPier.water)).toHaveLength(0);
    const quay = world(turns.north!, (b) => rect(b, 'dock', 5, 10, 4, 2));
    expect(findPieceYards(quay, quay.water)).toHaveLength(0);
    // (Her pier alone: a run one wide.)
    const pier = world(turns.north!, (b) => rect(b, 'dock', 5, 10, 1, 3));
    expect(findPieceYards(pier, pier.water)).toHaveLength(0);
  });

  it('says where the next tier goes: the shed behind the slip, the slip run out, the quay beside it, the loft behind that', () => {
    const level = (x: number, z: number) => (z >= 10 ? 0 : 1);
    const at = (tier: number) => {
      const w = world(turns.north!, upTo(tier));
      return growOf(findPieceYards(w, w.water)[0]!, w.water, level);
    };
    const sorted = (cols: readonly { x: number; z: number }[]) => [...cols].map((c) => `${c.x},${c.z}`).sort();
    expect(at(1)!.part).toBe('shed');
    expect(sorted(at(1)!.cols)).toEqual(['5,8', '5,9', '6,8', '6,9']);
    expect(at(1)!.y).toBe(1);
    expect(at(2)!.part).toBe('long');
    expect(at(2)!.cols).toHaveLength(8);
    expect(at(2)!.cols.every((c) => c.z >= 12 && c.z <= 15 && (c.x === 5 || c.x === 6))).toBe(true);
    expect(at(3)!.part).toBe('quay');
    expect(at(3)!.cols).toHaveLength(8);
    expect(at(3)!.cols.every((c) => c.z >= 10 && c.z <= 11)).toBe(true);
    expect(at(4)!.part).toBe('loft');
    // (Behind the quay as it stands, beside the shed.)
    expect(sorted(at(4)!.cols)).toEqual(['7,8', '7,9', '8,8', '8,9']);
    expect(at(5)).toBeNull();
  });
});
