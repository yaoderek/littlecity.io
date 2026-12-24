// (Sea 28) A shipyard that stays: once its slip of four Docks is seen it is kept, one yard with one key, whatever is
// built beside it and in whatever order its tiers go up; only taking up its slip ends it.
import { describe, expect, it } from 'vitest';
import { type CellKey, key } from '@/core/grid';
import type { Block } from '@/core/world';
import { readKeptYards, seeYards, TOP_TIER, type KeptYard, type SeenYard } from './yard';

/** A shore: land (level 1) where z < 10, water from z = 10; turned a quarter for each facing. */
type Turn = (x: number, z: number) => [number, number];
const turns: Record<string, Turn> = {
  north: (x, z) => [x, z],
  east: (x, z) => [z, 40 - x],
  south: (x, z) => [40 - x, 40 - z],
  west: (x, z) => [40 - z, x],
};
type Put = { kind: 'dock' | 'house' | 'tree'; x: number; y: number; z: number };

/** A shore that is built on one piece at a time, the yards looked at after each, as the rules look. */
function shore(turn: Turn) {
  const blocks = new Map<CellKey, Block>();
  const inv = new Map<string, [number, number]>();
  for (let ux = -5; ux <= 45; ux++) for (let uz = -5; uz <= 45; uz++) inv.set(turn(ux, uz).join(','), [ux, uz]);
  const unturned = (x: number, z: number): [number, number] => inv.get(`${x},${z}`) ?? [x, z];
  const water = (x: number, z: number) => unturned(x, z)[1] >= 10;
  let kept: KeptYard[] = [];
  let seq = 1;
  const seen: SeenYard[][] = [];
  const look = (): SeenYard[] => {
    const r = seeYards(kept, { blocks }, { water, level: (x, z) => (water(x, z) ? 0 : 1) });
    // (Saved and read back each time: the save is all that carries it.)
    kept = readKeptYards(JSON.parse(JSON.stringify(r.kept)));
    seen.push(r.yards);
    return r.yards;
  };
  const put = (p: Put): SeenYard[] => {
    const [x, z] = turn(p.x, p.z);
    blocks.set(key(x, p.y, z), { kind: p.kind, color: 0, rot: 0, seq: seq++ } as Block);
    return look();
  };
  const take = (p: Omit<Put, 'kind'>): SeenYard[] => {
    const [x, z] = turn(p.x, p.z);
    blocks.delete(key(x, p.y, z));
    return look();
  };
  return { put, take, look, seen, turn, unturned };
}

/** The pieces of each part, one block at a time, in the yard's usual place (slip at x 5–6, its land end at z 10). */
const PART: Record<string, Put[]> = {
  slip: [
    { kind: 'dock', x: 5, y: 0, z: 10 },
    { kind: 'dock', x: 6, y: 0, z: 10 },
    { kind: 'dock', x: 5, y: 0, z: 11 },
    { kind: 'dock', x: 6, y: 0, z: 11 },
  ],
  shed: [5, 6].flatMap((x) => [8, 9].map((z) => ({ kind: 'house' as const, x, y: 1, z }))),
  // (One column of each row first: the dock past the slip's end that used to unmake it.)
  long: [12, 13, 14, 15].flatMap((z) => [5, 6].map((x) => ({ kind: 'dock' as const, x, y: 0, z }))),
  quay: [7, 8, 9, 10].flatMap((x) => [10, 11].map((z) => ({ kind: 'dock' as const, x, y: 0, z }))),
  loft: [7, 8].flatMap((x) => [8, 9].flatMap((z) => [1, 2].map((y) => ({ kind: 'house' as const, x, y, z })))),
};

/** Plays the parts in this order, one block at a time: one yard from its slip on, its key kept, its tier never falling. */
function play(turn: Turn, order: readonly string[], extra: (s: ReturnType<typeof shore>, part: string) => void = () => {}) {
  const s = shore(turn);
  const keys = new Set<string>();
  let tier = 0;
  const tiers: number[] = [];
  for (const part of order) {
    for (const p of PART[part]!) {
      const ys = s.put(p);
      if (part === 'slip' && ys.length === 0) continue;
      expect(ys).toHaveLength(1);
      keys.add(ys[0]!.key);
      expect(ys[0]!.tier).toBeGreaterThanOrEqual(tier);
      tier = ys[0]!.tier;
    }
    extra(s, part);
    const ys = s.look();
    expect(ys).toHaveLength(1);
    tier = ys[0]!.tier;
    tiers.push(tier);
  }
  expect(keys.size).toBe(1);
  return { s, tiers, last: s.look()[0]! };
}

describe('(Sea 28) one shipyard, kept', () => {
  for (const [name, turn] of Object.entries(turns))
    it(`grows tier by tier in place, one block at a time, facing ${name}`, () => {
      const { tiers, last } = play(turn, ['slip', 'shed', 'long', 'quay', 'loft']);
      expect(tiers).toEqual([1, 2, 3, 4, 5]);
      expect(last.grow).toBeNull();
      expect(new Set(last.pieces.map((p) => p.kind))).toEqual(new Set(['slip', 'shed', 'quay', 'loft']));
    });

  it('the quay built before the slip is run out (a shore dock first): the same yard, its tiers come as their turn comes', () => {
    const { tiers } = play(turns.north!, ['slip', 'shed', 'quay', 'long', 'loft']);
    // (Home 30: eight Docks onto it are eight Docks onto it: no tier waits for its own shape.)
    expect(tiers).toEqual([1, 2, 3, 4, 5]);
  });

  it('every other order: the same one yard, at the top tier at the end', () => {
    const rest = ['shed', 'long', 'quay', 'loft'];
    const perms = (a: string[]): string[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
    for (const order of perms(rest)) {
      const { tiers } = play(turns.east!, ['slip', ...order]);
      expect(tiers.at(-1)).toBe(TOP_TIER);
    }
  });

  it('Docks touching it and a house beside it never unmake it or make a second yard', () => {
    const { tiers, last } = play(turns.north!, ['slip', 'shed', 'long', 'quay', 'loft'], (s, part) => {
      if (part === 'slip') {
        // (Her pier along its far side, a Dock against its end, a dock along the shore on the other side.)
        for (const z of [10, 11, 12]) s.put({ kind: 'dock', x: 4, y: 0, z });
        s.put({ kind: 'dock', x: 3, y: 0, z: 10 });
      }
      if (part === 'shed') {
        // (A house beside the shed and a lone house by the slip's head.)
        s.put({ kind: 'house', x: 4, y: 1, z: 8 });
        s.put({ kind: 'house', x: 4, y: 1, z: 9 });
        s.put({ kind: 'house', x: 9, y: 1, z: 6 });
      }
      if (part === 'long') s.put({ kind: 'dock', x: 5, y: 0, z: 16 });
    });
    expect(tiers).toEqual([1, 2, 3, 4, 5]);
    expect(last.tier).toBe(TOP_TIER);
  });

  it('its next part goes beside it where its usual place is taken, and is the yard’s when built there', () => {
    const s = shore(turns.north!);
    for (const p of PART.slip!) s.put(p);
    // (A tree where the small house goes.)
    let ys = s.put({ kind: 'tree', x: 5, y: 1, z: 9 });
    expect(ys[0]!.grow?.part).toBe('shed');
    expect(ys[0]!.grow?.moved).toBe(true);
    const cols = ys[0]!.grow!.cols.map((c) => s.unturned(c.x, c.z));
    expect(cols).toHaveLength(4);
    for (const [x, z] of cols) ys = s.put({ kind: 'house', x, y: 1, z });
    expect(ys).toHaveLength(1);
    expect(ys[0]!.tier).toBe(2);
    expect(ys[0]!.grow?.part).toBe('long');
  });

  it('says so when nowhere beside it fits (cramped)', () => {
    const s = shore(turns.north!);
    for (const p of PART.slip!) s.put(p);
    for (let x = 0; x <= 12; x++) for (let z = 3; z <= 9; z++) s.put({ kind: 'tree', x, y: 1, z });
    const ys = s.look();
    expect(ys).toHaveLength(1);
    expect(ys[0]!.grow).toMatchObject({ part: 'shed', cramped: true, cols: [] });
  });

  it('a Dock of its slip taken up: still the yard, tier 0, the square to put back; all four: gone', () => {
    const { s } = play(turns.north!, ['slip', 'shed']);
    let ys = s.take({ x: 5, y: 0, z: 11 });
    expect(ys).toHaveLength(1);
    expect(ys[0]!.tier).toBe(0);
    expect(ys[0]!.grow?.part).toBe('slip');
    expect(ys[0]!.grow?.cols.map((c) => s.unturned(c.x, c.z))).toEqual([[5, 11]]);
    ys = s.put({ kind: 'dock', x: 5, y: 0, z: 11 });
    expect(ys[0]!.tier).toBe(2);
    for (const [x, z] of [[5, 10], [6, 10], [5, 11], [6, 11]] as const) ys = s.take({ x, y: 0, z });
    expect(ys).toHaveLength(0);
  });

  it('a second slip built on purpose is a second yard; the first keeps its key', () => {
    const { s, last } = play(turns.north!, ['slip', 'shed']);
    let ys: SeenYard[] = [];
    for (const [x, z] of [[20, 10], [21, 10], [20, 11], [21, 11]] as const) ys = s.put({ kind: 'dock', x, y: 0, z });
    expect(ys).toHaveLength(2);
    expect(ys[0]!.key).toBe(last.key);
    expect(ys.map((y) => y.tier)).toEqual([2, 1]);
  });

  it('a broken save is read as no yards, never thrown on', () => {
    expect(readKeptYards(null)).toEqual([]);
    expect(readKeptYards([{ key: 1 }, 'x', { key: 'yard@1', x: 1, z: 2, dx: 2, dz: 0 }])).toEqual([]);
    expect(readKeptYards([{ key: 'yard@1', x: 1, z: 2, dx: 0, dz: 1, side: -1, parts: { shed: [{ x: 1 }], quay: 'no' } }])).toEqual([{ key: 'yard@1', x: 1, z: 2, dx: 0, dz: 1, side: -1, parts: {} }]);
  });
});

describe('(Home 30) any shape she likes', () => {
  const dock = (x: number, z: number): Put => ({ kind: 'dock', x, y: 0, z }), house = (x: number, z: number, y = 1): Put => ({ kind: 'house', x, y, z });
  for (const [name, turn] of Object.entries(turns))
    it(`Docks joined to it anywhere run it up a level, and it says how many more, facing ${name}`, () => {
      const s = shore(turn);
      for (const p of [...PART.slip!, ...PART.shed!]) s.put(p);
      // A broad head and a wing: no run of two by four among them.
      const odd = [dock(5, 12), dock(6, 12), dock(7, 12), dock(8, 12), dock(9, 12), dock(8, 13), dock(8, 14), dock(9, 13)];
      odd.forEach((p, i) => {
        const y = s.put(p)[0]!;
        if (i < 7) expect([y.tier, y.grow!.part, y.grow!.more, y.grow!.onto!.length]).toEqual([2, 'long', 7 - i, i + 1]);
        else expect([y.tier, y.grow!.part, y.grow!.more]).toEqual([3, 'quay', 8]);
      });
      // Taken up again, it is what it was.
      expect(s.take({ x: 9, y: 0, z: 13 })[0]!.tier).toBe(2);
    });
  it('Houses in a row, or one on another, are its small house and its tall one', () => {
    const s = shore(turns.north!);
    for (const p of PART.slip!) s.put(p);
    for (const p of [house(5, 9), house(5, 8), house(5, 7)]) s.put(p);
    expect(s.look()[0]!.grow).toMatchObject({ part: 'shed', more: 1 });
    expect(s.put(house(5, 8, 2))[0]!.tier).toBe(2);
    for (const p of [...PART.long!, ...PART.quay!]) s.put(p);
    expect(s.look()[0]).toMatchObject({ tier: 4, grow: { part: 'loft', more: 8 } });
  });
  it('a slip part run out and a wide side: every Dock of them counts', () => {
    const s = shore(turns.north!);
    for (const p of [...PART.slip!, ...PART.shed!]) s.put(p);
    for (const z of [12, 13]) for (const x of [5, 6]) s.put(dock(x, z));
    for (const z of [10, 11, 12, 13]) for (const x of [7, 8]) s.put(dock(x, z));
    expect(s.look()[0]).toMatchObject({ tier: 3, grow: { part: 'quay', more: 4 } });
  });
  it('a Dock set apart, or far along the shore, is none of it', () => {
    const s = shore(turns.north!);
    for (const p of [...PART.slip!, ...PART.shed!]) s.put(p);
    for (let x = 20; x < 30; x++) s.put(dock(x, 10));
    expect(s.look()[0]!.grow).toMatchObject({ part: 'long', more: 8, onto: [] });
  });
});
