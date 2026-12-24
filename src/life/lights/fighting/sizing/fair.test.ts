// The fights are fair and no walk-over (Fighting 29): played by ./captain.sea.ts's captains on three seeds each. A good
// captain with the fleet a tier asks for wins; one who sails straight in and lies there does not, nor does any with the
// fleet of the tier before. The first raider and the first tower stay a first boat's fight. (The whole table: ./table.ts.)
import { beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { sizeUp } from './captain.sea';
import { FIGHTS, HERS, type FightId, type HersId } from './fights';

beforeAll(async () => {
  await loadContentRules();
});
const SEEDS = 3;
const wins = (f: FightId, h: HersId, who: 'careless' | 'good'): number => sizeUp(FIGHTS[f], HERS[h], who, SEEDS).wins;

describe('the fights, sized', () => {
  test.each(['longship', 'near', 'sloop'] as const)('her first boat, well sailed, beats %s', (f) => {
    expect(wins(f, 'boat', 'good')).toBe(SEEDS);
  });
  test.each([
    ['pair', 'boat', 'frigate'],
    ['court', 'frigate', 'three'],
    ['far', 'cogs', 'three'],
    ['iron', 'three', 'five'],
  ] as const)('%s: too much for %s, won with %s', (f, weak, fit) => {
    expect(wins(f, weak, 'good')).toBe(0);
    expect(wins(f, fit, 'good')).toBeGreaterThanOrEqual(2);
  }, 60_000);
  test.each([['pair', 'frigate'], ['court', 'three'], ['iron', 'five']] as const)('%s: the fit fleet carelessly sailed (%s) is beaten more often than not', (f, fit) => {
    expect(wins(f, fit, 'careless')).toBeLessThanOrEqual(1);
  }, 60_000);
});
