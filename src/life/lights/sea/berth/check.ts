// The home berth's tests (Sea order 03d), cut into files of ten seeds (each world takes about two seconds).
//
//   holds      landings 1 and 2: the berth and its heading exactly as printed before 03d (./before.json, the
//              trunk at 0b2f885e, `printed(homeBerth(seed, landing).berth)`; landing 3's "before" is kept for
//              the Result's record)
import { describe, expect, test } from 'vitest';
import before from './before.json';
import { homeBerth, printed } from './world';

const BEFORE = before as Record<string, Record<string, string>>;

const seeds = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function holds(from: number, to: number): void {
  describe('landings 1 and 2: her berth never moves (order 03d)', () => {
    test.each(seeds(from, to))('seed %i: the berth and heading on landings 1 and 2 are as before', (seed) => {
      for (const landing of [1, 2] as const) expect(`${landing}: ${printed(homeBerth(seed, landing).berth)}`).toBe(`${landing}: ${BEFORE[landing]![seed]}`);
    }, 60_000);
  });
}
