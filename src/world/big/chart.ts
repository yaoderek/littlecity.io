// The chart of the Empire's world, made by hand (World 01; docs/studio/FIRST-PRINCIPLES.md, "The world chart").
// Owner: World.
//
// One map, CHART_SIZE a side, open sea under mist. Its first corner, columns 0 to NEAR_SIZE (the NEAR SEA),
// holds the world the seed grows (./empire-world.ts): home's landmass, town-1, Wreckers' Rock, the Red Fort
// and the rest of the seeded world, exactly where every Empire has always had them (a save made before the
// chart opens on the same land, the sea round it only wider).
//
// (World 06, docs/studio/areas/world/WORLD-PLAN.md §2.) The chart is sixteen BLOCKs of 256 × 256. Block (0,0) is
// the near sea; each of the other fifteen is a REGION (./regions), and ten of them hold a WONDER in their middle:
// its slot here, its middle, its footprint and the recipe that builds it. A slot whose recipe is not built yet is
// open sea, kept for it. A wonder's ring is how many blocks out its block lies (the larger of its block's column
// and row), so ring 1 is the three blocks touching the near sea, ring 2 the five round them and ring 3 the
// outer seven; the Great Lighthouse, in the corner farthest from home, is `great`:
//
//   ring 1   the World Tree, the Sky Village, the Drowned Cathedral (unguarded: lit for gold)
//   ring 2   the Upside-Down City, the Sea Wall, the Star Fortress, the Floating Isles
//   ring 3   the Babel Spire, the Colossus
//   great    the Great Lighthouse
//
// Home lies in the near sea's north-west (where it always was), so "outward" is south and east here.
//
// Every slot's box, with SLOT_MARGIN columns of water round it, lies wholly inside its one block (a district's
// cell keys then stay one block: @/core/grid `key`, and src/resolve/facts/occupancy.fact.ts sizes its arrays by
// them). SLOTS_4 is the chart as it was before World 06 (512 a side, landing shape 4): never made again, only read
// when an old save is moved onto this one (./save.ts). Pure data.

/** The map's side (columns). */
export const CHART_SIZE = 1024;
/** The near sea: the seeded world's corner, columns 0 ≤ x, z < NEAR_SIZE. */
export const NEAR_SIZE = 256;
/** No slot comes nearer the map's edge than this. */
export const EDGE = 16;
/** A block of the chart (columns a side): the near sea is block (0,0), each other block a region. */
export const BLOCK = 256;
/** Water kept round every slot's box inside its block. */
export const SLOT_MARGIN = 12;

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
}

export const SLOTS: readonly WonderSlot[] = [
  // In the trunk's order, never changed: each wonder's light is numbered 12 + its place here (lighthouses.ts
  // WONDER_N), and saves and the chain read those numbers. Rings: 1 an easy sail, 2 further, 3 the far corners.
  { id: 'world-tree', name: 'The World Tree', ring: 1, x: 412, z: 96, across: 80, guarded: false },
  { id: 'upside-down', name: 'The Upside-Down City', ring: 2, x: 652, z: 150, across: 64, guarded: false },
  { id: 'cathedral', name: 'The Drowned Cathedral', ring: 1, x: 392, z: 372, across: 64, guarded: false },
  { id: 'sky-village', name: 'The Sky Village', ring: 1, x: 104, z: 404, across: 64, guarded: false },
  { id: 'babel', name: 'The Babel Spire', ring: 3, x: 904, z: 128, across: 56, guarded: true },
  { id: 'sea-wall', name: 'The Sea Wall', ring: 2, x: 628, z: 424, across: 64, guarded: true },
  { id: 'star-fortress', name: 'The Star Fortress', ring: 2, x: 360, z: 660, across: 64, guarded: true },
  { id: 'colossus', name: 'The Colossus', ring: 3, x: 388, z: 904, across: 64, guarded: true },
  { id: 'floating-isles', name: 'The Floating Isles', ring: 2, x: 650, z: 630, across: 56, guarded: true },
  // The last: the Great Lighthouse, the biggest thing in the world, seen from everywhere once the mist thins.
  { id: 'great-lighthouse', name: 'The Great Lighthouse', ring: 'great', x: 896, z: 896, across: 80, guarded: true },
  // (World 13) The Iron City, the Iron Fleet's walled harbour city in the Iron Anchorage (3,1), under the Iron Hills: the
  // last stage before the Great Lighthouse (its light 21, after the Great one in this list).
  { id: 'iron-city', name: 'The Iron City', ring: 3, x: 856, z: 440, across: 120, guarded: true },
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

/** A chart-wide array's near sea (row by row), or the array itself if it is no wider: what a fingerprint taken
 * on the 256 map before the chart hashes, unchanged. */
export function nearOf(a: Uint8Array): Uint8Array {
  const n = Math.round(Math.sqrt(a.length));
  if (n <= NEAR_SIZE || n * n !== a.length) return a;
  const out = new Uint8Array(NEAR_SIZE * NEAR_SIZE);
  for (let z = 0; z < NEAR_SIZE; z++) out.set(a.subarray(z * n, z * n + NEAR_SIZE), z * NEAR_SIZE);
  return out;
}

export function slotOf(id: string): WonderSlot | undefined {
  return SLOTS.find((s) => s.id === id);
}
