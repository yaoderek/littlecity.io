// Helpers for the rules' tests: a town on flat land, an empire that sees it, and play in quarter seconds.
// Not a test file: shared by the tests beside it and by the simulator.

import { resolveScenario, scenario } from '@/scenario';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../lights-api';

/** A town on flat land, resolved with its dressing. */
export function town(build: (b: TownBuilder) => void, seed = 1) {
  return resolveScenario(scenario({ name: 'lights.rules', seed, terrain: 'flat', build }));
}
/** The empire sees an empty clearing first (so what is built next is the player's), then `build`. */
export function played(build: (b: TownBuilder) => void, e: Empire = createEmpire(1, null, 0), seed = 1) {
  const empty = town(() => {}, seed);
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town(build, seed);
  e.see(t.world, t.shape, t.dressing, null);
  return { e, t };
}
/** Plays `seconds` of the game in steps of a quarter second. */
export function play(e: Empire, seconds: number, from = { play: 0, now: 0 }): { play: number; now: number } {
  let { play: p, now } = from;
  e.tick(now, p);
  for (let i = 0; i < seconds * 4; i++) {
    p += 0.25;
    now += 250;
    e.tick(now, p);
  }
  return { play: p, now };
}

