// "Copy this island to Free build" (design 9.2). Owner: Session.
//
// A Free build town stands on the island its seed makes (World.terrainGen) with the player's reshaped
// columns over it (World.terrainEdits). An empire's region stands on land the chart made. So the copy
// keeps the region's seed, takes the newest island generator, and reshapes every column that differs
// until the land matches the region's height for height. Cannons and Flags (Empire's own pieces) are
// left behind; nothing goes the other way.

import type { Terrain, World } from '@/core/world';
import { generateTerrain, NEW_ISLAND_GEN } from '@/terrain/terrain';

/** Pieces that are Empire's alone: never in a Free build town. */
const EMPIRE_ONLY = new Set<string>(['cannon', 'flag']);

/** The focus region as an ordinary Free build town: `island` is the land it stands on now (reshaping included). */
export function freeBuildCopy(world: World, island: Terrain): World {
  const base = generateTerrain(world.seed, NEW_ISLAND_GEN);
  const edits = new Map<number, number>();
  for (let i = 0; i < island.height.length; i++) if (island.height[i] !== base.height[i]) edits.set(i, island.height[i]!);
  const blocks = new Map([...world.blocks].filter(([, b]) => !EMPIRE_ONLY.has(b.kind)));
  const copy: World = { ...world, blocks, terrainGen: NEW_ISLAND_GEN };
  if (edits.size > 0) copy.terrainEdits = edits;
  else delete copy.terrainEdits;
  return copy;
}
