// The Floating Isles' fight (Fighting 25), by the game's own sailing and a plain good player who answers half a second late.
import { describe, expect, test } from 'vitest';
import { fightSea, type FightSea, type FightSeaOptions } from '../fight.sea';
import isles, { type Isles } from './floating-isles.rules';
import { MIDDLE } from './place';

type Sea = FightSea<Isles>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Isles>(isles, { slot: 'floating-isles', at: { x: MIDDLE.x - 12, z: MIDDLE.z - 38, heading: 180 }, ...o });

describe('the Floating Isles', () => {
  test('an old save that had conquered them has them free; a broken bag never throws', () => {
    const old = sea({ content: { conquest: { won: ['floating-isles'] } } });
    old.run(1);
    expect(old.api.won).toBe(true);
    for (const bag of [null, 7, [], { won: 'yes', chains: ['x', -4, NaN], known: 3 }, { chains: { 0: 1 } }]) {
      const s = sea({ content: { 'floating-isles-fight': bag } });
      s.run(1);
      expect(s.api.won).toBe(false);
      expect(s.api.now.chains).toEqual([0, 0, 0, 0, 0]);
    }
  });
});
