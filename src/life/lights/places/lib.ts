// What the place recipes share (World 07): the wonders' kit (../wonders/kit.ts) on a small map, the land drawn as
// soft islands, trees scattered on it, a piece broken. Owner: World.

import { MAT } from '@/core/world';
import type { TownBuilder } from '@/scenario/builder';
import { packRuin } from '@/world/damage';
import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, builder, dice, handPlace, land, onOwnMap } from '../wonders/kit';

/** A place built on its own map `across` a side: its land from `height`, then `build` places its pieces and says its marks. */
export function makePlace(
  name: string,
  across: number,
  seed: number,
  height: (x: number, z: number) => number,
  build: (b: TownBuilder, roll: () => number) => PlaceMark[],
  rock?: (x: number, z: number, h: number) => boolean,
): Place {
  // The game's maps are 16 a side at the least: a smaller place is built in the corner of one and cut out.
  const M = Math.max(16, across);
  return onOwnMap(M, () => {
    const b = builder(land(M, seed, (x, z) => (x < across && z < across ? height(x, z) : 0), rock), name);
    const marks = build(b, dice(seed));
    const p = handPlace(b, M, marks);
    if (M === across) return p;
    const h = new Uint8Array(across * across), m = new Uint8Array(across * across);
    for (let z = 0; z < across; z++) {
      for (let x = 0; x < across; x++) {
        h[x + z * across] = p.height[x + z * M]!;
        m[x + z * across] = p.material[x + z * M]!;
      }
    }
    return { ...p, across, height: h, material: m };
  });
}

/** An oval's height: 0 outside, `shore` at its rim, rising toward `top` at its middle. */
export function oval(cx: number, cz: number, rx: number, rz: number, shore: number, top: number): (x: number, z: number) => number {
  return (x, z) => {
    const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
    if (d > 1) return 0;
    return Math.max(shore, Math.round(shore + (top - shore) * Math.min(1, (1 - d) * 1.6)));
  };
}

/** The highest of several lands. */
export const union =
  (...fs: ((x: number, z: number) => number)[]) =>
  (x: number, z: number): number =>
    Math.max(...fs.map((f) => f(x, z)));

/** Trees on bare land (not sand, nothing built) inside the box, each with `chance`; `skip` keeps columns clear. */
export function scatterTrees(b: TownBuilder, roll: () => number, chance: number, skip: (x: number, z: number) => boolean = () => false, minH = 2): void {
  const n = b.terrain.height.length, across = Math.round(Math.sqrt(n));
  for (let z = 1; z < across - 1; z++) {
    for (let x = 1; x < across - 1; x++) {
      const h = b.ground(x, z);
      if (h < minH || skip(x, z) || b.terrain.material[x + z * across] === MAT.sand) continue;
      if (b.world.blocks.has(b.cell(x, h, z))) continue;
      if (roll() < chance) attempt(() => b.block('tree', x, h, z));
    }
  }
}

/** A piece at `stage` of damage (1 hurt, 2 half down, 3 rubble), by blast. */
export function broken(b: TownBuilder, x: number, y: number, z: number, stage: 1 | 2 | 3): void {
  attempt(() => b.edit({ type: 'setRuin', cell: b.cell(x, y, z), ruin: packRuin({ stage, cause: 'blast' }) }));
}

/** The first water column from (x, z) stepping (dx, dz): where a boat comes alongside. */
export function shoreFrom(b: TownBuilder, x: number, z: number, dx: number, dz: number): { x: number; z: number } {
  const n = Math.round(Math.sqrt(b.terrain.height.length));
  while (x > 0 && z > 0 && x < n - 1 && z < n - 1 && b.ground(x, z) > 0) {
    x += dx;
    z += dz;
  }
  return { x, z };
}
