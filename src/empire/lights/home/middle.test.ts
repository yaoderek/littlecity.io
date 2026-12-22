// The middle game's curves (Home 18, ./middle.ts): from the first shipyard to a fleet of six something worth buying is
// always near, neither gold nor Blocks piles up, and no one building is the only right answer. LC_CURVES=<file> writes the
// tables (before and after) for the order's Result.
import { writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { playMiddle, table } from './middle';

const now = playMiddle({});
const was = playMiddle({ before: true, works: 2, cap: 5 });
const spam = playMiddle({ before: true, works: 4 });
if (process.env.LC_CURVES)
  writeFileSync(
    process.env.LC_CURVES,
    [['Before, a careful player (two works, five Stalls and Shops)', was], ['Before, only Stalls and Shops', spam], ['After', now]]
      .map(([n, p]) => {
        const x = p as typeof now;
        return `### ${n as string}\nFirst shipyard ${x.yard?.toFixed(1)} min, fleet of six ${x.fleet?.toFixed(1) ?? '–'} min. Stalls ${x.built.stall}, Shops ${x.built.shop}; works' levels ${x.levels.join(' ')}\n\n${table(x)}`;
      })
      .join('\n\n'),
  );

/** The ten-minute rows from the first shipyard's to the fleet's. */
const middle = now.rows.filter((r) => r.from + 10 > now.yard! && r.from <= now.fleet!);

describe('the middle game', () => {
  test('a fleet of six in half an hour to an hour of play, sooner than before', () => {
    expect(now.fleet!).toBeGreaterThan(30);
    expect(now.fleet!).toBeLessThan(60);
    expect(now.fleet!).toBeLessThan(was.fleet!);
  });
  test('something bought at least every four minutes, and little waiting', () => {
    for (const r of middle) {
      expect(r.longest, `from ${r.from}`).toBeLessThanOrEqual(240);
      expect(r.waited, `from ${r.from}`).toBeLessThan(230);
    }
  });
  test('both numbers matter: neither piles up past what she is saving for', () => {
    for (const r of middle) {
      expect(r.heldGold, `gold from ${r.from}`).toBeLessThan(7);
      expect(r.heldBlocks, `Blocks from ${r.from}`).toBeLessThan(7);
    }
  });
  test('no one building is the only right answer: she stops at some Stalls and Shops, and builds and raises works', () => {
    expect(spam.built.stall! + spam.built.shop!).toBeGreaterThan(50);
    expect(now.built.stall!).toBeLessThan(12);
    expect(now.built.shop!).toBeLessThan(12);
    expect(Object.keys(now.built).length).toBeGreaterThan(14);
    expect(now.levels.filter((l) => l > 1).length).toBeGreaterThanOrEqual(2);
  });
});
