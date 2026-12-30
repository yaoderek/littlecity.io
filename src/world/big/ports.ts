// The ports of the far sea (World 26; Derek, 2026-12-29: "can you add these buildings from creative data just across the map …
// like a town, just like Haverstock, with their own items"). Owner: World.
//
// Each is a town of Global Village, laid as it was built there, with what grew round it (the recipes:
// src/life/lights/towns/ports, handed over as the first towns' are, ./near-places.ts). They are laid last of all on the
// chart, each in a box of its own of empty sea or shore, always the same way round (their stairs are not turned).
//
// A kept Empire gets them too, each by itself: no landing number says which it has, its own `state.ports` does (a port's
// id and the version of its recipe it was laid with; 0: left out). As a save opens (src/app/lights.ts):
//   `refusePorts`  a port not yet had, where anything of hers stands or she has dug in its box, is left out for good, and the
//                  sea there stays as it was
//   `layPorts`     one not yet had, or had as an older recipe, or the whole outer sea having just been laid anew: its box
//                  alone is laid, numbered on from the save's own pieces as the world's (`laid`, ./save.ts `worldsSeq`). What
//                  she has built there since keeps its place and its ground.
// Everything outside the boxes stays exactly as saved.

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { hash, rand } from '@/core/rand';
import type { Block, World } from '@/core/world';
import { RAMPS } from '@/style/palette';
import type { EmpireWorld } from './empire-world';
import { layNear, nearPlace } from './near-places';
import { mineOf, sentHome, type Ground } from './relay';
import { worldsSeq } from './save';
import type { Character, Good, WorldTown } from './towns';

export interface PortDef {
  /** Its town's id, its recipe's and its area's: saved, never changed. */
  id: string;
  name: string;
  /** Where its recipe's own column 0, 0 lies on the chart. */
  x: number;
  z: number;
  /** Raised when its recipe changes: every save has it laid anew. */
  version: number;
  character: Character;
  makes: Good;
  wants: Good;
  /** Gold it asks to join. */
  joins: number;
}

/** In the order they were added; add at the end. */
export const PORTS: readonly PortDef[] = [
  { id: 'kalliste', name: 'Kalliste', x: 484, z: 184, version: 1, character: 'marble', makes: 'herbs', wants: 'grain', joins: 1500 },
  { id: 'goldacre', name: 'Goldacre', x: 140, z: 282, version: 1, character: 'farming', makes: 'grain', wants: 'herbs', joins: 1500 },
  { id: 'marmora', name: 'Marmora', x: 722, z: 580, version: 1, character: 'marble', makes: 'herbs', wants: 'grain', joins: 6000 },
  { id: 'longwatch', name: 'Longwatch', x: 132, z: 536, version: 1, character: 'castle', makes: 'wool', wants: 'grain', joins: 3000 },
  { id: 'saint-maren', name: 'Saint Maren', x: 910, z: 210, version: 1, character: 'harbour', makes: 'herbs', wants: 'grain', joins: 12000 },
  { id: 'drumhill', name: 'Drumhill', x: 210, z: 786, version: 1, character: 'hill', makes: 'grain', wants: 'wool', joins: 6000 },
];

/** A port laid on the chart: its box, and what was there before it. */
export interface PortLaid {
  id: string;
  version: number;
  box: readonly [number, number, number, number];
  /** Its box's ground without it. */
  height: Uint8Array;
  material: Uint8Array;
  /** The map's shallows without it, `SHELF` columns further round (none on a chart without). */
  shelf?: Uint8Array;
  /** Its own pieces, and those of the world's that made way for it. */
  blocks: (readonly [CellKey, Block])[];
  floors: (readonly [CellKey, FloorKind])[];
  edges: (readonly [number, EdgeKind])[];
  gone: (readonly [CellKey, Block])[];
  /** The tiles asked for, by the first piece of what they roof. */
  roofs: ReadonlyMap<CellKey, number>;
}

/** How far a shore reaches into the map's shallows (./empire-world.ts `shelfRound`), columns. */
const SHELF = 11;

const inBox = ([x0, z0, x1, z1]: PortLaid['box'], x: number, z: number): boolean => x >= x0 && z >= z0 && x < x1 && z < z1;
const inside = (box: PortLaid['box'], c: CellKey): boolean => inBox(box, keyX(c), keyZ(c));

/** The number a piece gets: the next, or for one that begins a tiled roof the next whose lot is that colour (as src/gen/marble draws it). */
function numbered(seed: number, seq: number, roof: number | undefined): number {
  if (roof !== undefined) while (Math.floor(rand(hash(seed, 'structure', seq), 'roof') * RAMPS.roof.length) !== roof) seq++;
  return seq;
}

interface Chart {
  size: number;
  height: Uint8Array;
  material: Uint8Array;
  /** The map's shallows for a square patch of it as it stands. */
  shelf?: ((x: number, z: number, across: number) => Uint8Array) | undefined;
  blocks: Map<CellKey, Block>;
  floors: Map<CellKey, FloorKind>;
  edges: Map<number, EdgeKind>;
  nextSeq: number;
}

/** Lays every port on the chart (in place): what of the world's stood in its way makes way. */
export function stampPorts(o: Chart, seed: number): { ports: PortLaid[]; towns: WorldTown[]; nextSeq: number } {
  let seq = o.nextSeq;
  const ports: PortLaid[] = [], towns: WorldTown[] = [];
  for (const def of PORTS) {
    const p = nearPlace(def.id), laid = layNear(def.id, 0, def.x, def.z), A = laid.w;
    const box = [def.x, def.z, def.x + A, def.z + A] as const;
    const height = new Uint8Array(A * A), material = new Uint8Array(A * A);
    const shelf = o.shelf?.(box[0] - SHELF, box[1] - SHELF, A + 2 * SHELF);
    const lies = new Set<number>();
    for (let z = 0; z < A; z++)
      for (let x = 0; x < A; x++) {
        const i = x + def.x + (z + def.z) * o.size, j = x + z * A;
        height[j] = o.height[i]!;
        material[j] = o.material[i]!;
        if (!laid.height[j] && !p.clear?.[j]) continue;
        o.height[i] = laid.height[j]!;
        o.material[i] = laid.material[j]!;
        lies.add(i);
      }
    // (Its docks stand on open water.)
    for (const [c] of laid.blocks) lies.add(keyX(c) + keyZ(c) * o.size);
    const gone: PortLaid['gone'] = [];
    for (let z = box[1]; z < box[3]; z++)
      for (let x = box[0]; x < box[2]; x++) {
        if (!lies.has(x + z * o.size)) continue;
        for (let y = 0; y < 24; y++) {
          const c = key(x, y, z), b = o.blocks.get(c);
          if (b) gone.push([c, b]);
          o.blocks.delete(c);
        }
      }
    const roofs = new Map((p.roofs ?? []).map(([c, n]) => [key(keyX(c) + def.x, keyY(c), keyZ(c) + def.z), n]));
    const blocks = laid.blocks.map(([c, b]) => {
      const q: Block = { ...b, seq: (seq = numbered(seed, seq, roofs.get(c))) };
      seq++;
      o.blocks.set(c, q);
      return [c, q] as const;
    });
    for (const [c, f] of laid.floors) o.floors.set(c, f);
    for (const [e, k] of laid.edges) o.edges.set(e, k);
    ports.push({ id: def.id, version: def.version, box, height, material, ...(shelf ? { shelf } : {}), blocks, floors: laid.floors, edges: laid.edges, gone, roofs });
    const berth = p.berth!, lamp = p.lamp;
    towns.push({
      id: def.id, name: def.name, x: def.x + p.middle.x, z: def.z + p.middle.z, landmass: -1, seed: hash(def.id.length, 'port', def.name) >>> 0,
      makes: def.makes, wants: def.wants, character: def.character, cells: blocks.length, port: true, joins: def.joins,
      berth: { x: def.x + berth.x, z: def.z + berth.z },
      banner: laid.banner ? { x: laid.banner.x + 0.5, y: laid.banner.y, z: laid.banner.z + 0.5 } : { x: def.x + berth.x, y: 0, z: def.z + berth.z },
      laid: [laid.at],
      isles: (p.lit ?? []).map((l) => ({ x: l.x + def.x, z: l.z + def.z, r: l.r })),
      ...(p.trader ? { trader: { x: p.trader.x + def.x, z: p.trader.z + def.z, heading: p.trader.heading } } : {}),
      ...(p.deed ? { deed: { x: p.deed.x + def.x, z: p.deed.z + def.z } } : {}),
      ...(lamp ? { lamp: { x: lamp.x + def.x, y: lamp.y, z: lamp.z + def.z } } : {}),
    });
  }
  return { ports, towns, nextSeq: seq };
}

/** Which ports an Empire has (`state.ports`), read so that a broken one is none. */
function had(state: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {}, v = state.ports;
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const [id, n] of Object.entries(v)) if (typeof n === 'number' && Number.isInteger(n) && n >= 0) out[id] = n;
  return out;
}

/** What a new Empire's state says of its ports: it has them all. */
export const allPorts = (g: Pick<EmpireWorld, 'ports'>): Record<string, number> => Object.fromEntries((g.ports ?? []).map((p) => [p.id, p.version]));

export interface Kept {
  world: World;
  state: Record<string, unknown>;
  ground: readonly Ground[];
}

/** Ports left out of this Empire: taken off today's world (`g`, in place) again, and remembered as left out. */
export function refusePorts(kept: Kept, g: EmpireWorld): void {
  if (!g.ports?.length) return;
  const size = g.plan.size, has = had(kept.state), { baseSeq, laid } = mineOf(kept.state.empire as Record<string, unknown> | null);
  const fresh = g.ports.filter((p) => has[p.id] === undefined);
  const touched = new Set<string>();
  const touch = (x: number, z: number): void => {
    for (const p of fresh) if (inBox(p.box, x, z)) touched.add(p.id);
  };
  if (fresh.length) {
    if (baseSeq !== null) for (const [c, b] of kept.world.blocks) if (!worldsSeq(b.seq, baseSeq, laid)) touch(keyX(c), keyZ(c));
    for (const i of kept.world.terrainEdits?.keys() ?? []) touch(i % size, Math.floor(i / size));
    for (const [i] of kept.ground) touch(i % size, Math.floor(i / size));
  }
  const out = g.ports.filter((p) => has[p.id] === 0 || touched.has(p.id));
  if (!out.length) return;
  const { height, material } = g.terrain, blocks = new Map(g.world.blocks), floors = new Map(g.world.floors), edges = new Map(g.world.edges);
  for (const p of out) {
    const [x0, z0, x1, z1] = p.box, A = x1 - x0;
    for (let z = z0; z < z1; z++)
      for (let x = x0; x < x1; x++) {
        height[x + z * size] = p.height[x - x0 + (z - z0) * A]!;
        material[x + z * size] = p.material[x - x0 + (z - z0) * A]!;
      }
    const S = A + 2 * SHELF;
    if (p.shelf && g.terrain.shelf) for (let k = 0; k < S; k++) g.terrain.shelf.set(p.shelf.subarray(k * S, (k + 1) * S), x0 - SHELF + (z0 - SHELF + k) * size);
    for (const [c] of p.blocks) blocks.delete(c);
    for (const [c] of p.floors) floors.delete(c);
    for (const [e] of p.edges) edges.delete(e);
    for (const [c, b] of p.gone) blocks.set(c, b);
    has[p.id] = 0;
  }
  const names = new Set(out.map((p) => p.id));
  g.world = { ...g.world, blocks, floors, edges };
  g.ports = g.ports.filter((p) => !names.has(p.id));
  g.plan.towns = g.plan.towns.filter((t) => !names.has(t.id));
  kept.state.ports = has;
}

/** The ports this Empire is to have and has not as they are now, laid in it. `anew`: the outer sea was just laid whole. */
export function layPorts<T extends Kept>(kept: T, g: EmpireWorld, anew: boolean): T {
  const has = had(kept.state), todo = (g.ports ?? []).filter((p) => anew || has[p.id] !== p.version);
  if (!todo.length) return kept;
  const size = g.plan.size, state = { ...kept.state }, w = kept.world;
  const empire = state.empire && typeof state.empire === 'object' ? { ...(state.empire as Record<string, unknown>) } : null;
  if (empire) state.empire = empire;
  const { baseSeq, laid } = mineOf(empire);
  const hers = (b: Block): boolean => baseSeq !== null && !worldsSeq(b.seq, baseSeq, laid);
  const at = (c: CellKey): number => keyX(c) + keyZ(c) * size;
  const blocks = new Map(w.blocks), floors = new Map(w.floors), edges = new Map(w.edges), land = new Map(w.terrainEdits ?? []);
  const boxed = (x: number, z: number): boolean => todo.some((p) => inBox(p.box, x, z));
  // (What of a neighbouring island reaches into a box, and stands there today beside the port, stays.)
  const ours = new Set<CellKey>(), floored = new Set<CellKey>(), edged = new Set<number>();
  for (const p of todo) {
    for (const [c] of p.blocks) ours.add(c);
    for (const [c] of p.floors) floored.add(c);
    for (const [e] of p.edges) edged.add(e);
  }
  const cols = new Set<number>();
  for (const [c, b] of w.blocks) {
    if (!todo.some((p) => inside(p.box, c))) continue;
    if (hers(b)) cols.add(at(c));
    else if (ours.has(c) || g.world.blocks.get(c)?.kind !== b.kind) blocks.delete(c);
  }
  for (const [c, f] of w.floors) if (boxed(keyX(c), keyZ(c)) && !cols.has(at(c)) && (floored.has(c) || g.world.floors.get(c) !== f)) floors.delete(c);
  const natural: number[] = [];
  for (const [e, k] of w.edges) if (boxed(keyX(e >> 1), keyZ(e >> 1)) && !cols.has(at(e >> 1)) && (edged.has(e) || g.world.edges.get(e) !== k)) edges.delete(e);
  for (const i of [...land.keys()]) if (boxed(i % size, Math.floor(i / size)) && !cols.has(i)) land.delete(i);
  const from = w.nextSeq;
  let seq = from;
  for (const p of todo) {
    for (const [c, b] of p.blocks) {
      if (cols.has(at(c))) continue;
      blocks.set(c, { ...b, seq: (seq = numbered(w.seed, seq, p.roofs.get(c))) });
      seq++;
    }
    for (const [c, f] of p.floors) if (!cols.has(at(c))) floors.set(c, f);
    for (const [e, k] of p.edges) {
      if (cols.has(at(e >> 1))) continue;
      edges.set(e, k);
      natural.push(e);
    }
    // A ship that lay there opens at home.
    if (has[p.id] === undefined) sentHome(state, (x, z) => inBox(p.box, x, z));
    has[p.id] = p.version;
  }
  if (empire) {
    if (seq > from) empire.laid = laid.at(-1)?.[1] === from ? [...laid.slice(0, -1), [laid.at(-1)![0], seq]] : [...laid, [from, seq]];
    if (Array.isArray(empire.naturalEdges)) empire.naturalEdges = [...new Set([...(empire.naturalEdges as unknown[]).filter((e): e is number => typeof e === 'number' && edges.has(e)), ...natural])].sort((a, b) => a - b);
  }
  state.ports = has;
  const world: World = { ...w, nextSeq: seq, blocks, floors, edges };
  if (land.size) world.terrainEdits = land;
  else delete world.terrainEdits;
  return { ...kept, world, state };
}
