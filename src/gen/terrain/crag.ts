// (World 19) Steep bare land drawn as square-cut rock: tall upright faces, and every flat place a ledge. Owner: World.
// The Empire's big charts only: the Free game's land is drawn as it was. Only the picture: the levels, what can be built
// and where ships and shots stop are the terrain's.
//
// The land climbs about a level a column, which drawn as it is says "steps". So the rock's columns are gathered into
// square blocks, one to four columns a side (`Tiles`), and each block has one top: its middle level, drawn to the
// nearest of every third or fourth level (which ones goes by region, so ledges break off and start again higher), flush with
// the meadow it meets, and a summit at its own height. Between two blocks stands one face, however tall. Pillars jut
// from the tall faces, teeth stand on the crests. Where she has built or dug, the block takes that column's own level,
// so a house stands on a ledge.
//
// Near and far are the same faces (./terrain.gen.ts terrainRows, render/stream.ts farTerrain), so nothing changes as
// she sails in. Each face says in `edge` how far under its lip it is, and what grows on that lip (GREEN_LIP).

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, SIZE_X, type Chunk } from '@/core/grid';
import { hashCombine, rand } from '@/core/rand';
import { MAT, type Terrain, type World } from '@/core/world';
import { PALETTE } from '@/style/palette';
import { terraceGrass, TERRAIN } from '@/style/terrain';
import { cragMap, levelAt, steepBox, steepRock } from '@/terrain/steep';
import { pine } from '../tree/species';
import { EDGE_FAR, PATTERN, parseColor, type MeshBuilder } from '../mesh';

/** A block's longest side, and the square of columns that is cut into blocks. */
const BLOCK = 4, TILE = 6;
/** How far a block's top may lie from a column's own level; a column further off stands on its own. */
const SLACK = 2;
/** How far round a column the crest is looked for. */
const CREST = 3;
/** Columns round a box whose rock its blocks ask about. */
const PAD = BLOCK + 1;
/** What she builds or digs this far off (columns) can change a column's rock. */
export const TOWN_REACH = PAD;
/** The rock of a column reads the levels this far from it (columns): its block, whose columns are rock by those within three. */
export const CRAG_REACH = PAD + 3;
/** Where the rock meets the water it goes on under it to here. */
const DROWNED = SEA_Y - 0.2;
/** Added to a face's `edge` (how far under its lip) where grass hangs over the lip. */
export const GREEN_LIP = 32;

/** What of the town the rock asks: does something stand on a column, or did she dig it. */
export type Stands = (col: number) => boolean;
export const standsIn = (t: Terrain, w: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>): Stands => (col) => {
  if (w.terrainEdits?.has(col)) return true;
  const k = key(col % SIZE_X, t.height[col]!, (col / SIZE_X) | 0);
  return w.blocks.has(k) || w.floors.has(k);
};

/** The rock columns a chunk's drawing asks about (its own and TOWN_REACH round), by chunk, for the last land. */
let asks: { t: Terrain; by: Map<string, Int32Array> } | null = null;
/**
 * The columns of a chunk's rock (and TOWN_REACH round it) that she has built on or dug: the block of rock there takes that column's own level. For the far land,
 * whose builders are given the land without the town (sorted, so equal lists hash the same).
 */
export function taken(t: Terrain, w: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>, c: Chunk): Int32Array {
  if (!cragMap()) return NONE;
  if (asks?.t !== t) asks = { t, by: new Map() };
  const id = `${c.cx}:${c.cz}`;
  let mine = asks.by.get(id);
  if (!mine) {
    const list: number[] = [];
    for (let z = c.z0 - TOWN_REACH; z <= c.z1 + TOWN_REACH; z++) for (let x = c.x0 - TOWN_REACH; x <= c.x1 + TOWN_REACH; x++) if (steepRock(t, x, z)) list.push(columnIndex(x, z));
    asks.by.set(id, (mine = list.length ? Int32Array.from(list) : NONE));
  }
  if (mine.length === 0) return NONE;
  const stands = standsIn(t, w), out = mine.filter(stands);
  return out.length ? out : NONE;
}
const NONE = new Int32Array(0);
/** The far land's question answered from such a list. */
export const standsOn = (cols: Int32Array): Stands => (cols.length ? (col) => cols.includes(col) : () => false);

/** The blocks of the plane: a square of TILE columns, each row of squares pushed along by its own amount, cut in two and in two again. */
class Tiles {
  private readonly cut = new Map<number, Uint8Array>();
  constructor(private readonly seed: number) {}

  /** The block column (x, z) is in: its north-west column and its size. */
  at(x: number, z: number): [x: number, z: number, w: number, d: number] {
    const mz = Math.floor(z / TILE), off = Math.floor(rand(this.seed, 'row', mz) * TILE), mx = Math.floor((x + off) / TILE);
    const id = (mx + 8) * 65536 + mz + 8;
    let t = this.cut.get(id);
    if (!t) {
      t = new Uint8Array(TILE * TILE * 4);
      this.split(t, mx, mz, 0, 0, TILE, TILE, 1);
      this.cut.set(id, t);
    }
    const x0 = mx * TILE - off, z0 = mz * TILE, o = (x - x0 + (z - z0) * TILE) * 4;
    return [x0 + t[o]!, z0 + t[o + 1]!, t[o + 2]!, t[o + 3]!];
  }

  private split(t: Uint8Array, mx: number, mz: number, x: number, z: number, w: number, d: number, path: number): void {
    const long = Math.max(w, d), r = rand(this.seed, 'cut', mx, mz, path);
    if (long > BLOCK || (long > 2 && r < 0.62)) {
      const k = 1 + Math.floor(rand(this.seed, 'at', mx, mz, path) * (long - 1)), at = long > BLOCK ? Math.min(long - 2, Math.max(2, k)) : k;
      if (w >= d) {
        this.split(t, mx, mz, x, z, at, d, path * 2);
        this.split(t, mx, mz, x + at, z, w - at, d, path * 2 + 1);
      } else {
        this.split(t, mx, mz, x, z, w, at, path * 2);
        this.split(t, mx, mz, x, z + at, w, d - at, path * 2 + 1);
      }
      return;
    }
    for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) t.set([x, z, w, d], (i + j * TILE) * 4);
  }
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** What a ledge is: bare stone, grass, or heather. */
const BARE = 0, GRASS = 1, HEATHER = 2;

/** The rock of a box of columns. */
export class Crag {
  /** The columns known: the box and PAD round it. */
  private readonly ox: number;
  private readonly oz: number;
  private readonly wide: number;
  private readonly deep: number;
  private readonly rock: Uint8Array;
  /** Per column: built on or dug. */
  private readonly held: Uint8Array;
  /** Per column of the box and one round: the level its rock is drawn at (0: not rock), and what its top is. */
  private readonly top: Uint8Array;
  private readonly grows: Uint8Array;
  private readonly seed: number;
  private any = false;

  private constructor(private readonly t: Terrain, private readonly x0: number, private readonly z0: number, private readonly x1: number, private readonly z1: number, stands: Stands) {
    const ox = (this.ox = x0 - PAD), oz = (this.oz = z0 - PAD), W = (this.wide = x1 - x0 + 1 + 2 * PAD), D = (this.deep = z1 - z0 + 1 + 2 * PAD);
    this.seed = t.seed ^ 0x19c;
    this.held = new Uint8Array(W * D);
    this.top = new Uint8Array(W * D);
    this.grows = new Uint8Array(W * D);
    const steep = steepBox(t, ox, oz, W, D);
    this.rock = steep ?? new Uint8Array(W * D);
    if (!steep) return;
    const rock = steep;
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      if (rock[x + z * W] && stands(columnIndex(ox + x, oz + z))) this.held[x + z * W] = 1;
    }
    const tiles = new Tiles(this.seed);
    for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      const i = this.i(x, z);
      if (!rock[i]) continue;
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) this.any = true;
      if (this.top[i] === 0) this.block(tiles.at(x, z));
    }
  }

  static of(t: Terrain, x0: number, z0: number, x1: number, z1: number, stands: Stands): Crag | null {
    if (!cragMap()) return null;
    const c = new Crag(t, x0, z0, x1, z1, stands);
    return c.any ? c : null;
  }

  private i(x: number, z: number): number {
    return x - this.ox + (z - this.oz) * this.wide;
  }

  /** The top of the block column (x, z) is in, as a slab as thick as its lip. */
  ledge(b: MeshBuilder, x: number, z: number): void {
    const [bx, bz, w, d] = new Tiles(this.seed).at(x, z), level = this.levelOf(x, z), y = level * CELL_H;
    const has = (i: number, j: number): boolean => i >= bx && i < bx + w && j >= bz && j < bz + d && this.is(i, j) && this.levelOf(i, j) === level;
    this.flat(b, level, GRASS);
    for (let j = bz; j < bz + d; j++) for (let i = bx; i < bx + w; i++) {
      if (!has(i, j)) continue;
      const skip = (['e', 'w', 's', 'n'] as const).filter((_, k) => has(i + SIDES[k]![0], j + SIDES[k]![1]));
      b.box([i, y - 0.16, j], [i + 1, y, j + 1], { skip: ['bottom', ...skip] });
    }
  }

  /** True where the column is drawn as rock (within the box and PAD round it). */
  is(x: number, z: number): boolean {
    const i = x - this.ox, j = z - this.oz;
    return i >= 0 && j >= 0 && i < this.wide && j < this.deep && this.rock[i + j * this.wide] === 1;
  }

  /** The level a column of rock is drawn at (the box and one round it). */
  levelOf(x: number, z: number): number {
    return this.top[this.i(x, z)]!;
  }

  /** The ledge an even slope has nearest a level: every third level or every fourth, counted from one, by region. */
  private nearest(x: number, z: number, h: number): number {
    const wx = x + (rand(this.seed, 'wx', x >> 2, z >> 2) - 0.5) * 5, wz = z + (rand(this.seed, 'wz', x >> 2, z >> 2) - 0.5) * 5;
    const rx = Math.floor(wx / 13), rz = Math.floor(wz / 13), rise = rand(this.seed, 'rise', rx, rz) < 0.5 ? 3 : 4, from = Math.floor(rand(this.seed, 'from', rx, rz) * rise);
    return Math.max(1, Math.round((h - from) / rise) * rise + from);
  }

  /** Gives every column of a block its level. */
  private block([bx, bz, w, d]: readonly [number, number, number, number]): void {
    const { t, held, top, grows } = this;
    const levels: number[] = [], pins: number[] = [], meets: number[] = [];
    let crest = 0;
    for (let z = bz; z < bz + d; z++) for (let x = bx; x < bx + w; x++) {
      if (!this.is(x, z)) continue;
      const h = levelAt(t, x, z);
      (held[this.i(x, z)] ? pins : levels).push(h);
      if (h > crest && this.crest(x, z, h, 0)) crest = h;
      for (const [dx, dz] of SIDES) {
        const g = levelAt(t, x + dx, z + dz);
        if (g > 0 && !(x + dx >= bx && x + dx < bx + w && z + dz >= bz && z + dz < bz + d) && !this.is(x + dx, z + dz)) meets.push(g);
      }
    }
    const all = levels.length ? levels : pins;
    all.sort((a, b) => a - b);
    const mid = all[all.length >> 1]!, r = rand(this.seed, 'up', bx, bz);
    let level: number;
    const near = (from: number[], by: number): number => from.filter((g) => Math.abs(g - mid) <= by).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0] ?? 0;
    const pin = near(pins, SLACK), flush = near(meets, 1);
    if (pin) level = pin;
    else if (crest) level = crest;
    else if (flush) level = flush;
    else level = Math.max(1, this.nearest(bx, bz, mid) + (r < 0.09 ? 1 : r > 0.95 ? -1 : 0));
    // What grows goes by the ledge, not the block: one level of one neighbourhood is all grass, all heather or all stone.
    const g = rand(this.seed, 'grows', Math.floor((bx + bz) / 20), Math.floor((bx - bz) / 20), level);
    let look = g > 0.8 - level * 0.012 ? BARE : g < 0.2 + level * 0.012 ? HEATHER : GRASS;
    // (Look 09) Level with a green meadow it is that meadow's own edge: a bare or a purple square there looked cut into the grass.
    // (And heather a step or two over it: khaki between green and green, it looked like a board laid on the step.)
    if (look !== GRASS && this.byMeadow(bx, bz, w, d, look === HEATHER ? level - 2 : level, level)) look = GRASS;
    for (let z = bz; z < bz + d; z++) for (let x = bx; x < bx + w; x++) {
      if (!this.is(x, z)) continue;
      const i = this.i(x, z), h = levelAt(t, x, z);
      const at = held[i] ? h : Math.abs(h - level) <= SLACK ? level : this.nearest(x, z, h);
      // (Beside ground never under its own level: that ground's bank comes down only so far.)
      // (And beside what she built never over both its floor and its own level: a house is not walled in.)
      const floor = this.floorBy(x, z);
      top[i] = at < h && this.byGround(x, z) ? h : floor > 0 ? Math.min(at, Math.max(h, floor)) : at;
      grows[i] = look;
    }
  }

  /** Whether green ground at a level from `lo` to `hi` lies within two columns of a block (one alone may be a bare spot of that meadow's own). */
  private byMeadow(bx: number, bz: number, w: number, d: number, lo: number, hi: number): boolean {
    const { t } = this;
    for (let z = bz - 2; z < bz + d + 2; z++) for (let x = bx - 2; x < bx + w + 2; x++) {
      if (!inColumnBounds(x, z)) continue;
      const i = columnIndex(x, z), h = t.height[i]!;
      if (h >= lo && h <= hi && t.material[i] === MAT.grass) return true;
    }
    return false;
  }

  /** The highest level of what she built or dug right beside a column, 0 for none. */
  private floorBy(x: number, z: number): number {
    let floor = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (this.held[this.i(x + dx, z + dz)]) floor = Math.max(floor, levelAt(this.t, x + dx, z + dz));
    return floor;
  }

  private byGround(x: number, z: number): boolean {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!this.is(x + dx, z + dz) && levelAt(this.t, x + dx, z + dz) > 0) return true;
    return false;
  }

  /** Whether nothing within CREST of a column stands more than `by` above level h. */
  private crest(x: number, z: number, h: number, by: number): boolean {
    if (h < 5) return false;
    for (let dz = -CREST; dz <= CREST; dz++) for (let dx = -CREST; dx <= CREST; dx++) if (levelAt(this.t, x + dx, z + dz) > h + by) return false;
    return true;
  }

  /** The rock of the box: its ledges, the faces between them, its pillars and teeth, its pines (`near`: as the game's own, else as two plain cones). */
  lay(b: MeshBuilder, near: boolean): void {
    if (!this.any) return;
    const { x0, z0, x1, z1 } = this, W = x1 - x0 + 1, D = z1 - z0 + 1;
    // The ledges: rectangles of one level and look, each as wide as it goes, then as deep as the whole width goes.
    const looks = new Int32Array(W * D), done = new Uint8Array(W * D);
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const i = this.i(x0 + x, z0 + z);
      if (this.rock[i]) looks[x + z * W] = this.top[i]! * 4 + this.grows[i]!;
    }
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const k = looks[x + z * W]!;
      if (k === 0 || done[x + z * W]) continue;
      let ex = x, ez = z;
      while (ex + 1 < W && looks[ex + 1 + z * W] === k && !done[ex + 1 + z * W]) ex++;
      for (let all = true; ez + 1 < D; ez++) {
        for (let i = x; i <= ex && all; i++) all = looks[i + (ez + 1) * W] === k && !done[i + (ez + 1) * W];
        if (!all) break;
      }
      for (let j = z; j <= ez; j++) done.fill(1, x + j * W, ex + 1 + j * W);
      this.flat(b, k >> 2, k & 3);
      const y = (k >> 2) * CELL_H;
      b.box([x0 + x, y - 1, z0 + z], [x0 + ex + 1, y, z0 + ez + 1], { only: ['top'] });
    }
    // The faces, joined along while they are one height.
    b.setInk('crag');
    for (const [dx, dz] of SIDES) {
      const along = dx === 0, n = along ? W : D, rows = along ? D : W;
      for (let r = 0; r < rows; r++) for (let a = 0; a < n; ) {
        const x = x0 + (along ? a : r), z = z0 + (along ? r : a), f = this.face(x, z, dx, dz);
        let e = a + 1;
        while (f && e < n && this.face(x0 + (along ? e : r), z0 + (along ? r : e), dx, dz) === f) e++;
        if (f) {
          const [lo, hi, look, out] = unface(f);
          const p = (along ? z : x) + (dx + dz > 0 ? 1 : 0), from = along ? x : z;
          this.wall(b, along, p, from, from + e - a, lo, hi, look, (dx + dz) * out);
        }
        a = e;
      }
    }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (this.rock[this.i(x, z)]) this.juts(b, x, z, near);
  }

  /** The face on one side of a column of rock as one number: from level `lo` (−1: the sea bed) to `hi`, what hangs over it, and which way it looks. 0: none. */
  private face(x: number, z: number, dx: number, dz: number): number {
    const i = this.i(x, z);
    if (!this.rock[i]) return 0;
    const j = this.i(x + dx, z + dz), hi = this.top[i]!;
    if (this.rock[j]) return this.top[j]! < hi ? face(this.top[j]!, hi, this.grows[i]!, 1) : 0;
    // Against ground: that ground's own bank comes down to this column's level, whatever its rock is drawn at.
    const g = levelAt(this.t, x + dx, z + dz), lo = Math.min(g, levelAt(this.t, x, z));
    if (hi > lo) return face(g === 0 ? -1 : lo, hi, this.grows[i]!, 1);
    return hi < lo ? face(hi, lo, BARE, -1) : 0;
  }

  private flat(b: MeshBuilder, level: number, look: number): void {
    b.setEdge(EDGE_FAR).setInk(`ground${level}`);
    if (look === BARE) b.setColor(TERRAIN.rockTop).setPattern(PATTERN.rock);
    else b.setColor(look === GRASS ? terraceGrass(Math.min(3, level)) : HEATHER_TOP).setPattern(PATTERN.grass);
  }

  /** An upright face in the plane `p`, from `a` to `c` along it, looking the way `out` points. */
  private wall(b: MeshBuilder, along: boolean, p: number, a: number, c: number, y0: number, y1: number, look: number, out: number): void {
    const green = look === BARE ? 0 : GREEN_LIP, foot = y1 - y0 + green;
    const at = (u: number, y: number): [number, number, number] => (along ? [u, y, p] : [p, y, u]);
    b.setPattern(PATTERN.crag).setColor(ROCK);
    // (The foot in its own shade.)
    const opts = { edge: [foot, foot, green, green], colors: [FOOT, FOOT, ROCK, ROCK] };
    if (along === out > 0) b.quad(at(a, y0), at(c, y0), at(c, y1), at(a, y1), opts);
    else b.quad(at(c, y0), at(a, y0), at(a, y1), at(c, y1), opts);
  }

  /** What stands out of a column: a pillar on a tall face, a tooth on the crest, a pine or a boulder on a ledge. */
  private juts(b: MeshBuilder, x: number, z: number, near: boolean): void {
    const i = this.i(x, z), { seed } = this;
    if (this.held[i]) return;
    const hi = this.top[i]! * CELL_H;
    for (let s = 0; s < 4; s++) {
      const [dx, dz] = SIDES[s]!, f = this.face(x, z, dx, dz);
      // (Over other rock or the water: on the meadow at its foot something may stand.)
      const j = this.i(x + dx, z + dz);
      if (!f || this.held[j] || (!this.rock[j] && levelAt(this.t, x + dx, z + dz) > 0)) continue;
      const [lo, , , out] = unface(f), tall = hi - lo;
      if (out < 0 || tall < 2.9 * CELL_H || rand(seed, 'pillar', x, z, s) > 0.15) continue;
      // (On a low face a squat block at its foot: a slab nearly as high as the face looks like a door.)
      const low = tall < 5.5 * CELL_H, w = (low ? 0.75 : 0.5) + 0.25 * rand(seed, 'pw', x, z, s), at = rand(seed, 'pa', x, z, s) * (1 - w), far = (low ? 0.35 : 0.2) + 0.25 * rand(seed, 'po', x, z, s);
      const y = lo + tall * (low ? 0.2 + 0.25 * rand(seed, 'ph', x, z, s) : 0.72 + 0.24 * rand(seed, 'ph', x, z, s));
      const u0 = (dx ? z : x) + at, p = (dx ? x : z) + (dx + dz > 0 ? 1 : 0), q = p + (dx + dz) * far;
      this.prism(b, dx ? Math.min(p, q) : u0, dx ? u0 : Math.min(p, q), dx ? Math.max(p, q) : u0 + w, dx ? u0 + w : Math.max(p, q), lo, y, dx ? (dx > 0 ? 'w' : 'e') : dz > 0 ? 'n' : 's');
    }
    this.tooth(b, x, z, hi);
    this.pine(b, x, z, hi, near);
    this.boulder(b, x, z, hi);
  }

  /** A boulder on a green ledge here and there: rough and low (a square one looks like a crate). */
  private boulder(b: MeshBuilder, x: number, z: number, hi: number): void {
    const { seed } = this;
    if (this.grows[this.i(x, z)] === BARE || rand(seed, 'boulder', x, z) > 0.009) return;
    const r = 0.2 + 0.16 * rand(seed, 'bw', x, z), h = r * (0.8 + 0.5 * rand(seed, 'bh', x, z));
    b.push();
    b.translate(x + 0.4 + 0.2 * rand(seed, 'bx', x, z), hi, z + 0.4 + 0.2 * rand(seed, 'bz', x, z));
    b.setColor(TERRAIN.rockTop).setPattern(PATTERN.rock).setEdge(EDGE_FAR).setInk('boulder');
    b.lathe([[r, 0], [r * 0.7, h * 0.8], [0, h]], { segments: 5 });
    b.pop();
    b.setInk('crag');
  }

  /** Whether a column is its crest's spire: the highest of all within CREST, one of as many as are as high, over a drop of four levels or more. */
  private spire(x: number, z: number): boolean {
    const { t, seed } = this, h = levelAt(t, x, z);
    if (h < 5 || !this.is(x, z) || this.held[this.i(x, z)]) return false;
    const mine = rand(seed, 'spire', x, z);
    let low = h;
    for (let dz = -CREST; dz <= CREST; dz++) for (let dx = -CREST; dx <= CREST; dx++) {
      const o = levelAt(t, x + dx, z + dz);
      if (o > h || (o === h && (dx || dz) && rand(seed, 'spire', x + dx, z + dz) > mine)) return false;
      if (o < low) low = o;
    }
    return h - low >= 4;
  }

  /** A crest's spire of square stone, and the lower stones that lean on it, so the skyline runs up to a point. */
  private tooth(b: MeshBuilder, x: number, z: number, hi: number): void {
    const { t, seed } = this;
    if (levelAt(t, x, z) < 4) return;
    let of = -1, by = 0;
    for (let k = 0; k < 9 && of < 0; k++) {
      if (k % 2 === 0 && k !== 4) continue; // (its four sides, not its corners)
      const dx = (k % 3) - 1, dz = ((k / 3) | 0) - 1;
      if (this.spire(x + dx, z + dz)) {
        of = columnIndex(x + dx, z + dz);
        by = Math.abs(dx) + Math.abs(dz);
      }
    }
    if (of < 0) return;
    const X = of % SIZE_X, Z = (of / SIZE_X) | 0, foot = levelAt(t, X, Z) * CELL_H, up = rand(seed, 'tall', of), tall = 1 + 2.4 * up;
    if (up < 0.35) return; // (some crests stay blunt)
    const top = foot + tall * (by === 0 ? 1 : 0.2 + 0.5 * rand(seed, 'th', x, z));
    if (top < hi + 0.25) return;
    // (The spire a little slimmer than its column; the stones beside it reach up to it.)
    const s = by === 0 ? 0.06 : 0.04, cut = by === 0 ? 0 : 0.15 + 0.35 * rand(seed, 'tw', x, z);
    this.prism(b, x + s + (x < X ? cut : 0), z + s + (z < Z ? cut : 0), x + 1 - s - (x > X ? cut : 0), z + 1 - s - (z > Z ? cut : 0), hi, top, null);
  }

  /** Pines on the ledges, in groves, under the snow. */
  private pine(b: MeshBuilder, x: number, z: number, hi: number, near: boolean): void {
    const { seed } = this;
    if (this.grows[this.i(x, z)] === BARE || hi > 9 * CELL_H) return;
    const grove = rand(seed, 'grove', x >> 3, z >> 3) > 0.6;
    if (rand(seed, 'pine', x, z) > (grove ? 0.09 : 0.008)) return;
    const px = x + 0.3 + 0.4 * rand(seed, 'px', x, z), pz = z + 0.3 + 0.4 * rand(seed, 'pz', x, z), size = 0.95 + 0.45 * rand(seed, 'ps', x, z);
    b.push();
    b.translate(px, hi, pz);
    b.scale(size);
    if (near) pine(b, (...k) => rand(seed, 'p', x, z, ...k));
    else {
      b.setPattern(PATTERN.leaves).setColor(PINE).setEdge(EDGE_FAR).setInk('pine');
      for (const [y, r, top] of [[0.24, 0.36, 0.92], [0.66, 0.25, 1.28]] as const) b.lathe([[r, y], [0, top]], { segments: 4 });
    }
    b.pop();
  }

  /** An upright square stone, without the side it leans on. */
  private prism(b: MeshBuilder, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, leans: 'n' | 'e' | 's' | 'w' | null): void {
    if (leans !== 's') this.wall(b, true, z1, x0, x1, y0, y1, BARE, 1);
    if (leans !== 'n') this.wall(b, true, z0, x0, x1, y0, y1, BARE, -1);
    if (leans !== 'e') this.wall(b, false, x1, z0, z1, y0, y1, BARE, 1);
    if (leans !== 'w') this.wall(b, false, x0, z0, z1, y0, y1, BARE, -1);
    b.setColor(TERRAIN.rockTop).setPattern(PATTERN.rock).setEdge(EDGE_FAR);
    b.box([x0, y0, z0], [x1, y1, z1], { only: ['top'] });
  }
}

/** The level the rock of a column is drawn at (0: not rock), kept by chunk until the land or the town changes. */
let seen: { t: Terrain; blocks: World['blocks']; floors: World['floors']; by: Map<number, Crag | null> } | null = null;
export function rockLevel(t: Terrain, w: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>, x: number, z: number): number {
  if (!cragMap() || !inColumnBounds(x, z) || t.material[columnIndex(x, z)] !== MAT.rock) return 0;
  if (seen?.t !== t || seen.blocks !== w.blocks || seen.floors !== w.floors) seen = { t, blocks: w.blocks, floors: w.floors, by: new Map() };
  const cx = x >> 4, cz = z >> 4, id = cx + cz * 4096;
  let c = seen.by.get(id);
  if (c === undefined) seen.by.set(id, (c = Crag.of(t, cx * 16, cz * 16, cx * 16 + 15, cz * 16 + 15, standsIn(t, w))));
  return c?.is(x, z) ? c.levelOf(x, z) : 0;
}

/** The ledge a piece put down on column (x, z) of rock would stand on: the block's top at that column's own level, a slab. Nothing where there is no rock. */
export function ledgeFor(b: MeshBuilder, t: Terrain, w: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>, x: number, z: number): void {
  if (rockLevel(t, w, x, z) === 0) return;
  const stands = standsIn(t, w), col = columnIndex(x, z), c = Crag.of(t, x - BLOCK, z - BLOCK, x + BLOCK, z + BLOCK, (i) => i === col || stands(i));
  c?.ledge(b, x, z);
}

const HEATHER_TOP = '#c9c4a4', PINE = '#6f9c78';
const ROCK = parseColor(PALETTE.rock), FOOT = ROCK.map((c) => Math.round(c * 0.86)) as [number, number, number];

const face = (lo: number, hi: number, look: number, out: 1 | -1): number => (((lo + 1) * 32 + hi) * 4 + look) * 2 + (out > 0 ? 1 : 0);
/** Its foot and its top (world heights), what hangs over it, which way it looks. */
const unface = (f: number): [lo: number, hi: number, look: number, out: 1 | -1] => {
  const lo = (f >> 8) - 1;
  return [lo < 0 ? DROWNED : lo * CELL_H, ((f >> 3) & 31) * CELL_H, (f >> 1) & 3, f & 1 ? 1 : -1];
};

/** Whether any rock is near enough a chunk (or a strip of one) for the levels round it to matter to its drawing, and those levels, hashed. */
export function cragHash(t: Terrain, c: Pick<Chunk, 'x0' | 'z0' | 'x1' | 'z1'>): number {
  if (!cragMap()) return 0;
  let any = false;
  for (let z = c.z0 - 1; z <= c.z1 + 1 && !any; z++) for (let x = c.x0 - 1; x <= c.x1 + 1 && !any; x++) any = steepRock(t, x, z);
  if (!any) return 0;
  let h = 0x17b;
  for (let z = c.z0 - CRAG_REACH; z <= c.z1 + CRAG_REACH; z++) for (let x = c.x0 - CRAG_REACH; x <= c.x1 + CRAG_REACH; x++) h = hashCombine(h, levelAt(t, x, z));
  return h;
}
