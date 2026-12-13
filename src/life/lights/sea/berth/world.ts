// Test helper (Sea order 03d, ./check.ts): a new Empire's home berth on a seed and landing, worked out as the game does
// (`createVoyage` in src/empire/voyage/voyage.ts, from sea/start.ts: the world's blocks at the water's level and
// the wreck finds kept off, her berth nearest the beach's wreck).
import '@/life/lights/towns/grow';
import { keyX, keyY, keyZ } from '@/core/grid';
import type { Solid } from '@/empire/voyage/sailing';
import { berthOf, solidOf, type Mooring } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { generateEmpireWorld, type EmpireWorld, type Shape } from '@/world/big/empire-world';

export interface HomeBerth {
  g: EmpireWorld;
  solid: Solid;
  /** Columns with a block at the water's level, as the sea hands them to `createVoyage`. */
  atSea: number[];
  berth: Mooring;
}

export function homeBerth(seed: number, landing: Shape): HomeBerth {
  const g = generateEmpireWorld(seed, { landing });
  const size = g.plan.size;
  const atSea: number[] = [];
  for (const c of g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * size);
  const { solid } = solidOf(size, g.terrain.height, atSea, g.plan.finds.filter((f) => f.kind === 'wreck'));
  const berth = berthOf(g.plan, solid, layBeach(g.terrain, g.plan.landing, seed).wreck);
  return { g, solid, atSea, berth };
}

/** A berth as the fixtures print it: x, z to three decimals, and her heading. */
export const printed = (b: { x: number; z: number; heading: number }): string => `${b.x.toFixed(3)},${b.z.toFixed(3)},${b.heading}`;
