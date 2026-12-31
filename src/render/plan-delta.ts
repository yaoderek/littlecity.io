// (Platform 33) What of a big world's plan the view has to look at after an edit, or when a far district came in. A plan is
// joined from its districts' (src/resolve/parts.ts), and one that did not change keeps its plan and its structures' map from
// join to join: only those gone and those come can have anything new. The view went through every structure of the world, and
// hashed every chunk and tile of it, each time: 5 to 14 ms of the frame of every click, and of each district that came in.

import { CHUNK, keyX, keyZ, SIZE_X, SIZE_Z, type CellKey } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { CRAG_REACH } from '@/gen/terrain/crag';
import { partsOfMap } from '@/resolve/layers';
import { keptBy, shapeParts } from '@/resolve/parts';
import type { ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { deltaBetween } from '@/world/delta';

/** A district's structures, as the joined plan has them. */
type Home = ReadonlyMap<StructureId, Structure>;

export interface PlanDelta {
  /** The districts' structures that are no more, and those that are new (a district built on is both). */
  gone: readonly Home[];
  come: readonly Home[];
  /** The chunks (by key) those stand in. */
  chunks: ReadonlySet<string>;
  /** The chunks (z × width + x) whose land or supports may be drawn another way; null: not known, any may. */
  layers: ReadonlySet<number> | null;
}

/** The chunk a structure is drawn in: its first cell's. */
export const structureChunk = (s: Pick<Structure, 'cells' | 'edges'>): string => {
  const c = s.cells[0] ?? s.edges[0]! >> 1;
  return `${Math.floor(keyX(c) / CHUNK)}:${Math.floor(keyZ(c) / CHUNK)}`;
};

const chunksOf = keptBy((home: Home): ReadonlyMap<string, readonly Structure[]> => {
  const out = new Map<string, Structure[]>();
  home.forEach((s) => {
    const k = structureChunk(s), list = out.get(k);
    if (list) list.push(s);
    else out.set(k, [s]);
  });
  return out;
});

/** The plan's structures by the chunk they are drawn in, each chunk's in the plan's order. */
export function structuresByChunk(plan: ShapePlan): Map<string, readonly Structure[]> {
  const out = new Map<string, readonly Structure[]>();
  for (const home of partsOfMap(plan.structures))
    chunksOf(home).forEach((list, k) => {
      const had = out.get(k);
      out.set(k, had ? [...had, ...list] : list);
    });
  return out;
}

/** The structures of these chunks alone put into `by` as the plan has them now. */
export function refreshChunks(by: Map<string, readonly Structure[]>, plan: ShapePlan, chunks: Iterable<string>): void {
  const homes = partsOfMap(plan.structures).map(chunksOf);
  for (const k of chunks) {
    let all: readonly Structure[] | null = null;
    for (const h of homes) {
      const list = h.get(k);
      if (list) all = all ? [...all, ...list] : list;
    }
    if (all) by.set(k, all);
    else by.delete(k);
  }
}

/** A block at a step in the ground squares the land's corner two columns off (src/gen/terrain/terrain.gen.ts landHash). */
const STEP_REACH = 2;

/** So many columns moved are a blast's or a stroke of the land tools; more (another island) and all of it is looked at. */
const MOST_COLUMNS = 2000;
/** The columns whose land differs, or null: another chart, or too many. (Half a millisecond over the Empire's.) */
function movedColumns(a: Terrain, b: Terrain): number[] | null {
  const out: number[] = [];
  if (a === b) return out;
  if (a.seed !== b.seed || a.height.length !== b.height.length || !a.shelf !== !b.shelf) return null;
  const { height: ha, material: ma, shelf: sa } = a, { height: hb, material: mb, shelf: sb } = b;
  for (let i = 0; i < ha.length; i++) if (ha[i] !== hb[i] || ma[i] !== mb[i] || (sa !== sb && sa![i] !== sb![i])) if (out.push(i) > MOST_COLUMNS) return null;
  return out;
}

/** What differs from `was` to `next`, or null: the land itself is another, and all of it is looked at. */
export function planDelta(was: ShapePlan, next: ShapePlan): PlanDelta | null {
  // (Platform 45) A dab of Dig or Raise moves a few columns: the chunks whose drawing reads those, not all the world's (150 ms a dab).
  const land = movedColumns(was.terrain, next.terrain);
  if (!land) return null;
  const pa = shapeParts(was), pb = shapeParts(next), ha = partsOfMap(was.structures), hb = partsOfMap(next.structures);
  if (pa.length !== ha.length || pb.length !== hb.length) return null;
  const had = new Map<Home, ShapePlan>(), has = new Map<Home, ShapePlan>();
  ha.forEach((h, i) => had.set(h, pa[i]!));
  hb.forEach((h, i) => has.set(h, pb[i]!));
  const gone = ha.filter((h, i) => has.get(h) !== pa[i]), come = hb.filter((h, i) => had.get(h) !== pb[i]);
  const chunks = new Set<string>();
  for (const h of [...gone, ...come]) for (const k of chunksOf(h).keys()) chunks.add(k);

  for (const col of land) {
    const x = col % SIZE_X, z = (col / SIZE_X) | 0;
    for (let cz = Math.max(0, z - CRAG_REACH) >> SHIFT; cz <= Math.min(SIZE_Z - 1, z + CRAG_REACH) >> SHIFT; cz++)
      for (let cx = Math.max(0, x - CRAG_REACH) >> SHIFT; cx <= Math.min(SIZE_X - 1, x + CRAG_REACH) >> SHIFT; cx++) chunks.add(`${cx}:${cz}`);
  }

  // (The town on moved land is not known piece by piece: the land of every chunk in full view is asked.)
  const moved = land.length ? null : deltaBetween(was.world, next.world);
  if (!moved) return { gone, come, chunks, layers: null };
  const layers = new Set<number>(), width = Math.ceil(SIZE_X / CHUNK);
  const near = (c: CellKey, r: number): void => {
    const x = keyX(c), z = keyZ(c);
    for (let cz = Math.max(0, z - r) >> SHIFT; cz <= Math.min(SIZE_Z - 1, z + r) >> SHIFT; cz++)
      for (let cx = Math.max(0, x - r) >> SHIFT; cx <= Math.min(SIZE_X - 1, x + r) >> SHIFT; cx++) layers.add(cz * width + cx);
  };
  for (const c of moved.cells) near(c, STEP_REACH);
  for (const h of gone) for (const s of had.get(h)!.supports) near(s.carries, 0);
  for (const h of come) for (const s of has.get(h)!.supports) near(s.carries, 0);
  return { gone, come, chunks, layers };
}
const SHIFT = Math.log2(CHUNK);
