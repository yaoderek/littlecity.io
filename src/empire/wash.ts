// (World 24) The light on the water that is hers: the whole home harbour from her first Dock on, and a band round the
// island of every place won. A wash is columns, never a disc: the harbour's is flooded through its water, an island's
// follows its shore. It lights the picture and lets her build there; nothing pays, is found or is raided for it
// (./light.ts `wash`). Pure.

export const WASH = {
  /** The harbour's water, this far by water from the bay's middle (from the cove, in a world drawn without a bay): out past its mouth. */
  bay: 50,
  /** The land round that water, this far in from it. */
  shore: 14,
  /** An island won: the water this far off its shore. */
  band: 7,
  /** Its land, this far overland from the light: a small island whole, of a great land what lies about it. */
  land: 60,
  /** …and never less than this far past a wide light's own edge (a wonder's). */
  past: 25,
  /** A light that reaches further than this needs no wash. */
  most: 200,
  /** A light with no reach given is of the land this near. */
  near: 8,
} as const;

/** The chart: columns a side, and each column's level (0: water). */
export interface Chart {
  size: number;
  height: ArrayLike<number>;
}

/**
 * Steps out from `from` (columns, at 0) over the columns `on` lets through, up to `far`: straight steps cost 1, slanting ones
 * √2, so that what is reached is round. One of `from` may start further out (a column and how far, in tenths). Each column
 * reached, with how far it is, in tenths.
 */
function flood(size: number, from: Iterable<number | readonly [number, number]>, far: number, on: (i: number) => boolean): Map<number, number> {
  const at = new Map<number, number>(), rings: number[][] = [];
  // (Tenths of a column: 10 and 14, a bucket each.)
  const put = (i: number, d: number): void => {
    if (d > far * 10 || (at.get(i) ?? Infinity) <= d) return;
    at.set(i, d);
    (rings[d] ??= []).push(i);
  };
  for (const f of from) {
    if (typeof f === 'number') put(f, 0);
    else put(f[0], f[1]);
  }
  for (let d = 0; d < rings.length; d++)
    for (const i of rings[d] ?? []) {
      if (at.get(i) !== d) continue;
      const x = i % size, z = (i - x) / size;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dz) || x + dx < 0 || z + dz < 0 || x + dx >= size || z + dz >= size) continue;
          const j = i + dx + dz * size;
          if (on(j)) put(j, d + (dx && dz ? 14 : 10));
        }
    }
  return at;
}

const column = (size: number, x: number, z: number): number => Math.max(0, Math.min(size - 1, Math.round(x))) + Math.max(0, Math.min(size - 1, Math.round(z))) * size;

/**
 * The home harbour: the bay's water and out past its mouth, the shores round it, and the rest of the home island with its
 * band, so that where the light ends it ends out on the water, never in a line across her own land.
 */
export function harbourWash(chart: Chart, landing: { fire: { x: number; z: number }; cove: { x: number; z: number }; bay?: { x: number; z: number } }): number[] {
  const { size, height } = chart, wet = (i: number): boolean => height[i] === 0;
  const mid = landing.bay ? column(size, landing.bay.x, landing.bay.z) : -1;
  const from = mid >= 0 && wet(mid) ? mid : column(size, landing.cove.x, landing.cove.z);
  const water = flood(size, [from], WASH.bay, wet);
  const shore = flood(size, water.keys(), WASH.shore, (i) => !wet(i) || water.has(i));
  return [...new Set([...shore.keys(), ...isleWash(chart, landing.fire)])];
}

/**
 * The land about a light (the island it stands on, and any other its own reach touches: its disc would end in a line
 * across that one), and the water round it. Empty: no land about it.
 */
export function isleWash({ size, height }: Chart, at: { x: number; z: number; reach?: number }): number[] {
  const dry = (i: number): boolean => height[i]! > 0;
  const reach = Math.max(WASH.near, at.reach ?? 0);
  // (The Great Lighthouse lights nearly the whole chart itself: walking it all was 0.6 s and 87 MB.)
  if (reach > WASH.most) return [];
  const about = flood(size, [column(size, at.x, at.z)], reach, () => true);
  const land = flood(size, [...about].filter(([i]) => dry(i)), Math.max(WASH.land, reach + WASH.past), dry);
  return [...flood(size, land.keys(), WASH.band, (i) => !dry(i) || land.has(i)).keys()];
}
