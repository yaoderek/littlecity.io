// The chart of the Empire's world, made by hand (World 01; docs/studio/FIRST-PRINCIPLES.md, "The world chart").
// Owner: World.
//
// One map, CHART_SIZE a side, open sea under mist. The NEAR SEA, a block of NEAR_SIZE a side, holds the world the
// seed grows (./empire-world.ts): home's landmass, town-1, Wreckers' Rock, the Red Fort and the rest of the seeded
// world. It is made on its own map and laid on the chart at NEAR_AT.
//
// (World 06, docs/studio/areas/world/WORLD-PLAN.md §2.) The chart is sixteen BLOCKs of 256 × 256. The near sea is
// one; each of the other fifteen is a REGION (./regions), and ten of them hold a WONDER in their middle: its slot
// here, its middle, its footprint and the recipe that builds it. A slot whose recipe is not built yet is open sea,
// kept for it. A wonder's ring is how many blocks out from the near sea its block lies (the larger of the two
// steps), and the Great Lighthouse, in the corner farthest from home, is `great`.
//
// (World 15, Derek 2026-12-18: "the spawn is in the corner ... if you go in the wrong direction you just end up
// finding nothing".) The near sea lies in block (1,1), so home's harbour is nearer the chart's middle and every way
// out of it finds a region. The blocks were rearranged round it like a Rubik's cube: the chart was DESIGNED with the
// near sea in block (0,0) (the geography's ranges, ./geography/chains.ts, are still written so), and ARRANGE says
// where each designed block lies now. Today only two moved: the near sea to (1,1) and the Drowned Reach, which stood
// there, to the corner (0,0). So round home:
//
//   ring 1   the eight blocks round the near sea: the World Tree, the Sky Village, the Drowned Cathedral
//            (unguarded: lit for gold), the Upside-Down City, the Sea Wall, the Star Fortress (the Red Sails'
//            waters, south), the Floating Isles, and the Banks
//   ring 2   the outer edge, east and south: the Babel Spire, the Iron City, the Grey Court, the Stacks, the
//            Colossus, the Wreck Coast
//   great    the Great Lighthouse, in the far corner
//
// Every slot's box, with SLOT_MARGIN columns of water round it, lies wholly inside its one block (a district's
// cell keys then stay one block: @/core/grid `key`, and src/resolve/facts/occupancy.fact.ts sizes its arrays by
// them). SLOTS_4 is the chart as it was before World 06 (512 a side, landing shape 4): never made again. Pure data.

/** The map's side (columns). */
export const CHART_SIZE = 1024;
/** The near sea's side: the seeded world, made on its own map this wide. */
export const NEAR_SIZE = 256;
/** No slot comes nearer the map's edge than this. */
export const EDGE = 16;
/** A block of the chart (columns a side): the near sea is block (0,0), each other block a region. */
export const BLOCK = 256;
/** Water kept round every slot's box inside its block. */
export const SLOT_MARGIN = 12;

/**
 * (World 15) Where the near sea lies on the chart (its first column and row): block (1,1). Landing 7 on. An Empire
 * begun before the chart (landing 1 to 3) has its near sea where it always was, in the first corner (`nearAt`).
 */
export const NEAR_AT = { x: 256, z: 256 } as const;
/** The near sea's first column and row on the chart for a landing shape: 7 on, NEAR_AT; before the chart, (0, 0). */
export function nearAt(landing: number): { x: number; z: number } {
  return landing >= 7 ? NEAR_AT : { x: 0, z: 0 };
}
/** The column lies in the near sea (today's: NEAR_AT). */
export function inNear(x: number, z: number): boolean {
  return x >= NEAR_AT.x && z >= NEAR_AT.z && x < NEAR_AT.x + NEAR_SIZE && z < NEAR_AT.z + NEAR_SIZE;
}

/**
 * (World 15) The chart as designed (the near sea in block (0,0)) → as it lies: ARRANGE[bz][bx] is where the designed
 * block (bx, bz) lies now, [column, row] of blocks. A permutation of the sixteen: each block moves whole, nothing turns.
 */
export const ARRANGE: readonly (readonly (readonly [number, number])[])[] = [
  [[1, 1], [1, 0], [2, 0], [3, 0]],
  [[0, 1], [0, 0], [2, 1], [3, 1]],
  [[0, 2], [1, 2], [2, 2], [3, 2]],
  [[0, 3], [1, 3], [2, 3], [3, 3]],
];
/** A designed column (x, z) where it lies on the chart. */
export function arranged(x: number, z: number): [number, number] {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
  const to = ARRANGE[bz]?.[bx];
  return to ? [x + (to[0] - bx) * BLOCK, z + (to[1] - bz) * BLOCK] : [x, z];
}
/** A chart column (x, z) where it was designed (`arranged` undone). */
export function designed(x: number, z: number): [number, number] {
  const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
  for (let j = 0; j < ARRANGE.length; j++) {
    for (let i = 0; i < ARRANGE[j]!.length; i++) {
      const to = ARRANGE[j]![i]!;
      if (to[0] === bx && to[1] === bz) return [x + (i - bx) * BLOCK, z + (j - bz) * BLOCK];
    }
  }
  return [x, z];
}

/** The block a column lies in: [column, row] of blocks. */
export function blockOf(x: number, z: number): [number, number] {
  return [Math.floor(x / BLOCK), Math.floor(z / BLOCK)];
}

export type Ring = 1 | 2 | 3 | 'great';

export interface WonderSlot {
  /** The wonder's id (and its recipe's: ./wonders.ts `setWonderMaker`). */
  id: string;
  /** Its name on the chart (English; the player reads it through t()). */
  name: string;
  ring: Ring;
  /** Its middle (columns). */
  x: number;
  z: number;
  /** Its footprint (columns a side, square): the recipe builds on a map this wide, laid with its middle here. */
  across: number;
  /** Held by guns (taken by blowing them up). */
  guarded: boolean;
  /** (World 24) Its ground is the circle in its box, not the whole box: the box's corners are the sea's, islands and all. */
  round?: true;
  /** (World 24) Open water kept before a round slot, where she comes on it: a circle. */
  mouth?: { readonly x: number; readonly z: number; readonly r: number };
}

export const SLOTS: readonly WonderSlot[] = [
  // In the trunk's order, never changed: each wonder's light is numbered 12 + its place here (lighthouses.ts
  // WONDER_N), and saves and the chain read those numbers. Rings (World 15): 1 round the near sea, 2 the outer edge.
  { id: 'world-tree', name: 'The World Tree', ring: 1, x: 412, z: 96, across: 80, guarded: false },
  { id: 'upside-down', name: 'The Upside-Down City', ring: 1, x: 652, z: 150, across: 64, guarded: false },
  // (World 15) Moved with the Drowned Reach to the corner block (0,0): it stood at (392, 372) in block (1,1).
  { id: 'cathedral', name: 'The Drowned Cathedral', ring: 1, x: 136, z: 116, across: 64, guarded: false },
  { id: 'sky-village', name: 'The Sky Village', ring: 1, x: 104, z: 404, across: 64, guarded: false },
  { id: 'babel', name: 'The Babel Spire', ring: 2, x: 904, z: 128, across: 56, guarded: true },
  { id: 'sea-wall', name: 'The Sea Wall', ring: 1, x: 628, z: 424, across: 64, guarded: true },
  { id: 'star-fortress', name: 'The Star Fortress', ring: 1, x: 360, z: 660, across: 64, guarded: true },
  { id: 'colossus', name: 'The Colossus', ring: 2, x: 388, z: 904, across: 64, guarded: true },
  { id: 'floating-isles', name: 'The Floating Isles', ring: 1, x: 650, z: 630, across: 56, guarded: true },
  // The last: the Great Lighthouse, the biggest thing in the world, seen from everywhere once the mist thins.
  { id: 'great-lighthouse', name: 'The Great Lighthouse', ring: 'great', x: 896, z: 896, across: 216, guarded: true, round: true, mouth: { x: 807, z: 807, r: 24 } },
  // (World 13) The Iron City, the Iron Fleet's walled harbour city in the Iron Anchorage (3,1), under the Iron Hills: the
  // last stage before the Great Lighthouse (its light 21, after the Great one in this list).
  { id: 'iron-city', name: 'The Iron City', ring: 2, x: 856, z: 440, across: 120, guarded: true },
];

/** (World 06) The 512 chart's slots (landing shape 4), as they were: where an old save's wonders stood. Read only. */
export const SLOTS_4: readonly Pick<WonderSlot, 'id' | 'x' | 'z' | 'across'>[] = [
  { id: 'world-tree', x: 336, z: 112, across: 80 },
  { id: 'upside-down', x: 332, z: 212, across: 64 },
  { id: 'cathedral', x: 212, z: 328, across: 64 },
  { id: 'sky-village', x: 104, z: 336, across: 64 },
  { id: 'babel', x: 456, z: 72, across: 56 },
  { id: 'sea-wall', x: 452, z: 196, across: 64 },
  { id: 'star-fortress', x: 336, z: 336, across: 64 },
  { id: 'colossus', x: 200, z: 452, across: 64 },
  { id: 'floating-isles', x: 72, z: 456, across: 56 },
  { id: 'great-lighthouse', x: 448, z: 448, across: 80 },
];
/** The 512 chart's side (landing shape 4). */
export const CHART_SIZE_4 = 512;

/** A slot's box: columns x0 ≤ x < x1, z0 ≤ z < z1. */
export function slotBox(s: Pick<WonderSlot, 'x' | 'z' | 'across'>): [number, number, number, number] {
  const x0 = s.x - Math.floor(s.across / 2), z0 = s.z - Math.floor(s.across / 2);
  return [x0, z0, x0 + s.across, z0 + s.across];
}

/** (World 24) Whether a column lies on a slot's ground, or within `out` columns of it. */
export function onSlot(s: Pick<WonderSlot, 'x' | 'z' | 'across' | 'round' | 'mouth'>, x: number, z: number, out = 0): boolean {
  if (s.round) return Math.hypot(x + 0.5 - s.x, z + 0.5 - s.z) < s.across / 2 + out || (!!s.mouth && Math.hypot(x + 0.5 - s.mouth.x, z + 0.5 - s.mouth.z) < s.mouth.r + out);
  const [x0, z0, x1, z1] = slotBox(s);
  return x >= x0 - out && x < x1 + out && z >= z0 - out && z < z1 + out;
}

/** A chart-wide array's near sea (row by row, from `at`: the first corner, where an Empire begun before the chart has
 * it, unless said: `nearAt`), or the array itself if it is no wider: what a fingerprint taken on the 256 map before the
 * chart hashes, unchanged. */
export function nearOf(a: Uint8Array, at: { x: number; z: number } = { x: 0, z: 0 }): Uint8Array {
  const n = Math.round(Math.sqrt(a.length));
  if (n <= NEAR_SIZE || n * n !== a.length) return a;
  const out = new Uint8Array(NEAR_SIZE * NEAR_SIZE);
  for (let z = 0; z < NEAR_SIZE; z++) out.set(a.subarray((z + at.z) * n + at.x, (z + at.z) * n + at.x + NEAR_SIZE), z * NEAR_SIZE);
  return out;
}

export function slotOf(id: string): WonderSlot | undefined {
  return SLOTS.find((s) => s.id === id);
}
