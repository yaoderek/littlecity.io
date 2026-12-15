// Where the guide suggests the first roof: a flat, free square of land two or three columns from the fire, on
// the side away from the wreck (its cargo and spars lie between the two). Pure. Owner: Guide.

export interface P2 {
  x: number;
  z: number;
}

export function roofSpot(o: {
  fire: P2;
  wreck: P2 | null;
  /** The land's height in cells at a column (0: water, or off the world). */
  level(x: number, z: number): number;
  /** Nothing stands in this column and it may be built on. */
  free(x: number, z: number): boolean;
}): P2 | null {
  const fx = Math.floor(o.fire.x), fz = Math.floor(o.fire.z);
  const h = o.level(fx, fz);
  if (h <= 0) return null;
  let best: P2 | null = null;
  let bestScore = -Infinity;
  for (let dz = -3; dz <= 3; dz++)
    for (let dx = -3; dx <= 3; dx++) {
      const d = Math.hypot(dx, dz);
      if (d < 1.9 || d > 3.2) continue;
      const x = fx + dx, z = fz + dz;
      if (o.level(x, z) !== h || !o.free(x, z)) continue;
      // Flat all round, so the house does not hang over a bank or the water.
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, az]) => o.level(x + ax!, z + az!) !== h)) continue;
      const away = o.wreck ? Math.hypot(x - o.wreck.x, z - o.wreck.z) : 0;
      const score = away - Math.abs(d - 2.2) * 2;
      if (score > bestScore) {
        bestScore = score;
        best = { x, z };
      }
    }
  return best;
}
