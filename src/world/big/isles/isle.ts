// The sea's ordinary islands, each one thing a child could name (World 23; Derek, 2026-12-26: "small, like
// environmental world things ... we need to make it like feel cohesive"). Owner: World.
//
// An island is an outline (its own here, or the coast it already has: the far sea's never moves), and a KIND: a cay,
// a pine wood, a grazing island, sea stacks, a marsh, a burnt hill, a ruin, an orchard, a heath. The kind says how its
// ground rises and what grows and stands on it. One hand over all of them:
//   - it has a FRONT, low and sandy, where a boat would land, and a back that stands up out of the water. The rise is a
//     hill or a bluff in one place, never even steps all the way round;
//   - trees stand in woods with an edge, and the rest is left open;
//   - at most one thing is built on it, on the front, with a path from the water to it.
// Which kinds a water has is ./waters.ts.
//
// Pure and seeded. Drawn on a small grid of its own; ./lay.ts puts it in the sea.

import type { EdgeKind, FloorKind } from '@/core/kinds';
import { hash } from '@/core/rand';
import { MAT } from '@/core/world';
import { MAT_RIVER } from '@/terrain/terrain2';
import { longBurnt, packRuin } from '@/world/damage';
import { TREE_KIND } from '@/world/tree-kinds';

export type IsleKind = 'cay' | 'pines' | 'wood' | 'pasture' | 'stacks' | 'marsh' | 'burnt' | 'ruin' | 'orchard' | 'heath' | 'scrub';

/** A thing on the island, on its own grid: a block (its level over the ground), a floor or an edge (the east side of its square, or the south). */
export type Piece =
  | { at: 'block'; x: number; z: number; up: number; kind: 'tree' | 'dock' | 'house' | 'marble' | 'pillar' | 'arch'; color: number; style?: number; ruin?: number }
  | { at: 'floor'; x: number; z: number; kind: FloorKind }
  | { at: 'edge'; x: number; z: number; side: 0 | 1; kind: EdgeKind };

/** An island drawn: its grid, its land, and its things in groups (a group stands whole or not at all). */
export interface Isle {
  kind: IsleKind;
  w: number;
  d: number;
  height: Uint8Array;
  material: Uint8Array;
  groups: Piece[][];
  /** A level place by the shore, three columns a side, left open for something worth stopping for (Sea 49): its middle. */
  stop?: { x: number; z: number };
}

// --- the ground ------------------------------------------------------------------------------------------------------

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const TAGS = new Map<string, number>();
const tagOf = (tag: string): number => {
  let t = TAGS.get(tag);
  if (t === undefined) TAGS.set(tag, (t = hash(23, tag)));
  return t;
};
/** A chance, 0 to 1, for a seed, a name and one or two numbers (many thousand a world: no strings hashed for each). */
function roll(seed: number, tag: string, i = 0, j = 0): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed ^ tagOf(tag), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise, -1 to 1, a lattice of 1. */
function noise(seed: number, tag: string, x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), u = smooth(x - ix), v = smooth(z - iz);
  const a = roll(seed, tag, ix, iz), b = roll(seed, tag, ix + 1, iz), c = roll(seed, tag, ix, iz + 1), d = roll(seed, tag, ix + 1, iz + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

/** The outline's shape: lobes (circles that run together), and a bite out of the front (a cove, a lagoon's mouth). */
type Outline = 'round' | 'long' | 'two' | 'cove' | 'ring' | 'stacks';
const OUTLINES: Record<IsleKind, readonly Outline[]> = {
  cay: ['ring', 'cove', 'ring'],
  pines: ['cove', 'two', 'long'],
  wood: ['two', 'cove', 'round'],
  pasture: ['long', 'round', 'two'],
  stacks: ['stacks'],
  marsh: ['round', 'long'],
  burnt: ['round', 'two'],
  ruin: ['round', 'cove'],
  orchard: ['round', 'long'],
  heath: ['two', 'long', 'cove'],
  scrub: ['two', 'cove', 'long'],
};

/** An island's land (1 land, 0 water) on a grid `across` + 4 a side, its front toward the angle `front`. */
export function outline(kind: IsleKind, across: number, front: number, seed: number): { w: number; d: number; land: Uint8Array } {
  const n = Math.ceil(across) + 4, land = new Uint8Array(n * n), c = n / 2, R = across / 2;
  const list = OUTLINES[kind], shape = list[Math.floor(roll(seed, 'outline') * list.length)]!;
  const fx = Math.cos(front), fz = Math.sin(front);
  // Along the shore (a) and toward the front (b), in half-widths.
  const lobes: [number, number, number][] =
    shape === 'round' ? [[0, 0, 0.8], [0.35, -0.2, 0.5], [-0.3, 0.2, 0.5]]
    : shape === 'long' ? [[-0.45, -0.05, 0.42], [0, 0.08, 0.5], [0.45, -0.08, 0.42]]
    : shape === 'two' ? [[-0.42, -0.1, 0.52], [0.48, 0.12, 0.4]]
    : [[0, -0.12, 0.78], [-0.5, 0.1, 0.42], [0.5, 0.1, 0.42]];
  const rocks: [number, number, number][] = [];
  if (shape === 'stacks') {
    for (let i = 0; i < 24 && rocks.length < 4 + across / 4; i++) {
      const a = roll(seed, 'rock-a', i) * Math.PI * 2, r = Math.sqrt(roll(seed, 'rock-r', i)) * 0.82, s = rocks.length < 3 ? 0.2 + 0.1 * roll(seed, 'rock-s', i) : 0.07 + 0.06 * roll(seed, 'rock-s', i);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      // (Room for a rowing boat between them, or none at all: never a crack.)
      if (rocks.every(([p, q, t]) => Math.hypot(p - x, q - z) > t + s + 3.4 / R)) rocks.push([x, z, s]);
    }
  }
  for (let z = 1; z < n - 1; z++) {
    for (let x = 1; x < n - 1; x++) {
      const px = (x + 0.5 - c) / R + 0.13 * noise(seed, 'warp-x', x / 5, z / 5), pz = (z + 0.5 - c) / R + 0.13 * noise(seed, 'warp-z', x / 5, z / 5);
      const a = -px * fz + pz * fx, b = px * fx + pz * fz;
      let on: boolean;
      if (shape === 'stacks') on = rocks.some(([p, q, s]) => Math.hypot(a - p, b - q) < s + 0.8 / R);
      else {
        let f = 0;
        for (const [p, q, s] of lobes) f += (s * s) / ((a - p) ** 2 + (b - q) ** 2 + 0.01);
        on = f > 1;
        const bite = Math.hypot(a * 0.9, b - (shape === 'ring' ? 0.3 : 0.62));
        if (shape === 'cove' && bite < 0.34) on = false;
        // A lagoon: a round water with a mouth to the front.
        if (shape === 'ring' && (bite < 0.4 || (b > 0.3 && Math.abs(a - 0.06) < 0.2))) on = false;
      }
      if (on) land[x + z * n] = 1;
    }
  }
  tidy(land, n);
  return { w: n, d: n, land };
}

/** No crack a boat would stick in, no lone column, no two corners touching. */
function tidy(land: Uint8Array, n: number): void {
  for (let pass = 0; pass < 3; pass++) {
    const was = land.slice(), at = (x: number, z: number): number => (x < 0 || z < 0 || x >= n || z >= n ? 0 : was[x + z * n]!);
    for (let z = 1; z < n - 1; z++) {
      for (let x = 1; x < n - 1; x++) {
        const w = at(x - 1, z), e = at(x + 1, z), u = at(x, z - 1), s = at(x, z + 1), k = x + z * n;
        if (was[k]) {
          if (w + e + u + s <= 1) land[k] = 0;
        } else if ((w && (e || at(x + 2, z))) || (e && at(x - 2, z)) || (u && (s || at(x, z + 2))) || (s && at(x, z - 2))) land[k] = 1;
      }
    }
  }
  for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) {
    const k = x + z * n;
    if (!land[k]) continue;
    if (land[k + n + 1] && !land[k + 1] && !land[k + n]) land[k + 1] = 1;
    if (land[k + n - 1] && !land[k - 1] && !land[k + n]) land[k - 1] = 1;
  }
}

/** How a kind's ground rises: its hill's height and width (of the island's half-width), how far back it stands, how far in from the shore the sand runs. */
interface Rise { top: number; wide: number; back: number; sand: number; plain: number }
const RISE: Record<IsleKind, Rise> = {
  cay: { top: 0, wide: 0, back: 0, sand: 2.6, plain: 1 },
  pines: { top: 6, wide: 0.78, back: 0.36, sand: 1.4, plain: 1 },
  wood: { top: 3, wide: 0.7, back: 0.2, sand: 1.4, plain: 2 },
  pasture: { top: 2, wide: 0.9, back: 0.3, sand: 1.3, plain: 1 },
  stacks: { top: 0, wide: 0, back: 0, sand: 0, plain: 1 },
  marsh: { top: 0, wide: 0, back: 0, sand: 0, plain: 1 },
  burnt: { top: 5, wide: 0.75, back: 0.1, sand: 0.8, plain: 1 },
  ruin: { top: 2, wide: 0.62, back: 0.08, sand: 1.4, plain: 1 },
  orchard: { top: 1, wide: 0.75, back: 0.2, sand: 1.2, plain: 1 },
  heath: { top: 4, wide: 0.6, back: 0.4, sand: 1, plain: 1 },
  scrub: { top: 5, wide: 0.62, back: 0.42, sand: 1.8, plain: 1 },
};

/** A column's neighbours before it and after it, row by row, and how far each is: once down and once up finds every distance. */
const D8_BEFORE = [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]] as const, D8_AFTER = [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]] as const;

/** An island of `kind` on this land (1 where it is land), its front toward `front`: its ground and what stands on it. `clear` keeps a column free of things; `ground`: heights it already has, and keeps. */
export function island(kind: IsleKind, w: number, d: number, land: Uint8Array, front: number, seed: number, clear: (x: number, z: number) => boolean = () => false, ground?: Uint8Array): Isle {
  const N = w * d, height = new Uint8Array(N), material = new Uint8Array(N).fill(MAT.water);
  const cells: number[] = [];
  let cx = 0, cz = 0;
  for (let k = 0; k < N; k++) if (land[k]) {
    cells.push(k);
    cx += k % w;
    cz += Math.floor(k / w);
  }
  if (!cells.length) return { kind, w, d, height, material, groups: [] };
  cx /= cells.length;
  cz /= cells.length;
  // How far each column lies from the water.
  const shore = new Float32Array(N);
  for (const k of cells) shore[k] = 99;
  const nearer = (k: number, half: typeof D8_BEFORE | typeof D8_AFTER): void => {
    const x = k % w, z = (k / w) | 0;
    for (const [dx, dz, l] of half) {
      const a = x + dx, b = z + dz, s = a < 0 || b < 0 || a >= w || b >= d ? 0 : shore[a + b * w]!;
      if (s + l < shore[k]!) shore[k] = s + l;
    }
  };
  for (let i = 0; i < cells.length; i++) nearer(cells[i]!, D8_BEFORE);
  for (let i = cells.length; i-- > 0; ) nearer(cells[i]!, D8_AFTER);
  const R = Math.sqrt(cells.length / Math.PI), fx = Math.cos(front), fz = Math.sin(front), rise = RISE[kind];
  /** Toward the front (positive) or the back, in half-widths. */
  const fore = (x: number, z: number): number => ((x - cx) * fx + (z - cz) * fz) / R;
  const side = (x: number, z: number): number => (-(x - cx) * fz + (z - cz) * fx) / R;
  // The hill is a few bluffs run together, each flat on top and sheer at its edge, never rings one inside another: the
  // highest at the back, one lower beside it, one lower still coming down to the front on the other side.
  const top = rise.top * (rise.top > 2 ? Math.min(1.1, Math.max(0.6, R / 10)) : 1), hand = roll(seed, 'hand') < 0.5 ? -1 : 1;
  const bluffs: { a: number; b: number; r: number; h: number }[] = !rise.top ? [] : [
    { a: 0.12 * hand, b: -rise.back, r: rise.wide * 0.62, h: 1 + Math.round(top) },
    { a: -0.42 * hand, b: -rise.back * 0.6 + 0.05, r: rise.wide * 0.58, h: 1 + Math.max(1, Math.round(top * 0.55)) },
    { a: 0.34 * hand, b: -rise.back * 0.3 + 0.22, r: rise.wide * 0.46, h: 1 + Math.max(1, Math.round(top * 0.28)) },
  ];
  const hillAt = (x: number, z: number, s: number): number => {
    const a = side(x, z), b = fore(x, z), rough = 0.15 * noise(seed, 'hill-edge', x / 5, z / 5);
    let h = 1;
    // (Its foot stands off the shore in front and at the sides; behind it goes straight down into the sea.)
    for (const o of bluffs) if (s > (b > -0.25 ? 2.2 : 0.8) && 1 - Math.hypot((a - o.a) * 0.85, b - o.b) / o.r + rough > 0) h = Math.max(h, o.h);
    return h > 4 && noise(seed, 'crag', x / 4, z / 4) > 0.3 ? h + 1 : h;
  };
  /** (Stacks) Each rock its own height: the big ones tall, the rest awash. */
  const rock = ground ?? (kind === 'stacks' ? rocksOf(land, w, seed) : null);
  for (const k of cells) {
    const x = k % w, z = Math.floor(k / w), s = shore[k]!;
    let h = 1;
    if (rock) h = rock[k]!;
    else {
      // The plain, then the hill: gentle to the front, sheer to the sea behind.
      if (s > 2.4 + noise(seed, 'plain', x / 6, z / 6) && rise.plain > 1) h = rise.plain;
      if (rise.top) h = Math.max(h, hillAt(x, z, s));
    }
    height[k] = Math.max(1, h);
  }
  // No chimneys and no pits: every top is three columns a side at least (a rock's two), every hollow has a way out.
  if (!ground) {
    const wide = rock ? 2 : 3, was = height.slice(), low = new Uint8Array(N);
    for (let z = 0; z + wide <= d; z++) for (let x = 0; x + wide <= w; x++) {
      let m = 255;
      for (let b = 0; b < wide; b++) for (let a = 0; a < wide; a++) m = Math.min(m, was[x + a + (z + b) * w]!);
      low[x + z * w] = m;
    }
    for (const k of cells) {
      let m = 1;
      const x = k % w, z = Math.floor(k / w);
      for (let b = 0; b < wide; b++) for (let a = 0; a < wide; a++) if (x >= a && z >= b) m = Math.max(m, low[x - a + (z - b) * w]!);
      height[k] = m;
    }
    if (!rock) for (const k of cells) height[k] = Math.max(height[k]!, Math.min(height[k - 1]!, height[k + 1]!, height[k - w]!, height[k + w]!));
  }
  // (A bare crest high over what is round it is drawn with a spire of stone on it, src/gen/terrain/crag.ts: a mountain's,
  // not a small hill's, and a lower one with lumps. So a hill's crest is always grass.)
  const crest = (x: number, z: number, h: number): boolean => {
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (x + a >= 0 && x + a < w && z + b >= 0 && z + b < d && height[x + a + (z + b) * w]! > h) return false;
    return h >= 3;
  };
  for (const k of cells) {
    const x = k % w, z = Math.floor(k / w), h = height[k]!, s = shore[k]!, f = fore(x, z);
    const drop = h - Math.min(...[k - 1, k + 1, k - w, k + w].map((e) => height[e]!));
    let m: number = MAT.grass;
    if (kind === 'stacks') m = h >= 4 && drop === 0 ? MAT.grass : MAT.rock;
    else if (kind === 'cay') m = s > rise.sand + 0.9 * noise(seed, 'green', x / 3.5, z / 3.5) ? MAT.grass : MAT.sand;
    else if (h === 1 && s < rise.sand + 0.8 * noise(seed, 'beach', x / 5, z / 5) + (f > 0 ? 0.6 : -0.7)) m = MAT.sand;
    else if (crest(x, z, h)) m = MAT.grass;
    else if (drop >= 2 && (kind !== 'wood' || drop > 2)) m = MAT.rock;
    else if ((kind === 'burnt' || kind === 'heath' || kind === 'scrub') && h > 1 && noise(seed, 'bare', x / 3, z / 3) > (kind === 'heath' ? 0.35 : 0.12)) m = MAT.rock;
    material[k] = m;
  }
  if (kind === 'marsh' && !ground) pools(cells, shore, height, material, w, seed);
  const isle: Isle = { kind, w, d, height, material, groups: [] };
  dress(isle, { cells, shore, fore, side, seed, clear, front, R, cx, cz });
  return isle;
}

/** Every rock's height, by the rock: the biggest stand 5 to 9, the rest a level or two. */
function rocksOf(land: Uint8Array, w: number, seed: number): Uint8Array {
  const out = new Uint8Array(land.length), seen = new Uint8Array(land.length);
  for (let k0 = 0; k0 < land.length; k0++) {
    if (!land[k0] || seen[k0]) continue;
    const c = [k0];
    seen[k0] = 1;
    for (let i = 0; i < c.length; i++) for (const e of [c[i]! - 1, c[i]! + 1, c[i]! - w, c[i]! + w]) if (land[e] && !seen[e]) {
      seen[e] = 1;
      c.push(e);
    }
    // A tall one stands up like a tooth: highest a little off its middle, broken down in ledges to one side, a skirt of
    // low rock awash at its foot. The small ones are only just out of the water.
    const tall = c.length >= 16 ? 6 + Math.floor(roll(seed, 'tall', k0) * 3) : c.length >= 9 ? 4 + Math.floor(roll(seed, 'tall', k0) * 2) : c.length >= 5 ? 2 : 1;
    const mx = c.reduce((n, k) => n + (k % w), 0) / c.length, mz = c.reduce((n, k) => n + Math.floor(k / w), 0) / c.length, r = Math.sqrt(c.length / Math.PI), lean = roll(seed, 'lean', k0) * Math.PI * 2;
    for (const k of c) {
      const x = (k % w) - mx, z = Math.floor(k / w) - mz, down = (x * Math.cos(lean) + z * Math.sin(lean)) / r, off = Math.hypot(x - 0.3 * r * -Math.cos(lean), z - 0.3 * r * -Math.sin(lean)) / r;
      const open = [k - 1, k + 1, k - w, k + w].filter((e) => !land[e]).length;
      const h = tall * (1.12 - 0.42 * off - 0.3 * Math.max(0, down)) + 1.6 * (roll(seed, 'tooth', k) - 0.5);
      out[k] = open >= 2 || (open === 1 && down > 0.35) ? 1 + Math.floor(roll(seed, 'ledge', k) * Math.min(2, tall / 2)) : Math.max(1, Math.min(tall, Math.round(h)));
    }
  }
  return out;
}

/** (Marsh) Still water winding through it, never out to the sea. */
function pools(cells: readonly number[], shore: Float32Array, height: Uint8Array, material: Uint8Array, w: number, seed: number): void {
  const inner = cells.filter((k) => shore[k]! >= 2.4);
  for (const k of inner) if (Math.abs(noise(seed, 'pool', (k % w) / 6, Math.floor(k / w) / 6)) < 0.2) {
    height[k] = 0;
    material[k] = MAT_RIVER;
  }
}

// --- what stands on it -----------------------------------------------------------------------------------------------

interface Lie {
  cells: readonly number[];
  shore: Float32Array;
  fore(x: number, z: number): number;
  side(x: number, z: number): number;
  seed: number;
  clear(x: number, z: number): boolean;
  front: number;
  R: number;
  cx: number;
  cz: number;
}
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** The stone's tone (the palette's grey), a thatched and a boarded house. */
const STONE = 3, THATCH = { color: 6, style: 2 }, BOARDS = { color: 5, style: 1 };
const HURT = packRuin({ stage: 2, cause: 'blast' }), FELL = packRuin({ stage: 3, cause: 'blast' });
const CHARRED = longBurnt(2), ASH = longBurnt(3);

function dress(o: Isle, l: Lie): void {
  const { w, height, material, groups, kind } = o, { seed, shore } = l;
  const taken = new Set<number>();
  const h = (x: number, z: number): number => (x < 0 || z < 0 || x >= w || z >= o.d ? 0 : height[x + z * w]!);
  const free = (x: number, z: number): boolean => h(x, z) > 0 && !taken.has(x + z * w) && !l.clear(x, z);
  const put = (g: Piece[]): void => {
    groups.push(g);
    for (const p of g) if (p.at !== 'edge') taken.add(p.x + p.z * w);
  };
  const tree = (x: number, z: number, style: number, ruin?: number): void => {
    if (free(x, z)) put([{ at: 'block', x, z, up: 0, kind: 'tree', color: 0, style, ...(ruin ? { ruin } : {}) }]);
  };
  /** Level ground round (x, z), r columns each way, nothing on it. */
  const level = (x: number, z: number, r: number): boolean => {
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!free(x + a, z + b) || h(x + a, z + b) !== h(x, z)) return false;
    return true;
  };
  /** The column that `want` likes best among those that `ok`. */
  const best = (ok: (x: number, z: number) => boolean, want: (x: number, z: number) => number): { x: number; z: number } | null => {
    let at: { x: number; z: number } | null = null, s = -Infinity;
    for (const k of l.cells) {
      const x = k % w, z = Math.floor(k / w), v = want(x, z);
      if (v > s && ok(x, z)) [s, at] = [v, { x, z }];
    }
    return at;
  };
  /** A jetty from the front's shore, `long` squares of boards; where it steps ashore. */
  const jetty = (long: number): { x: number; z: number } | null => {
    let at: { x: number; z: number; dx: number; dz: number } | null = null, s = -Infinity;
    for (const k of l.cells) {
      const x = k % w, z = Math.floor(k / w);
      if (height[k] !== 1 || !free(x, z)) continue;
      for (const [dx, dz] of DIRS) {
        let ok = true;
        for (let i = 1; i <= long + 1 && ok; i++) for (let q = -1; q <= 1; q++) {
          const a = x + dx * i + dz * q, b = z + dz * i + dx * q;
          if (h(a, b) > 0 && (q === 0 || i > 1)) ok = false;
          if (a < 0 || b < 0 || a >= w || b >= o.d) ok = false;
        }
        const v = dx * Math.cos(l.front) + dz * Math.sin(l.front) + 0.8 * l.fore(x, z) - 0.5 * Math.abs(l.side(x, z));
        if (ok && v > s) [s, at] = [v, { x, z, dx, dz }];
      }
    }
    if (!at) return null;
    const { x, z, dx, dz } = at;
    const boards: Piece[] = Array.from({ length: long }, (_, i): Piece => ({ at: 'block', x: x + dx * (i + 1), z: z + dz * (i + 1), up: 0, kind: 'dock', color: 0 }));
    groups.push(boards);
    return { x, z };
  };
  /** A path from one column to another over the ground, a step up or down at a time. */
  const path = (from: { x: number; z: number }, to: { x: number; z: number }): void => {
    const start = from.x + from.z * w, end = to.x + to.z * w, came = new Map<number, number>([[start, -1]]);
    for (const q = [start]; q.length; ) {
      const k = q.shift()!;
      if (k === end) break;
      for (const [dx, dz] of DIRS) {
        const x = (k % w) + dx, z = Math.floor(k / w) + dz, e = x + z * w;
        if (came.has(e) || h(x, z) === 0 || Math.abs(h(x, z) - height[k]!) > 1 || (e !== end && !free(x, z))) continue;
        came.set(e, k);
        q.push(e);
      }
    }
    if (!came.has(end)) return;
    const way: Piece[] = [];
    for (let k = end; k !== -1; k = came.get(k)!) if (free(k % w, Math.floor(k / w))) way.push({ at: 'floor', x: k % w, z: Math.floor(k / w), kind: 'path' });
    put(way);
  };
  /** A cottage two squares wide near the front, a path to its door from the jetty. */
  const cottage = (look: { color: number; style: number }, landing: { x: number; z: number } | null): { x: number; z: number } | null => {
    const at = best((x, z) => level(x, z, 1) && shore[x + z * w]! >= 2, (x, z) => -Math.abs(l.fore(x, z) - 0.25) - 0.3 * Math.abs(l.side(x, z) - 0.2));
    if (!at) return null;
    put([0, 1].map((i): Piece => ({ at: 'block', x: at.x + i, z: at.z, up: 0, kind: 'house', ...look })));
    if (landing) path(landing, { x: at.x, z: at.z + 1 });
    return at;
  };
  /** A wood: every column inside `where` (over 0), thinner at its edge. */
  const wood = (where: (x: number, z: number) => number, style: (x: number, z: number) => number, most: number): void => {
    for (const k of l.cells) {
      const x = k % w, z = Math.floor(k / w), v = where(x, z);
      if (v > 0 && material[k] !== MAT.sand && roll(seed, 'wood', k) < Math.min(most, v * 2.4)) tree(x, z, style(x, z));
    }
  };
  const drift = (x: number, z: number, tag: string, wide: number): number => noise(seed, tag, x / wide, z / wide);

  // Room for something worth stopping for: by the front's shore, off its middle, seen from the water.
  const stop = best((x, z) => level(x, z, 1) && shore[x + z * w]! >= 2 && shore[x + z * w]! <= 4.5, (x, z) => l.fore(x, z) - 0.6 * Math.abs(Math.abs(l.side(x, z)) - 0.4));
  if (stop) {
    o.stop = stop;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) taken.add(stop.x + a + (stop.z + b) * w);
  }

  switch (kind) {
    case 'cay': {
      // Palms leaning together in two or three clumps, the rest bare sand.
      const clumps = 2 + Math.floor(roll(seed, 'clumps') * 2 + (l.R * l.R) / 90);
      for (let i = 0; i < clumps; i++) {
        const c = best((x, z) => free(x, z) && shore[x + z * w]! >= 1.4, (x, z) => roll(seed, 'clump', x + i * 512, z) + 0.12 * shore[x + z * w]!);
        if (c) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.hypot(a, b) < 2.4 && (shore[c.x + a + (c.z + b) * w] ?? 0) >= 1 && roll(seed, 'palm', a + i * 16, b) < 0.5) tree(c.x + a, c.z + b, TREE_KIND.palm);
      }
      break;
    }
    case 'pines': {
      const at = l.R > 6 ? jetty(3) : null;
      if (at && l.R > 8) cottage(BOARDS, at);
      wood((x, z) => 0.42 - l.fore(x, z) + 0.3 * drift(x, z, 'edge', 4), () => TREE_KIND.pine, 0.72);
      break;
    }
    case 'wood': {
      const at = l.R > 6 ? jetty(3) : null;
      const glade = best((x, z) => level(x, z, 1), (x, z) => -Math.abs(l.fore(x, z)) - Math.abs(l.side(x, z)));
      if (glade) {
        if (at) path(at, glade);
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) taken.add(glade.x + a + (glade.z + b) * w);
      }
      wood((x, z) => 0.62 - 0.6 * l.fore(x, z) + 0.35 * drift(x, z, 'edge', 4), (x, z) => (drift(x, z, 'sort', 5) > 0.45 ? TREE_KIND.round : TREE_KIND.grove), 0.7);
      break;
    }
    case 'pasture': {
      const at = l.R > 7 ? jetty(3) : null, home = l.R > 7 ? cottage(THATCH, at) : null;
      walls();
      // A few trees by the house, and a windbreak along the back.
      if (home) for (const [a, b] of [[-2, -1], [3, -1], [3, 0]] as const) tree(home.x + a, home.z + b, TREE_KIND.round);
      wood((x, z) => -0.62 - l.fore(x, z) + 0.2 * drift(x, z, 'edge', 3), () => TREE_KIND.round, 0.55);
      break;
    }
    case 'stacks':
      // A bent pine or two on the tallest.
      for (const k of l.cells) if (material[k] === MAT.grass && height[k]! >= 6 && roll(seed, 'bent', k) < 0.22) tree(k % w, Math.floor(k / w), TREE_KIND.pine);
      break;
    case 'marsh':
      // Willows by the water, in twos and threes.
      wood((x, z) => (DIRS.some(([a, b]) => material[x + a + (z + b) * w] === MAT_RIVER) ? 0.5 * drift(x, z, 'willows', 3.5) + 0.05 : 0), () => TREE_KIND.willow, 0.6);
      wood((x, z) => (shore[x + z * w]! > 1.5 ? 0.9 * drift(x, z, 'carr', 5) - 0.12 - 0.35 * l.fore(x, z) : 0), (x, z) => (drift(x, z, 'sort', 3) > 0.2 ? TREE_KIND.round : TREE_KIND.willow), 0.55);
      wood((x, z) => drift(x, z, 'alders', 4) - 0.6, () => TREE_KIND.bush, 0.6);
      break;
    case 'burnt':
      // Black stems over the hill, some down; the green coming back along the shore.
      for (const k of l.cells) {
        const x = k % w, z = Math.floor(k / w), up = height[k]!;
        if (up > 1 && roll(seed, 'burnt', k) < 0.42) tree(x, z, TREE_KIND.pine, roll(seed, 'down', k) < 0.35 ? ASH : CHARRED);
      }
      wood((x, z) => (h(x, z) === 1 ? drift(x, z, 'green', 3) - 0.1 : 0), () => TREE_KIND.bush, 0.5);
      break;
    case 'ruin':
      ruin();
      wood((x, z) => 0.12 - 0.4 * l.fore(x, z) + 0.6 * drift(x, z, 'edge', 3.5), (x, z) => (drift(x, z, 'sort', 5) > 0.3 ? TREE_KIND.cypress : TREE_KIND.grove), 0.62);
      break;
    case 'orchard': {
      const at = l.R > 7 ? jetty(3) : null;
      if (l.R > 7) cottage(THATCH, at);
      // Rows, every other square.
      for (const k of l.cells) {
        const x = k % w, z = Math.floor(k / w);
        if (x % 2 === 0 && z % 2 === 0 && shore[k]! >= 2.2 && material[k] === MAT.grass && l.fore(x, z) < 0.35) tree(x, z, TREE_KIND.fruit);
      }
      break;
    }
    case 'heath': {
      // A ring of old pillars on the open ground, birches in the lee, low scrub over the rest.
      const c = best((x, z) => level(x, z, 2) && shore[x + z * w]! >= 3, (x, z) => -Math.hypot(l.fore(x, z) - 0.1, l.side(x, z)));
      if (c) {
        const ringOf = [[-2, 0], [-1, -2], [1, -2], [2, 0], [1, 2], [-1, 2]] as const;
        put(ringOf.flatMap(([a, b], i): Piece[] => Array.from({ length: i % 3 === 1 ? 1 : 2 }, (_, up): Piece => ({ at: 'block', x: c.x + a, z: c.z + b, up, kind: 'pillar', color: STONE, ...(i === 4 ? { ruin: HURT } : {}) }))));
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) taken.add(c.x + a + (c.z + b) * w);
      }
      wood((x, z) => drift(x, z, 'birch', 4) - 0.35, () => TREE_KIND.round, 0.6);
      wood((x, z) => drift(x, z, 'heath', 2.5) - 0.3, () => TREE_KIND.bush, 0.45);
      break;
    }
    case 'scrub':
      wood((x, z) => drift(x, z, 'cypress', 3.5) - 0.2, () => TREE_KIND.cypress, 0.5);
      wood((x, z) => drift(x, z, 'scrub', 2.5) - 0.45, () => TREE_KIND.bush, 0.5);
      break;
  }

  /** Dry stone walls across the grass: one along the island, one or two off it to the shore, a gap to pass in each. */
  function walls(): void {
    const along = Math.abs(Math.cos(l.front)) > Math.abs(Math.sin(l.front)), mx = Math.round(l.cx), mz = Math.round(l.cz);
    const lines: { fix: number; x: boolean }[] = [{ fix: along ? mx - 1 : mz - 1, x: !along }, { fix: (along ? mz : mx) - Math.round(l.R * 0.45), x: along }, { fix: (along ? mz : mx) + Math.round(l.R * 0.5), x: along }];
    lines.forEach(({ fix, x: ew }, i) => {
      const run: Piece[] = [], gap = Math.floor(roll(seed, 'gap', i) * 5) - 2 + (ew ? mx : mz);
      for (const k of l.cells) {
        const x = k % w, z = Math.floor(k / w), v = ew ? x : z;
        if ((ew ? z : x) !== fix || Math.abs(v - gap) < 1 || shore[k]! < 2) continue;
        // (The cross walls run to the long one from the back.)
        if (i && l.fore(x, z) > 0.1) continue;
        const [a, b] = ew ? [x, z + 1] : [x + 1, z];
        if (h(a, b) === h(x, z) && free(x, z) && free(a, b)) run.push({ at: 'edge', x, z, side: ew ? 1 : 0, kind: 'wall' });
      }
      if (run.length > 2) groups.push(run);
    });
  }

  /** What an old hall, a watch tower or a water bridge has left. */
  function ruin(): void {
    const c = best((x, z) => level(x, z, 2) && shore[x + z * w]! >= 3, (x, z) => h(x, z) * 0.3 - Math.hypot(l.fore(x, z), l.side(x, z)));
    if (!c) return;
    const what = Math.floor(roll(seed, 'ruin') * 3), y = (x: number, z: number, up: number, kind: 'marble' | 'pillar' | 'arch', hurt?: number): Piece => ({ at: 'block', x: c.x + x, z: c.z + z, up, kind, color: STONE, ...(hurt ? { ruin: hurt } : {}) });
    const at = l.R > 6 ? jetty(2) : null, g: Piece[] = [];
    if (what === 0) {
      // A gate still up, a corner of wall falling away from its height, two columns.
      for (const x of [-1, 1]) for (let u = 0; u < 3; u++) g.push(y(x, 2, u, 'marble'));
      g.push(y(0, 2, 2, 'arch'));
      [4, 3, 3, 1].forEach((n, i) => { for (let u = 0; u < n; u++) if (!(i === 1 && u === 1)) g.push(y(-2 + i, -2, u, 'marble')); });
      for (let u = 0; u < 3; u++) g.push(y(-2, -1, u, 'marble'));
      for (let u = 0; u < 2; u++) g.push(y(2, 0, u, 'pillar'));
      g.push(y(2, -2, 0, 'pillar', FELL));
    } else if (what === 1) {
      // A round tower, one side down to the ground.
      const wall = [[-1, -2, 5], [0, -2, 5], [1, -2, 4], [2, -1, 3], [2, 0, 1], [-2, -1, 5], [-2, 0, 4], [-2, 1, 2], [-1, 2, 1]] as const;
      for (const [x, z, n] of wall) for (let u = 0; u < n; u++) if (!(u === 2 && x === 0)) g.push(y(x, z, u, 'marble'));
      g.push(y(1, 1, 0, 'marble', FELL), y(0, 1, 0, 'marble', HURT));
    } else {
      // Three piers of a water bridge, two arches between them.
      for (const x of [-2, 0, 2]) for (let u = 0; u < (x === 2 ? 3 : 4); u++) g.push(y(x, 0, u, 'marble'));
      g.push(y(-1, 0, 3, 'arch'), y(1, 0, 2, 'arch'), y(2, 2, 0, 'pillar', FELL));
    }
    put(g);
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) taken.add(c.x + a + (c.z + b) * w);
    if (at) {
      taken.delete(c.x + (c.z + 3) * w);
      path(at, { x: c.x, z: c.z + 3 });
    }
  }
}
