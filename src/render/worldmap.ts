// The one world's map (The Lights, design sections 8 and 13): drawn far enough back, the world gives way to
// itself seen from straight above, north up, edge to edge: a strategy game's map, not a sheet of paper.
// Pure: the land is worked out here as bytes (tested in Node); ./worldmap-pass.ts draws it on screen with
// the same mist over it as the 3D view's, so pushing the light outward visibly opens the map.
//
//   the land     the game's own colours: grass a step lighter on each terrace, sand, rock, the sea paler
//                along the coast and deeper out; the coast inked; hills as soft contour steps; woods as
//                clustered treetops; rivers and ponds as the sea; the player's buildings as small roofs,
//                paths and fields in their own colours
//   the mist     not here: the pass lays it from the mist's own field (./mist.ts), so the land is painted
//                whole and only painted again when the land or what stands on it changes
//   marks        home, each great light, each find seen, the far goal, a town's smoke: drawn by the pass (chartMarks)

import { keyX, keyZ } from '@/core/grid';
import { PALETTE, RAMPS } from '@/style/palette';

/** Pixels of the map a column. */
export const MAP_SCALE = 6;

type RGB = readonly [number, number, number];
const hex = (h: string): RGB => {
  const n = Number.parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** What stands on a column, for the map: nothing, a tree, a building (a roof), a path or plaza, a field or garden. */
export const COVER = { none: 0, tree: 1, roof: 2, path: 3, field: 4 } as const;

/** Kinds drawn as a roof from above (walls, fences, docks and stairs are left to the ground). */
const ROOFED = new Set(['house', 'tower', 'lighthouse', 'arch', 'marble', 'pillar', 'windmill', 'fountain', 'stall', 'cannon', 'flag']);

/** What stands on each column (COVER), from the town's resolved kinds (cell → kind) and its floors (cell → floor kind). */
export function coverOf(size: number, kinds: ReadonlyMap<number, string>, floors: ReadonlyMap<number, string>): Uint8Array {
  const out = new Uint8Array(size * size);
  // (A roof over a tree over a path or a field: the topmost thing seen from above.)
  const rank = [0, 2, 3, 1, 1];
  const put = (cell: number, k: number): void => {
    const x = keyX(cell), z = keyZ(cell);
    if (x < 0 || z < 0 || x >= size || z >= size) return;
    const i = x + z * size;
    if (rank[k]! >= rank[out[i]!]!) out[i] = k;
  };
  for (const [cell, f] of floors) put(cell, f === 'path' || f === 'plaza' ? COVER.path : COVER.field);
  for (const [cell, kind] of kinds) {
    if (kind === 'tree') put(cell, COVER.tree);
    else if (ROOFED.has(kind)) put(cell, COVER.roof);
  }
  return out;
}

/** Top materials (src/core/world.ts MAT, and generator 2's river). */
const SAND = 1, ROCK = 3, RIVER = 4;

export interface WorldMapInput {
  size: number;
  /** Ground height a column (0 the sea), row-major. */
  height: ArrayLike<number>;
  /** The top material a column (MAT), row-major; absent: grass on land. */
  material?: ArrayLike<number>;
  /** What stands on each column (COVER), row-major; absent: nothing. */
  cover?: ArrayLike<number>;
}

/** A mark on the map (drawn by the pass at a size in pixels): home, a great light, a find, the far goal. */
export interface ChartMark {
  x: number;
  z: number;
  kind: 'home' | 'great' | 'find' | 'goal' | 'smoke';
}
export const MAX_MARKS = 24;

/**
 * The marks: home (the landing's fire), each other great light, each find and the goal, at most MAX_MARKS
 * (home and the goal kept whatever else is dropped). A find shows only where it has been seen (the pass).
 */
export function chartMarks(input: {
  lights?: readonly { x: number; z: number; great?: boolean; id?: string }[];
  goal?: { x: number; z: number };
  finds?: readonly { x: number; z: number }[];
  smoke?: readonly { x: number; z: number }[];
}): ChartMark[] {
  const out: ChartMark[] = [];
  for (const l of input.lights ?? []) {
    // (Towns, Stage 3: a survivor town's own light is theirs, not a lamp of the player's: its roofs show.)
    if (l.id?.startsWith('town:')) continue;
    if (l.id === 'fire') out.unshift({ x: l.x + 0.5, z: l.z + 0.5, kind: 'home' });
    else if (l.great) out.push({ x: l.x + 0.5, z: l.z + 0.5, kind: 'great' });
  }
  for (const f of input.finds ?? []) out.push({ x: f.x + 0.5, z: f.z + 0.5, kind: 'find' });
  for (const f of input.smoke ?? []) out.push({ x: f.x + 0.5, z: f.z + 0.5, kind: 'smoke' });
  if (input.goal) out.push({ x: input.goal.x + 0.5, z: input.goal.z + 0.5, kind: 'goal' });
  if (out.length > MAX_MARKS) return [...out.slice(0, MAX_MARKS - 1), out[out.length - 1]!];
  return out;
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
  sea: hex(PALETTE.sea),
  seaDeep: hex(PALETTE.seaDeep),
  shallow: hex(PALETTE.shallow),
  leaf: hex(PALETTE.leaf),
  leafDark: hex(PALETTE.leafDark),
  path: hex(PALETTE.path),
  garden: hex(PALETTE.garden),
  roofs: RAMPS.roof.map(hex),
};

/**
 * Paints the map a few rows at a time (so it is ready before it is asked for and never costs one frame
 * much): RGBA, (size × MAP_SCALE) a side, row-major from the north-west corner, opaque.
 */
export function chartPainter(input: WorldMapInput): { readonly out: Uint8ClampedArray; step(rows: number): boolean } {
  const { size, height } = input;
  const S = MAP_SCALE, W = size * S;
  const out = new Uint8ClampedArray(W * W * 4);
  const N = size * size;
  const mat = input.material, cover = input.cover;
  const land = new Float32Array(N), deep = new Float32Array(N);
  for (let i = 0; i < N; i++) land[i] = height[i]! > 0 ? 1 : 0;
  // How far out to sea: the land blurred wide (1 at the shore, 0 well out).
  deep.set(land);
  blur(deep, size, 4);
  const col = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? -1 : x + z * size);
  const at = (f: ArrayLike<number>, x: number, z: number, out = 0): number => {
    const i = col(x, z);
    return i < 0 ? out : f[i]!;
  };
  const sm = (t: number): number => t * t * (3 - 2 * t);
  /** The slope of the last field smoothed (per pixel of the map), across and down. */
  let gX = 0, gZ = 0;
  /** A field (per column) between column middles, bilinear (a diagonal coast is a straight line, not a stair); its slope in gX, gZ. */
  const smooth = (f: (x: number, z: number) => number, x: number, z: number): number => {
    const fx = x - 0.5, fz = z - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
    const a = f(x0, z0), b = f(x0 + 1, z0), c = f(x0, z0 + 1), d = f(x0 + 1, z0 + 1);
    const k = a - b - c + d;
    gX = (b - a + k * tz) / S;
    gZ = (c - a + k * tx) / S;
    return a + (b - a) * tx + (c - a) * tz + k * tx * tz;
  };
  const landF = (x: number, z: number): number => at(land, x, z);
  // (Height over the sea, the sea counted as the shore's level so contours do not crowd the coast.)
  const hF = (x: number, z: number): number => Math.max(1, at(height, x, z, 0));
  const coverAt = (x: number, z: number): number => (cover ? at(cover, x, z) : 0);
  const coverF = (k: number) => (x: number, z: number): number => (coverAt(x, z) === k ? 1 : 0);
  const pathF = coverF(COVER.path), fieldF = coverF(COVER.field);
  // What is near each column (its own and the eight round it), so a pixel of open sea or plain grass asks
  // for nothing it cannot have: 1 the coast, 2 a change of height, 4 a roof, 8 a path, 16 a field, 32 a tree.
  const near = new Uint8Array(N);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      let f = 0;
      const l0 = land[x + z * size]!, h0 = height[x + z * size]!;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const i = col(x + dx, z + dz);
          if (i < 0) continue;
          if (land[i] !== l0) f |= 1;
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
  /** Distance (in pixels of the map) to where a smoothed field crosses `level`, from its value and its slope. */
  const iso = (f: (x: number, z: number) => number, x: number, z: number, level: number): number => {
    const v = smooth(f, x, z);
    return Math.abs(v - level) / Math.max(1e-4, Math.hypot(gX, gZ));
  };
  let row = 0;
  return {
    out,
    step(rows) {
      const end = Math.min(W, row + rows);
      for (let py = row; py < end; py++) {
        for (let pxi = 0; pxi < W; pxi++) {
          const x = (pxi + 0.5) / S, z = (py + 0.5) / S;
          const cx = Math.floor(x), cz = Math.floor(z), here = cx + cz * size;
          const o = (py * W + pxi) * 4;
          const nb = near[here]!;
          const v = nb & 1 ? smooth(landF, x, z) : land[here]!;
          const isLand = v > 0.5;
          let c: [number, number, number];
          if (isLand) {
            // Terraces: each a step lighter, read at the smoothed height so they follow the contours.
            const hs = nb & 2 ? smooth(hF, x, z) : Math.max(1, height[here]!);
            const step = Math.max(0, Math.round(hs) - 1);
            c = mix(C.grass, C.grassHigh, Math.min(1, step * 0.22));
            const m = mat ? mat[here]! : 2;
            if (m === SAND) c = mix(C.sand, c, 0.12);
            else if (m === ROCK) c = mix(c, C.rock, 0.75);
            // Hills: a soft ink line at each step.
            if (nb & 2 && hs > 1.5) {
              // (hs was smoothed just above: its slope is still in gX, gZ.)
              const fl = Math.floor(hs), g = Math.max(1e-4, Math.hypot(gX, gZ));
              const d = Math.min(Math.abs(hs - fl - 0.5), Math.abs(hs - fl + 0.5)) / g;
              c = mix(c, C.ink, 0.28 * (1 - sm(Math.min(1, Math.max(0, d - 0.3) / 0.9))));
            }
            // Paths and plazas, fields and gardens.
            if (nb & 16 && smooth(fieldF, x, z) > 0.5) c = mix(C.garden, c, 0.25);
            if (nb & 8 && smooth(pathF, x, z) > 0.5) c = mix(C.path, c, 0.1);
          } else {
            // The sea: pale along the coast, deeper out; rivers and ponds (water among land) pale too.
            const d = deep[here]!;
            const river = mat?.[here] === RIVER;
            c = d > 0.45 || river ? mix(C.sea, C.shallow, 0.55) : mix(C.seaDeep, C.sea, Math.min(1, d / 0.45));
          }
          // Woods: treetops, a disc a tree, shaded to the south-east, outlined where the wood ends.
          let td = 9;
          let tdx = 0, tdz = 0;
          if (nb & 32) for (let dz = -1; dz <= 1; dz++) {
            for (let dx = -1; dx <= 1; dx++) {
              const tx = cx + dx, tz = cz + dz;
              if (coverAt(tx, tz) !== COVER.tree) continue;
              const ox = tx + 0.35 + hash(tx, tz) * 0.3, oz = tz + 0.35 + hash(tz, tx + 7) * 0.3;
              const r = 0.52 + hash(tx + 3, tz) * 0.14;
              const dd = Math.hypot(x - ox, z - oz) / r;
              if (dd < td) {
                td = dd;
                tdx = (x - ox) / r;
                tdz = (z - oz) / r;
              }
            }
          }
          if (td < 1) {
            const shade = Math.max(0, (tdx + tdz) * 0.7);
            c = mix(C.leaf, C.leafDark, Math.min(1, 0.25 + shade * 0.8));
          }
          if (td < 1 && td > 1 - 1.2 / (S * 0.6)) c = mix(c, C.ink, 0.55);
          // Buildings: small roofs, outlined in ink where the block of them ends, the south half shaded.
          // Buildings: a small pitched roof a column (seen from above: the ridge across, the south slope in
          // shade), joined to the next where a building goes on, outlined in ink where it ends.
          if (nb & 4 && coverAt(cx, cz) === COVER.roof) {
            const u = x - cx, w = z - cz, m = 0.1;
            const roofAt = (dx: number, dz: number): boolean => coverAt(cx + dx, cz + dz) === COVER.roof;
            const l = roofAt(-1, 0) ? -1 : m, r = roofAt(1, 0) ? 2 : 1 - m, t = roofAt(0, -1) ? -1 : m, b = roofAt(0, 1) ? 2 : 1 - m;
            const d = Math.min(u - l, r - u, w - t, b - w) * S;
            if (d > 0) {
              c = mix(C.roofs[Math.floor(hash(cx, cz) * C.roofs.length) % C.roofs.length]!, C.ink, w > 0.5 ? 0.18 : 0);
              if (Math.abs(w - 0.5) * S < 0.45) c = mix(c, C.ink, 0.4);
              if (d < 1.1) c = mix(c, C.ink, 0.85);
            }
          }
          // The coast, inked: an even line about a pixel and a half wide.
          if (nb & 1 && iso(landF, x, z, 0.5) < 0.75) c = mix(c, C.ink, 0.7);
          out[o] = c[0];
          out[o + 1] = c[1];
          out[o + 2] = c[2];
          out[o + 3] = 255;
        }
      }
      row = end;
      return row >= W;
    },
  };
}

/** The map as RGBA bytes, (size × MAP_SCALE) a side, row-major from the north-west corner, all at once. */
export function worldMapPixels(input: WorldMapInput): Uint8ClampedArray {
  const p = chartPainter(input);
  p.step(input.size * MAP_SCALE);
  return p.out;
}
