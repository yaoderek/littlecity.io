// The walled city round the Great Lighthouse, as numbers (World 25; docs/studio/areas/wonders/orders/04-the-walled-city.md): where its
// wall runs, its towers, its waters and how high its land lies. Pure data, in the slot's own columns. Owner: World.
//
// So far only its corner toward home (north-west of the tower): from the harbour's end on the east round the cove and the headland,
// down the west side.
//
// Whatever is hit breaks, down to the water, so nothing within a few columns of the wall is land: the wall stands in the sea, and
// behind it stand the harbour's basin, the canal, or quays built on the water with houses on them.

/** The city stands in place of the last ring (../great-lighthouse.plan.ts): no gates, no citadels, no drawn walls. */
export const WALLED: boolean = true;

export interface P {
  readonly x: number;
  readonly z: number;
}

/** The line the wall runs along (its middle; the wall is two columns thick), from the east. */
export const LINE: readonly P[] = [
  { x: 82, z: 22.5 }, { x: 62, z: 22.5 }, { x: 60.5, z: 24 }, { x: 60.5, z: 38 }, { x: 58, z: 40.5 }, { x: 47, z: 40.5 }, { x: 44.5, z: 38 },
  { x: 44.5, z: 32 }, { x: 43, z: 30.5 }, { x: 38, z: 30.5 }, { x: 31.5, z: 37 }, { x: 31.5, z: 52 }, { x: 29.5, z: 54 }, { x: 29.5, z: 68 },
];
/** Its towers, all alike: three columns square, a gun under each red cap. */
export const TOWERS: readonly P[] = [
  { x: 82, z: 22 }, { x: 72, z: 22 }, { x: 61, z: 23 }, { x: 60, z: 31 }, { x: 59, z: 40 }, { x: 46, z: 40 }, { x: 44, z: 31 }, { x: 35, z: 33 }, { x: 31, z: 43 }, { x: 30, z: 54 }, { x: 29, z: 67 },
];
/** Levels: the wall's walk, a tower's gun, the storeys of its open top and its cap. */
export const WALL = { half: 1.05, top: 6, gun: 8, open: 2, cap: 1 } as const;

const hyp = Math.hypot;
/** How far a column's middle is from the wall's line. */
export function fromLine(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < LINE.length; i++) {
    const a = LINE[i]!, b = LINE[i + 1]!, dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, hyp(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}
/** The city's side of the wall: within the wall's line closed round by its two open ends. */
export function inside(x: number, z: number): boolean {
  const ring = [...LINE, { x: 29.5, z: 92 }, { x: 92, z: 92 }, { x: 92, z: 22.5 }];
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!, b = ring[j]!;
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd;
  }
  return odd;
}

/** The harbour's basin behind the north wall, and the canal: along behind the cove and the headland, then down behind the west wall. */
export const BASIN = { x0: 62, z0: 24, x1: 92, z1: 37 } as const;
export const CANAL = { z0: 46, z1: 53, x0: 35, x1: 42 } as const;
/** The canal's arm into the headland begins here, so a hole in the headland's wall comes out on water too. */
export const INLET = 34;
/** The bridge over the canal, on the street up from the cove's quay. */
export const BRIDGE = { x0: 52, x1: 53 } as const;

/** The grand dome's middle, the ground it stands on, and the white square before it. */
export const DOME = { x: 66, z: 66, r: 8.4, land: 5 } as const;
export const SQUARE = { x0: 60, z0: 53, x1: 72, z1: 57, land: 3 } as const;

/** Bars of sand off the wall, never against it: [x, z, along x, along z]. */
export const BARS: readonly (readonly [number, number, number, number])[] = [
  [53, 32.5, 4.6, 2.6], [37, 24, 5, 1.8], [24.5, 40, 1.9, 5.4], [24, 60, 1.7, 4.4], [72, 14, 4.2, 1.6],
];

const wave = (x: number, z: number): number => 0.9 * Math.sin(x * 0.42 + 0.7) * Math.cos(z * 0.36) + 0.5 * Math.sin((x + z) * 0.31);
/** The land's level at a column of the corner (0: water). `far`: columns from the lighthouse. */
export function cornerLand(x: number, z: number, far: number): number {
  for (const [bx, bz, rx, rz] of BARS) if (hyp((x - bx) / rx, (z - bz) / rz) + 0.12 * Math.sin(Math.atan2(z - bz, x - bx) * 3 + bx) < 1) return 1;
  if (far < 44 || !inside(x, z) || fromLine(x, z) < 5) return 0;
  if (z <= CANAL.z1 + (x > 60 ? -9 : 0) || x <= CANAL.x1) return 0;
  const south = 84 + wave(x, z) * 1.6 - z, east = 86 + wave(z, x) * 1.6 - x, edge = Math.min(south, east, (far - 44) * 1.1, z - (x > 60 ? 44 : 53), x - CANAL.x1);
  if (edge < 1) return edge > 0 ? 1 : 0;
  if (hyp(x - DOME.x, z - DOME.z) < DOME.r + 1.6) return DOME.land;
  if (x >= SQUARE.x0 && x <= SQUARE.x1 && z >= SQUARE.z0 && z <= SQUARE.z1) return SQUARE.land;
  // It climbs from the quays toward the dome in low terraces.
  return Math.max(1, Math.min(DOME.land + 1, 1 + Math.floor((edge + wave(x, z)) / 3.2)));
}
