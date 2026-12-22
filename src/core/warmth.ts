// How warm the Empire chart's sea is (World 10), told once for its map and water (src/render/worldmap.ts), the life in it
// (src/life/lights/sea/life/waters.ts) and the rules of what lives where. Pure.

/**
 * (World 10) How warm a region's water is: -1 cold, 0 temperate, 1 warm, a block of the chart (BLOCK_W columns) each,
 * read between their middles. The chart's own geography (src/world/big/geography/chains.ts): the north and east cold,
 * the west shallows, the Middle and the south warm.
 */
const WARMTH = [
  [0, 0, -1, -1],
  [1, 0, 0, -0.8],
  [1, 0.3, 1, -0.6],
  [-0.2, 0.6, 0.5, -0.5],
];
const BLOCK_W = 256;
export function waterWarmth(x: number, z: number): number {
  const n = WARMTH.length;
  const fx = Math.min(n - 1, Math.max(0, x / BLOCK_W - 0.5)), fz = Math.min(n - 1, Math.max(0, z / BLOCK_W - 0.5));
  const i = Math.min(n - 2, Math.floor(fx)), j = Math.min(n - 2, Math.floor(fz)), tx = fx - i, tz = fz - j;
  const s = (t: number): number => t * t * (3 - 2 * t);
  const a = WARMTH[j]![i]!, b = WARMTH[j]![i + 1]!, c = WARMTH[j + 1]![i]!, d = WARMTH[j + 1]![i + 1]!;
  const u = s(tx), v = s(tz);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
