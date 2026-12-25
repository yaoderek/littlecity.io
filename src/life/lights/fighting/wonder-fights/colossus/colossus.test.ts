// The Colossus's fight (Fighting 25): what a save holds of it is read, an old conquest and a broken bag alike.
import { describe, expect, test } from 'vitest';
import { fightSea, type FightSea, type FightSeaOptions } from '../fight.sea';
import colossus, { type Colossus } from './colossus.rules';
import { PLACE } from './place';

const M = PLACE.middle;
type Sea = FightSea<Colossus>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Colossus>(colossus, { slot: 'colossus', at: { x: M.x + 2, z: M.z - 28, heading: 180 }, ...o });

describe('the Colossus', () => {
  test('an old save that had conquered it has it free; a broken bag never throws', () => {
    const old = sea({ content: { conquest: { won: ['colossus'] } } });
    old.run(1);
    expect(old.api.won).toBe(true);
    for (const bag of [null, 7, [], { won: 'yes', chains: { west: 'x', east: -4, wrist: NaN }, known: 3 }]) {
      const s = sea({ content: { 'colossus-fight': bag } });
      s.run(1);
      expect(s.api.won).toBe(false);
      expect(s.api.now.chains).toEqual({ west: 0, east: 0, wrist: 0 });
    }
  });
});
