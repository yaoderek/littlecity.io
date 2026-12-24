// The table of the fights (Fighting 29), written only when asked: FIGHTS=<file> [SEEDS=n] [ONLY=pair,court] [WHO=good].
import { appendFileSync } from 'node:fs';
import { beforeAll, describe, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { sizeUp, type Captain } from './captain.sea';
import { AGAINST, FIGHTS, HERS, type FightId } from './fights';

const OUT = process.env.FIGHTS, SEEDS = Number(process.env.SEEDS ?? 6);

/** The fights of one file of the table (each file is a worker of its own). */
export const table = (mine: readonly FightId[]): void => {
  const only = mine.filter((f) => !process.env.ONLY || process.env.ONLY.split(',').includes(f));
  describe.runIf(!!OUT && only.length > 0)('the fights, played', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.each(only.flatMap((f) => [...new Set(AGAINST[f])].map((h) => [f, h] as const)))('%s, %s', (f, h) => {
    for (const who of (process.env.WHO?.split(',') ?? ['careless', 'spinner', 'plain', 'good']) as Captain[]) {
      const r = sizeUp(FIGHTS[f], HERS[h], who, SEEDS);
      appendFileSync(OUT!, `| ${FIGHTS[f].name} | ${HERS[h].name} | ${who} | ${r.wins} of ${r.of} | ${r.lost} of ${r.ships} | ${r.seconds} s | ${r.taken} |\n`);
    }
  }, 240_000);
});
  test.skipIf(!!OUT && only.length > 0)('(written only when asked)', () => {});
};
