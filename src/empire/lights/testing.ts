// Helpers for the rules' tests: a town on flat land, an empire that sees it, and play in quarter seconds.
// Not a test file: shared by the tests beside it and by the simulator.

import { resolveScenario, scenario } from '@/scenario';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire, type Town } from '../lights-api';
import { skyAt } from './sky';

/** A town on flat land, resolved with its dressing. */
export function town(build: (b: TownBuilder) => void, seed = 1, terrain: 'flat' | ((t: TerrainBuilder) => void) = 'flat') {
  return resolveScenario(scenario({ name: 'lights.rules', seed, terrain, build }));
}
/** The empire sees an empty clearing first (so what is built next is the player's), then `build`. */
export function played(build: (b: TownBuilder) => void, e: Empire = createEmpire(1, null, 0), seed = 1) {
  const empty = town(() => {}, seed);
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town(build, seed);
  e.see(t.world, t.shape, t.dressing, null);
  return { e, t };
}
/** A new empire that already knows gold and has sold (Home 02, 06a5: before the first sale a Discovery or the barrel pays no gold), for the tests of gold's own rules. */
export function knowingGold(seed = 1): Empire {
  const base = createEmpire(seed, null, 0).snapshot() as Record<string, unknown>;
  return createEmpire(seed, { ...base, content: { '@home': { once: ['gold'], sold: true } } }, 0);
}
/** Plays `seconds` of the game in steps of a quarter second, the sky reported as the shell would (`from.play` is seconds into a new game). */
export function play(e: Empire, seconds: number, from = { play: 0, now: 0 }): { play: number; now: number } {
  let { play: p, now } = from;
  const look = () => {
    const k = skyAt(p);
    e.sky(k.part, k.progress);
  };
  look();
  e.tick(now, p);
  for (let i = 0; i < seconds * 4; i++) {
    p += 0.25;
    now += 250;
    look();
    e.tick(now, p);
  }
  return { play: p, now };
}


export const TOWNS: Town[] = [
  { id: 'hale', name: 'Hale', x: 120, z: 90, landmass: 2, seed: 77, makes: 'wool', wants: 'apples' },
  { id: 'far', name: 'Far', x: 200, z: 200, landmass: 5, seed: 99, makes: 'honey', wants: 'fish' },
];
/** Homes and an orchard (apples, which Hale wants). */
export const orchardTown = (b: TownBuilder) => {
  b.house(20, 20, { w: 4, d: 2 });
  for (let x = 10; x <= 14; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
};

/**
 * (Slice 04) A Stall with nothing reaching it sells nothing: an orchard of six trees above it feeds it apples.
 * Built beside a 4 × 2 house at (10, 10), with the Stall at (20, 14) (and, with `two`, a second at (26, 14)).
 */
export const fedStalls = (two = false) => (b: TownBuilder) => {
  b.house(10, 10, { w: 4, d: 2 });
  for (let x = 20; x <= 24; x += 2) for (let z = 6; z <= 8; z += 2) b.put('tree', x, z);
  b.put('stall', 20, 14);
  if (two) b.put('stall', 26, 14);
};

/** An empire reopened in chapter 4 with `gold`, seeing `build`, settled; its towns set. */
export function inChapter4(gold = 0, build: (b: TownBuilder) => void = orchardTown): { e: Empire; at: { play: number; now: number } } {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, gold, baseSeq: 1, boatRepaired: true }, 0);
  e.setTowns(TOWNS);
  e.setLighthouses([]); // no chain placed: any beacon finds are the chain (lighthouses/rules.ts)
  const t = town(build);
  e.see(t.world, t.shape, t.dressing, null);
  const at = play(e, 1);
  return { e, at };
}

