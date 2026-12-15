// The chart of the Empire's world, made by hand (World 01; docs/studio/FIRST-PRINCIPLES.md, "The world chart").
// Owner: World.
//
// One map, CHART_SIZE a side, open sea under mist. Its first corner, columns 0 to NEAR_SIZE (the NEAR SEA),
// holds the world the seed grows (./empire-world.ts): home's landmass, town-1, Wreckers' Rock, the Red Fort
// and the rest of the seeded world, exactly where every Empire has always had them (a save made before the
// chart opens on the same land, the sea round it only wider). Beyond it, rings outward from home like rings
// in water, every WONDER has its slot here: its middle, its footprint and the recipe that builds it. A slot
// whose recipe is not built yet is open sea, kept for it.
//
//   the middle sea   the World Tree, the Upside-Down City, the Drowned Cathedral, the Sky Village
//   the far sea      the Sea Wall, the Colossus, the Babel Spire, the Floating Isles, the Star Fortress (guarded)
//   the last         the Great Lighthouse, in the corner farthest from home
//
// Home lies in the near sea's north-west (where it always was), so "outward" is south and east here: the
// chart's rings are measured from home, not from a compass point.
//
// Every slot lies wholly outside the near sea and wholly on one side of column 256 each way (a district's
// cell keys stay one block: @/core/grid `key`), at least EDGE columns in from the map's edge. Pure data.

/** The map's side (columns). */
export const CHART_SIZE = 512;
/** The near sea: the seeded world's corner, columns 0 ≤ x, z < NEAR_SIZE. */
export const NEAR_SIZE = 256;
/** No slot comes nearer the map's edge than this. */
export const EDGE = 16;

export type Ring = 'middle' | 'far' | 'last';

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
  // The middle sea: wonders to sail to, unguarded, a day's sail from home.
  { id: 'world-tree', name: 'The World Tree', ring: 'middle', x: 336, z: 112, across: 80, guarded: false },
  { id: 'upside-down', name: 'The Upside-Down City', ring: 'middle', x: 332, z: 212, across: 48, guarded: false },
  { id: 'cathedral', name: 'The Drowned Cathedral', ring: 'middle', x: 212, z: 328, across: 64, guarded: false },
  { id: 'sky-village', name: 'The Sky Village', ring: 'middle', x: 104, z: 336, across: 56, guarded: false },
  // The far sea: guarded, late.
  { id: 'babel', name: 'The Babel Spire', ring: 'far', x: 456, z: 72, across: 56, guarded: true },
  { id: 'sea-wall', name: 'The Sea Wall', ring: 'far', x: 452, z: 196, across: 64, guarded: true },
  { id: 'star-fortress', name: 'The Star Fortress', ring: 'far', x: 336, z: 336, across: 64, guarded: true },
  { id: 'colossus', name: 'The Colossus', ring: 'far', x: 200, z: 452, across: 56, guarded: true },
  { id: 'floating-isles', name: 'The Floating Isles', ring: 'far', x: 72, z: 456, across: 56, guarded: true },
  // The last: the Great Lighthouse, the biggest thing in the world, seen from everywhere once the mist thins.
  { id: 'great-lighthouse', name: 'The Great Lighthouse', ring: 'last', x: 448, z: 448, across: 80, guarded: true },
];

/** A slot's box: columns x0 ≤ x < x1, z0 ≤ z < z1. */
export function slotBox(s: Pick<WonderSlot, 'x' | 'z' | 'across'>): [number, number, number, number] {
  const x0 = s.x - Math.floor(s.across / 2), z0 = s.z - Math.floor(s.across / 2);
  return [x0, z0, x0 + s.across, z0 + s.across];
}

/** A chart-wide array's near sea (row by row), or the array itself if it is no wider: what a fingerprint taken
 * on the 256 map before the chart hashes, unchanged. */
export function nearOf(a: Uint8Array): Uint8Array {
  if (a.length !== CHART_SIZE * CHART_SIZE) return a;
  const out = new Uint8Array(NEAR_SIZE * NEAR_SIZE);
  for (let z = 0; z < NEAR_SIZE; z++) out.set(a.subarray(z * CHART_SIZE, z * CHART_SIZE + NEAR_SIZE), z * NEAR_SIZE);
  return out;
}

export function slotOf(id: string): WonderSlot | undefined {
  return SLOTS.find((s) => s.id === id);
}
