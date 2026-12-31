// The whole walled city's plan (World 27, on World 25's corner; docs/studio/areas/wonders/orders/04-the-walled-city.md): the wall all
// round the coast, the inner wall round the lighthouse's hill, the waters between, the quarters and what stands in each. Pure data, in
// the slot's own columns (chart = column + ORIGIN). Owner: World.
//
// Water runs along both sides of both walls, so a hole anywhere leads on: OUTER WALL, a moat, the quarters cut by canals and basins, a
// moat, INNER WALL, the lagoon, the hill. The corner toward home is ./plan.ts's own (CORNER, cornerLand).

import { BASIN, bend, clamp, CORNER, CORNER_TOWERS, cornerLand, hyp, inside, offLine, onRow, type P, ROW, WALL, wave, within } from './plan';

const at = (x: number, z: number): P => ({ x, z });
const list = (...n: number[]): P[] => Array.from({ length: n.length / 2 }, (_, i) => at(n[i * 2]!, n[i * 2 + 1]!));

/** The outer wall's line, closed: the corner's from its east end, then on down the west, along the south, up the east and back along the north. */
export const LINE: readonly P[] = [
  ...CORNER,
  ...list(29.5, 72, 24, 78, 22, 84, 22, 94, 26, 98, 26, 110, 19, 117, 19, 128, 24, 133, 34, 136, 38, 141, 36, 148, 29, 153, 30, 162, 38, 170, 48, 173, 54, 180, 54, 186, 62, 192),
  ...list(74, 192, 80, 186, 84, 180, 94, 179, 99, 184, 100, 194, 107, 200, 120, 200, 128, 194, 130, 184, 136, 180, 146, 181, 152, 187, 164, 187, 174, 181),
  ...list(180, 174, 190, 166, 196, 155, 196, 144, 189, 137, 182, 133, 181, 124, 187, 118, 198, 114, 202, 104, 200, 92, 192, 84, 182, 81, 178, 74, 179, 64, 184, 56, 182, 45),
  ...list(172, 37, 163, 36, 157, 40, 150, 38, 147, 30, 140, 21, 126, 17, 114, 17, 108, 22.5),
];
/** The inner wall's: close round the hill on the side toward home, and wide on the far side, where the lagoon and the greatest dome lie in it. */
export const INNER_LINE: readonly P[] = list(82.5, 83, 74, 94, 72, 104, 75, 121, 82, 135, 94, 146, 108, 155, 124, 161, 138, 160, 150, 153, 157, 142, 162, 126, 162, 110, 156, 96, 146, 84, 134, 76, 120, 71, 106, 72, 94, 74.5);

/** The middle of the slot, where the tower stands. */
export const C = 107.5;
/** Levels of each wall: its walk, its towers' guns. */
export const RINGS = { outer: { top: WALL.top, gun: WALL.gun }, inner: { top: 9, gun: 11 } } as const;
export type RingId = keyof typeof RINGS;

export interface Tower extends P {
  readonly id: string;
  readonly ring: RingId;
}
/** The outer wall's towers: the corner's eleven first, then on round, about a dozen columns apart. The save knows a tower by its number: only
 * ever add to the end. */
export const TOWERS: readonly Tower[] = [
  ...CORNER_TOWERS,
  ...list(24, 78, 22, 90, 26, 101, 23, 112, 19, 123, 24, 133, 38, 141, 36, 148, 30, 162, 38, 170, 48, 173, 54, 186, 62, 192, 74, 192, 84, 180, 94, 179, 99, 189, 107, 200, 120, 200, 128, 194, 132, 182, 146, 181, 152, 187, 166, 185, 176, 177, 186, 169, 193, 159, 196, 147, 189, 137, 181, 129, 187, 118, 198, 114, 202, 104, 200, 92, 192, 84, 178, 74, 179, 64, 184, 56, 178, 42, 168, 36, 157, 40, 148, 33, 140, 21, 129, 18, 117, 17, 108, 22, 94, 22),
].map((p, i) => ({ ...p, id: `tower-${i}`, ring: 'outer' }));
/** The inner wall's, numbered as they stand round it. */
export const INNER_TOWERS: readonly Tower[] = list(74, 94, 72, 104, 75, 121, 79, 129, 87, 139, 96, 147, 108, 155, 119, 159, 132, 160, 143, 156, 153, 148, 158, 136, 162, 126, 162, 110, 157, 99, 150, 89, 141, 80, 129, 74, 120, 71, 106, 72, 94, 74).map((p, i) => ({ ...p, id: `keep-${i}`, ring: 'inner' }));
export const ALL_TOWERS: readonly Tower[] = [...TOWERS, ...INNER_TOWERS];

// ── how far each column lies from either wall, worked out once ──
const ACROSS = 216;
interface Sheet {
  outer: Float32Array;
  inner: Float32Array;
  /** 1: within the outer wall's line; 2: within the inner's too. */
  side: Uint8Array;
}
let sheet: Sheet | null = null;
function sheets(): Sheet {
  if (sheet) return sheet;
  const s: Sheet = { outer: new Float32Array(ACROSS * ACROSS), inner: new Float32Array(ACROSS * ACROSS), side: new Uint8Array(ACROSS * ACROSS) };
  for (let z = 0; z < ACROSS; z++) for (let x = 0; x < ACROSS; x++) {
    const i = x + z * ACROSS;
    s.outer[i] = offLine(LINE, x, z, true);
    s.inner[i] = offLine(INNER_LINE, x, z, true);
    s.side[i] = within(LINE, x, z) ? (within(INNER_LINE, x, z) ? 2 : 1) : 0;
  }
  return (sheet = s);
}
const col = (x: number, z: number): number => x + z * ACROSS;
export const inSlot = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < ACROSS && z < ACROSS;
/** How far a column's middle is from a wall's line. */
export const fromWall = (ring: RingId, x: number, z: number): number => sheets()[ring][col(x, z)] ?? Infinity;
/** 0: outside; 1: in the city; 2: within the inner wall. */
export const sideOf = (x: number, z: number): number => (inSlot(x, z) ? sheets().side[col(x, z)]! : 0);
/** Which wall runs over a column, if either. */
export const wallAt = (x: number, z: number): RingId | null => (fromWall('outer', x, z) < WALL.half ? 'outer' : fromWall('inner', x, z) < WALL.half ? 'inner' : null);

// ── the waters: canals (their middle lines, nine columns wide or more), basins ──
export const WAY = 4.6;
/** (Derek 2026-12-29: "make the canals, passageways slightly wider so that a fleet could pass through") What every shore was drawn back by. */
export const WIDER = 3;
export const CANALS: readonly (readonly P[])[] = [
  list(147, 90, 158, 80, 172, 72), list(158, 122, 170, 126, 184, 129), list(131, 158, 132, 170, 128, 184), list(80, 131, 64, 143, 48, 156, 34, 160),
  // (The way round the arsenal, which stands close to the outer wall.)
  list(101, 155, 94, 164, 92, 174),
];
/** Wide water, where her largest ship comes about and fights: [x, z, radius]. */
export const BASINS: readonly (readonly [number, number, number])[] = [[99, 34, 11.5], [171, 128, 11], [56, 150, 11]];

// ── what stands in the quarters ──
/** The greatest dome, under the tower on the lagoon: the shield's generator is beneath it. */
export const GREATEST = { x: 137, z: 137, land: 4 } as const;
/** The long hall of the white quarter, its square before it. */
export const HALL = { x0: 104, z0: 53, x1: 120, z1: 59, land: 3 } as const;
/** The round arcade of the west, about its square; the southern dome. */
export const ARCADE = { x: 49, z: 134, r: 7, land: 3 } as const;
export const SOUTH_DOME = { x: 76, z: 164, land: 4 } as const;
/** Flat ground under the great buildings and before them: [x0, z0, x1, z1, level]. */
export const FLATS: readonly (readonly [number, number, number, number, number])[] = [[103, 52, 121, 67, 3], [146, 100, 146, 100, 0]];

export type PostKind = 'mirror' | 'flak' | 'mortar' | 'foundry' | 'prison';
export interface Post extends P {
  /** The outposts' own ids (../great-lighthouse.plan.ts OUTPOSTS), for the battle and the save. */
  readonly id: string;
  readonly kind: PostKind;
  /** Its ground's level and its flat ground's radius. */
  readonly land: number;
  readonly r: number;
  /** The columns its cannons stand in, and the level they stand on. */
  readonly guns: readonly P[];
  readonly gunLevel: number;
}
const post = (id: string, x: number, z: number): Post => {
  const kind = id.split('-')[0] as PostKind, g = (...n: number[]): P[] => list(...n).map((q) => at(x + q.x, z + q.z));
  switch (kind) {
    case 'mirror': return { id, kind, x, z, land: 3, r: 4.2, guns: [], gunLevel: 0 };
    case 'flak': return { id, kind, x, z, land: 3, r: 4.4, guns: g(-3, -3, 3, -3, 3, 3, -3, 3), gunLevel: 8 };
    case 'mortar': return { id, kind, x, z, land: 3, r: 4.4, guns: g(0, -2, 2, 1, -2, 1), gunLevel: 6 };
    case 'foundry': return { id, kind, x, z, land: 2, r: 8.2, guns: [], gunLevel: 0 };
    case 'prison': return { id, kind, x, z, land: 2, r: 7, guns: g(-5, -5, -5, 5), gunLevel: 9 };
  }
};
/** The ten outposts, each a landmark among the roofs. (None in the corner: it stays as it was played.) */
export const POSTS: readonly Post[] = [
  post('flak-1', 111, 40), post('mirror-1', 132, 38), post('mortar-1', 168, 55), post('prison-1', 180, 104), post('flak-2', 183, 152),
  post('mirror-2', 156, 170), post('foundry-1', 108, 173), post('flak-3', 70, 178), post('mirror-3', 60, 126), post('mortar-2', 48, 98),
];

export interface Hill extends P {
  readonly top: number;
  readonly step: number;
  /** A garden: trees, rocks and a few villas. */
  readonly garden?: true;
}
export const HILLS: readonly Hill[] = [
  { x: 178, z: 65, top: 6, step: 3.2 }, { x: 186, z: 112, top: 5, step: 3 }, { x: 72, z: 168, top: 5, step: 3 }, { x: 52, z: 166, top: 9, step: 2.6, garden: true }, { x: 154, z: 64, top: 9, step: 2.8, garden: true },
  { x: 158, z: 160, top: 7, step: 3 }, { x: 108, z: 178, top: 5, step: 3 }, { x: 60, z: 104, top: 7, step: 3 },
];
const COVES: readonly (readonly [number, number, number])[] = [[128, 66, 3], [108, 160, 3.2], [192, 96, 5], [36, 118, 4], [150, 178, 3.4], [118, 190, 4]];
/** Rocks in the waters and off the walls, a house or two on each, and bars of sand off the outer wall: palms. */
export const ROCKS: readonly (readonly [number, number, number])[] = [[150, 118, 2.4], [122, 150, 2.6], [210, 122, 2.4], [11, 110, 2.2]];
export const BARS: readonly (readonly [number, number, number, number])[] = [
  [14, 98, 1.8, 5], [27, 143, 4, 1.8], [40, 183, 5, 2.2], [88, 189, 4.2, 2.6], [140, 191, 5, 2], [190, 181, 3.4, 4.2], [206, 142, 1.8, 5], [190, 127, 3.6, 1.8], [189, 72, 3, 4.6], [197, 58, 2, 4.4], [160, 28, 5, 2], [100, 13, 5, 1.7],
];

/** Two outposts out on the water's edge, each on its neck of land. */
const NECKS: readonly (readonly P[])[] = [list(48, 98, 50, 109), list(70, 178, 73, 170)];
/** The ground a fort or the arsenal stands on beyond its round. */
const under = (p: Post, dx: number, dz: number): boolean => (p.kind === 'prison' && Math.abs(dx) <= 6 && Math.abs(dz) <= 6) || (p.kind === 'foundry' && Math.abs(dx) <= 8 && dz >= -5 && dz <= 6);

/** How far a column is in from the shores of the city beyond the corner (below 1: water). */
function shoreIn(x: number, z: number): number {
  let edge = Math.min(fromWall('outer', x, z) - 8 - WIDER - clamp(0.4 + bend(x - z, 0.9), 0, 2), fromWall('inner', x, z) - 7.8 - WIDER - clamp(0.4 + bend(x + z, 3.3), 0, 1.8));
  // (Across the water from the corner's own shores.)
  edge = Math.min(edge, hyp(Math.max(0, x - 87), Math.max(0, z - 89)) - 8.6 - 1.5 - clamp(0.6 + bend(x + z, 1.7), 0, 2.4));
  if (edge < 1) return edge;
  for (const c of CANALS) edge = Math.min(edge, offLine(c, x, z) - WAY + 0.8 - clamp(0.2 + bend(x * 1.3 - z, 2.6), 0, 1.4));
  for (const [bx, bz, r] of BASINS) edge = Math.min(edge, hyp(x - bx, z - bz) - r + 1);
  for (const [bx, bz, r] of COVES) edge = Math.min(edge, hyp(x - bx, z - bz) - r + 1);
  return edge;
}
/** Next to a column well in from the shore. */
const broad = (x: number, z: number): boolean => [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => shoreIn(x + i, z + j) >= 2.2));
/** The land's level at a column outside the island in the middle (0: water). `far`: columns from the lighthouse. */
export function cityLand(x: number, z: number, far: number): number {
  const was = cornerLand(x, z, far);
  if (was > 0) return was;
  if (hyp(x - GREATEST.x, z - GREATEST.z) < 11.4) return GREATEST.land;
  if (inside(x, z)) return 0;
  for (const [bx, bz, rx, rz] of BARS) if (hyp((x - bx) / rx, (z - bz) / rz) + 0.12 * Math.sin(Math.atan2(z - bz, x - bx) * 3 + bx) < 1) return 1;
  for (const [rx, rz, r] of ROCKS) {
    const d = hyp(x - rx, z - rz) + 0.35 * Math.sin(Math.atan2(z - rz, x - rx) * 3 + rx);
    if (d < r) return d < r - 1.1 ? 2 : 1;
  }
  if (sideOf(x, z) !== 1) return 0;
  for (const p of POSTS) if (hyp(x - p.x, z - p.z) <= p.r || under(p, x - p.x, z - p.z)) return p.land;
  // (The great buildings keep their ground, whatever the shores do.)
  if (hyp(x - ARCADE.x, z - ARCADE.z) <= ARCADE.r + 1.2) return ARCADE.land;
  if (hyp(x - SOUTH_DOME.x, z - SOUTH_DOME.z) <= 8.2) return SOUTH_DOME.land;
  if (x >= HALL.x0 - 1 && x <= HALL.x1 + 1 && z >= HALL.z0 - 1 && z <= HALL.z1 + 1) return HALL.land;
  for (const n of NECKS) if (offLine(n, x, z) < 3.2) return 2;
  const edge = shoreIn(x, z);
  // (No spits a column or two wide: a hull would catch on them.)
  if (edge < 1 || (edge < 2.2 && !broad(x, z))) return 0;
  for (const [x0, z0, x1, z1, y] of FLATS) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return y;
  let y = clamp(1 + Math.floor((edge + wave(x, z)) / 3.2), 1, 4);
  for (const h of HILLS) y = Math.max(y, Math.min(h.top - Math.floor((hyp(x - h.x, z - h.z) + wave(z, x)) / h.step), 1 + Math.floor((edge + wave(x, z)) / (h.garden ? 1.5 : 2.3))));
  return y;
}
/** On a garden hill. */
export const inGarden = (x: number, z: number): boolean => HILLS.some((h) => h.garden && hyp(x - h.x, z - h.z) < 12);

/** On a row of houses against a wall's inner side: the corner's, and here and there round the rest of the outer wall. */
export function rowAt(x: number, z: number): boolean {
  if (onRow(x, z)) return true;
  if (inside(x, z) || sideOf(x, z) !== 1) return false;
  // (None across from an outpost or a dome at the water's edge: her fleet passes there.)
  if (POSTS.some((p) => hyp(x - p.x, z - p.z) < p.r + 12) || hyp(x - SOUTH_DOME.x, z - SOUTH_DOME.z) < 20) return false;
  const d = fromWall('outer', x, z);
  return d >= WALL.half && d < ROW && Math.sin(Math.atan2(z - C, x - C) * 11 + 0.6) > -0.25;
}

/** (Derek 2026-12-29: "i want to blast through any part of the wall if i so please") How many times its own power a ball, a shell or a bomb of
 * hers has on what stands in the city: a hole an ironclad fits through takes about six balls. */
export const BITE = 1.6;
/** In the city, its walls and towers. */
export const inCity = (x: number, z: number): boolean => inSlot(Math.floor(x), Math.floor(z)) && (sideOf(Math.floor(x), Math.floor(z)) > 0 || fromWall('outer', Math.floor(x), Math.floor(z)) < 6);
/** A tower goes, whole, once a level of it has no more than this many of its nine columns standing. */
export const STANDS_ON = 5;
/** A column of a wall goes to the water once no more than this many of its levels stand: a bomb on the walk leaves no sill in her way. */
export const STUB = 3;
const underTower = (x: number, z: number): boolean => ALL_TOWERS.some((t) => Math.abs(t.x - x) <= 1 && Math.abs(t.z - z) <= 1);
/** Which stretch of a wall a column is in, towers and rows of houses with it: three towers' lengths each, numbered from 1; 255: the corner's shores; 0: none. The game
 * works the city out stretch by stretch (@/resolve/districts `setDistrictCuts`); they part where the stone changes its shade. */
const STRETCH = 3;
let stretches: Uint8Array | null = null;
/** (Platform 44) The stretches as the page's build worked them out (tools/bake-world.main.ts): a fifth of a second of a slow laptop's start. */
export function giveStretches(made: Uint8Array): void {
  if (made.length === ACROSS * ACROSS) stretches = made;
}
/** All of them, a number a column of the slot. */
export const allStretches = (): Uint8Array => (stretchOf(0, 0), stretches!);
export function stretchOf(x: number, z: number): number {
  if (!inSlot(x, z)) return 0;
  if (!stretches) {
    stretches = new Uint8Array(ACROSS * ACROSS);
    for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) {
      const ring = wallAt(i, j) ?? (rowAt(i, j) ? 'outer' : (ALL_TOWERS.find((t) => Math.abs(t.x - i) <= 1 && Math.abs(t.z - j) <= 1)?.ring ?? null));
      if (!ring) {
        // (The corner's own shores too: its rocks lie near the next quarter's.)
        if (inside(i, j)) stretches[col(i, j)] = 255;
        continue;
      }
      const of = ring === 'outer' ? TOWERS : INNER_TOWERS;
      stretches[col(i, j)] = 1 + (ring === 'outer' ? 0 : Math.ceil(TOWERS.length / STRETCH)) + Math.floor(of.reduce((a, t, k) => (hyp(t.x - i, t.z - j) < hyp(of[a]!.x - i, of[a]!.z - j) ? k : a), 0) / STRETCH);
    }
  }
  return stretches[col(x, z)]!;
}
/** (Platform 44) The walls' and the rows' columns as the page's build worked them out: with them nobody measures the walls till she comes near. */
let given: { walls: (P & { ring: RingId })[]; rows: { at: P; on: readonly P[] }[] } | null = null;
export const giveColumns = (made: NonNullable<typeof given>): void => void (given = made);
/** The walls' columns between their towers. */
export function wallColumns(): (P & { ring: RingId })[] {
  if (given) return given.walls;
  const out: (P & { ring: RingId })[] = [];
  for (let z = 0; z < ACROSS; z++) for (let x = 0; x < ACROSS; x++) {
    const ring = wallAt(x, z);
    if (ring && !underTower(x, z)) out.push({ x, z, ring });
  }
  return out;
}
/** The rows' columns, each with the two of the wall it leans on, the nearest: both down, it goes with them, house and all. */
export function rowColumns(): { at: P; on: readonly P[] }[] {
  if (given) return given.rows;
  const out: { at: P; on: readonly P[] }[] = [];
  for (let z = 0; z < ACROSS; z++) for (let x = 0; x < ACROSS; x++) {
    if (!rowAt(x, z)) continue;
    const near: { p: P; d: number }[] = [];
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (inSlot(x + i, z + j) && (wallAt(x + i, z + j) === 'outer' || underTower(x + i, z + j))) near.push({ p: at(x + i, z + j), d: hyp(i, j) });
    out.push({ at: at(x, z), on: near.sort((a, b) => a.d - b.d).slice(0, 2).map((q) => q.p) });
  }
  return out;
}
export { BASIN };
