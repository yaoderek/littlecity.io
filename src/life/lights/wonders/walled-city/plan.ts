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

/** Behind the wall is water all along it, a ship's width and more: the harbour's basin on the north, a passage from it by the cove's corner
 * to the canal, and the canal round behind the headland and the west wall. Only a row of houses leans on the wall here and there, on a
 * quay ROW columns out from its line, and falls with it. */
export const BASIN = { x0: 62, z0: 24, x1: 92, z1: 37 } as const;
/** The harbour quarter begins here, east of the passage. */
export const PORT = 68;
export const ROW = 3.1;
/** The canal's south and east banks before they bend. */
const BANK = { z: 53, x: 41.5 } as const;
/** The bridge from the cove's row over the canal. */
export const BRIDGE = { x0: 52, x1: 53, z0: 43 } as const;

/** The grand dome's middle, the ground it stands on, and the white square before it. */
export const DOME = { x: 66, z: 66, r: 8.4, land: 5 } as const;
export const SQUARE = { x0: 69, z0: 50, x1: 79, z1: 55, land: 3 } as const;
/** The old town's hill: its middle and its top's level; a level lower every STEP columns out. */
export const HILL = { x: 52, z: 71, top: 9, step: 3.1 } as const;

/** Bars of sand off the wall, never against it: [x, z, along x, along z]. */
export const BARS: readonly (readonly [number, number, number, number])[] = [
  [53, 32.5, 4.6, 2.6], [37, 24, 5, 1.8], [24.5, 40, 1.9, 5.4], [24, 60, 1.7, 4.4], [72, 14, 4.2, 1.6],
];
/** Rocks off the open shores, a house or two on each: [x, z, radius]. */
export const ROCKS: readonly (readonly [number, number, number])[] = [
  [36.5, 74, 2.7], [38, 86, 3.2], [33.5, 81, 1.9], [91, 52, 2.4], [89.5, 45, 1.8], [70, 91, 2.2],
];
/** Small coves bitten out of the shores: [x, z, radius]. */
const COVES: readonly (readonly [number, number, number])[] = [[43, 63, 3.4], [47, 88, 4.4], [64, 90, 4.6], [85, 58, 3.8], [59, 55, 2.6]];

const wave = (x: number, z: number): number => 0.9 * Math.sin(x * 0.42 + 0.7) * Math.cos(z * 0.36) + 0.5 * Math.sin((x + z) * 0.31);
/** A shore's bends along it, about 3 columns either way. */
const bend = (t: number, s: number): number => 1.8 * Math.sin(t * 0.24 + s) + 1.1 * Math.sin(t * 0.53 + s * 2.3) + 0.6 * Math.sin(t * 1.15 + s * 3.1);
const within = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** How far a column is in from the city's shore (below 1: water). */
function ashore(x: number, z: number, far: number): number {
  const bank = z - BANK.z - within(1.4 + bend(x, 1), 0, 3.6);
  const north = Math.max(Math.min(z - 44, x - PORT + 1), bank);
  const west = x - BANK.x - within(1 + bend(z, 4), 0, 3.4);
  let edge = Math.min(north, west, 87 + 1.2 * bend(x, 2.2) - z, 85 + 1.2 * bend(z, 5.1) - x, far - 43 + 0.8 * bend(x - z, 0.4));
  for (const [cx, cz, r] of COVES) edge = Math.min(edge, hyp(x - cx, z - cz) - r + 1);
  return edge;
}
/** The land's level at a column of the corner (0: water). `far`: columns from the lighthouse. */
export function cornerLand(x: number, z: number, far: number): number {
  for (const [bx, bz, rx, rz] of BARS) if (hyp((x - bx) / rx, (z - bz) / rz) + 0.12 * Math.sin(Math.atan2(z - bz, x - bx) * 3 + bx) < 1) return 1;
  for (const [rx, rz, r] of ROCKS) {
    const d = hyp(x - rx, z - rz) + 0.35 * Math.sin(Math.atan2(z - rz, x - rx) * 3 + rx);
    if (d < r) return d < r - 1.1 ? 2 : 1;
  }
  if (far < 43 || !inside(x, z) || fromLine(x, z) < 5) return 0;
  if (hyp(x - DOME.x, z - DOME.z) < DOME.r + 1.6) return DOME.land;
  const edge = ashore(x, z, far);
  if (edge < 1) return 0;
  if (x >= SQUARE.x0 && x <= SQUARE.x1 && z >= SQUARE.z0 && z <= SQUARE.z1) return SQUARE.land;
  // It climbs from the quays toward the dome in low terraces, and the old town over them on its hill.
  const terrace = within(1 + Math.floor((edge + wave(x, z)) / 3.2), 1, DOME.land + 1);
  const hill = HILL.top - Math.floor((hyp(x - HILL.x, z - HILL.z) + wave(z, x)) / HILL.step);
  return Math.max(terrace, Math.min(hill, 1 + Math.floor((edge + wave(x, z)) / 2.3)));
}

/** (Derek 2026-12-29: "i want to blast through any part of the wall if i so please") How many times its own power a ball, a shell or a bomb of
 * hers has on what stands in the city: a hole an ironclad fits through takes about six balls. */
export const BITE = 1.6;
/** A tower goes, whole, once a level of it has no more than this many of its nine columns standing. */
export const STANDS_ON = 5;
/** A column of the wall goes to the water once no more than this many of its levels stand: a bomb on the walk leaves no sill in her way. */
export const STUB = 3;
/** The wall's columns between its towers. */
export function wallColumns(): P[] {
  const out: P[] = [];
  for (let z = 16; z < 72; z++) for (let x = 24; x < 86; x++) if (fromLine(x, z) < WALL.half && !TOWERS.some((t) => Math.abs(t.x - x) <= 1 && Math.abs(t.z - z) <= 1)) out.push({ x, z });
  return out;
}
/** On the row's quay: built on the water, against the wall's inner side. */
export const onRow = (x: number, z: number): boolean => x < BASIN.x0 - 3 && z < 66 && fromLine(x, z) >= WALL.half && fromLine(x, z) < ROW && inside(x, z);
/** The row's columns, each with the two of the wall it leans on, the nearest: both down, it goes with them, house and all. */
export function rowColumns(): { at: P; on: readonly P[] }[] {
  const wall = [...wallColumns(), ...TOWERS.flatMap((t) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => ({ x: t.x + i, z: t.z + j }))))], out: { at: P; on: readonly P[] }[] = [];
  for (let z = 16; z < 72; z++) for (let x = 24; x < 86; x++) if (onRow(x, z)) out.push({ at: { x, z }, on: [...wall].sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z)).slice(0, 2) });
  return out;
}
/** In the city, its wall and towers (chart columns; `ox`, `oz`: the slot's corner). */
export const inCity = (x: number, z: number): boolean => WALLED && x > 24 && z > 16 && x < 94 && z < 94;
