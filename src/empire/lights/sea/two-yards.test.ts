// (Home 30, Sea 43) A shipyard and a Boatyard that touch: neither takes the other's slip, neither loses a level.
import { expect, test } from 'vitest';
import { DIR4, key, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells } from '@/core/whole';
import type { Block } from '@/core/world';
import { seeBoatyards, slipCells } from './boatyard';
import { readKeptYards, seeYards } from './yard';

test("Docks between a shipyard and a Boatyard count for both; a slip is its own yard's only", () => {
  const blocks = new Map<CellKey, Block>();
  let seq = 1;
  const put = (kind: string, c: CellKey, color = 0, rot = 0): void => void blocks.set(c, { kind, color, rot, seq: seq++ } as unknown as Block);
  // The shore: water where z < 20. Both yards run out along -z (`rot`).
  const water = (_x: number, z: number): boolean => z < 20, level = (_x: number, z: number): number => (z < 20 ? 0 : 1);
  for (const x of [30, 31]) for (const z of [19, 18]) put('dock', key(x, 0, z));
  const house = key(36, 1, 21), rot = DIR4.findIndex(([x, z]) => x === 0 && z === -1) as Dir4;
  wholeCells('boatyard', house, rot)!.forEach((c, i) => put('boatyard', c, i, rot));
  const slip = slipCells(house, rot);
  for (const c of slip) put('dock', c);
  // A shed, so the shipyard's next part is of Docks; then a deck from one to the other.
  for (const x of [30, 31]) for (const z of [20, 21]) put('house', key(x, 1, z));
  const kept = readKeptYards([{ key: 'k', x: 30, z: 19, dx: 0, dz: -1, side: 1, parts: {} }]);
  const read = () => {
    const boat = seeBoatyards([...blocks].filter(([, b]) => (b.kind as string) === 'boatyard').map(([c]) => c), blocks, () => true, new Set([30, 31].flatMap((x) => [key(x, 0, 19), key(x, 0, 18)])))[0]!;
    const shared = new Set(boat.onto), taken = new Set(boat.docks), slips = new Set(boat.docks.filter((c) => !shared.has(c)));
    return { boat, ship: seeYards(kept, { blocks }, { water, level, taken, slips, shared }).yards[0]! };
  };
  const before = read();
  expect(before.ship.tier).toBe(2);
  expect([before.boat.level, slips(before.boat)]).toEqual([1, slip.length]);
  for (let x = 32; x < 40; x++) {
    const c = key(x, 0, 17);
    if (!blocks.has(c)) put('dock', c);
  }
  for (const z of [17, 16]) for (const x of [30, 31]) if (!blocks.has(key(x, 0, z))) put('dock', key(x, 0, z));
  const after = read();
  expect(slips(after.boat)).toBe(slip.length);
  expect(after.boat.level).toBeGreaterThan(1);
  expect(after.ship.tier).toBeGreaterThan(2);
  const ship = after.ship.pieces.flatMap((p) => (p.y === 0 ? p.cols.map((q) => key(q.x, 0, q.z)) : []));
  expect(ship.some((c) => slip.includes(c))).toBe(false);
});

const slips = (b: { docks: readonly CellKey[]; onto: readonly CellKey[] }): number => b.docks.length - b.onto.length;
