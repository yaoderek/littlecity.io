// One world (docs/empire/requests/oneworld.md): a big map, one sea with several landmasses on it.
//
// Nothing here invents new land. Every landmass is an island from the island generator (generator 2,
// made on its own 48-column map), stamped onto the big sea at a place of its own, some at their own
// size and some drawn smaller or larger. Towns are grown by the town maker on the 48 island exactly
// as "Grow a town" grows one, then moved onto the big map, so a town in the big world is the town the
// island game would have grown there. Pure and deterministic: the same seed and size give the same world.

import { columnIndex, edgeKey, key, keyX, keyY, keyZ, MAP_DEFAULT, setMapSize, SIZE_X, unedge, type CellKey, type EdgeKey } from '@/core/grid';
import { hash, rand, randInt, randRange } from '@/core/rand';
import { MAT, type Block, type Terrain, type World } from '@/core/world';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { applyEdits } from '@/world/world';
import { generateTerrain, initialWorld } from '@/terrain/terrain';
import { planTown } from './index';

/** One landmass: where its island's 48-column square lies on the big map, and how it was drawn. */
export interface Landmass {
  id: number;
  /** The big-map column of the square's corner (column 0 of the island) and its side in columns. */
  x0: number;
  z0: number;
  side: number;
  /** Columns of the big map per column of the island (1: as generated). */
  scale: number;
  /** The island generator's seed for it. */
  islandSeed: number;
  /** The land's own columns (height > 0), as big-map column indices. */
  columns: number[];
  /** A town was grown on it. */
  town: boolean;
}

export interface OneWorld {
  size: number;
  terrain: Terrain;
  lands: Landmass[];
  world: World;
  /**
   * The territory of every column (column index): landmass id + 1, the nearest landmass's (the sea
   * round an island is its own, split halfway to the next); 0 where no land is (none).
   */
  territories: Uint8Array;
}

/** Runs fn on a map of `n` columns, then puts the map open before back. */
export function withMapSize<T>(n: number, fn: () => T): T {
  const was = SIZE_X;
  setMapSize(n);
  try {
    return fn();
  } finally {
    setMapSize(was);
  }
}

/** Open water kept between two landmasses' land (columns), and from the map's edge. */
const GAP = 7;
const EDGE = 4;

interface Island {
  seed: number;
  terrain: Terrain;
  /** Land's bounding box on the 48 island. */
  bx0: number;
  bz0: number;
  bx1: number;
  bz1: number;
}

/** A ready-made 48 town to stand on a landmass instead of a generated one (a scenario: the stress world). */
export interface Stamp {
  world: World;
  terrain: Terrain;
}

function islandFor(seed: number, stamp?: Stamp): Island {
  return withMapSize(MAP_DEFAULT, () => {
    const t = stamp?.terrain ?? generateTerrain(seed, 2);
    let bx0 = 99, bz0 = 99, bx1 = -1, bz1 = -1;
    for (let z = 0; z < MAP_DEFAULT; z++) {
      for (let x = 0; x < MAP_DEFAULT; x++) {
        if (t.height[x + z * MAP_DEFAULT]! === 0) continue;
        bx0 = Math.min(bx0, x);
        bz0 = Math.min(bz0, z);
        bx1 = Math.max(bx1, x);
        bz1 = Math.max(bz1, z);
      }
    }
    return { seed, terrain: t, bx0, bz0, bx1, bz1 };
  });
}

/**
 * The big world for a seed: `size` columns a side (the map must be open at that size), 8–12 landmasses
 * (fewer if they do not fit), towns grown on the first `towns` of them.
 */
export function generateOneWorld(seed: number, size: number, towns = 0, stamps: readonly Stamp[] = []): OneWorld {
  if (SIZE_X !== size) throw new Error(`generateOneWorld: open the ${size} map first (setMapSize)`);
  const height = new Uint8Array(size * size);
  const material = new Uint8Array(size * size); // MAT.water is 0
  const want = randInt(8, 12, seed, 'lands');
  const lands: Landmass[] = [];
  const boxes: [number, number, number, number][] = [];
  for (let i = 0, tries = 0; lands.length < want && tries < want * 6; tries++, i++) {
    const islandSeed = hash(seed, 'land', i) | 0;
    const isl = islandFor(islandSeed, stamps[lands.length]);
    if (isl.bx1 < 0) continue;
    // Town islands as generated (the town maker sized them); the rest smaller or larger.
    const scale = lands.length < Math.max(towns, stamps.length) ? 1 : Math.round(randRange(0.55, 1.45, seed, 'scale', i) * 20) / 20;
    const w = Math.ceil((isl.bx1 - isl.bx0 + 1) * scale), d = Math.ceil((isl.bz1 - isl.bz0 + 1) * scale);
    let placed: [number, number] | null = null;
    for (let k = 0; k < 300 && !placed; k++) {
      const lx = EDGE + Math.floor(rand(seed, 'px', i, k) * Math.max(1, size - 2 * EDGE - w));
      const lz = EDGE + Math.floor(rand(seed, 'pz', i, k) * Math.max(1, size - 2 * EDGE - d));
      if (lx + w > size - EDGE || lz + d > size - EDGE) continue;
      if (boxes.some(([a, b, c, e]) => lx < c + GAP && lx + w + GAP > a && lz < e + GAP && lz + d + GAP > b)) continue;
      placed = [lx, lz];
    }
    if (!placed) continue;
    const [lx, lz] = placed;
    boxes.push([lx, lz, lx + w, lz + d]);
    // The island's column (sx, sz) lands on big-map column x0 + sx * scale.
    const x0 = lx - Math.round(isl.bx0 * scale), z0 = lz - Math.round(isl.bz0 * scale);
    const columns: number[] = [];
    const side = Math.ceil(MAP_DEFAULT * scale);
    for (let tz = Math.max(0, z0); tz < Math.min(size, z0 + side); tz++) {
      for (let tx = Math.max(0, x0); tx < Math.min(size, x0 + side); tx++) {
        const sx = Math.floor((tx - x0) / scale), sz = Math.floor((tz - z0) / scale);
        if (sx < 0 || sz < 0 || sx >= MAP_DEFAULT || sz >= MAP_DEFAULT) continue;
        const h = isl.terrain.height[sx + sz * MAP_DEFAULT]!;
        if (h === 0) continue;
        const c = tx + tz * size;
        height[c] = h;
        material[c] = isl.terrain.material[sx + sz * MAP_DEFAULT]!;
        columns.push(c);
      }
    }
    lands.push({ id: lands.length, x0, z0, side, scale, islandSeed, columns, town: false });
  }
  const terrain: Terrain = { seed, height, material };

  // What stands on the land at the start: each island's starting trees, and the grown towns.
  const blocks = new Map<CellKey, Block>();
  const floors = new Map<CellKey, FloorKind>();
  const edges = new Map<EdgeKey, EdgeKind>();
  let seq = 1;
  for (const land of lands) {
    const stamp = stamps[land.id];
    const grow = (land.id < towns || !!stamp) && land.scale === 1;
    const small = withMapSize(MAP_DEFAULT, () => {
      if (stamp) return { world: stamp.world, levelled: null as Map<number, number> | null };
      const isl = islandFor(land.islandSeed);
      const start = initialWorld(land.islandSeed, isl.terrain, 2);
      if (!grow) return { world: start, levelled: null as Map<number, number> | null };
      const plan = planTown(isl.terrain, land.islandSeed);
      const w = applyEdits(start, isl.terrain, plan.edits).world;
      return { world: w, levelled: w.terrainEdits ? new Map(w.terrainEdits) : null };
    });
    land.town = grow;
    // Ground the planner levelled is part of this world's land.
    if (small.levelled) {
      for (const [i, h] of small.levelled) {
        const c = land.x0 + (i % MAP_DEFAULT) + (land.z0 + Math.floor(i / MAP_DEFAULT)) * size;
        height[c] = h;
        if (h === 0) material[c] = MAT.water;
      }
    }
    if (land.scale === 1) {
      const move = (c: CellKey): CellKey => key(keyX(c) + land.x0, keyY(c), keyZ(c) + land.z0);
      for (const [c, b] of [...small.world.blocks].sort((a, b) => a[1].seq - b[1].seq)) blocks.set(move(c), { ...b, seq: seq++ });
      for (const [c, f] of small.world.floors) floors.set(move(c), f);
      for (const [e, k] of small.world.edges) {
        const { cell, side } = unedge(e);
        const m = move(cell);
        edges.set(edgeKey(keyX(m), keyY(m), keyZ(m), side), k);
      }
    } else {
      // A landmass drawn at another size keeps its trees where they fall on grass.
      for (const [c, b] of small.world.blocks) {
        if (b.kind !== 'tree') continue;
        const x = land.x0 + Math.floor((keyX(c) + 0.5) * land.scale), z = land.z0 + Math.floor((keyZ(c) + 0.5) * land.scale);
        if (x < 0 || z < 0 || x >= size || z >= size) continue;
        const col = columnIndex(x, z);
        if (material[col] !== MAT.grass) continue;
        const cell = key(x, height[col]!, z);
        if (!blocks.has(cell)) blocks.set(cell, { ...b, seq: seq++ });
      }
    }
  }
  const world: World = { version: 1, seed, terrainGen: 2, nextSeq: seq, blocks, floors, edges };
  return { size, terrain, lands, world, territories: territoriesOf(lands, size) };
}

/** Each column to its nearest landmass (steps along the grid; ties to the landmass reached first). */
function territoriesOf(lands: readonly Landmass[], size: number): Uint8Array {
  const of = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0, tail = 0;
  for (const land of lands) {
    for (const c of land.columns) {
      if (of[c]) continue;
      of[c] = land.id + 1;
      queue[tail++] = c;
    }
  }
  while (head < tail) {
    const c = queue[head++]!;
    const x = c % size, z = (c / size) | 0;
    for (const n of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, z > 0 ? c - size : -1, z < size - 1 ? c + size : -1]) {
      if (n < 0 || of[n]) continue;
      of[n] = of[c]!;
      queue[tail++] = n;
    }
  }
  return of;
}
