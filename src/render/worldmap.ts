// The one world's map (The Lights, design sections 8 and 13): drawn far enough back, the world gives way to
// itself seen from straight above, north up, edge to edge, drawn as the game draws it (art-2 fix 1). Pure:
// the land is worked out here as bytes (tested in Node); ./worldmap-pass.ts draws it on screen with the
// same mist over it as the 3D view's, and ./mapmarks.ts the marks and the boat over that.
//
//   coasts      smoothed from the square columns (a cubic B-spline of land and sea, so corners round off
//               by about half a column and a stair of columns becomes a wavering shore, as the 3D land's
//               outline is drawn); the smoothed value is kept in alpha so the pass inks the coast one even,
//               wobbling line about a pixel and a half wide at any zoom
//   the sea     the game's shallow tone along the shore with a thread of foam, deeper out; rivers and
//               ponds the shallow tone
//   hills       each terrace a step toward grassHigh, a soft ink line at its lip and a band of cliff
//               earth on its south and east faces (the faces the 3D view shows)
//   woods       treetops as the game's crowns: a round leaf blob a tree, lit from the north-west, shaded
//               south-east, outlined in ink, a shadow on the grass
//   buildings   a small drawn roof a building column in its building's own roof colour, eaves over the
//               walls, the ridge across, the south slope in shade, outlined where the building ends
//
// Painted once whole and then only where the land or what stands on it changed (`dirtyRect`).

import { keyX, keyZ } from '@/core/grid';
import { PALETTE, RAMPS } from '@/style/palette';

/** Pixels of the map a column (a chart of up to 512 columns a side; see mapScale). */
export const MAP_SCALE = 8;
/**
 * (Platform 17b) Pixels of the map a column on a chart of `size` columns a side. The Empire's 1024 chart at 8 was an
 * 8192 × 8192 picture: a 268 MB buffer (and as much again, and its mipmaps, on the graphics card), about 2 s of
 * painting and a 54 ms upload. At 4 it is a quarter of all that; at its nearest the map shows a column at about 9
 * screen pixels, so it is a little softer up close and the same from further out.
 */
export function mapScale(size: number): number {
  return size > 512 ? 4 : MAP_SCALE;
}
/** Where the smoothed land (alpha / 255) is land: a little under a half, so a lone rock stays a rock. */
export const COAST_AT = 0.42;

type RGB = readonly [number, number, number];
const hex = (h: string): RGB => {
  const n = Number.parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** What stands on a column, for the map: nothing, a tree, a building (a roof), a path or plaza, a field or garden. */
export const COVER = { none: 0, tree: 1, roof: 2, path: 3, field: 4 } as const;

/** Kinds drawn as a roof from above (walls, fences, docks and stairs are left to the ground). */
const ROOFED = new Set(['house', 'tower', 'lighthouse', 'arch', 'marble', 'pillar', 'windmill', 'fountain', 'stall', 'cannon', 'flag', 'monument']);

/** A string's hash, 0 to 2^32. */
function strHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * What stands on each column (COVER) and, under a roof, which of the roof colours its building has: from the
 * town's resolved kinds (cell → kind), its floors (cell → floor kind) and which structure a cell is part of.
 */
export function coverOf(
  size: number,
  kinds: ReadonlyMap<number, string>,
  floors: ReadonlyMap<number, string>,
  structureAt?: ReadonlyMap<number, string | number>,
): { cover: Uint8Array; tone: Uint8Array } {
  const cover = new Uint8Array(size * size), tone = new Uint8Array(size * size);
  // (A roof over a tree over a path or a field: the topmost thing seen from above.)
  const rank = [0, 2, 3, 1, 1];
  const put = (cell: number, k: number): number => {
    const x = keyX(cell), z = keyZ(cell);
    if (x < 0 || z < 0 || x >= size || z >= size) return -1;
    const i = x + z * size;
    if (rank[k]! >= rank[cover[i]!]!) {
      cover[i] = k;
      return i;
    }
    return -1;
  };
  for (const [cell, f] of floors) put(cell, f === 'path' || f === 'plaza' ? COVER.path : COVER.field);
  for (const [cell, kind] of kinds) {
    if (kind === 'tree') put(cell, COVER.tree);
    else if (ROOFED.has(kind)) {
      const i = put(cell, COVER.roof);
      const sid = structureAt?.get(cell);
      if (i >= 0) tone[i] = (sid === undefined ? strHash(`${keyX(cell)},${keyZ(cell)}`) : strHash(String(sid))) % RAMPS.roof.length;
    }
  }
  return { cover, tone };
}

/** Top materials (src/core/world.ts MAT, and generator 2's river). */
const SAND = 1, ROCK = 3;

export interface WorldMapInput {
  size: number;
  /** Ground height a column (0 the sea), row-major. */
  height: ArrayLike<number>;
  /** The top material a column (MAT), row-major; absent: grass on land. */
  material?: ArrayLike<number>;
  /** What stands on each column (COVER), row-major; absent: nothing. */
  cover?: ArrayLike<number>;
  /** Under a roof, its building's roof colour (an index into RAMPS.roof). */
  tone?: ArrayLike<number>;
  /**
   * (World 09, Empire's chart) How shallow the water is a column (0 deep, 255 a shoal): with it the sea is drawn as
   * a chart's, deep blue far out and pale turquoise over the shelves and shoals. Absent: the sea as it always was.
   */
  shelf?: ArrayLike<number>;
}

/** A column's hash, 0 to 1. */
function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Three passes of a box blur of radius r (columns) over a size × size field, the edge column repeated. */
function blur(f: Float32Array, size: number, r: number): void {
  const line = new Float32Array(size), tmp = new Float32Array(size), n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const step = axis === 0 ? 1 : size;
      for (let l = 0; l < size; l++) {
        const base = axis === 0 ? l * size : l;
        for (let i = 0; i < size; i++) line[i] = f[base + i * step]!;
        let acc = 0;
        for (let i = -r; i <= r; i++) acc += line[i < 0 ? 0 : i >= size ? size - 1 : i]!;
        for (let i = 0; i < size; i++) {
          tmp[i] = acc / n;
          const add = i + r + 1, drop = i - r;
          acc += line[add >= size ? size - 1 : add]! - line[drop < 0 ? 0 : drop]!;
        }
        for (let i = 0; i < size; i++) f[base + i * step] = tmp[i]!;
      }
    }
  }
}

const C = {
  ink: hex(PALETTE.ink),
  grass: hex(PALETTE.grass),
  grassHigh: hex(PALETTE.grassHigh),
  sand: hex(PALETTE.sand),
  rock: hex(PALETTE.rock),
  cliff: hex(PALETTE.dirtDark),
  sea: hex(PALETTE.sea),
  seaDeep: hex(PALETTE.seaDeep),
  shallow: hex(PALETTE.shallow),
  foam: hex(PALETTE.foam),
  leaf: hex(PALETTE.leaf),
  leafDark: hex(PALETTE.leafDark),
  leafLight: hex('#b8de92'),
  path: hex(PALETTE.path),
  garden: hex(PALETTE.garden),
  roofs: RAMPS.roof.map(hex),
  // (World 09) The chart's sea: the open deep a step bluer than the game's sea, the shelves its shallow tone turned
  // toward turquoise. Both within the water's own ramp (never grey).
  far: hex('#7fb4e6'),
  shelf: hex('#bfe9e8'),
  shoal: hex('#d3f2ea'),
  // (World 10) The chart's high ground: bare rock lit pale, the highest tops near white; light from the north-west
  // warm, the shade a soft violet (never grey).
  crag: hex('#d9ccb8'),
  top: hex('#f6f1e6'),
  sun: hex('#fff6e2'),
  shade: hex('#7d6f8c'),
};

/**
 * (World 10) The chart's water by depth, deep to shoal (DEPTH_BANDS stops), in the three waters of the regions: cold
 * (the northern and eastern seas: darker, bluer), temperate (blue-green), warm (turquoise lagoons and banks). Soft
 * and within the game's watercolour blues; never grey.
 */
const WATERS = {
  cold: ['#5c8cc4', '#6798cb', '#77a9d6', '#8bbcdf', '#a4d0e6', '#c2e3ee'].map(hex),
  mild: ['#6198d4', '#6ca6dc', '#7cb8e0', '#8ccbe0', '#a5dde3', '#c6eeea'].map(hex),
  warm: ['#629edb', '#68b2e0', '#70c6df', '#84d8da', '#a6e9db', '#cff7e8'].map(hex),
};
/** The depth (0 the deep, 1 the surface) at which each band of WATERS begins. */
const DEPTH_BANDS = [0, 0.3, 0.55, 0.7, 0.84, 0.93];
/** (World 10) The chart's waters and their bands, for the 3D sea's own (./index.ts, shaders/surface.ts SEA_DEPTH). */
export const CHART_WATERS: { readonly ramps: readonly (readonly RGB[])[]; readonly bands: readonly number[] } = { ramps: [WATERS.cold, WATERS.mild, WATERS.warm], bands: DEPTH_BANDS };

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

/** (World 10) The chart's water at depth `s` (0 deep, 1 surface) and warmth `w`, into `out`: banded, the bands soft-edged. */
export function chartWater(s: number, w: number, out: number[]): void {
  let band = 0;
  for (let i = 1; i < DEPTH_BANDS.length; i++) band += Math.min(1, Math.max(0, (s - DEPTH_BANDS[i]!) / 0.025 + 0.5));
  const i0 = Math.min(DEPTH_BANDS.length - 2, Math.floor(band)), t = band - i0;
  const pick = (ramp: RGB[]): [number, number, number] => {
    const a = ramp[i0]!, b = ramp[i0 + 1]!;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const m = pick(WATERS.mild), o = w < 0 ? pick(WATERS.cold) : pick(WATERS.warm), k = Math.min(1, Math.abs(w));
  for (let c = 0; c < 3; c++) out[c] = m[c]! + (o[c]! - m[c]!) * k;
}

/** Cubic B-spline weights for t in [0, 1): the four columns round a point. */
function bspline(t: number, w: number[]): void {
  const t2 = t * t, t3 = t2 * t;
  w[0] = (1 - 3 * t + 3 * t2 - t3) / 6;
  w[1] = (4 - 6 * t2 + 3 * t3) / 6;
  w[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6;
  w[3] = t3 / 6;
}

/** The world prepared once for painting (what is near each column, how deep the sea is). */
export interface ChartWorld {
  readonly input: WorldMapInput;
  readonly near: Uint8Array;
  readonly deep: Float32Array;
}

/** What is near each column (its own and the eight round it): 1 the coast, 2 a change of height, 4 a roof, 8 a path, 16 a field, 32 a tree. */
function nearOf(input: WorldMapInput, near: Uint8Array, x0 = 0, z0 = 0, x1 = input.size, z1 = input.size): void {
  const { size, height, cover } = input;
  // (Platform 17) A sea column with no land within two and nothing standing within one is 0: counted for the whole
  // rect at once (running sums along rows, then down columns), so only the columns by land or cover are looked
  // round one by one (the open sea is most of a big world's million: 50 ms a whole map before).
  const ax = Math.max(0, x0), az = Math.max(0, z0), bx = Math.min(size, x1), bz = Math.min(size, z1);
  const w = bx - ax, d = bz - az;
  if (w <= 0 || d <= 0) return;
  /** Per rect column: land within two (5 × 5), and anything standing within one (3 × 3). */
  const busy = new Uint8Array(w * d);
  const rowLand = new Uint8Array(w), rowCover = new Uint8Array(w);
  const landRows: Uint8Array[] = [], coverRows: Uint8Array[] = [];
  for (let z = az - 2; z < bz + 2; z++) {
    const lr = new Uint8Array(w), cr = new Uint8Array(w);
    if (z >= 0 && z < size) {
      const row = z * size;
      for (let x = ax; x < bx; x++) {
        let l = 0, c = 0;
        for (let xx = Math.max(0, x - 2); xx <= Math.min(size - 1, x + 2); xx++) {
          if (height[row + xx]! > 0) l = 1;
          if (cover && xx >= x - 1 && xx <= x + 1 && cover[row + xx]! !== 0) c = 1;
        }
        lr[x - ax] = l;
        cr[x - ax] = c;
      }
    }
    landRows.push(lr);
    coverRows.push(cr);
  }
  for (let z = az; z < bz; z++) {
    rowLand.fill(0);
    rowCover.fill(0);
    for (let k = -2; k <= 2; k++) {
      const lr = landRows[z - az + 2 + k]!, cr = coverRows[z - az + 2 + k]!;
      for (let i = 0; i < w; i++) {
        rowLand[i]! |= lr[i]!;
        if (k >= -1 && k <= 1) rowCover[i]! |= cr[i]!;
      }
    }
    for (let i = 0; i < w; i++) busy[i + (z - az) * w] = rowLand[i]! | rowCover[i]!;
  }
  for (let z = az; z < bz; z++) {
    for (let x = ax; x < bx; x++) {
      if (!busy[x - ax + (z - az) * w] && !(height[x + z * size]! > 0)) {
        near[x + z * size] = 0;
        continue;
      }
      let f = 0;
      const l0 = height[x + z * size]! > 0, h0 = height[x + z * size]!;
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, zz = z + dz;
          if (xx < 0 || zz < 0 || xx >= size || zz >= size) {
            if (l0) f |= 1;
            continue;
          }
          const i = xx + zz * size;
          if (height[i]! > 0 !== l0) f |= 1;
          if (Math.abs(dx) > 1 || Math.abs(dz) > 1) continue;
          if (height[i] !== h0 && height[i]! > 0 && h0 > 0) f |= 2;
          const k = cover ? cover[i]! : 0;
          if (k === COVER.roof) f |= 4;
          else if (k === COVER.path) f |= 8;
          else if (k === COVER.field) f |= 16;
          else if (k === COVER.tree) f |= 32;
        }
      }
      near[x + z * size] = f;
    }
  }
}

/**
 * Prepares a world for painting. `was` (the world painted before, same land) keeps its sea depth, and (Platform 16)
 * what is near each column away from where the two differ: a district coming in on the big world is worked out
 * where it changed, not over all of the map's million columns.
 */
export function chartWorld(input: WorldMapInput, was?: ChartWorld | null): ChartWorld {
  const { size, height } = input;
  let near: Uint8Array;
  // What is near a column reads two columns round it; dirtyRect's margin (3) covers that.
  const rect = was && was.input.size === size ? dirtyRect(was.input, input) : undefined;
  if (rect === null) near = was!.near;
  else if (rect) {
    near = was!.near.slice();
    nearOf(input, near, ...rect);
  } else {
    near = new Uint8Array(size * size);
    nearOf(input, near);
  }
  let deep: Float32Array;
  if (was && was.input.size === size && was.input.height === height) deep = was.deep;
  else {
    deep = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) deep[i] = height[i]! > 0 ? 1 : 0;
    blur(deep, size, 4);
  }
  return { input, near, deep };
}

/** The columns (x0, z0 to x1, z1, end exclusive) where two worlds differ, with a margin for what reaches across; null if none. */
export function dirtyRect(a: WorldMapInput, b: WorldMapInput, margin = 3): [number, number, number, number] | null {
  if (a.size !== b.size) return [0, 0, b.size, b.size];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  const differs = (p?: ArrayLike<number>, q?: ArrayLike<number>, i = 0): boolean => (p === q ? false : (p?.[i] ?? 0) !== (q?.[i] ?? 0));
  const all = a.height !== b.height || a.material !== b.material;
  for (let i = 0; i < b.size * b.size; i++) {
    if (!(differs(a.cover, b.cover, i) || differs(a.tone, b.tone, i) || (all && (differs(a.height, b.height, i) || differs(a.material, b.material, i))))) continue;
    const x = i % b.size, z = (i - x) / b.size;
    x0 = Math.min(x0, x);
    z0 = Math.min(z0, z);
    x1 = Math.max(x1, x + 1);
    z1 = Math.max(z1, z + 1);
  }
  if (x0 === Infinity) return null;
  return [Math.max(0, x0 - margin), Math.max(0, z0 - margin), Math.min(b.size, x1 + margin), Math.min(b.size, z1 + margin)];
}

/**
 * Paints the map a few rows at a time into `out` (RGBA, (size × mapScale(size)) a side, row-major from the
 * north-west corner; alpha the smoothed land for the coast's ink), within `rect` (columns) or all of it; with
 * `local`, `out` is the rect alone.
 * `step` returns true once done; `rows()` the pixel rows painted so far (for the texture's update ranges).
 * (Tiles T4) `scale`: pixels a column other than the map's own (a coarse tile of the chart's pyramid painted at its own
 * size, ./tiles/image-tiles.ts), with at most `maxSS` samples a side a pixel.
 */
export function chartPainter(
  world: ChartWorld,
  out?: Uint8ClampedArray,
  rect?: [number, number, number, number],
  local = false,
  scale?: number,
  maxSS = Infinity,
): { readonly out: Uint8ClampedArray; readonly rect: [number, number, number, number]; step(rows: number): boolean } {
  const { input, near, deep } = world;
  const { size, height } = input;
  const S = scale ?? mapScale(size), W = size * S;
  const r = rect ?? [0, 0, size, size];
  // (Platform 17b) `local`: `out` is the rect's pixels alone ((rect's width × S) a row), not the whole map's.
  const ox = local ? r[0] * S : 0, oy = local ? r[1] * S : 0, OW = local ? (r[2] - r[0]) * S : W;
  const px = out ?? new Uint8ClampedArray(local ? OW * (r[3] - r[1]) * S * 4 : W * W * 4);
  const mat = input.material, cover = input.cover, tone = input.tone, shelf = input.shelf;
  const land = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : height[x + z * size]! > 0 ? 1 : 0);
  const hgt = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 1 : Math.max(1, height[x + z * size]!));
  const coverAt = (x: number, z: number): number => (cover && x >= 0 && z >= 0 && x < size && z < size ? cover[x + z * size]! : 0);
  const wx = [0, 0, 0, 0], wz = [0, 0, 0, 0];
  /** The land smoothed by a cubic B-spline through column middles: 0 sea, 1 land. */
  const smoothLand = (x: number, z: number): number => {
    const fx = x - 0.5, fz = z - 0.5, ix = Math.floor(fx), iz = Math.floor(fz);
    bspline(fx - ix, wx);
    bspline(fz - iz, wz);
    let v = 0;
    for (let j = 0; j < 4; j++) {
      let row = 0;
      for (let i = 0; i < 4; i++) row += wx[i]! * land(ix - 1 + i, iz - 1 + j);
      v += wz[j]! * row;
    }
    return v;
  };
  /** Height between column middles (bilinear), and its slope (per column) in gX, gZ. */
  let gX = 0, gZ = 0;
  const smoothH = (x: number, z: number): number => {
    const fx = x - 0.5, fz = z - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
    const a = hgt(x0, z0), b = hgt(x0 + 1, z0), c = hgt(x0, z0 + 1), d = hgt(x0 + 1, z0 + 1);
    const k = a - b - c + d;
    gX = b - a + k * tz;
    gZ = c - a + k * tx;
    return a + (b - a) * tx + (c - a) * tz + k * tx * tz;
  };
  const sm = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  // (Platform 17b) On a chart painted at fewer pixels a column than MAP_SCALE (the 1024 chart: 4), a pixel near a
  // terrace's lip, a tree or a roof is the mean of the MAP_SCALE picture's pixels it covers (2 × 2), so the crowns stay
  // round and the inked lines as thin as they were: the old map seen a step further back. Elsewhere one sample.
  const ss = Math.max(1, Math.min(maxSS, S < MAP_SCALE ? MAP_SCALE / S : 1));
  /** Pixels a column of the picture the look is drawn for (line widths are in these). */
  const P = S * ss;
  /** What near a column asks for more than one sample: a terrace's lip, a roof, a tree. */
  const SUB = 2 | 4 | 32;
  let c: [number, number, number] = [0, 0, 0];
  const water = [0, 0, 0];
  /** One sample's colour (left in `c`) and its smoothed land (returned), at (x, z) in column (cx, cz). */
  const shade = (x: number, z: number, cx: number, cz: number, here: number, nb: number): number => {
    const v = nb & 1 ? smoothLand(x, z) : land(cx, cz);
    if (v >= COAST_AT) {
      // Terraces: each a step lighter, read at the smoothed height so they follow the contours.
      gX = gZ = 0;
      const hs = nb & 2 ? smoothH(x, z) : hgt(cx, cz);
      const level = Math.max(0, Math.round(hs) - 1);
      c = mix(C.grass, C.grassHigh, Math.min(1, level * 0.24));
      const m = mat ? mat[here]! : 2;
      if (m === SAND) c = mix(C.sand, c, 0.1);
      else if (m === ROCK) c = mix(c, C.rock, 0.7);
      if (shelf) {
        // (World 10) The chart's mountains: the rock paler as it climbs, the highest tops near white; and every
        // slope shaded as a relief map is, lit from the north-west.
        if (m === ROCK) c = mix(c, C.crag, sm((hs - 6) / 6) * 0.8);
        c = mix(c, C.top, sm((hs - 13.5) / 2.5) * 0.6);
        const lit = Math.max(-1, Math.min(1, -(gX + gZ) * 0.55));
        c = lit > 0 ? mix(c, C.sun, lit * 0.45) : mix(c, C.shade, -lit * 0.5);
      }
      if (nb & 2 && hs > 1.05) {
        // The lip of a terrace: where the height crosses a half-step. Below it, on the south and east
        // (the slope runs up to the north or the west), a band of cliff earth; along it, a soft ink line.
        const fl = Math.floor(hs - 0.5) + 0.5;
        const lip = hs - fl < fl + 1 - hs ? fl : fl + 1;
        const g = Math.max(1e-4, Math.hypot(gX, gZ));
        const d = Math.abs(hs - lip) / g;
        // (Higher to the west or the north: this is an east or south face.)
        const faces = gX < -0.05 || gZ < -0.05;
        if (hs < lip && faces && d < 0.26) c = mix(c, C.cliff, 0.85);
        c = mix(c, C.ink, (shelf ? 0.4 - 0.25 * sm((hs - 3) / 5) : 0.4) * (1 - sm((d * P - 0.4) / 1.0)));
      }
      if (nb & 16) {
        const fv = coverAt(cx, cz) === COVER.field;
        if (fv) c = mix(c, C.garden, 0.75);
      }
      if (nb & 8 && coverAt(cx, cz) === COVER.path) {
        const u = x - cx, w = z - cz;
        const l = coverAt(cx - 1, cz) === COVER.path ? 0 : 0.18, rr = coverAt(cx + 1, cz) === COVER.path ? 1 : 0.82;
        const t = coverAt(cx, cz - 1) === COVER.path ? 0 : 0.18, b = coverAt(cx, cz + 1) === COVER.path ? 1 : 0.82;
        if (u > l && u < rr && w > t && w < b) c = mix(c, C.path, 0.9);
      }
    } else {
      // The sea: deeper out; along the shore the game's shallow tone, and a thread of foam at the edge.
      const d = deep[here]!;
      if (shelf) {
        // The chart's sea: depth read between column middles, drawn in three soft bands as a chart's
        // soundings are (the deep, the shelf, the shoal), a little wash between.
        const fx = x - 0.5, fz = z - 0.5, x0 = Math.max(0, Math.floor(fx)), z0 = Math.max(0, Math.floor(fz));
        const x1 = Math.min(size - 1, x0 + 1), z1 = Math.min(size - 1, z0 + 1), tx = Math.min(1, Math.max(0, fx - x0)), tz = Math.min(1, Math.max(0, fz - z0));
        const a = shelf[x0 + z0 * size]!, b = shelf[x1 + z0 * size]!, e = shelf[x0 + z1 * size]!, g = shelf[x1 + z1 * size]!;
        const s = (a + (b - a) * tx + (e - a) * tz + (a - b - e + g) * tx * tz) / 255;
        // (World 10) Banded by depth, in the region's own water.
        chartWater(s, waterWarmth(x, z), water);
        c = [water[0]!, water[1]!, water[2]!];
      } else c = mix(C.seaDeep, C.sea, Math.min(1, d / 0.35));
      if (nb & 1) {
        c = mix(c, C.shallow, sm((v - 0.04) / 0.22) * 0.85);
        c = mix(c, C.foam, sm((v - (COAST_AT - 0.07)) / 0.05) * 0.8);
      } else if (land(cx, cz) === 0 && d > 0.5) c = mix(c, C.shallow, 0.6);
    }
    // Woods: a crown a tree, round, lit from the north-west, shaded south-east, outlined, a shadow.
    if (nb & 32) {
      let td = 9, tdx = 0, tdz = 0, sd = 9;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = cx + dx, tz = cz + dz;
          if (coverAt(tx, tz) !== COVER.tree) continue;
          const ox = tx + 0.4 + hash(tx, tz) * 0.2, oz = tz + 0.4 + hash(tz, tx + 7) * 0.2;
          const rad = 0.5 + hash(tx + 3, tz) * 0.12;
          const dd = Math.hypot(x - ox, z - oz) / rad;
          if (dd < td) {
            td = dd;
            tdx = (x - ox) / rad;
            tdz = (z - oz) / rad;
          }
          sd = Math.min(sd, Math.hypot(x - ox - 0.18, z - oz - 0.2) / rad);
        }
      }
      if (td >= 1 && sd < 1 && v >= COAST_AT) c = mix(c, C.ink, 0.16);
      if (td < 1) {
        const lightness = -(tdx + tdz) * 0.7;
        c = lightness > 0.25 ? mix(C.leaf, C.leafLight, Math.min(1, (lightness - 0.25) * 1.6)) : mix(C.leaf, C.leafDark, Math.min(1, (0.25 - lightness) * 0.9));
        if (td > 1 - 1.1 / (P * 0.55)) c = mix(c, C.ink, 0.7);
      }
    }
    // Buildings: a small pitched roof a building column, in its building's colour, joined to the next
    // column of the same building, eaves a little over the walls, outlined in ink where it ends.
    if (nb & 4) {
      const roofAt = (dx: number, dz: number): boolean => coverAt(cx + dx, cz + dz) === COVER.roof;
      // (The eaves: a pixel or so past the column, so a one-column house reads as a roof, not a dot.)
      let best = -9, bx = 0, bz = 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!roofAt(dx, dz)) continue;
          const kx = cx + dx, kz = cz + dz, e = 0.14;
          const l = roofAt(dx - 1, dz) ? kx - 1 : kx - e, rr = roofAt(dx + 1, dz) ? kx + 2 : kx + 1 + e;
          const t = roofAt(dx, dz - 1) ? kz - 1 : kz - e, b = roofAt(dx, dz + 1) ? kz + 2 : kz + 1 + e;
          const d = Math.min(x - l, rr - x, z - t, b - z);
          if (d > best) {
            best = d;
            bx = kx;
            bz = kz;
          }
        }
      }
      if (best > 0) {
        const ti = tone ? tone[bx + bz * size]! : Math.floor(hash(bx, bz) * C.roofs.length);
        const w = z - bz;
        c = mix(C.roofs[ti % C.roofs.length]!, C.ink, w > 0.5 ? 0.2 : 0);
        if (Math.abs(w - 0.5) * P < 0.55) c = mix(c, C.ink, 0.45);
        if (best * P < 1.1) c = mix(c, C.ink, 0.85);
      }
    }
    return v;
  };
  let row = r[1] * S;
  const end = r[3] * S;
  return {
    out: px,
    rect: r,
    step(rows) {
      const stop = Math.min(end, row + rows);
      for (let py = row; py < stop; py++) {
        for (let pxi = r[0] * S; pxi < r[2] * S; pxi++) {
          const x = (pxi + 0.5) / S, z = (py + 0.5) / S;
          const cx = Math.floor(x), cz = Math.floor(z), here = cx + cz * size;
          const o = ((py - oy) * OW + pxi - ox) * 4;
          const nb = near[here]!;
          let v: number;
          if (ss > 1 && nb & SUB) {
            let r0 = 0, g0 = 0, b0 = 0;
            v = 0;
            for (let j = 0; j < ss; j++) {
              for (let i = 0; i < ss; i++) {
                v += shade((pxi * ss + i + 0.5) / P, (py * ss + j + 0.5) / P, cx, cz, here, nb);
                r0 += c[0];
                g0 += c[1];
                b0 += c[2];
              }
            }
            const n = ss * ss;
            v /= n;
            c = [r0 / n, g0 / n, b0 / n];
          } else v = shade(x, z, cx, cz, here, nb);
          px[o] = c[0];
          px[o + 1] = c[1];
          px[o + 2] = c[2];
          px[o + 3] = Math.round(Math.min(1, Math.max(0, v)) * 255);
        }
      }
      row = stop;
      return row >= end;
    },
  };
}

/** The map as RGBA bytes, (size × mapScale(size)) a side, row-major from the north-west corner, all at once. */
export function worldMapPixels(input: WorldMapInput): Uint8ClampedArray {
  const p = chartPainter(chartWorld(input));
  p.step(input.size * mapScale(input.size));
  return p.out;
}
