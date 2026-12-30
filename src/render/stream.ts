// A big world, streamed (World 02, "a world that big draws fast"). On a map bigger than the Free island only
// the chunks near her are built in full blocks; the rest of the world is drawn as a cheap silhouette: every
// structure as plain boxes in its own colour, the land as one block a column, the sea as one sheet a chunk.
// Chunks come in, nearest first, as she sails toward them (a few milliseconds a frame, the silhouette shown
// until the chunk is whole) and go back to the silhouette when she has sailed on, their geometry freed.
//
// This file is the pure part: which chunks are near, and the silhouette meshes. The view (./index.ts) does
// the building and the swapping.

import { CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z, unedge, type Chunk } from '@/core/grid';
import { isFloorKind, type StructureKind } from '@/core/kinds';
import { hashCombine } from '@/core/rand';
import { MAT, type Terrain, type World } from '@/core/world';
import { EDGE_FAR, MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { Crag, cragHash, type Stands } from '@/gen/terrain/crag';
import { emitSlab } from '@/gen/terrain/terrain.gen';
import type { Structure } from '@/resolve/plan';
import { personalityOf } from '@/style/houses';
import { structureStyle } from '@/resolve/structures';
import { PALETTE, rampColor, RAMPS } from '@/style/palette';
import { terraceGrass } from '@/style/terrain';
import { sortIndicesBy } from './tiles/sort';

/** A chunk this close to her (columns, to its nearest edge) is built in full. */
export const NEAR = 72;
/** A full chunk this far from her goes back to its silhouette. (Between the two it stays as it is.) */
export const FAR = 96;
/** Within this of her, a chunk that is not full is built at once behind the loader, and in play before all else (LAND_MS a frame). */
export const SNAP = 40;
/** A focus that moved further than this in one frame jumped. */
export const JUMP = 24;
/** A structure of this many cells or more is built ahead of its chunk and kept (one generator call can take 100 ms). */
export const BIG = 150;
/**
 * (Platform 33) How near (columns, to its chunk) a big structure is built ahead, and how far it is let go again. Every
 * wonder of the chart was built at the start and kept: eleven of them, five million vertices, 120 MB on the card, the
 * biggest (two million) a thousand columns from her. This near it is still there long before its chunk comes in (NEAR).
 */
export const BIG_NEAR = 160;
export const BIG_FAR = 208;
/** A structure that took this long (ms) to build is kept too, once built. */
export const HEAVY_MS = 12;
/**
 * (2026-12-15, the survey) An eye higher than this over the sea is that much further from every chunk: flying
 * high, the world below stays its silhouette, and only an eye come down low builds chunks in full.
 */
export const LIFT_FROM = 60;
/** How much further than its ground distance an eye at height y is from every chunk. */
export const liftOf = (y: number): number => Math.max(0, y - SEA_Y - LIFT_FROM);
/** Where the stream centres round an eye (columns: a little ahead of it), and its lift. */
export const EYE_AHEAD = 16;
export function eyeFocus(eye: readonly [number, number, number], yaw: number): [x: number, z: number, lift: number] {
  const y = (yaw * Math.PI) / 180;
  return [eye[0] - Math.sin(y) * EYE_AHEAD, eye[2] - Math.cos(y) * EYE_AHEAD, liftOf(eye[1])];
}
/** (Platform 24) A glide's stream centre (EyePose.stream) `k` of the way from `a` to `b`. */
export function streamBetween(a: readonly [number, number, number], b: readonly [number, number, number], k: number): [x: number, z: number, lift: number] {
  const t = Math.min(1, Math.max(0, k));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * A chunk's land is built in this many strips of rows, and one is built again when what stands on its steps changes.
 * (Platform 21: a row each, for the frame that built them. Platform 33: the workers build them, and the larger a strip the
 * fewer pieces its level sea and lawn are laid in: src/gen/terrain/sheets.ts.)
 */
export const ROW_STRIPS = 4;
/** Milliseconds a frame may spend building a chunk that is coming in. */
export const STREAM_MS = 4;
/** (Platform 25) Milliseconds a frame the stream may build over a place not built: the map giving way, a view gone far (index.ts). */
export const LAND_MS = 10;
/** (Platform 25) Where the map's change (0 the 3D view, 1 the map) waits for them: still straight overhead, the map mostly showing. */
export const LAND_HOLD_K = 0.8;
/** (Platform 25) The longest it waits (seconds): then down, and whatever is still missing near comes in there. */
export const LAND_HOLD_S = 1.5;

export const chunkKey = (c: { cx: number; cz: number }): string => `${c.cx}:${c.cz}`;

/**
 * (Platform 31) The builder's view zoomed out further than this, while it pans, draws what comes into view from the
 * silhouettes and tiles: a column is a few pixels there, a house a dozen. At every zoom nearer (the scenes' 0.75, the
 * start's), and at this one once the view holds still, the near area is built in full as ever.
 */
export const TILE_ZOOM = 0.5;
/** (Platform 31) The view counts as panning for this long (ms) after its centre last moved. */
export const STILL_MS = 350;
/**
 * (Platform 31) Whether the builder's view now draws what comes into view from the tiles (nothing near built in full for
 * it): only on a big world, never at an eye, only zoomed out past TILE_ZOOM and only while it pans.
 */
export function drawsFromTiles(o: { eye: boolean; streaming: boolean; zoom: number; sinceMoved: number }): boolean {
  return !o.eye && o.streaming && o.zoom < TILE_ZOOM && o.sinceMoved < STILL_MS;
}

/**
 * Distance (columns) from the point (x, z), `lift` over the ground, to the nearest point of the chunk's square. (Tiles 5) A square root, not
 * Math.hypot: the builtin hands back a fresh heap number each call, and streamPlan called it twice for each of the
 * 4096 chunks every frame (36 MB of garbage in a 15 s flight here).
 */
export function chunkDistance(c: Chunk, x: number, z: number, lift = 0): number {
  const dx = Math.max(c.x0 - x, 0, x - (c.x1 + 1));
  const dz = Math.max(c.z0 - z, 0, z - (c.z1 + 1));
  return Math.sqrt(dx * dx + dz * dz + lift * lift);
}

const keysOf = new WeakMap<readonly Chunk[], string[]>();

/** A list of chunks that is a whole grid, row by row from the origin (as the world's is), and each one's place in it by its key; null: it is not. */
interface Grid {
  wide: number;
  high: number;
  side: number;
  at: Map<string, number>;
}
const grids = new WeakMap<readonly Chunk[], Grid | null>();
function gridOf(chunks: readonly Chunk[]): Grid | null {
  let grid = grids.get(chunks);
  if (grid !== undefined) return grid;
  grid = null;
  const last = chunks[chunks.length - 1];
  if (last) {
    const wide = last.cx + 1, high = last.cz + 1, side = last.x1 + 1 - last.x0;
    if (wide * high === chunks.length && chunks.every((c, i) => c.cx === i % wide && c.cz === Math.floor(i / wide) && c.x0 === c.cx * side && c.z0 === c.cz * side && c.x1 === c.x0 + side - 1 && c.z1 === c.z0 + side - 1)) {
      grid = { wide, high, side, at: new Map(chunks.map((c, i) => [chunkKey(c), i])) };
    }
  }
  grids.set(chunks, grid);
  return grid;
}

/** What streamPlan hands back; pass the same one every frame and it is filled again (nothing made a frame). */
export interface StreamPlan {
  enter: Chunk[];
  leave: string[];
  /** Scratch: each chunk's distance, and the entering chunks' indices (and a second array for the merge sort). */
  dist?: Float64Array;
  order?: Int32Array;
  spare?: Int32Array;
}

/**
 * What to change for a focus at (x, z): the chunks to bring in (not full, within NEAR), nearest first; and
 * the full ones to send back (beyond FAR). `lift`: the eye's height over LIFT_FROM (liftOf), counted in.
 * `out` (Tiles 5): filled again in place, its arrays reused (a flight high over the chart had thousands of chunks to
 * bring in, an object each and a sort, every frame); without it a new plan is made.
 * `ahead` (Platform 33): where the view is about to be set down: the chunks within SNAP of it come in too, after its own,
 * and stay. (Platform 36) `whole`: NEAR, as the graphics level has it. (Slice 06) `reach`: that much round it instead (a wonder about to be filmed).
 */
export function streamPlan(chunks: readonly Chunk[], full: ReadonlySet<string>, x: number, z: number, lift = 0, focalPixels = Infinity, out?: StreamPlan, ahead: { x: number; z: number; reach?: number } | null = null, whole = NEAR): StreamPlan {
  // Perspective: a one-column feature projects to roughly focalPixels / distance.
  // Keep the landing radius even on small displays. Preserve a wider exit band.
  const near = Math.max(SNAP, Math.min(whole, focalPixels / 6));
  const far = near * (FAR / NEAR);
  const plan: StreamPlan = out ?? { enter: [], leave: [] };
  const n = chunks.length;
  if (!plan.dist || plan.dist.length < n) {
    plan.dist = new Float64Array(n);
    plan.order = new Int32Array(n);
    plan.spare = new Int32Array(n);
  }
  const dist = plan.dist, order = plan.order!;
  const leave = plan.leave;
  leave.length = 0;
  // (Platform 16) The keys written once per list, not a few thousand strings a frame.
  let keys = keysOf.get(chunks);
  if (!keys) keysOf.set(chunks, (keys = chunks.map(chunkKey)));
  let m = 0;
  const grid = gridOf(chunks);
  if (grid && !ahead) {
    // (Platform 33) The chunks whose square comes within `near`, row by row (the list's order), and of the full ones, which are
    // few, those too far. (All 4,096 were measured at every frame.)
    const { wide, high, side, at } = grid;
    if (lift <= near) {
      const z1 = Math.min(high - 1, Math.floor((z + near) / side)), x1 = Math.min(wide - 1, Math.floor((x + near) / side));
      for (let cz = Math.max(0, Math.ceil((z - near) / side) - 1); cz <= z1; cz++) {
        for (let cx = Math.max(0, Math.ceil((x - near) / side) - 1); cx <= x1; cx++) {
          const i = cz * wide + cx, g = chunkDistance(chunks[i]!, x, z), d = lift > 0 ? Math.sqrt(g * g + lift * lift) : g;
          if (d > near || full.has(keys[i]!)) continue;
          dist[i] = d;
          order[m++] = i;
        }
      }
    }
    let gone = 0;
    for (const k of full) {
      const i = at.get(k);
      if (i !== undefined && chunkDistance(chunks[i]!, x, z, Math.max(0, lift)) > far) plan.spare![gone++] = i;
    }
    // (In the list's order too: they leave a few a frame, the first of them first.)
    if (gone > 0) for (const i of plan.spare!.subarray(0, gone).sort()) leave.push(keys[i]!);
  } else {
    for (let i = 0; i < n; i++) {
      const g = chunkDistance(chunks[i]!, x, z);
      const d = lift > 0 ? Math.sqrt(g * g + lift * lift) : g;
      const k = keys[i]!;
      if (full.has(k)) {
        if (d > far && !(ahead && chunkDistance(chunks[i]!, ahead.x, ahead.z) <= Math.max(NEAR, ahead.reach ?? 0))) leave.push(k);
      } else if (d <= near) {
        dist[i] = d;
        order[m++] = i;
      } else if (ahead) {
        const a = chunkDistance(chunks[i]!, ahead.x, ahead.z);
        if (a > (ahead.reach ?? SNAP)) continue;
        dist[i] = near + a;
        order[m++] = i;
      }
    }
  }
  const sorted = sortIndicesBy(order, m, dist, plan.spare!);
  const enter = plan.enter;
  enter.length = m;
  for (let i = 0; i < m; i++) enter[i] = chunks[sorted[i]!]!;
  return plan;
}

/** Box inset per kind (as the stand-in generator draws them), so a fence or a tree is not a block. */
const INSET: Partial<Record<StructureKind, number>> = {
  tree: 0.25,
  fountain: 0.15,
  stall: 0.12,
  pillar: 0.3,
  fence: 0.4,
  wall: 0.3,
  windmill: 0.15,
  tower: 0.08,
  lighthouse: 0.12,
};
const insetOf = (k: StructureKind): number => INSET[k] ?? 0;
/** A cell this filled hides the face of a neighbour against it. */
const FULL = 0.15;

const cellOf = (x: number, y: number, z: number): number => x + z * 4096 + y * 16777216;

/**
 * (Tiles 5) One builder each for the silhouettes and the far land, reset for every chunk (`MeshBuilder.reset`): its
 * arrays grow once, not once a chunk (4096 of each at the start, and every build in a worker).
 */
const SIL_BUILDER = new MeshBuilder({ ink: 'far' }), LAND_BUILDER = new MeshBuilder({ ink: 'terrain' });

/**
 * (World 25) A house far off has its own roof: a town of red roofs is red from as far as it is seen (it was boxes in its walls' colours).
 * Said by the view for the world it draws; a worker's houses carry theirs (./tiles/tile-build.ts).
 */
let farWorld: World | null = null;
export const farRoofsOf = (w: World): void => void (farWorld = w);
export type FarHouse = Structure & { roof?: number };
const roofs = new WeakMap<Structure, number>();
/** A house's roof, its colour's place in the ramp and one more; 0: no roof known. */
export function farRoof(s: FarHouse): number {
  if (s.kind !== 'house') return 0;
  if (s.roof !== undefined) return s.roof;
  let r = roofs.get(s);
  if (r === undefined && farWorld) roofs.set(s, (r = personalityOf(s.seed, s.color, undefined, s.cells.length, false, structureStyle(farWorld, s)).roof + 1));
  return r ?? 0;
}
/** How high a far roof rises in its middle, and over a house one column deep (world units). */
const FAR_ROOF = { rise: 0.62, thin: 0.22 } as const;
/** The roof over one column of a house at height `y`: high at the corners the house goes on all round, low at its eaves. */
function farRoofInto(b: MeshBuilder, x: number, y: number, z: number, on: (x: number, z: number) => boolean): void {
  const up = (cx: number, cz: number): number => y + (on(cx - 1, cz - 1) && on(cx, cz - 1) && on(cx - 1, cz) && on(cx, cz) ? FAR_ROOF.rise : 0);
  const p: [number, number, number][] = [[x, up(x, z), z], [x, up(x, z + 1), z + 1], [x + 1, up(x + 1, z + 1), z + 1], [x + 1, up(x + 1, z), z]];
  const m: [number, number, number] = [x + 0.5, Math.max((p[0]![1] + p[2]![1]) / 2, (p[1]![1] + p[3]![1]) / 2) + (p.every((q) => q[1] === y) ? FAR_ROOF.thin : 0), z + 0.5];
  for (let i = 0; i < 4; i++) b.tri(p[i]!, p[(i + 1) % 4]!, m);
}

/**
 * The structures of one chunk as a silhouette: each column of cells of one structure a single box (faces
 * against a full neighbour left out), floors as thin slabs, walls and fences as thin boxes, every structure
 * in its own colour and outline. Some thirty times fewer vertices than the full blocks.
 */
export function silhouetteOf(structures: readonly Structure[], terrain: Terrain): MeshData {
  const b = SIL_BUILDER.reset();
  silhouetteInto(b, structures, terrain);
  return b.build();
}
type Face = 'top' | 'bottom' | 'n' | 's' | 'e' | 'w';
/** A box of a silhouette (columns x0 ≤ x < x1, z0 ≤ z < z1, levels y0 to y1), and the faces hidden. */
interface Block { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number; skip: Face[] }
/** Boxes side by side at the same levels made one: along x, then along z. A face stays unless hidden all along. */
function joinBlocks(list: Block[]): Block[] {
  const both = (p: Block, q: Block, any: readonly Face[]): Face[] => (['top', 'bottom', 'n', 's', 'e', 'w'] as const).filter((f) => (any.includes(f) ? (f === 'e' || f === 's' ? q : p).skip.includes(f) : p.skip.includes(f) && q.skip.includes(f)));
  const pass = (from: Block[], order: (p: Block, q: Block) => number, meets: (p: Block, q: Block) => boolean, ends: readonly Face[]): Block[] => {
    const out: Block[] = [];
    for (const q of from.sort(order)) {
      const p = out[out.length - 1];
      if (p && p.y0 === q.y0 && p.y1 === q.y1 && meets(p, q)) {
        p.skip = both(p, q, ends);
        p.x1 = q.x1;
        p.z1 = q.z1;
      } else out.push(q);
    }
    return out;
  };
  const rows = pass(list, (p, q) => p.y0 - q.y0 || p.y1 - q.y1 || p.z0 - q.z0 || p.x0 - q.x0, (p, q) => p.z0 === q.z0 && p.x1 === q.x0, ['e', 'w']);
  return pass(rows, (p, q) => p.y0 - q.y0 || p.y1 - q.y1 || p.x0 - q.x0 || p.x1 - q.x1 || p.z0 - q.z0, (p, q) => p.x0 === q.x0 && p.x1 === q.x1 && p.z1 === q.z0, ['n', 's']);
}

/**
 * The same into a builder given (its inks the silhouettes' whatever the builder's own). `joined`: the boxes side by
 * side of pieces of one kind and colour made one, floors left out, for a far tile kept all the time (Platform 38: the
 * same shape in far fewer corners).
 */
export function silhouetteInto(b: MeshBuilder, structures: readonly Structure[], terrain: Terrain, joined = false): void {
  const full = new Set<number>();
  const alike = new Map<string, { of: Structure; blocks: Block[] }>();
  for (const s of structures) {
    if (isFloorKind(s.kind) || insetOf(s.kind) > FULL) continue;
    for (const c of s.cells) full.add(cellOf(keyX(c), keyY(c), keyZ(c)));
  }
  const ground = (x: number, z: number): number => (x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z ? terrain.height[columnIndex(x, z)]! : 0);
  const fullRun = (x: number, z: number, y0: number, y1: number): boolean => {
    for (let y = y0; y <= y1; y++) if (!full.has(cellOf(x, y, z)) && y >= ground(x, z)) return false;
    return true;
  };
  for (const s of structures) {
    // (Platform 31) The small pieces (trees, fences, pillars: their boxes inset) share one ink: a wood far off is one
    // shape with one outline, not a box drawn round every tree (a thicket of lines that blurs at a distance).
    b.setColor(rampColor(s.kind, s.color)).setPattern(PATTERN.none).setEdge(EDGE_FAR).setInkId(SIL_BUILDER.inkOf(insetOf(s.kind) > FULL ? 'small' : s.id));
    if (isFloorKind(s.kind)) {
      if (joined) continue;
      for (const c of s.cells) {
        const x = keyX(c), y = keyY(c) * CELL_H, z = keyZ(c);
        b.box([x, y, z], [x + 1, y + 0.04, z + 1], { only: ['top'] });
      }
      continue;
    }
    const inset = insetOf(s.kind);
    const solid = inset <= FULL;
    let blocks: Block[] | null = null;
    if (joined && solid) {
      const k = `${s.kind}:${s.color}:${farRoof(s)}`;
      let like = alike.get(k);
      if (!like) alike.set(k, (like = { of: s, blocks: [] }));
      blocks = like.blocks;
    }
    // Each column's cells, as runs from the bottom up.
    const columns = new Map<number, number[]>();
    for (const c of s.cells) {
      const k = keyX(c) + keyZ(c) * 4096;
      let ys = columns.get(k);
      if (!ys) columns.set(k, (ys = []));
      ys.push(keyY(c));
    }
    const roof = farRoof(s), tops = new Map<number, number>();
    if (roof) for (const [k, ys] of columns) tops.set(k, Math.max(...ys));
    for (const [k, ys] of columns) {
      const x = k % 4096, z = Math.floor(k / 4096);
      ys.sort((p, q) => p - q);
      for (let i = 0; i < ys.length; ) {
        let j = i;
        while (j + 1 < ys.length && ys[j + 1] === ys[j]! + 1) j++;
        const y0 = ys[i]!, y1 = ys[j]!;
        i = j + 1;
        const skip: Face[] = [];
        if (full.has(cellOf(x, y1 + 1, z))) skip.push('top');
        else if (roof && !joined && y1 === tops.get(k)) {
          skip.push('top');
          b.setColor(RAMPS.roof[roof - 1]!);
          farRoofInto(b, x, (y1 + 1) * CELL_H, z, (cx, cz) => tops.get(cx + cz * 4096) === y1);
          b.setColor(rampColor(s.kind, s.color));
        }
        if (y0 <= ground(x, z) || full.has(cellOf(x, y0 - 1, z))) skip.push('bottom');
        if (solid) {
          if (fullRun(x, z - 1, y0, y1)) skip.push('n');
          if (fullRun(x, z + 1, y0, y1)) skip.push('s');
          if (fullRun(x + 1, z, y0, y1)) skip.push('e');
          if (fullRun(x - 1, z, y0, y1)) skip.push('w');
        }
        if (blocks) blocks.push({ x0: x, z0: z, x1: x + 1, z1: z + 1, y0, y1, skip });
        else if (skip.length < 6) b.box([x + inset, y0 * CELL_H, z + inset], [x + 1 - inset, (y1 + 1) * CELL_H, z + 1 - inset], { skip });
      }
    }
    for (const e of s.edges) {
      const { cell, side } = unedge(e);
      const x = keyX(cell), y = keyY(cell) * CELL_H, z = keyZ(cell);
      const h = s.kind === 'wall' ? 0.5 : 0.35;
      if (side === 'E') b.box([x + 0.95, y, z], [x + 1.05, y + h, z + 1], { skip: ['bottom'] });
      else b.box([x, y, z + 0.95], [x + 1, y + h, z + 1.05], { skip: ['bottom'] });
    }
  }
  for (const { of, blocks } of alike.values()) {
    const inset = insetOf(of.kind);
    b.setColor(rampColor(of.kind, of.color)).setPattern(PATTERN.none).setEdge(EDGE_FAR).setInkId(SIL_BUILDER.inkOf(of.id));
    for (const p of joinBlocks(blocks)) if (p.skip.length < 6) b.box([p.x0 + inset, p.y0 * CELL_H, p.z0 + inset], [p.x1 - inset, (p.y1 + 1) * CELL_H, p.z1 - inset], { skip: farRoof(of) ? [...p.skip, 'top'] : p.skip });
    if (!farRoof(of)) continue;
    b.setColor(RAMPS.roof[farRoof(of) - 1]!);
    for (const p of joinBlocks(blocks)) if (!p.skip.includes('top')) b.box([p.x0, p.y0 * CELL_H, p.z0], [p.x1, (p.y1 + 1) * CELL_H, p.z1], { only: ['top'] });
  }
}

/** How far below the sea the far land's blocks reach (they stand on the sea floor, out of sight). */
const FOOT = SEA_Y - 0.3;

/**
 * One chunk's land and sea as a silhouette: each land column one block (its top grass, sand or rock, its sides
 * earth, a side against a column as high left out), the sea one sheet, and the world's edge as it is.
 *
 * (Platform 21) Drawn with fewer faces, the same picture. The far land is the whole world's but the few chunks
 * round her, kept on the card and in the page all the time, and a real world's mountains made it 2.7 times what it
 * was. A face of the old drawing (one a column) is the same colour, pattern, ink and normal as its neighbour in the
 * same plane whenever the two columns have the same top and ground, and every one of those is drawn by the shader
 * from where it is in the world, never from where its face begins: so the tops are joined into rectangles of one
 * level and ground, and each side into runs along its cliff of one level and ground. Every unit of every face is
 * where it was, as it was (stream.test.ts holds it against the old drawing, column by column).
 */
export function farTerrain(chunk: Chunk, terrain: Terrain, stands: Stands = () => false): MeshData {
  const b = LAND_BUILDER.reset();
  const h = (x: number, z: number): number => (x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z ? terrain.height[columnIndex(x, z)]! : 0);
  const X0 = chunk.x0, Z0 = chunk.z0, W = chunk.x1 - chunk.x0 + 1, D = chunk.z1 - chunk.z0 + 1;
  // Each column's top as one number: level × 4 + its ground (1 sand, 2 rock, 3 grass), 0 for none.
  const tops = new Int32Array(W * D);
  // (World 17b) Its rock is the near ground's own.
  const crag = Crag.of(terrain, X0, Z0, chunk.x1, chunk.z1, stands);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const level = h(X0 + x, Z0 + z);
      if (level <= 0 || crag?.is(X0 + x, Z0 + z)) continue;
      const mat = terrain.material[columnIndex(X0 + x, Z0 + z)];
      tops[x + z * W] = level * 4 + (mat === MAT.sand ? 1 : mat === MAT.rock ? 2 : 3);
    }
  }
  const look = (k: number): void => {
    const level = k >> 2, g = k & 3;
    if (g === 1) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
    else if (g === 2) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
    else b.setColor(terraceGrass(level)).setPattern(PATTERN.grass);
    b.setEdge(EDGE_FAR).setInk(`ground${level}`);
  };
  // The tops: rectangles of one level and ground, each as wide as it goes, then as deep as the whole width goes.
  const done = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const k = tops[x + z * W]!;
      if (k === 0 || done[x + z * W]) continue;
      let x1 = x;
      while (x1 + 1 < W && tops[x1 + 1 + z * W] === k && !done[x1 + 1 + z * W]) x1++;
      let z1 = z;
      for (;;) {
        if (z1 + 1 >= D) break;
        let all = true;
        for (let i = x; i <= x1 && all; i++) all = tops[i + (z1 + 1) * W] === k && !done[i + (z1 + 1) * W];
        if (!all) break;
        z1++;
      }
      for (let j = z; j <= z1; j++) done.fill(1, x + j * W, x1 + 1 + j * W);
      look(k);
      b.box([X0 + x, FOOT, Z0 + z], [X0 + x1 + 1, (k >> 2) * CELL_H, Z0 + z1 + 1], { only: ['top'] });
    }
  }
  // The sides: a side of a column whose neighbour is lower, joined along its cliff while the level and the ground
  // (rock, or earth) stay the same. Each side as one number: level × 2 + 1 for rock, 0 for none.
  const side = (x: number, z: number, nx: number, nz: number): number => {
    const k = tops[x + z * W]!;
    if (k === 0) return 0;
    const level = k >> 2;
    return h(X0 + x + nx, Z0 + z + nz) < level ? level * 2 + ((k & 3) === 2 ? 1 : 0) : 0;
  };
  const wall = (k: number, min: [number, number, number], max: [number, number, number], face: 'n' | 's' | 'e' | 'w'): void => {
    const level = k >> 1, rock = (k & 1) === 1;
    b.setColor(rock ? PALETTE.rock : PALETTE.dirt).setPattern(rock ? PATTERN.rock : PATTERN.earth);
    b.setEdge(EDGE_FAR).setInk(`ground${level}`);
    b.box(min, max, { only: [face] });
  };
  // North and south faces run along x; east and west along z.
  for (const [face, nz] of [['n', -1], ['s', 1]] as const) {
    for (let z = 0; z < D; z++) {
      for (let x = 0; x < W; ) {
        const k = side(x, z, 0, nz);
        if (k === 0) {
          x++;
          continue;
        }
        let x1 = x;
        while (x1 + 1 < W && side(x1 + 1, z, 0, nz) === k) x1++;
        wall(k, [X0 + x, FOOT, Z0 + z], [X0 + x1 + 1, (k >> 1) * CELL_H, Z0 + z + 1], face);
        x = x1 + 1;
      }
    }
  }
  for (const [face, nx] of [['e', 1], ['w', -1]] as const) {
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; ) {
        const k = side(x, z, nx, 0);
        if (k === 0) {
          z++;
          continue;
        }
        let z1 = z;
        while (z1 + 1 < D && side(x, z1 + 1, nx, 0) === k) z1++;
        wall(k, [X0 + x, FOOT, Z0 + z], [X0 + x + 1, (k >> 1) * CELL_H, Z0 + z1 + 1], face);
        z = z1 + 1;
      }
    }
  }
  crag?.lay(b, false);
  // The sea: one sheet, a hair over the chunk's square so it meets a full neighbour's finer sheet with no crack.
  const o = 0.02;
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setEdge(4).setInk('sea');
  b.box([chunk.x0 - o, SEA_Y, chunk.z0 - o], [chunk.x1 + 1 + o, SEA_Y, chunk.z1 + 1 + o], { only: ['top'] });
  emitSlab(b, chunk);
  return b.build();
}

/**
 * (Platform 21) What a chunk's land silhouette is drawn from: its columns' heights and grounds, and the ring of
 * columns round it (a side at the chunk's edge is there when the neighbour beyond is lower).
 */
export function farLandHash(chunk: Chunk, terrain: Terrain): number {
  let h = hashCombine(0x2545f491, chunk.cx, chunk.cz);
  const x0 = Math.max(0, chunk.x0 - 1), x1 = Math.min(SIZE_X - 1, chunk.x1 + 1);
  const z0 = Math.max(0, chunk.z0 - 1), z1 = Math.min(SIZE_Z - 1, chunk.z1 + 1);
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = columnIndex(x, z);
      h = hashCombine(h, terrain.height[i]!, terrain.material[i]!);
    }
  }
  const crag = cragHash(terrain, chunk);
  return crag ? hashCombine(h, crag) : h;
}

/**
 * What a chunk's silhouette is drawn from: equal hashes, the same silhouette. `land`: its farLandHash, when the
 * caller has it already (the structures' boxes stand on the ground, so the land is part of it).
 */
export function farHash(chunk: Chunk, structures: readonly Structure[], terrain: Terrain, salt = 0, land = farLandHash(chunk, terrain)): number {
  let h = hashCombine(salt, chunk.cx, chunk.cz, structures.length);
  for (const s of structures) h = hashCombine(h, s.hash);
  return hashCombine(h, land);
}
