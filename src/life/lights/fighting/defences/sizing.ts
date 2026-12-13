// Helpers for the defences' sizing tests (not a test file): the same towns, raid sizes and places as 04a's
// sizing (src/empire/lights/fighting/defence.test.ts), 300 seeds a raid size. Owner: Fighting.

import { rand } from '@/core/rand';
import { defend, type Defences } from '@/empire/lights/fighting/defence';
import { outcomeOf, planRaid, type RaidBuilding, type RaidPlanInput } from '@/empire/lights/fighting/raid-plan';
import { raidSize } from '@/empire/lights/fighting/raids';

export const BEACH = { x: 100, z: 100 };

/** A town on the land side (+x) of a beach at (100, 100), the sea to −x: `n` buildings 2 to 20 columns off. */
function townFor(seed: number, n: number): { buildings: RaidBuilding[]; treasury: { x: number; z: number } | null } {
  const buildings: RaidBuilding[] = [];
  for (let i = 0; i < n; i++) {
    const a = (rand(seed, 'a', i) - 0.5) * Math.PI * 0.9, d = 2 + rand(seed, 'd', i) * 18;
    buildings.push({ id: `b${i}`, kind: i % 3 === 0 ? 'mill' : 'house', x: BEACH.x + Math.cos(a) * d, z: BEACH.z + Math.sin(a) * d, squares: 2 + Math.floor(rand(seed, 's', i) * 12) });
  }
  const g = rand(seed, 'g');
  return { buildings, treasury: g < 0.2 ? null : { x: BEACH.x + 3 + g * 10, z: BEACH.z + (g - 0.5) * 8 } };
}

/** The raid sizes the rules make: the first, then 2 to 12 raiders. */
export const SIZES: { raiders: number; ships: number; first: boolean }[] = [
  { ...raidSize(40, true), first: true },
  ...Array.from({ length: 11 }, (_, i) => ({ ...raidSize((i + 2) * 8, false), first: false })),
];

export function inputFor(seed: number, size: { raiders: number; ships: number; first: boolean }): RaidPlanInput {
  const town = townFor(seed, 4 + Math.floor(rand(seed, 'n') * 12));
  return { seed, id: 1 + (seed % 7), first: size.first, raiders: size.raiders, ships: size.ships, beach: BEACH, ...town };
}

/** A point on the land side, `lo` to `hi` columns from the beach. */
export function landAt(seed: number, what: string, lo: number, hi: number): { x: number; z: number } {
  const a = (rand(seed, what, 'a') - 0.5) * Math.PI * 0.9, d = lo + rand(seed, what, 'd') * (hi - lo);
  return { x: BEACH.x + Math.cos(a) * d, z: BEACH.z + Math.sin(a) * d };
}

/** `n` Cannons in reach of the beach, 2 to 12 columns up it (as 04a's sizing places them). */
export const cannonsFor = (seed: number, n: number) => Array.from({ length: n }, (_, i) => landAt(seed, i === 0 ? 'cannon' : `cannon${i}`, 2, 12));

/** Buildings burnt over 300 seeds of a size: with no defence, and with each of `ds`. */
export function burntOver(size: (typeof SIZES)[number], ds: readonly ((seed: number) => Defences)[]): { bare: number; kept: number[] } {
  let bare = 0;
  const kept = ds.map(() => 0);
  for (let seed = 1; seed <= 300; seed++) {
    const plan = planRaid(inputFor(seed, size));
    bare += outcomeOf(plan).burnt.length;
    ds.forEach((d, i) => (kept[i]! += defend(plan, d(seed), seed).outcome.burnt.length));
  }
  return { bare, kept };
}
