// (Sea 16b) The squares marked for her pier are the nearest run by water from the wreck: never one a short line
// away across a spit she would be brought all the way round.
import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import { pierRuns, wayOver, WRECK_CLEAR, type PierGround } from './pier-run';

/**
 * A sea map: '#' land, '.' water. The wreck lies on the sand at `W` (a land square). The open sea is all round
 * past the map's edge rows; a spit of land splits an inlet (where she lies) from the sea to its west.
 */
function ground(rows: string[], blocks: CellKey[] = []): { g: PierGround; wreck: { x: number; z: number } } {
  let wreck = { x: 0, z: 0 };
  rows.forEach((r, z) => [...r].forEach((c, x) => c === 'W' && (wreck = { x: x + 0.5, z: z + 0.5 })));
  const at = (x: number, z: number): string => rows[z]?.[x] ?? '.';
  const has = new Set(blocks);
  return {
    wreck,
    g: {
      water: (x, z) => at(x, z) === '.',
      land: (x, z) => at(x, z) === '#' || at(x, z) === 'W',
      block: (c) => has.has(c),
    },
  };
}

// The inlet (x 9..15) opens north to the sea; the spit (x 6..8) runs south from z 4; the sea west of it.
const MAP = [
  '........................',
  '........................',
  '........................',
  '........................',
  '......###...............',
  '......###...............',
  '......###...............',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###.......########',
  '......###W......########',
  '......##################',
  '......##################',
  '......##################',
];

describe('the pier squares near her (Sea 16b)', () => {
  test('the way over water goes round the spit, not across it', () => {
    const { g, wreck } = ground(MAP);
    const way = wayOver(g, wreck, 20);
    // Just across the spit, three columns west of her: by water all the way up the inlet and back down.
    expect(way(5, 13)).toBeGreaterThan(18);
    // Up the inlet beside her: a few steps.
    expect(way(10, 10)).toBeLessThan(5);
    // Land is never on the way.
    expect(way(7, 10)).toBeNull();
  });

  test('the nearest run is in her own inlet, never across the spit', () => {
    const { g, wreck } = ground(MAP);
    const runs = pierRuns(g, wreck);
    expect(runs.length).toBeGreaterThan(0);
    const head = runs[0]![2]!;
    expect(head.x).toBeGreaterThanOrEqual(9);
    // Not the spit's west side, a straight line's three columns from her.
    expect(runs[0]!.every((q) => q.x >= 9)).toBe(true);
    // Its squares keep off her hull on the sand.
    for (const q of runs[0]!) expect(Math.hypot(q.x + 0.5 - wreck.x, q.z + 0.5 - wreck.z)).toBeGreaterThanOrEqual(WRECK_CLEAR);
  });

  test('a run no water way reaches from her is never offered', () => {
    // A closed lake behind her, the sea in front.
    const rows = ['..........', '..........', '..........', '..........', '####W#####', '##########', '##.....###', '##.....###', '##.....###', '##########', '##########'];
    const { g, wreck } = ground(rows);
    const runs = pierRuns(g, wreck);
    const inLake = (q: { x: number; z: number }): boolean => q.x >= 2 && q.x <= 6 && q.z >= 6 && q.z <= 8;
    expect(runs.length).toBeGreaterThan(0);
    expect(runs.filter((r) => r.some(inLake))).toEqual([]);
    expect(wayOver(g, wreck, 12)(4, 7)).toBeNull();
  });

  test('pieces across the inlet close the way through it', () => {
    const across = Array.from({ length: 7 }, (_, i) => key(9 + i, 0, 6));
    expect(wayOver(ground(MAP).g, ground(MAP).wreck, 20)(12, 2)).toBeGreaterThan(0);
    const walled = ground(MAP, across);
    expect(wayOver(walled.g, walled.wreck, 20)(12, 2)).toBeNull();
  });
});
