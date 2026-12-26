// The Colossus's fight (Fighting 25): what a save holds of it is read, an old conquest and a broken bag alike.
import { describe, expect, test } from 'vitest';
import { WONDER_MENDS } from '../fights';
import { fightSea, type FightSea, type FightSeaOptions } from '../fight.sea';
import colossus, { type Colossus } from './colossus.rules';
import { PLACE } from './place';

const M = PLACE.middle;
type Sea = FightSea<Colossus>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Colossus>(colossus, { slot: 'colossus', at: { x: M.x + 2, z: M.z - 28, heading: 180 }, ...o });

describe('the Colossus', () => {
  test('she sails off: a chain half through is whole again after a minute, not before; a broken one stays broken', () => {
    const s = sea();
    s.api.lay({ west: 1, east: 0.5 });
    s.run(5);
    s.boat.z = M.z - 90;
    s.run(WONDER_MENDS - 5);
    expect(s.api.now.phase).toBe('asleep');
    expect(s.api.now.chains).toEqual({ west: 1, east: 0.5, wrist: 0 });
    s.run(12);
    expect(s.api.now.chains).toEqual({ west: 1, east: 0, wrist: 0 });
  });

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
