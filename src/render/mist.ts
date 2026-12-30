// The mist over the one world (The Lights, design section 6; docs/lights/CONTRACTS.md, the view). Pure:
// no Three.js, tested in Node. The view takes the Light owner's mask (a byte a column: 0 unknown, 1 seen,
// 2 clear) and draws from the field made here (shaders/composite.ts, LIGHT_MIST):
//
//   r  the light's edge, far: how far a column's middle is from the border of the clear columns (the very
//      cells the player may build on), signed (inside negative), 1/EDGE_SCALE of a column a step about 128
//   a  the light's edge, near: 255 on a clear column, 0 on another. Within a column of the border the
//      shaders measure to the clear columns' squares themselves (edgeAt), so the mist's edge is exactly
//      the border, corners and all; then the mist comes on over just over half a column outside it
//      (edgeClear: no ruled line, no slow fade; Derek, 2026-12-09: "the border line isn't actually the
//      border line")
//   g  explored (seen), soft: 1 where the boat or the light's edge has seen. There the mist is lifted to a
//      thin veil (VEIL): the sea, the coasts and what stands there in their own colours, a little paler;
//      the bank between explored and unexplored is about two columns (Derek, 2026-12-09: "boats should
//      blaze a path outwards"). Only g changes as she sails: `seenPatch` works it out where it changed.
//   b  the lamplight: the light's own glow spilling a little way out into the mist (wider and softer)
//
// A field is made again only when the mask's version changes. Nothing in it moves but the light's front
// as it spreads (revealOf, below; the view blends the field before and after it on the card).

import { SLOTS, slotBox } from '@/world/big/chart';
import { isFilming } from './sea-storm';
import { bakedNoise, MIST_CELLS } from './shaders/baked-noise';

/** Columns over which the explored ground's edge softens (the light's own edge is EDGE_IN to EDGE_OUT). */
export const SEEN_SOFT = 2;
/** How much of the mist still lies over explored ground, by day and at night (unexplored is 1). */
export const VEIL_DAY = 0.32;
/**
 * How much cloud lies over explored open water (Derek, 2026-12-09: "ships still don't part the fog at all"):
 * none to speak of. The veil tells the player's land from land that is not theirs; water needs no telling, so
 * her track is a road of bright open sea through the cloud.
 */
export const VEIL_WATER = 0.035;
export const VEIL_NIGHT = 0.4;
/**
 * (Sea 25, Derek 2026-12-16: "Exploring an area via boat should light it up somewhat ... clear the haze a bit. It's not
 * buildable, nor in your kingdom yet, but it should still be shown.") The sea she has explored past lit water: the
 * third state between the mist and lit water. A thin bright haze in the cloud's own sunlit tone lies over it (this
 * much of it by the lit edge, `far` out where the sea is darkest), so her voyages leave a lighter lane through the
 * bank. (Before, it was the dark water's umber and plum laid deep: her track read as a dark stain.) At a helm the
 * dark water is still laid round her, `round` columns (full within the first, gone by the second): her lamp's warning.
 * On the map (./worldmap-pass.ts) the haze over it is `map`: the map draws the sea in its own colours.
 *
 * (Sea 33, Derek 2026-12-18: "you should continuously clear ways of light as you explore.") Made stronger: the haze is
 * thin enough that the sea she has sailed shows in its own colour through it (`near` by the lit edge, `far` out where
 * the sea is darkest), still a shade softer than lit water so lit and explored differ; on the map `map`.
 */
export const SEEN_SEA = { near: 0.42, far: 0.52, round: [24, 44], map: 0.14 } as const;
/** Seconds newly explored ground takes to come out of the mist. */
export const SEEN_EASE = 0.4;
/**
 * (Sea 49) What the field holds of a column seen, of one in an area discovered (1): between the two the haze goes. The
 * shaders read the first as wholly seen (mistSeen), and the rest of the way as discovered (mistKnown).
 */
export const SEEN_SHARE = 0.6;
/** (Sea 49) How much of the veil and the haze is left over an area discovered. */
export const KNOWN_VEIL = 0.1;
const seenShare = (b: number): number => (b === 0 ? 0 : b === 1 ? SEEN_SHARE : 1);
/** Steps of the edge's distance a column (in r, about 128). */
export const EDGE_SCALE = 16;
/**
 * The light's edge as a bank of cloud (Derek, 2026-12-09: "a little bit more gradient and a little bit more
 * rounded ... take inspiration from Sky with their use of clouds"): the edge's distance is read smoothed
 * over EDGE_ROUND columns round a point (corners rounded off), the mist comes on from EDGE_IN to EDGE_OUT
 * columns from the border (a gradient about a column and three quarters, a few wisps over the first column
 * inside), its outline billowing by up to EDGE_WOBBLE either way: the half-way stays within three quarters of
 * a column of the border.
 */
export const EDGE_IN = -0.75;
export const EDGE_OUT = 0.95;
export const EDGE_WOBBLE = 0.22;
export const EDGE_ROUND = 1.1;
/** (Platform 33) Columns outside the light's edge from which the bank is all one: nothing in the shaders tells further from it. */
export const MIST_WHOLE = 5.5;
/** Columns over which the old field softened the light's edge (kept for the spread's reach). */
const CLEAR_SOFT = 3;
/** Columns the lamplight spills out into the mist. */
export const GLOW_SOFT = 6;

/** Three passes of a box blur of radius `r` over a size × size field (close to a Gaussian), in place. */
function blur(f: Float32Array, size: number, r: number): void {
  if (r <= 0) return;
  const line = new Float32Array(size), tmp = new Float32Array(size);
  const n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const step = axis === 0 ? 1 : size;
      for (let l = 0; l < size; l++) {
        const base = axis === 0 ? l * size : l;
        for (let i = 0; i < size; i++) line[i] = f[base + i * step]!;
        // Past the world's edge counts as the edge column (the edge never brightens or darkens).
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

/** A smooth, seeded wobble (0 to 1) for the mist bank along the world's edge. */
function wobble(x: number, z: number): number {
  const hash = (a: number, b: number): number => {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/**
 * The world never ends where it can be seen (art-0 fix 1): within EDGE_MIST columns of its edge no light
 * clears the mist, and from there it may thin out to clear over EDGE_SOFT more, along a bank that wanders
 * (so the world's square never shows as a ruled line). Past the edge the shaders draw mist as deep as it gets.
 */
export const EDGE_MIST = 1.5;
export const EDGE_SOFT = 2.5;
/** How much light the world's edge lets through at (x, z) (column middles): 0 at the edge, 1 well inside. */
export function edgeOpen(size: number, x: number, z: number): number {
  const d = Math.min(x, z, size - x, size - z);
  // (Platform 41: further in than the bank ever wanders it is 1: no wobble is worked out for the whole sea.)
  if (d >= EDGE_MIST + EDGE_SOFT + 1.2) return 1;
  // (The band forced under cloud is the last five columns or so: sailing near the edge still opens water.)
  const w = (wobble(x * 0.11, z * 0.11) - 0.5) * 1.6 + (wobble(x * 0.31 + 17, z * 0.31) - 0.5) * 0.8;
  const t = Math.min(1, Math.max(0, (d + w - EDGE_MIST) / EDGE_SOFT));
  return t * t * (3 - 2 * t);
}

/** Squared distances to the nearest feature (0) along a line, Felzenszwalb's lower envelope; in place. */
function edt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, zz: Float64Array): void {
  let k = 0;
  v[0] = 0;
  zz[0] = -Infinity;
  zz[1] = Infinity;
  for (let q = 1; q < n; q++) {
    if (f[q] === Infinity) continue;
    if (f[v[k]!] === Infinity) {
      v[k] = q;
      continue;
    }
    let s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    while (s <= zz[k]!) {
      k--;
      s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    }
    k++;
    v[k] = q;
    zz[k] = s;
    zz[k + 1] = Infinity;
  }
  if (f[v[0]!] === Infinity) {
    for (let q = 0; q < n; q++) d[q] = Infinity;
    return;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (zz[k + 1]! < q) k++;
    d[q] = (q - v[k]!) * (q - v[k]!) + f[v[k]!]!;
  }
}

/** Distance from each column's middle to the nearest column where `is` is true (columns; Infinity if none). */
function distanceTo(size: number, is: (i: number) => boolean): Float64Array {
  const g = new Float64Array(size * size);
  for (let i = 0; i < size * size; i++) g[i] = is(i) ? 0 : Infinity;
  const f = new Float64Array(size), d = new Float64Array(size), v = new Int32Array(size), zz = new Float64Array(size + 1);
  for (let pass = 0; pass < 2; pass++) {
    const step = pass === 0 ? 1 : size;
    for (let l = 0; l < size; l++) {
      const base = pass === 0 ? l * size : l;
      for (let i = 0; i < size; i++) f[i] = g[base + i * step]!;
      edt1(f, size, d, v, zz);
      for (let i = 0; i < size; i++) g[base + i * step] = d[i]!;
    }
  }
  for (let i = 0; i < size * size; i++) g[i] = Math.sqrt(g[i]!);
  return g;
}

/**
 * The light's edge, per column: the signed distance (columns, negative inside) from its middle to the
 * border of the clear columns. A clear column beside a misted one is -0.5, the misted one +0.5: read
 * between their middles, the border lies exactly between them.
 */
export function edgeDistance(size: number, clear: (i: number) => boolean): Float32Array {
  const toClear = distanceTo(size, clear), toMist = distanceTo(size, (i) => !clear(i));
  const out = new Float32Array(size * size);
  const lim = 127 / EDGE_SCALE;
  for (let i = 0; i < size * size; i++) {
    const d = clear(i) ? -(Math.min(toMist[i]!, lim + 1) - 0.5) : Math.min(toClear[i]!, lim + 1) - 0.5;
    out[i] = Math.max(-lim, Math.min(lim, d));
  }
  return out;
}

/** How clear the mist is at a signed distance `d` from the border (as the shaders turn it: 1 inside, 0 under mist). */
export function edgeClear(d: number): number {
  const t = Math.min(1, Math.max(0, (d - EDGE_IN) / (EDGE_OUT - EDGE_IN)));
  return 1 - t * t * (3 - 2 * t);
}

/** The far edge distance the field holds at a point (columns), read between column middles as the GPU reads it. */
function farEdgeAt(field: Uint8Array, size: number, x: number, z: number): number {
  const fx = Math.min(size - 1, Math.max(0, x - 0.5)), fz = Math.min(size - 1, Math.max(0, z - 0.5));
  const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(size - 1, x0 + 1), z1 = Math.min(size - 1, z0 + 1);
  const tx = fx - x0, tz = fz - z0;
  const r = (xx: number, zz: number): number => field[(zz * size + xx) * 4]!;
  const v = (r(x0, z0) * (1 - tx) + r(x1, z0) * tx) * (1 - tz) + (r(x0, z1) * (1 - tx) + r(x1, z1) * tx) * tz;
  return (v - 128) / EDGE_SCALE;
}

/** The six points round a point the edge is smoothed over (EDGE_ROUND away, a hexagon), and its own, twice. */
const ROUND_AT: readonly [number, number][] = [0, 1, 2, 3, 4, 5].map((k) => [Math.cos((k * Math.PI) / 3) * EDGE_ROUND, Math.sin((k * Math.PI) / 3) * EDGE_ROUND]);

/** The signed distance (columns, inside negative) from the border at a point, smoothed, as the shaders work it out. */
export function edgeAt(field: Uint8Array, size: number, x: number, z: number): number {
  let sum = 2 * farEdgeAt(field, size, x, z);
  for (const [dx, dz] of ROUND_AT) sum += farEdgeAt(field, size, x + dx, z + dz);
  return sum / 8;
}

/**
 * The field the view uploads (RGBA bytes, size × size, row-major like the mask): r the light's edge
 * (edgeDistance, about 128), g seen, b the lamplight.
 */
/** The field made over the whole map (mistField's own way, and its reference in the tests). */
export function mistFieldWhole(size: number, bytes: Uint8Array): Uint8Array {
  const clearOf = new Uint8Array(size * size), seen = new Float32Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = z * size + x;
      const b = bytes[i] ?? 0;
      seen[i] = seenShare(b);
      // (Within the world's misty edge no light clears: the border is drawn where the player may build.)
      if (b === 2 && edgeOpen(size, x + 0.5, z + 0.5) >= 0.5) clearOf[i] = 1;
    }
  }
  const edge = edgeDistance(size, (i) => clearOf[i] === 1);
  const glow = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) glow[i] = clearOf[i]!;
  blur(glow, size, GLOW_SOFT);
  blur(seen, size, SEEN_SOFT);
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = i % size, z = (i - x) / size;
    const open = edgeOpen(size, x + 0.5, z + 0.5);
    out[i * 4] = Math.max(0, Math.min(255, Math.round(128 + edge[i]! * EDGE_SCALE)));
    out[i * 4 + 1] = Math.round(Math.max(clearOf[i]!, seen[i]! * open) * 255);
    out[i * 4 + 2] = Math.round(Math.min(1, glow[i]! * 2) * open * 255);
    out[i * 4 + 3] = clearOf[i] ? 255 : 0;
  }
  return out;
}

/**
 * The field's explored channel (g) worked out again round `changed` (the columns that changed, x0, z0, x1, z1,
 * end exclusive) as far as the change reaches, from the mask, in place: the same as mistField gives there, for a change of what is seen only (the
 * clear columns the same). Returns the rectangle written.
 */
export function seenPatch(size: number, bytes: Uint8Array, field: Uint8Array, changed: readonly [number, number, number, number], of: MistRect = [0, 0, size, size]): [number, number, number, number] {
  // (What a change reaches: the blur's three passes. Worked in a window that far again round it.)
  const reach = 3 * SEEN_SOFT, m = 3 * SEEN_SOFT + 1;
  const rect = [changed[0] - reach, changed[1] - reach, changed[2] + reach, changed[3] + reach];
  const wx0 = Math.max(0, rect[0]! - m), wz0 = Math.max(0, rect[1]! - m), wx1 = Math.min(size, rect[2]! + m), wz1 = Math.min(size, rect[3]! + m);
  const w = wx1 - wx0, h = wz1 - wz0;
  const f = new Float32Array(w * h);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) f[z * w + x] = seenShare(bytes[(z + wz0) * size + x + wx0] ?? 0);
  // The same blur as mistField's (three box passes, the world's edge repeated), on the window only.
  const r = SEEN_SOFT, n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const len = axis === 0 ? w : h, lines = axis === 0 ? h : w;
      const line = new Float32Array(len), tmp = new Float32Array(len);
      for (let l = 0; l < lines; l++) {
        const at = (i: number): number => (axis === 0 ? l * w + i : i * w + l);
        for (let i = 0; i < len; i++) line[i] = f[at(i)]!;
        let acc = 0;
        for (let i = -r; i <= r; i++) acc += line[i < 0 ? 0 : i >= len ? len - 1 : i]!;
        for (let i = 0; i < len; i++) {
          tmp[i] = acc / n;
          const add = i + r + 1, drop = i - r;
          acc += line[add >= len ? len - 1 : add]! - line[drop < 0 ? 0 : drop]!;
        }
        for (let i = 0; i < len; i++) f[at(i)] = tmp[i]!;
      }
    }
  }
  // (Platform 35: `of`: the field is of these columns alone, and only they are written.)
  const x0 = Math.max(of[0], rect[0]!), z0 = Math.max(of[1], rect[1]!), x1 = Math.min(of[2], rect[2]!), z1 = Math.min(of[3], rect[3]!), wide = of[2] - of[0];
  for (let z = z0; z < z1; z++) {
    for (let x = x0; x < x1; x++) {
      const i = (z - of[1]) * wide + x - of[0];
      const clear = field[i * 4 + 3]! > 127 ? 1 : 0;
      field[i * 4 + 1] = Math.round(Math.max(clear, f[(z - wz0) * w + x - wx0]! * edgeOpen(size, x + 0.5, z + 0.5)) * 255);
    }
  }
  return [x0, z0, x1, z1];
}

/** Columns of the map: x0, z0, x1, z1, the end exclusive. */
export type MistRect = readonly [number, number, number, number];

/** The columns seenPatch and patchField write for a change of the mask within a rectangle. */
const grown = (size: number, [x0, z0, x1, z1]: MistRect, by: number): MistRect => [Math.max(0, x0 - by), Math.max(0, z0 - by), Math.min(size, x1 + by), Math.min(size, z1 + by)];
export const seenRect = (size: number, changed: MistRect): MistRect => grown(size, changed, 3 * SEEN_SOFT);
export const patchRect = (size: number, changed: MistRect): MistRect => grown(size, changed, REACH);

/** The explored channel (g) of `from` copied into `into` within `rect` (fields of one size): what is explored never waits for a light's front. */
export function exploredInto(size: number, into: Uint8Array, from: Uint8Array, rect: MistRect): void {
  const [x0, z0, x1, z1] = rect;
  for (let z = z0; z < z1; z++) for (let i = (z * size + x0) * 4 + 1, end = (z * size + x1) * 4; i < end; i += 4) into[i] = from[i]!;
}

/** The columns where two masks differ (end exclusive), whether any of them changed being clear, and where those are (`lit`); null if none. */
export function maskChange(size: number, a: Uint8Array, b: Uint8Array): { rect: [number, number, number, number]; clear: boolean; lit: [number, number, number, number] } | null {
  let x0 = size, z0 = size, x1 = -1, z1 = -1, clear = false;
  let lx0 = size, lz0 = size, lx1 = -1, lz1 = -1;
  const columns = (from: number, to: number): void => {
    for (let i = from; i < to; i++) {
      if (a[i] === b[i]) continue;
      const x = i % size, z = (i - x) / size;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
      if ((a[i] === 2) === (b[i] === 2)) continue;
      clear = true;
      if (x < lx0) lx0 = x;
      if (x > lx1) lx1 = x;
      if (z < lz0) lz0 = z;
      if (z > lz1) lz1 = z;
    }
  };
  // (Platform 33) Four columns at a time: nearly all of the chart is the same, and it is asked at every stretch of sea explored.
  const n = size * size, fours = a.byteOffset % 4 === 0 && b.byteOffset % 4 === 0 ? n >> 2 : 0;
  const a4 = new Uint32Array(a.buffer, fours ? a.byteOffset : 0, fours), b4 = new Uint32Array(b.buffer, fours ? b.byteOffset : 0, fours);
  for (let i = 0; i < fours; i++) if (a4[i] !== b4[i]) columns(i * 4, i * 4 + 4);
  columns(fours * 4, n);
  return x1 < 0 ? null : { rect: [x0, z0, x1 + 1, z1 + 1], clear, lit: [lx0, lz0, lx1 + 1, lz1 + 1] };
}

/**
 * How much mist lies over a point, as the shaders lay it (MIST_GLSL mistCover, without the light's own
 * clearing): `seen` the field's explored value there (0 to 1), `edge` the distance from the build border
 * (edgeAt), `drift` the bank's irregularity (-0.15 to 0.15).
 */
export function mistCoverOf(seen: number, edge: number, night: number, drift = 0, water = 0): number {
  const sm = (a: number, b: number, v: number): number => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const s = sm(0.1, 0.9, seen + drift * Math.min(1, seen * 5));
  const veil = VEIL_DAY + (VEIL_NIGHT - VEIL_DAY) * night;
  const cover = 1 + (veil + (VEIL_WATER - veil) * water - 1) * s;
  void edge;
  return cover;
}

/** Three passes of a box blur of radius `r` over a w × h field, in place (the edge column stands for past it). */
function blurRect(f: Float32Array, w: number, h: number, r: number): void {
  if (r <= 0) return;
  const n = 2 * r + 1;
  const most = Math.max(w, h);
  const line = new Float32Array(most), tmp = new Float32Array(most);
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const len = axis === 0 ? w : h, lines = axis === 0 ? h : w, step = axis === 0 ? 1 : w;
      for (let l = 0; l < lines; l++) {
        const base = axis === 0 ? l * w : l;
        for (let i = 0; i < len; i++) line[i] = f[base + i * step]!;
        let acc = 0;
        for (let i = -r; i <= r; i++) acc += line[i < 0 ? 0 : i >= len ? len - 1 : i]!;
        for (let i = 0; i < len; i++) {
          tmp[i] = acc / n;
          const a = i + r + 1, d = i - r;
          acc += line[a >= len ? len - 1 : a]! - line[d < 0 ? 0 : d]!;
        }
        for (let i = 0; i < len; i++) f[base + i * step] = tmp[i]!;
      }
    }
  }
}

/**
 * The mist's field for a mask: per column, r the light's edge (edgeDistance), g what is explored, b the glow, a the clear
 * columns. (Platform 31) Made only round what the mask holds (the rest of the map is the field of nothing seen, the
 * same texel everywhere: mistFieldPatch from it), not over the whole chart: a new Empire's first field was 130 ms of
 * its first frame. The same bytes as mistFieldWhole.
 */
export function mistField(size: number, bytes: Uint8Array): Uint8Array {
  let any = false;
  for (let i = 0; i < bytes.length && !any; i++) if (bytes[i]) any = true;
  const empty = new Uint8Array(size * size * 4);
  // (Four bytes at a time, in the page's own byte order.)
  new Uint32Array(empty.buffer).fill(new Uint32Array(emptyTexel(size).slice().buffer)[0]!);
  if (!any) return empty;
  // (Platform 35: in place. A copy of a big world's was 4 MB more at every opening.)
  const ch = maskChange(size, new Uint8Array(size * size), bytes);
  if (ch) patchField(size, bytes, ch.rect, empty);
  return empty;
}

/** The field's texel where nothing is seen or clear for a long way (worked out once a size, on a small map). */
const emptyTexels = new Map<number, Uint8Array>();
function emptyTexel(size: number): Uint8Array {
  let t = emptyTexels.get(size);
  if (!t) {
    // (The world's misty edge scales only what is seen: with nothing seen every texel is the same.)
    const n = Math.min(size, 4 * REACH);
    emptyTexels.set(size, (t = mistFieldWhole(n, new Uint8Array(n * n)).slice((Math.floor(n / 2) * n + Math.floor(n / 2)) * 4, (Math.floor(n / 2) * n + Math.floor(n / 2)) * 4 + 4)));
  }
  return t;
}

/** Columns past which the light's edge is held at its limit (edgeDistance's cap): a change reaches no further. */
const EDGE_REACH = Math.ceil(127 / EDGE_SCALE + 1) + 1;
/** How far a change of the mask reaches into the field (columns): the edge's cap, and the blurs' three passes. */
const REACH = Math.max(EDGE_REACH, 3 * Math.max(GLOW_SOFT, SEEN_SOFT)) + 1;

/**
 * The field after a change of the mask, made again only round what changed (Towns, Stage 3: a house placed
 * changes a few columns of a 256 world): the same bytes as `mistField(size, bytes)`. Reads the field and mask
 * before; writes neither. (Stage 3 join: the field's r is now the light's edge, edgeDistance, and a its clear
 * columns, as the trunk's mistField has them.)
 */
export function mistFieldPatch(size: number, bytes: Uint8Array, before: Uint8Array, field: Uint8Array): Uint8Array {
  const out = field.slice(), ch = maskChange(size, before, bytes);
  if (ch) patchField(size, bytes, ch.rect, out);
  return out;
}

/**
 * The same in place: `field` made again as far as a change of the mask within `changed` reaches. Returns the columns
 * written. (Platform 33: the view keeps its field and patches it; a copy of a big world's was 4 MB at every house.)
 */
export function patchField(size: number, bytes: Uint8Array, changed: MistRect, field: Uint8Array): MistRect {
  const [x0, z0, x1, z1] = changed;
  // Worked in a window twice the reach round the change; written only within the reach, where it is exact.
  const wx0 = Math.max(0, x0 - 2 * REACH), wz0 = Math.max(0, z0 - 2 * REACH), wx1 = Math.min(size, x1 + 2 * REACH), wz1 = Math.min(size, z1 + 2 * REACH);
  const w = wx1 - wx0, h = wz1 - wz0;
  const clearOf = new Uint8Array(w * h), glow = new Float32Array(w * h), seen = new Float32Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const gx = x + wx0, gz = z + wz0;
      const b = bytes[gz * size + gx] ?? 0;
      seen[z * w + x] = seenShare(b);
      if (b === 2 && edgeOpen(size, gx + 0.5, gz + 0.5) >= 0.5) {
        clearOf[z * w + x] = 1;
        glow[z * w + x] = 1;
      }
    }
  }
  blurRect(glow, w, h, GLOW_SOFT);
  blurRect(seen, w, h, SEEN_SOFT);
  const lim = 127 / EDGE_SCALE;
  const rect = patchRect(size, changed);
  const R = Math.ceil(lim + 1), cap = (lim + 1) ** 2;
  // (Platform 33) How far up or down its own line of the map the nearest clear column is, and the nearest that is not
  // (more than R: none in reach); the nearest of all is then looked for along the row alone, not over the whole square.
  const toClear = steps(clearOf, w, h, 1, R + 1), toDark = steps(clearOf, w, h, 0, R + 1);
  for (let z = rect[1]; z < rect[3]; z++) {
    for (let x = rect[0]; x < rect[2]; x++) {
      const j = (z - wz0) * w + (x - wx0), i = z * size + x;
      const open = edgeOpen(size, x + 0.5, z + 0.5);
      const c = clearOf[j]!;
      // The light's edge as edgeDistance has it: the distance to the nearest column of the other kind,
      // capped (exact within the cap: the window holds every column that near).
      const other = c ? toDark : toClear;
      let best = cap;
      for (let xx = Math.max(0, x - wx0 - R), end = Math.min(w - 1, x - wx0 + R), row = (z - wz0) * w; xx <= end; xx++) {
        const up = other[row + xx]!;
        if (up > R) continue;
        const dx = xx + wx0 - x, d = dx * dx + up * up;
        if (d < best) best = d;
      }
      const far = Math.sqrt(best) - 0.5;
      const edge = Math.max(-lim, Math.min(lim, c ? -far : far));
      field[i * 4] = Math.max(0, Math.min(255, Math.round(128 + edge * EDGE_SCALE)));
      field[i * 4 + 1] = Math.round(Math.max(c, seen[j]! * open) * 255);
      field[i * 4 + 2] = Math.round(Math.min(1, glow[j]! * 2) * open * 255);
      field[i * 4 + 3] = c ? 255 : 0;
    }
  }
  return rect;
}

/** For each place of a w × h table, the steps along z to the nearest that holds `kind`; `most` if none is nearer. */
function steps(table: Uint8Array, w: number, h: number, kind: number, most: number): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) {
    let n = most;
    for (let i = x; i < w * h; i += w) out[i] = n = table[i] === kind ? 0 : Math.min(most, n + 1);
    n = most;
    for (let i = (h - 1) * w + x; i >= 0; i -= w) {
      n = table[i] === kind ? 0 : Math.min(most, n + 1);
      if (n < out[i]!) out[i] = n;
    }
  }
  return out;
}

/** A light as the view is told of it (render/api.ts setMist): where it stands and whether it is great. */
export interface MistLight {
  x: number;
  z: number;
  great?: boolean;
  id?: string;
  /** How far it reaches (columns): a light whose reach changed (the fire fed) spreads again from its lamp. */
  reach?: number;
  /** Seconds its light takes to spread (a hint: the fire fed, 3 s); otherwise by its kind. */
  spread?: number;
}

/** Columns over which the moving front of a spreading light is soft. */
export const MIST_FRONT = 3;
/** Seconds a great light takes to spread to its full reach, and a small one (art-0 fix 2). */
export const SPREAD_GREAT = 2.5;
/** Seconds the landing's fire takes to spread when it is fed (a light may say its own: `spread`). */
export const SPREAD_FIRE = 3;
/** A ship's clearing: how far it reaches (columns): the boat's whole sight, so the cloud parts round her as she goes. */
export const LAMP_FULL = 16;
/** Lit lights the mist's shader is told of at once (uSeaLights; the nearest come first: the caller's order). */
export const SEA_LIGHTS = 4;
/**
 * ... as the view reads it each frame (a live binding: `setLampReach` narrows it). Sea, order 03: the player's
 * boat carries a lamp that thins in the dark (src/empire/lights/sea/water.ts `lamp`), and its pool is her
 * clearing. Nothing but the Empire's sea (src/life/lights/sea/start.ts) ever sets it.
 */
export let LAMP_REACH = LAMP_FULL;
/** The boat's lamp now: 1 the whole clearing, 0 a hand's width of glow (null: the whole clearing, as before). */
export function setLampReach(lamp: number | null): void {
  LAMP_REACH = lamp === null ? LAMP_FULL : LAMP_HAND + (LAMP_FULL - LAMP_HAND) * Math.max(0, Math.min(1, lamp));
}
/** Columns of glow left round her when the lamp is at its end. */
export const LAMP_HAND = 2.2;
/**
 * What she is near is never mist (Slice 01c): however low her lamp, the cloud stays parted this many columns
 * round her boat, so her hull and a lighthouse she lies beside (within 6 columns) are always drawn. Her lamp's
 * own warm pool over the water still thins with it.
 */
export const NEAR_CLEAR = 9;
/** Ships whose clearings the view draws at once (the boat, cogs on their routes, a visiting trader's cog). */
export const MAX_LAMPS = 4;

/**
 * (Slice 01c) The wonders stand over the mist: their slots' boxes on the chart (columns x0, z0, x1, z1), and how far
 * from the eye (columns) a wonder's pieces still show through the cloud, softened with distance but plain as a
 * shape. Its share let through: `near` close by, `far` at the edge of its sight, gone over the last `fade`.
 */
export const WONDER_BOXES: readonly (readonly [number, number, number, number])[] = SLOTS.map(slotBox);
/** `close`: under whole cloud a wonder is its silhouette, its own colours and lines coming through from `close` + 30
 * columns in to `close` (composite.ts). */
export const WONDER_SIGHT = { reach: 300, fade: 25, near: 0.72, far: 0.5, close: 35 } as const;
const TREE_BOX = slotBox(SLOTS.find((s) => s.id === 'world-tree')!), TREE_BONE = 6;
/** Whether an arch of this colour on this column is one of the World Tree's bones (src/life/lights/wonders/world-tree/shape.ts BONE): on the map, its crown. */
export const treeBone = (x: number, z: number, colour: number | undefined): boolean =>
  colour === TREE_BONE && x >= TREE_BOX[0] && z >= TREE_BOX[1] && x < TREE_BOX[2] && z < TREE_BOX[3];
/** (Lighthouses 11) The Great Lighthouse is seen from twice as far as any other: its box, and that reach (columns). */
const GREAT_BOX = slotBox(SLOTS.find((s) => s.id === 'great-lighthouse')!);
const GREAT_REACH = 620;
/** (Home 36: half a second was over before she had looked: a house's light rolls out over new ground to be watched.) */
export const SPREAD_SMALL = 1.7;
/**
 * (Lighthouses 10) What else stands over the mist as a wonder does: the dark lighthouses she is to light, each a small
 * box round its foot (src/life/lights/lighthouses/towers.show.ts says which). The view reads them each frame.
 */
export const MAX_TOWERS = 6;
export let TOWER_BOXES: readonly (readonly [number, number, number, number])[] = [];
export function setTowerBoxes(boxes: readonly (readonly [number, number, number, number])[]): void {
  TOWER_BOXES = boxes.slice(0, MAX_TOWERS);
}
/**
 * (Platform 33) The boxes any of whose points an eye at (x, z) sees through the cloud (WONDER_SIGHT.reach), written into
 * `out` from its first; how many. (The shader looked every pixel up in all of them, near or far.)
 */
export function wondersNear(x: number, z: number, out: readonly { set(x: number, y: number, z: number, w: number): unknown }[]): number {
  // (Slice 07) Not over the opening film's morning: one dark lighthouse stands in that sky, which the film paints itself, on every map.
  if (isFilming()) return 0;
  let n = 0;
  for (const boxes of [WONDER_BOXES, TOWER_BOXES])
    for (const [x0, z0, x1, z1] of boxes)
      if (Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < (x0 === GREAT_BOX[0] && z0 === GREAT_BOX[1] ? GREAT_REACH : WONDER_SIGHT.reach)) out[n++]!.set(x0, z0, x1, z1);
  return n;
}

/**
 * A change of the light, as the view shows it: the front leaves (x, z) and travels `reach` columns,
 * clearing as it goes (`grow`), or comes in from `reach` to (x, z), the mist closing behind it.
 */
export interface Reveal {
  x: number;
  z: number;
  reach: number;
  grow: boolean;
  seconds: number;
}

const lightKey = (l: MistLight): string => `${l.id ?? `${l.x},${l.z},${l.great ? 1 : 0}`}@${l.reach ?? ''}`;

/**
 * What changed between two masks, and where it spreads from: a light added (great before small) is
 * where the light grows from; a light taken away is where the mist closes in to. Told of no lights, the
 * middle of what changed stands in. Null if no column was cleared or lost its light. The masks differ only within the
 * columns given (maskChange's; all of them unless told).
 */
export function revealOf(
  size: number,
  before: Uint8Array,
  after: Uint8Array,
  lightsBefore: readonly MistLight[] = [],
  lightsAfter: readonly MistLight[] = [],
  [x0, z0, x1, z1]: MistRect = [0, 0, size, size],
): Reveal | null {
  let gained = 0, lost = 0, sx = 0, sz = 0;
  const turned: number[] = [];
  for (let zz = z0; zz < z1; zz++)
    for (let xx = x0; xx < x1; xx++) {
      const i = zz * size + xx, b = after[i] === 2;
      if ((before[i] === 2) === b) continue;
      if (b) gained++;
      else lost++;
      sx += xx + 0.5;
      sz += zz + 0.5;
      turned.push(xx, zz);
    }
  if (gained + lost === 0) return null;
  const grow = gained >= lost;
  const not = new Set((grow ? lightsBefore : lightsAfter).map(lightKey));
  const changed = (grow ? lightsAfter : lightsBefore).filter((l) => !not.has(lightKey(l)));
  const lamp = changed.find((l) => l.great) ?? changed[0];
  const x = lamp ? lamp.x + 0.5 : sx / (gained + lost), z = lamp ? lamp.z + 0.5 : sz / (gained + lost);
  let far = 0;
  for (let i = 0; i < turned.length; i += 2) far = Math.max(far, Math.hypot(turned[i]! + 0.5 - x, turned[i + 1]! + 0.5 - z));
  // The soft field reaches a few columns past the clear ones.
  const reach = far + 2 * CLEAR_SOFT + 1;
  const great = lamp ? !!lamp.great : reach > 12;
  const seconds = lamp?.spread ?? (lamp?.id === 'fire' ? SPREAD_FIRE : great ? SPREAD_GREAT : SPREAD_SMALL);
  return { x, z, reach, grow, seconds };
}

/** (Look 12) A light whose front is led by hand (the ending's ring: ./light-ring.ts): where its lamp is, how far out it is. Null: every front by its own clock. */
let front: { x: number; z: number; radius: number } | null = null;
export const holdFront = (at: { x: number; z: number; radius: number } | null): void => void (front = at);

/** The front's radius `t` seconds into a reveal (eased out: quick at first, settling), and whether it is done. */
export function frontAt(r: Reveal, t: number): { radius: number; done: boolean } {
  if (front && r.grow && Math.hypot(front.x - r.x, front.z - r.z) < 4) return { radius: Math.min(front.radius, r.reach + MIST_FRONT), done: false };
  const u = Math.min(1, Math.max(0, t / r.seconds));
  const e = 1 - (1 - u) ** 3;
  const full = r.reach + MIST_FRONT;
  return { radius: r.grow ? e * full : (1 - e) * full, done: u >= 1 };
}

/** How much of the new field shows at a distance `d` from the lamp with the front at `radius` (as the shaders do). */
export function newShare(r: Reveal, radius: number, d: number): number {
  const t = Math.min(1, Math.max(0, (d - (radius - MIST_FRONT)) / MIST_FRONT));
  const k = t * t * (3 - 2 * t);
  return r.grow ? 1 - k : k;
}

/** A field brought on, within `rect`, to where a reveal has got: `into`, the one before, blended in place toward `to` (another change comes before it is done). */
export function blendField(size: number, into: Uint8Array, to: Uint8Array, r: Reveal, radius: number, [x0, z0, x1, z1]: MistRect = [0, 0, size, size]): void {
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++) {
      const k = newShare(r, radius, Math.hypot(x + 0.5 - r.x, z + 0.5 - r.z));
      if (k === 0) continue;
      const i = (z * size + x) * 4;
      for (let c = i; c < i + 4; c++) into[c] = Math.round(into[c]! + (to[c]! - into[c]!) * k);
    }
}

/**
 * The mist in a shader (LIGHT_MIST): the field at a world point (x, z), the light's front blended in as
 * it moves; past the world's edge, mist as deep as it gets (all zero).
 */
export const MIST_GLSL = /* glsl */ `
uniform sampler2D tMist;     // The Lights: the mist's field (render/mist.ts): r the light's edge, g seen, b lamplight
uniform sampler2D tMistOld;  // ... as it was before the light last changed
uniform vec2 uMistSize;      // the world's size in columns, and one over it
uniform vec4 uMistReveal;    // the light's front: its lamp (x, z, columns), its radius, and 1 growing, -1 closing, 0 still
uniform float uMistTime;     // seconds: the edge's outline drifts, slowly
uniform vec4 uMistLamps[${MAX_LAMPS}]; // ships parting the cloud: x, z (columns), reach, 1 if there
uniform vec4 uMistWonders[${WONDER_BOXES.length + MAX_TOWERS}]; // (Slice 01c) the boxes of the wonders in reach of the eye (wondersNear): x0, z0, x1, z1 (columns)
uniform int uMistWonderN;    // ... and how many
uniform vec4 uMistSky;       // the weather on it: the wind's carry of the banks (x, z, columns), fog, rain
uniform vec3 uCloudLit;      // the cloud's sunlit tops, its shaded undersides, its rim (render/cloud.ts)
uniform vec3 uCloudShade;
uniform vec4 uCloudRim;
// Sea, orders 03 and 03e: the sea while an Empire's is up (render/index.ts sets them from render/cloud.ts
// seaLook). Each lit light's x, z and reach (columns), w 1 for a light told; how heavy the sea is (x, 0 to 1)
// and whether a sea is told at all (y); her lamp's reach in columns (0: no lamp out). All zero: no sea.
uniform vec4 uSeaLights[${SEA_LIGHTS}];
uniform vec2 uSeaHeavy;
uniform float uSeaLamp;
uniform vec4 uMistStorm;     // (Slice 08) a storm over her: its water's colour, and how far it has come (render/gloom.ts)
// Columns from the border of the clear land at the last point mistAt read (negative inside, the drift in it).
float gMistEdge;
float mistH(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 19.19); return fract(p.x * p.y); }
#ifdef BAKED_NOISE
${bakedNoise('mistN', 'tMistHash', MIST_CELLS)}
#else
float mistN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mistH(i), mistH(i + vec2(1.0, 0.0)), f.x), mix(mistH(i + vec2(0.0, 1.0)), mistH(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
// The edge's distance read between column middles (signed columns, inside negative).
// 1 while a sea is told. Nothing told: no dark, the picture as it always was.
float seaOn(){ return step(0.5, uSeaHeavy.y); }
// Columns past lit water at the last point mistAt read (negative inside it; 0 when nothing is told), and the
// boat's lamp there (0 to 1: the pool of warm light round her).
float gSeaEdge;
float gSeaPool;
// What has been explored there (the field's g), for the veil's own tone over it.
float gSeaSeen;
// (Sea 49) How far it lies in an area discovered (0 to 1), and the field's one number read as both.
float gSeaKnown;
float mistSeen(float g){ return min(1.0, g * ${(1 / SEEN_SHARE).toFixed(4)}); }
float mistKnown(float g){ return smoothstep(${(SEEN_SHARE + 0.06).toFixed(2)}, 0.96, g); }
float seaEdge(vec2 xz){
  if (uSeaHeavy.y < 0.5) return 0.0;
  float best = 99.0;
  for (int i = 0; i < ${SEA_LIGHTS}; i++) {
    float reach = uSeaLights[i].z;
    if (reach < 0.5) continue;
    best = min(best, length(xz - uSeaLights[i].xy) - reach);
  }
  // (The line between lit water and the dark wanders a little, like everything of cloud.)
  return best + (mistN(xz * 0.21 + 3.7) - 0.5) * 3.0;
}
// Sea 03e. How much of lit water a look from \`eye\` along \`dir\` passes over (columns on the ground, dir of any
// length), 0 to 1: 1 from inside lit water whichever way she looks, and from the dark toward a lit light across
// the width of its water. The far cloud seen that way is sunlit (mistTone).
float seaAcross(vec2 eye, vec2 dir){
  if (uSeaHeavy.y < 0.5) return 0.0;
  vec2 d = dir / max(length(dir), 1e-4);
  float best = 0.0;
  for (int i = 0; i < ${SEA_LIGHTS}; i++) {
    float reach = uSeaLights[i].z;
    if (reach < 0.5) continue;
    vec2 v = uSeaLights[i].xy - eye;
    float inside = 1.0 - smoothstep(reach * 0.85, reach * 1.25, length(v));
    float across = smoothstep(-0.1, 0.3, dot(v, d) / max(length(v), 1e-3)) * (1.0 - smoothstep(reach * 0.6, reach * 1.5, abs(v.x * d.y - v.y * d.x)));
    best = max(best, max(inside, across));
  }
  return best;
}
float seaHeavy(){ return uSeaHeavy.x * seaOn(); }
// (Sea 25) How near her boat a point is while her lamp is out (at a helm), 0 to 1: the dark water darkens round her
// there as she sails past her light (the lamp's warning, in plain sight); elsewhere, and once she has left the helm,
// what she explored is the light lane (SEEN_SEA).
// (Her lamp is told only at a helm, src/life/lights/sea/start.ts; untold it is the whole clearing, LAMP_FULL, as it is
// in lit water, where there is no dark to lay: so the dark comes round her as her lamp dims.)
float seaNear(vec2 xz){
  if (uSeaLamp <= 0.0) return 0.0;
  return (1.0 - smoothstep(${(LAMP_FULL - 2).toFixed(1)}, ${(LAMP_FULL - 0.01).toFixed(2)}, uSeaLamp)) * (1.0 - smoothstep(${SEEN_SEA.round[0].toFixed(1)}, ${SEEN_SEA.round[1].toFixed(1)}, length(xz - uMistLamps[0].xy)));
}
// How far into the dark a point is, 0 to 1 (full at the first lamp's end).
float seaDark(){ return smoothstep(0.0, 42.0, gSeaEdge); }
// Sea, order 03b. The water itself turns sooner than the cloud: lit water ends along a soft line a few columns
// deep, like a bank's edge, and past it the sea is dusk water at once (a wide wash from blue to plum would pass
// through slate). 0 to 1.
float seaDusk(){ return smoothstep(0.0, 7.0, gSeaEdge); }
// ... and the veil that carries that colour closes in the first two columns (a thin warm veil over blue water
// is lilac-grey: the soft line is one of colour, peach to umber, under a veil already whole).
float seaShut(){ return smoothstep(0.0, 2.5, gSeaEdge); }
// The long swells of a heavy sea at a point, -1 (a trough) to 1 (a crest): they roll on a column a second.
float seaSwell(vec2 xz){ return sin(dot(xz, vec2(0.33, 0.21)) - uMistTime * 0.42 + mistN(xz * 0.11) * 2.2); }
// The point mistAt last read (columns), for the tone of the water there.
vec2 gSeaAt;
float seaPool(vec2 xz){
  // (Her lamp is the first of the lamps that part the cloud: where she is.)
  if (uSeaLamp <= 0.0) return 0.0;
  float d = length(xz - uMistLamps[0].xy);
  return (1.0 - smoothstep(uSeaLamp * 0.15, uSeaLamp, d)) * mix(0.55, 1.0, clamp((uSeaLamp - ${LAMP_HAND.toFixed(1)}) / ${(LAMP_FULL - LAMP_HAND).toFixed(1)}, 0.0, 1.0));
}
// Sea 03e. How sunlit the far cloud is at the last point mistAt read, 0 to 1. mistAt sets it from her lamp
// (seaCalm: the view from above, and the map); a view with an eye sets it after mistAt from where it looks
// (seaAcross: shaders/composite.ts).
float gSeaCalm;
// (Slice 03d) How much a view with an eye stands in lit water (shaders/composite.ts sets it): from there the dark
// water she has explored is warm light cloud, not umber. 0 for every other view.
float gSeaFair = 0.0;
// How whole her lamp is, 0 to 1: 1 in lit water (and with no boat out), falling as she sails into the dark
// (the lamp's reach is what the view is told of her: setLampReach).
float seaCalm(){
  return uSeaLamp <= 0.0 ? 1.0 : smoothstep(0.45, 0.95, clamp((uSeaLamp - ${LAMP_HAND.toFixed(1)}) / ${(LAMP_FULL - LAMP_HAND).toFixed(1)}, 0.0, 1.0));
}
float mistFar(sampler2D t, vec2 xz){ return (texture(t, clamp(xz * uMistSize.y, 0.0, 1.0)).r * 255.0 - 128.0) / ${EDGE_SCALE.toFixed(1)}; }
// ... smoothed over a hexagon EDGE_ROUND round the point, so the edge's corners round off like cloud.
float mistRound(sampler2D t, vec2 xz){
  float s = 2.0 * mistFar(t, xz);
${[0, 1, 2, 3, 4, 5].map((k) => `  s += mistFar(t, xz + vec2(${(Math.cos((k * Math.PI) / 3) * EDGE_ROUND).toFixed(4)}, ${(Math.sin((k * Math.PI) / 3) * EDGE_ROUND).toFixed(4)}));`).join('\n')}
  return s / 8.0;
}
// Soft overlapping lobes, drifting very slowly: the outline of cloud resting against the land (about -1 to 1).
float mistBillow(vec2 xz){
  vec2 q = (xz - uMistSky.xy) * 0.42 + vec2(uMistTime * 0.012, -uMistTime * 0.008);
  float n = mistN(q) * 0.6 + mistN(q * 2.1 + 5.3) * 0.3 + mistN(q * 4.3 - 2.1) * 0.1;
  return clamp((n - 0.5) * 2.4, -1.0, 1.0);
}
// Ships part the cloud round them as they go (setLamps): within a ship's reach the ground counts as explored
// now, every frame, its bank billowed like the rest; no border, nothing owned. 0 to 1.
// (Slice 01c) A wonder's piece (a point over the water, \`fogY\` the waterline) within its sight of the eye: how much
// of the cloud over it is let through (0: none).
// (World 24) The last ring, a mile of wall with a sea inside it: how far across it a point lies from the eye, 0 its near wall, 1 its far one; -1: not on it.
float greatDeep(vec3 wp, vec2 eye){
  if (wp.x < ${GREAT_BOX[0].toFixed(1)} || wp.z < ${GREAT_BOX[1].toFixed(1)} || wp.x >= ${GREAT_BOX[2].toFixed(1)} || wp.z >= ${GREAT_BOX[3].toFixed(1)}) return -1.0;
  vec2 mid = vec2(${((GREAT_BOX[0] + GREAT_BOX[2])/2).toFixed(1)}, ${((GREAT_BOX[1] + GREAT_BOX[3])/2).toFixed(1)}), to = mid - eye;
  return clamp(0.5 + dot(wp.xz - mid, to / max(length(to), 1.0)) / 210.0, 0.0, 1.0);
}
#define SIL_CLOSE ${WONDER_SIGHT.close.toFixed(1)}
float mistWonder(vec3 wp, vec2 eye, float fogY){
  if (wp.y < fogY + 0.6) return 0.0;
  float inside = 0.0;
  for (int i = 0; i < uMistWonderN; i++) {
    vec4 b = uMistWonders[i];
    if (wp.x >= b.x && wp.z >= b.y && wp.x < b.z && wp.z < b.w) inside = 1.0;
  }
  float d = length(wp.xz - eye);
  bool great = wp.x >= ${GREAT_BOX[0].toFixed(1)} && wp.z >= ${GREAT_BOX[1].toFixed(1)} && wp.x < ${GREAT_BOX[2].toFixed(1)} && wp.z < ${GREAT_BOX[3].toFixed(1)};
  float reach = great ? ${GREAT_REACH.toFixed(1)} : ${WONDER_SIGHT.reach.toFixed(1)};
  return inside * mix(${WONDER_SIGHT.near.toFixed(2)}, ${WONDER_SIGHT.far.toFixed(2)}, smoothstep(40.0, ${WONDER_SIGHT.reach.toFixed(1)}, d))
    * (1.0 - smoothstep(reach - ${WONDER_SIGHT.fade.toFixed(1)}, reach, d));
}
// (Platform 33) How far a point is from the nearest ship's clearing (columns; negative inside it, before its billows).
float mistLampAway(vec2 xz){
  float d = 99.0;
  for (int i = 0; i < ${MAX_LAMPS}; i++) if (uMistLamps[i].w > 0.5) d = min(d, length(xz - uMistLamps[i].xy) - uMistLamps[i].z);
  return d;
}
float mistLampSeen(vec2 xz){
  float s = 0.0;
  if (mistLampAway(xz) > 1.4) return s;
  float b = mistBillow(xz * 1.3 + 4.0) * 1.3;
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    vec4 L = uMistLamps[i];
    if (L.w < 0.5) continue;
    float d = length(xz - L.xy) + b;
    s = max(s, 1.0 - smoothstep(L.z - 3.0, L.z, d));
  }
  return s;
}
// A spreading light's front, where it is now: a faint brightening along the bank as it rolls back.
float gMistGlint;
// How much mist lies over a point (call after mistAt, which sets gMistEdge): 1 over the unexplored, a thin
// veil over explored land, next to nothing over explored open water (water: 0 to 1), a denser lip of veil in
// the first column outside the build border so the border reads at a glance. \`lamps\`: the ships' clearings
// (mistLampSeen, or 0). The light's own clearing is the caller's (1 - lit).
float mistCover(vec2 xz, float seen, float night, float water, float lamps){
  float s = seen > 0.0 ? smoothstep(0.1, 0.9, seen + mistBillow(xz * 0.8 + 11.0) * 0.15 * min(1.0, seen * 5.0)) : 0.0;
  s = max(s, lamps);
  // (Fog thickens the veil, over land and water.)
  float veil = mix(mix(${VEIL_DAY.toFixed(2)}, ${VEIL_NIGHT.toFixed(2)}, night), ${VEIL_WATER.toFixed(2)}, water) + 0.22 * uMistSky.z;
  // Sea, order 03. Past lit water the explored sea lies under a deeper veil (the water deepens in tone), but for
  // the pool of her lamp; in a heavy sea long swells roll through it (bands of that veil, a column a second).
  // (03b: the veil there is the dark water's own colour, laid deep: umber by the lit edge, plum far out, never the
  // day's blue greyed. mistTone gives it its colour; the swells are light and shade in it.)
  // (Sea 25: a thin bright haze, SEEN_SEA, no longer the dark water laid deep.)
  float dk = seaDark();
  float here = seaNear(xz);
  float lane = ${(SEEN_SEA.near - VEIL_WATER).toFixed(3)} * seaShut() + ${(SEEN_SEA.far - SEEN_SEA.near).toFixed(3)} * dk;
  float deep = 0.78 * seaShut() + 0.14 * dk;
  float haze = 1.0 - ${(1 - KNOWN_VEIL).toFixed(2)} * gSeaKnown;
  veil *= haze;
  veil += haze * water * (1.0 - 0.7 * gSeaPool) * (mix(lane, deep, here) + seaHeavy() * 0.04 * seaSwell(xz) * smoothstep(0.0, 6.0, gSeaEdge));
  // (Slice 03d) Seen from lit water (gSeaFair) that veil closes a little more, as the bank does: through it a sixth
  // of the blue showed and dimmed the bank's foot into a dusty band round the lit water. (Sea 25: never whole, or
  // her explored lane is gone from the home harbour.)
  veil = mix(veil, mix(${SEEN_SEA.far.toFixed(2)}, 1.0, here), haze * water * gSeaFair * seaShut() * (1.0 - gSeaPool));
  // Inside lit water the cloud stands thin over the sea (it shows through a little); her lamp washes the water warm.
  float thin = (1.0 - smoothstep(-8.0, 0.0, gSeaEdge)) * seaOn() * water;
  // (03e: half as much as it did. A sixth of a deep blue sea through cream cloud greyed it.)
  float cover = mix(1.0 - 0.08 * thin, veil, s);
  cover = max(cover, gSeaPool * (0.22 + 0.3 * dk) * water);
  // (Lit water is warmer: the cloud's own warm cream laid very thinly over it.)
  cover = max(cover, 0.11 * thin);
  // (No denser lip at the border any more, art-3 fix 15: it read as a pale ring lying on the player's grass.
  // The border is where full colour meets the veil, the cloud's rim along it.)
  return cover;
}
// The mist's colour (Derek, 2026-12-09: cosy, "MORE cast"; Sky's clouds): warm luminous cloud, its colours
// following the day (render/cloud.ts, uCloud*): billows from their shaded undersides to their sunlit tops
// (mott, about 0 to 1), near the light's edge the bank lit from above (its top bright with a sun-warmed rim,
// its underside toward the land in the shade colour), a faint brightening along a spreading light's front.
// Call after mistAt.
vec3 mistTone(float mott){
  float d = gMistEdge;
  float under = (1.0 - smoothstep(0.2, 1.3, d)) * smoothstep(-0.6, 0.3, d);
  float top = smoothstep(1.0, 1.9, d) * (1.0 - smoothstep(2.4, 4.0, d));
  float lift = clamp(0.62 + (mott - 0.5) * 1.2 + 0.25 * top - 0.4 * under, 0.0, 1.0);
  vec3 cLit = uCloudLit, cShade = uCloudShade, cRim = uCloudRim.rgb;
  // Sea, order 03. The dark past lit water is dusk, never grey: the cloud's tops go to dusk rose and then to
  // umber, its undersides to plum, its rim to gold, by how far out the point is (and with the hour: at night
  // they keep under the night's own cloud). Inside lit water the cloud is a little warmer.
  // (03b: warm, not pink. The tops are the dusk's gold-peach going to amber and umber, the undersides a dusty
  // rose-brown going to plum: no salmon, no mauve.)
  float dk = seaDark();
  float on = seaOn();
  float mean = dot(cLit, vec3(0.3333));
  float hour = clamp(mean / 0.9, 0.3, 1.0);
  // Sea 03e. While the Empire's sea is up the cloud is warm through and through. By day its undersides are
  // peach, never lavender (lavender laid over the sea's blue was lilac-grey on slate, the first minute of the
  // game): the same lightness, its red and blue changed about. By night it is plum, never blue-violet. (Rain
  // keeps the undersides it was given: a storm may brood.)
  float nightK = on * (1.0 - smoothstep(0.4, 0.75, mean));
  cShade = mix(cShade, vec3(max(cShade.r, cShade.b) * 1.06, cShade.g * 0.98, min(cShade.r, cShade.b) * 0.86), on * (1.0 - uMistSky.w));
  cLit = mix(cLit, vec3(0.37, 0.26, 0.46), nightK);
  cShade = mix(cShade, vec3(0.24, 0.16, 0.32), nightK);
  cRim = mix(cRim, vec3(0.62, 0.45, 0.66), nightK);
  // The far cloud. Seen from lit water, or across it from the dark (gSeaCalm), it is light over a sunny sea,
  // cream going to peach with a soft amber underside: the rust and umber band read as a dust storm over a sunny
  // town. Seen out over the dark it keeps the dusk's amber and umber over plum, as 03b laid it.
  float calm = gSeaCalm;
  vec3 farLit = mix(mix(vec3(0.97, 0.81, 0.62), vec3(0.83, 0.61, 0.44), smoothstep(0.45, 1.0, dk)), mix(vec3(1.0, 0.93, 0.83), vec3(1.0, 0.87, 0.73), dk), calm) * hour;
  vec3 farShade = mix(mix(vec3(0.78, 0.58, 0.55), vec3(0.52, 0.35, 0.41), smoothstep(0.3, 1.0, dk)), mix(vec3(0.96, 0.82, 0.69), vec3(0.93, 0.72, 0.54), dk), calm) * hour;
  cLit = mix(cLit, mix(farLit, vec3(0.34, 0.23, 0.4), nightK), smoothstep(0.0, 0.5, dk));
  cShade = mix(cShade, mix(farShade, vec3(0.21, 0.14, 0.28), nightK), smoothstep(0.0, 0.5, dk));
  cRim = mix(cRim, mix(vec3(0.99, 0.8, 0.5) * mix(hour, 1.0, 0.5), vec3(0.62, 0.45, 0.66), nightK), dk);
  float warm = (1.0 - smoothstep(-8.0, 0.0, gSeaEdge)) * seaOn();
  vec3 c = mix(cShade, cLit, lift) * mix(vec3(1.0), vec3(1.03, 1.0, 0.94), warm);
  c = mix(c, cRim, uCloudRim.a * top * smoothstep(0.45, 0.75, mott + 0.2));
  // Over what she has explored out there the veil is a lane of thin sunlit haze (Sea 25, below). Round her at a helm
  // it is the dark water itself (03b): a warm umber by the lit edge deepening to plum far out, in soft slow patches so
  // it is never one flat tone; in a heavy sea each swell's crest is a shade lighter and warmer and its trough a shade
  // deeper. (Along the lit edge the first columns are peach, the dusk lying on the water, as light as the blue beside
  // them: blue met by a plain umber would pass through lilac-grey.)
  float du = seaDusk();
  vec3 wt = mix(vec3(0.58, 0.38, 0.29), vec3(0.44, 0.25, 0.3), smoothstep(0.1, 1.0, dk));
  wt = mix(vec3(1.0, 0.71, 0.52), wt, smoothstep(0.0, 0.9, du));
  wt *= 0.93 + 0.14 * mistN(gSeaAt * 0.07 + 9.0);
  float sw = seaSwell(gSeaAt) * seaHeavy() * smoothstep(0.0, 6.0, gSeaEdge);
  wt = wt * (1.0 + 0.2 * sw) + vec3(0.05, 0.03, 0.0) * max(sw, 0.0);
  // (Slice 03d) ... but from the helm on lit water that umber was a muddy band arcing round the lit water where it
  // meets the bank, and a brown wedge along her way out. Seen from there it is the sunlit cloud's own tone, a shade
  // more apricot: the blue fades into the bank through light warm tones only, never darker than the cloud. (By the lit
  // edge a touch peachier still, so the blue showing through the closing veil warms instead of greying.)
  vec3 fair = c * mix(vec3(1.0, 0.945, 0.86), vec3(1.0, 0.96, 0.9), smoothstep(0.0, 0.9, du));
  // (Sea 25) Explored water is no longer the dark water's umber and plum: the haze over it is a sunlit cream, even
  // (no shaded undersides: the bank is thinned there), a shade more apricot far out, the swells light and shade in it.
  // By night the night's cloud. So her track is a lighter lane through the bank, never a dark stain.
  vec3 lane = mix(vec3(1.0, 0.95, 0.84) * hour, vec3(0.36, 0.25, 0.42), nightK) * mix(vec3(1.0), vec3(0.99, 0.93, 0.84), smoothstep(0.3, 1.0, dk));
  lane = lane * (1.0 + 0.08 * sw) + vec3(0.02, 0.012, 0.0) * max(sw, 0.0);
  lane = mix(lane, wt * hour, seaNear(gSeaAt));
  c = mix(c, mix(lane, fair, gSeaFair), 0.94 * smoothstep(0.0, 1.5, gSeaEdge) * smoothstep(0.3, 0.9, gSeaSeen) * (1.0 - gSeaPool));
  // Her lamp: warm gold on the water and on the mist round her.
  c = mix(c, vec3(1.0, 0.84, 0.56) * mix(hour, 1.0, 0.6), gSeaPool * 0.7);
  // (Slice 08) Under a storm none of that is warm or plum: slate cloud, and over explored water the slate sea's own tone.
  if (uMistStorm.w > 0.0) {
    float onSea = smoothstep(0.0, 1.5, gSeaEdge) * smoothstep(0.3, 0.9, gSeaSeen);
    vec3 slate = mix(mix(uCloudShade, uCloudLit, lift), uMistStorm.rgb * (1.0 + 0.12 * sw), max(onSea, gSeaPool));
    c = mix(c, slate, uMistStorm.w);
  }
  return c + gMistGlint * 0.06;
}
// Sea 03e. The whole bank's tone at another point than the one mistAt read (the bank behind a hill that stands
// in it: shaders/composite.ts), the last point's own numbers left as they were. One read of the field (what is
// explored there, so dark water behind a hill is dark water); the bank is taken as well past the light's border.
vec3 mistToneBehind(vec2 xz, float mott){
  float e = gMistEdge, se = gSeaEdge, sp = gSeaPool, ss = gSeaSeen, gl = gMistGlint;
  vec2 sa = gSeaAt;
  vec2 mu = xz * uMistSize.y;
  vec2 outside = max(-mu, mu - 1.0);
  gMistEdge = 8.0;
  gMistGlint = 0.0;
  gSeaEdge = seaEdge(xz);
  gSeaPool = seaPool(xz);
  gSeaAt = xz;
  gSeaSeen = max(outside.x, outside.y) > 0.0 ? 0.0 : mistSeen(texture(tMist, mu).g);
  vec3 c = mistTone(mott);
  gMistEdge = e; gSeaEdge = se; gSeaPool = sp; gSeaSeen = ss; gMistGlint = gl; gSeaAt = sa;
  return c;
}
// (Platform 33) The cloud lies whole over a point: nothing near it is lit, seen or passed by a ship, so nothing of what
// stands there shows but a breath of its light and dark. (Told before mistAt, so that what it hides need not be drawn.)
bool mistWhole(vec2 xz){
  vec2 mu = xz * uMistSize.y;
  vec2 outside = max(-mu, mu - 1.0);
  if (max(outside.x, outside.y) > 0.0) return true;
  vec4 m = texture(tMist, mu);
  if (m.r < ${((128 + MIST_WHOLE * EDGE_SCALE) / 255).toFixed(4)} || m.g > 0.012) return false;
  if (uMistReveal.w != 0.0 && texture(tMistOld, mu).r < ${((128 + MIST_WHOLE * EDGE_SCALE) / 255).toFixed(4)}) return false;
  return mistLampAway(xz) > 1.4;
}
// How clear the light is so far from its border (columns, mistAt's gMistEdge): 1 inside, 0 under the cloud.
float mistLit(float edge){
  // (Fog softens the border further, about its middle, so the half-way stays where it was.)
  float fogW = 0.45 * uMistSky.z;
  return 1.0 - smoothstep(${EDGE_IN.toFixed(2)} - fogW, ${EDGE_OUT.toFixed(2)} + fogW, edge);
}
vec4 mistAt(vec2 xz){
  vec2 mu = xz * uMistSize.y;
  vec2 cuv = clamp(mu, 0.0, 1.0);
  vec4 m = texture(tMist, cuv);
  // (Platform 33: far from the light's edge nothing reads how far, only which side: one look at the field, not eight.)
  float d = mistFar(tMist, xz);
  bool far = uMistReveal.w == 0.0 && (d > ${MIST_WHOLE.toFixed(1)} || d < -3.5);
  if (!far) d = mistRound(tMist, xz);
  gMistGlint = 0.0;
  if (uMistReveal.w != 0.0) {
    float r = length(xz - uMistReveal.xy);
    float k = smoothstep(uMistReveal.z - ${MIST_FRONT.toFixed(1)}, uMistReveal.z, r);
    vec4 o = texture(tMistOld, cuv);
    float dOld = mistRound(tMistOld, xz);
    float share = uMistReveal.w > 0.0 ? 1.0 - k : k;
    // (Only the light's edge waits for its front: what is explored is always the newest.)
    float gNow = m.g;
    m = mix(o, m, share);
    m.g = gNow;
    d = mix(dOld, d, share);
    // (The bank rolls back eased; along it a faint brightening while it moves.)
    gMistGlint = step(0.0, uMistReveal.w) * (1.0 - smoothstep(0.0, 3.0, abs(r - uMistReveal.z + 1.0)));
  }
  vec2 outside = max(-mu, mu - 1.0);
  if (max(outside.x, outside.y) > 0.0) { m = vec4(0.0); d = 8.0; }
  gMistEdge = far ? d : d + mistBillow(xz) * ${EDGE_WOBBLE.toFixed(3)};
  gSeaEdge = seaEdge(xz);
  gSeaPool = seaPool(xz);
  gSeaAt = xz;
  gSeaKnown = mistKnown(m.g);
  m.g = mistSeen(m.g);
  gSeaSeen = m.g;
  gSeaCalm = seaCalm();
  m.r = mistLit(gMistEdge);
  return m;
}
`;

/**
 * A stand-in mask until the Light owner's exists (CONTRACTS): clear within `reach` columns of (cx, cz),
 * seen within `reach + 8`.
 */
export function standInMask(size: number, cx: number, cz: number, reach = 30): { size: number; bytes: Uint8Array; version: number; lights: { x: number; z: number; great: boolean }[] } {
  const bytes = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      bytes[z * size + x] = d <= reach ? 2 : d <= reach + 8 ? 1 : 0;
    }
  }
  return { size, bytes, version: 1, lights: [{ x: cx, z: cz, great: true }] };
}
