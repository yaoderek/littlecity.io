// The kit the chart's wonders are built with (World 01). Owner: World.
//
// The showcase kit's way (server/showcase-kit.ts), on a map of the wonder's own: the land drawn column by column,
// every piece placed through the scenario TownBuilder, which takes only what the game's own canApply allows, so a
// wonder stands by the rules every piece stands by (and the one blast breaks it like anything else). Built with
// the game's rules alone (never the Empire's light, which the map it is built on knows nothing of), then handed
// over as plain data (@/world/big/wonders `Wonder`) to be laid in its slot on the chart.

import { keyY, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';
import { TownBuilder } from '@/scenario/builder';
import type { Place, PlaceMark } from '@/world/big/places';
import type { Wonder } from '@/world/big/wonders';
import { emptyWorld, withEditsInPlace, withoutBuildGate } from '@/world/world';

/** A small seeded generator, so a wonder is the same every time (the showcase kit's). */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const each = (x0: number, z0: number, x1: number, z1: number, f: (x: number, z: number) => void): void => {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) f(x, z);
};

/** Tries a step; a refused one is skipped (for scattering, where a spot may be taken). */
export const attempt = (f: () => void): boolean => {
  try {
    f();
    return true;
  } catch {
    return false;
  }
};

/**
 * Runs `f` on a map `across` columns a side, by the game's own rules alone; the map open before is put back.
 * (Platform 14: its edits are written in place, @/world/world `withEditsInPlace`: the wonder's world is its
 * builder's alone, and a recipe of thousands of pieces took seconds copying the world at every one.)
 */
export function onOwnMap<T>(across: number, f: () => T): T {
  const was = SIZE_X;
  setMapSize(across);
  try {
    return withoutBuildGate(() => withEditsInPlace(f));
  } finally {
    setMapSize(was);
  }
}

/**
 * The land: `height(x, z)` (0 sea, up to 16) for every column, and its material: `rock(x, z, h)` says where it
 * is bare rock; the rest is sand at height 1 beside the sea, grass elsewhere.
 */
export function land(across: number, seed: number, height: (x: number, z: number) => number, rock: (x: number, z: number, h: number) => boolean = () => false): Terrain {
  const h = new Uint8Array(across * across), m = new Uint8Array(across * across);
  for (let z = 0; z < across; z++) for (let x = 0; x < across; x++) h[x + z * across] = Math.max(0, Math.min(16, Math.round(height(x, z))));
  const at = (x: number, z: number): number => (x < 0 || z < 0 || x >= across || z >= across ? 0 : h[x + z * across]!);
  for (let z = 0; z < across; z++) {
    for (let x = 0; x < across; x++) {
      const here = at(x, z);
      m[x + z * across] =
        here === 0 ? MAT.water : rock(x, z, here) ? MAT.rock : here === 1 && (at(x - 1, z) === 0 || at(x + 1, z) === 0 || at(x, z - 1) === 0 || at(x, z + 1) === 0) ? MAT.sand : MAT.grass;
    }
  }
  return { seed, height: h, material: m };
}

/** A builder on that land, nothing standing on it yet. */
export function builder(t: Terrain, name: string): TownBuilder {
  return new TownBuilder(emptyWorld(t.seed, 2), t, name);
}

/**
 * Tries `f` as one piece of the plan: if any step of it is refused, everything it placed is taken back (the
 * world is as it was before) and false is returned.
 */
export function tryAll(b: TownBuilder, f: () => void): boolean {
  // (Edits are written in place on a wonder's own map, onOwnMap: what was there is copied to be put back.)
  const was = b.world;
  const kept = { blocks: new Map(was.blocks), floors: new Map(was.floors), edges: new Map(was.edges) };
  try {
    f();
    return true;
  } catch (e) {
    b.world = { ...was, ...kept };
    return false;
  }
}

/** A house of a chosen style (1 to 6: 2 thatch, 3 half-timbered) at an exact cell, on the house below if any. */
export function styledAt(b: TownBuilder, x: number, y: number, z: number, style: number, color: number): void {
  const under = y > 0 && b.world.blocks.get(b.cell(x, y - 1, z))?.kind === 'house' ? b.cell(x, y - 1, z) : null;
  b.edit({ type: 'placeBlock', cell: b.cell(x, y, z), kind: 'house', color, from: under, style }, `house at (${x}, ${y}, ${z})`);
}

/** What was built, handed over. */
export function handOver(b: TownBuilder, across: number, light: { x: number; y: number; z: number }): Wonder {
  const blocks = [...b.world.blocks].sort((p, q) => p[1].seq - q[1].seq);
  let top = 0;
  for (const [c] of blocks) top = Math.max(top, keyY(c as CellKey));
  return {
    across,
    height: b.terrain.height,
    material: b.terrain.material,
    blocks,
    floors: [...b.world.floors],
    edges: [...b.world.edges],
    light,
    top,
  };
}

/** (World 07) What was built, handed over as an ordinary place (@/world/big/places `Place`), its marks with it. */
export function handPlace(b: TownBuilder, across: number, marks: readonly PlaceMark[]): Place {
  return {
    across,
    height: b.terrain.height,
    material: b.terrain.material,
    blocks: [...b.world.blocks].sort((p, q) => p[1].seq - q[1].seq),
    floors: [...b.world.floors],
    edges: [...b.world.edges],
    marks,
  };
}
