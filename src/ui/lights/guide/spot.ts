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

/** (Home 06b2) The Flag stands at least this far from the fire, and from the wreck (columns). */
export const FLAG_CLEAR = 2.5, FLAG_FROM_WRECK = 3;
/** (Home 06b2) How far from the fire the Flag's square is looked for (columns). */
const FLAG_REACH = 14;

/**
 * (Home 06b2) The fire's own ground: every column reached on foot from the fire without crossing water or a
 * cliff (side by side at the fire's level, round whatever stands there), as column keys `x * 4096 + z`.
 * `hop` lets the walk take one level at a time (a terrace with no room left on it).
 */
export function fireGround(o: { fire: P2; level(x: number, z: number): number; built(x: number, z: number): boolean }, hop = 0): Set<number> {
  const fx = Math.floor(o.fire.x), fz = Math.floor(o.fire.z);
  const out = new Set<number>();
  const h0 = o.level(fx, fz);
  if (h0 <= 0) return out;
  const todo: P2[] = [{ x: fx, z: fz }];
  out.add(fx * 4096 + fz);
  while (todo.length) {
    const q = todo.pop()!;
    const h = o.level(q.x, q.z);
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = q.x + ax, z = q.z + az, k = x * 4096 + z;
      if (out.has(k) || Math.abs(x - fx) > FLAG_REACH || Math.abs(z - fz) > FLAG_REACH) continue;
      const hn = o.level(x, z);
      if (hn <= 0 || Math.abs(hn - h) > hop || (hop === 0 && hn !== h0) || o.built(x, z)) continue;
      out.add(k);
      todo.push({ x, z });
    }
  }
  return out;
}

/**
 * (Home 06b2) Where the Flag goes: on the fire's own ground (`fireGround`), the open square nearest the fire
 * that is FLAG_CLEAR columns from it: nothing standing on it or laid on it, no pencilled plot over it, clear
 * of the wreck, and flat. The most open first: nothing standing for two columns around and bare ground all
 * round it; then nothing standing beside it; then the square alone. Null: no such square (the hand shows none).
 */
export function flagSpot(o: {
  fire: P2;
  wreck: P2 | null;
  level(x: number, z: number): number;
  /** Something stands in this column (a house, a tree, a stall). */
  built(x: number, z: number): boolean;
  /** Something is laid on this column's ground (a path, a plaza, a garden). */
  laid(x: number, z: number): boolean;
  /** Kept for something else (a pencilled plot). */
  kept(x: number, z: number): boolean;
  /** The Flag may be planted in this column. */
  can(x: number, z: number): boolean;
}): P2 | null {
  const fx = Math.floor(o.fire.x), fz = Math.floor(o.fire.z);
  const around = (x: number, z: number, r: number, bad: (ax: number, az: number) => boolean): boolean => {
    for (let ax = -r; ax <= r; ax++) for (let az = -r; az <= r; az++) if ((ax || az) && bad(x + ax, z + az)) return false;
    return true;
  };
  for (const hop of [0, 1]) {
    const ground = fireGround(o, hop);
    const cands: (P2 & { d: number })[] = [];
    for (const k of ground) {
      const x = Math.floor(k / 4096), z = k % 4096;
      const d = Math.hypot(x - fx, z - fz);
      if (d < FLAG_CLEAR || o.built(x, z) || o.laid(x, z) || o.kept(x, z)) continue;
      if (o.wreck && Math.hypot(x - o.wreck.x, z - o.wreck.z) < FLAG_FROM_WRECK) continue;
      if (!o.can(x, z)) continue;
      cands.push({ x, z, d });
    }
    cands.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
    const h = (q: P2): number => o.level(q.x, q.z);
    // A roomy place (nothing built within two columns, plain level ground all round) if one lies within two
    // columns more than the nearest fair one (nothing built against it, level all round): the town can ring it.
    // Else the nearest fair one; else the square alone.
    const roomy = cands.find((q) => around(q.x, q.z, 2, (x, z) => o.built(x, z)) && around(q.x, q.z, 1, (x, z) => o.level(x, z) !== h(q) || o.laid(x, z) || o.kept(x, z)));
    const fair = cands.find((q) => around(q.x, q.z, 1, (x, z) => o.built(x, z) || o.level(x, z) !== h(q)));
    const q = roomy && (!fair || roomy.d <= fair.d + 2) ? roomy : fair ?? cands[0];
    if (q) return { x: q.x, z: q.z };
  }
  return null;
}
