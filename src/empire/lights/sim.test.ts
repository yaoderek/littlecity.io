// The model players (./sim.ts): whatever they do, they are never stuck with nothing to spend or fell. Played to chapter 5,
// which goes through all the chapters before it; the full run (LC_FULL=1) also stops at each, on 20 seeds.
import { expect, test } from 'vitest';
import { sized } from '../../../tests/helpers/tier';
import { simulateAll } from './sim';

test.each(sized([5] as const, [2, 3, 4, 5] as const))('never stuck to chapter %i: with no Blocks and no gold a tree can always be felled', (upTo) => {
  for (const r of simulateAll(sized(5, 20), upTo)) {
    expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
    if (upTo === 5) expect(r.longestIdle, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(30);
  }
}, 900_000);
