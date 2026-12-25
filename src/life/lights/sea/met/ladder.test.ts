// The ladder of sea foes (Sea 36): each beaten by a skiff with one gun, by its own habit, where it is first met.
import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { flightOf } from '../acts/gun.rules';
import crab, {  } from './crab/crab.rules';
import ghost, {  } from './ghost-ship/ghost-ship.rules';
import jellies, {  } from './jellies/jellies.rules';
import { HOME, seaWith, type TestSea } from './kit/testing';
import manta, {  } from './manta/manta.rules';
import turtle, {  } from './old-turtle/old-turtle.rules';
import sharks, {  } from './sharks/sharks.rules';

const AT = { x: HOME.x + 105, z: HOME.z + 30 };
/* eslint-disable @typescript-eslint/no-explicit-any */
function met(rules: any, seed: number, o: Parameters<typeof seaWith>[1] = {}) {
  const s = seaWith([rules], { seed, kind: 'skiff', at: AT, ...o }), k = contentOf(s.e, rules) as any;
  s.helm.throttle = 1;
  s.run(3);
  s.d.prepare(rules.name);
  s.run(0.2);
  expect(k.now, `${rules.name} is met`).not.toBeNull();
  return { s, k };
}
/** Her hand laid on where a thing will be as the ball comes down. */
const at = (s: TestSea, f: { x: number; z: number; yaw?: number; v?: number }): void => {
  const T = flightOf(Math.hypot(f.x - s.boat.x, f.z - s.boat.z)), v = f.v ?? 0, a = f.yaw ?? 0;
  s.shoot({ x: f.x + Math.sin(a) * v * T, z: f.z + Math.cos(a) * v * T });
};

describe('the ladder of the sea', () => {
  test('saves of any shape are read', () => {
    for (const r of [jellies, sharks, crab, manta, ghost, turtle] as any[]) for (const bag of [null, 3, [], { met: -1, beaten: 'x' }]) expect(Object.values(r.read(bag))).toEqual([0, 0]);
  });
});
