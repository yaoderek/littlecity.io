// The ladder of sea foes (Sea 36): what a save holds of them is read whatever its shape.
import { describe, expect, test } from 'vitest';
import crab from './crab/crab.rules';
import ghost from './ghost-ship/ghost-ship.rules';
import jellies from './jellies/jellies.rules';
import manta from './manta/manta.rules';
import turtle from './old-turtle/old-turtle.rules';
import sharks from './sharks/sharks.rules';

/* eslint-disable @typescript-eslint/no-explicit-any */
describe('the ladder of the sea', () => {
  test('saves of any shape are read', () => {
    for (const r of [jellies, sharks, crab, manta, ghost, turtle] as any[]) for (const bag of [null, 3, [], { met: -1, beaten: 'x' }]) expect(Object.values(r.read(bag))).toEqual([0, 0]);
  });
});
