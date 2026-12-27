// The Floating Isles' fight (Fighting 25): what a save holds of it is read, an old conquest and a broken bag alike.
import { describe, expect, test } from 'vitest';
import { WONDER_MENDS } from '../fights';
import { fightSea, type FightSea, type FightSeaOptions } from '../fight.sea';
import isles, { type Isles } from './floating-isles.rules';
import { MIDDLE, RING } from './place';

type Sea = FightSea<Isles>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Isles>(isles, { slot: 'floating-isles', at: { x: MIDDLE.x - 12, z: MIDDLE.z - 38, heading: 180 }, ...o });

describe('the Floating Isles', () => {
  test('she sails off: a chain half through is whole again after a minute; an isle down stays down', () => {
    const s = sea(), [a, b] = RING.map((h) => h.i) as [number, number];
    s.api.lay({ [a]: 1, [b]: 0.5 });
    s.run(5);
    s.boat.z = MIDDLE.z - 100;
    s.run(WONDER_MENDS + 8);
    expect([s.api.now.chains[a], s.api.now.chains[b], s.api.now.down]).toEqual([1, 0, [a]]);
  });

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
