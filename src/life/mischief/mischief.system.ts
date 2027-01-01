// Mischief, drawn (design section 13b). Owner: Mischief.
//
// Steps the director's engine and draws what it is doing: flames licking
// from windows and roofs on twos, leaning with the wind; sparks; a column of
// smoke that rises, leans and thins into a soft wash against the sky; embers
// that glow in a burnt-out shell and slowly die; the bomb falling, its fuse
// fizzing; the dust of the blast (no drawn burst), every bird in town taking off,
// neighbours shaken; and the building's own chunks flying out on arcs,
// tumbling, and landing where its rubble heap is baked (so they become it).
// A spout in the water. Nothing here is saved; the damage is, by the engine.

import { fewer, fewerThanDesk } from '../quality';
import { CELL_H, columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { compose, multiply, rotationX, rotationY, rotationZ, scaling, translation, type Mat4 } from '@/core/mat4';
import { hash, rand } from '@/core/rand';
import { inSpare, workTill } from '@/render/frame-work';
import { blastChunks, blastSteps, heapsOf, heapSteps, removedMesh, roofSamplerOfMesh, type withDamage } from '@/gen/damage/damage';
import { chunkMatrix, flightMatrix, landsAt, restMatrix, restsAt, type Chunk } from '@/gen/damage/debris';
import { CRACK, pathOf, sectionAt } from '@/gen/damage/fall';
import { placed } from '@/gen/damage/settle';
import { DAMAGE_COLORS, rgb } from '@/style/damage';
import { AIRBORNE } from '@/gen/airborne';
import { clonePoly, Soup, tint } from '@/gen/damage/poly';
import { allGenerators, allParts } from '@/gen/discover';
import type { MeshData } from '@/gen/mesh';
import type { ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { fellTo, footingCounts } from '@/world/stands';
import { isLifted, ruinCause, ruinMending, ruinSettling, ruinStage, ruinUninhabitable } from '@/world/damage';
import { shaftFall, SHAFT_KINDS } from '@/world/rubble';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals, type SpawnSpec } from '../api';
import { waits } from '../standing';
import { scaresOf } from '../birds/scare';
import { fxOf } from '../fx/fx';
import { ownStage, type Owned } from './owned';
import { mischiefOf, type Director, type MischiefEvent } from './director';
import { bombMesh, dustMesh, emberMesh, fallenSailsMesh, firelightMesh, flameMesh, FUSE_TIP, smokeMesh, sparkMesh, spoutMesh, windowGlowMesh } from './meshes';
import { newParts, structuresOf } from '@/resolve/parts';

/** Instances of one mesh, reused: a finished flame is hidden and handed to the next. */
class Pool {
  private free: InstanceHandle[] = [];
  constructor(
    private stage: LifeStage,
    private mesh: () => MeshData,
  ) {}
  take(): InstanceHandle {
    const h = this.free.pop() ?? this.stage.spawnMesh(this.mesh(), HIDDEN);
    return h;
  }
  give(h: InstanceHandle): void {
    h.setVisible(false);
    if (this.free.length < 256) this.free.push(h);
    else h.release();
  }
  dispose(): void {
    for (const h of this.free) h.release();
    this.free = [];
  }
}

/** Where less is to be drawn (../quality.ts): fewer puffs and sparks, one flame at a window instead of two. */
const puffCap = (): number => (fewerThanDesk() ? 60 : 160);
const sparkCap = (): number => (fewerThanDesk() ? 50 : 140);

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -50, 0, 1];
const FPS = 12;

interface Spot {
  x: number;
  y: number;
  z: number;
  size: number;
  /** On top of what is there (a ridge, an eave, a broken wall top), so smoke and sparks rise from it. */
  top: boolean;
  /** Out of a window or door: it licks out and up the wall, leaning along (nx, nz). */
  window: boolean;
  nx: number;
  nz: number;
}
interface Flame {
  cell: CellKey;
  spots: Spot[];
  handles: InstanceHandle[];
  looks: number[];
  /** The glow inside each window spot (null for spots that are not at a window). */
  glows: (InstanceHandle | null)[];
  phase: number;
  intensity: number;
  frame: number;
  /** The structure's hash the spots were found for (the ruin changes as it burns, and the flames move down with it). */
  shapeHash: number;
}
interface Puff {
  ink: InstanceHandle;
  /** 0 dark, 1 grey, 2 pale: it pales as it rises. */
  shade: number;
  mist: InstanceHandle;
  look: number;
  x: number;
  y: number;
  z: number;
  age: number;
  life: number;
  size: number;
  misted: boolean;
  /** (Fighting 58) Seconds it has let go by, far from her. */
  owed: number;
}
interface Spark {
  h: InstanceHandle;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}
interface Ember {
  h: InstanceHandle;
  age: number;
  life: number;
}
interface BombDraw {
  h: InstanceHandle;
  sparkIn: number;
}
interface Flight {
  chunks: Chunk[];
  handles: InstanceHandle[];
  age: number;
  arcs: { h: number; spin: number; delay: number; dur: number }[];
  /** Pieces that have come down (each lands once, with a thump of dust). */
  landed: boolean[];
  /** The rubble heap coming up under them (drawn with the building once all is down), and when it starts. */
  heap: InstanceHandle | null;
  heapAt: number;
  /** The small pieces a phone does not fly one by one: one mesh, with the falling body until it strikes. */
  bulk: InstanceHandle | null;
  /** The falling body has struck the ground (dust along it, once). */
  struck: boolean;
  /** Seconds it has waited for the town to be drawn broken (it shudders where it stands till then), and, once its rubble is baked, for that to be drawn (-1: not yet). */
  waited: number;
  ending: number;
  /** When its last piece lies still (its own seconds). */
  still: number;
}
interface Shake {
  id: StructureId;
  h: InstanceHandle | null;
  age: number;
  amp: number;
}
interface Spout {
  h: InstanceHandle;
  age: number;
  x: number;
  z: number;
}

/** Hit a moment ago, its pieces being worked out: what came off, still in one piece. `great`: nothing stands in for it, and it takes its time. */
interface Soon { h: InstanceHandle | null; great?: true; steps: Generator<void, Chunk[]>; age: number; launch: (all: Chunk[]) => void }
interface State {
  d: Director;
  /** Everything this draws (so dispose takes back all of it). */
  own: Owned;
  shape: ShapePlan | null;
  flames: Map<CellKey, Flame>;
  /** Which burning blocks have nothing under them, in this shape. */
  aloft: Map<CellKey, boolean>;
  aloftOf: ShapePlan | null;
  puffs: Puff[];
  sparks: Spark[];
  embers: Map<CellKey, Ember>;
  bombs: Map<number, BombDraw>;
  flights: Map<StructureId, Flight>;
  soon: Map<StructureId, Soon>;
  /** Structures whose chunks should fly once the town shows them broken. */
  toFly: Set<StructureId>;
  /** (Platform 33) Pieces worked out before the town they fly off is shown (`piecesAhead`), of a structure as its hash says. */
  made: Map<StructureId, Made>;
  shakes: Shake[];
  toShake: { id: StructureId; amp: number }[];
  spouts: Spout[];
  /** Rubble strewn along the ground being carried off as the mending begins: each piece, how it lies, and when it goes. */
  clears: { h: InstanceHandle; lie: Mat4; at: readonly number[]; wait: number; age: number }[];
  pools: Map<string, Pool>;
  smokeAcc: Map<StructureId, number>;
  /** A wrecked windmill's sails, down on the ground beside it (falling there when it happens). */
  sails: Map<StructureId, { h: InstanceHandle; burnt: boolean; age: number; fall: boolean; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; yaw: number }>;
  dust: Dust[];
  samplers: Map<StructureId, { hash: number; at: number; sample: (x: number, z: number, minY: number) => number | null }>;
  /** Seconds to the next fright for the birds round each fire. */
  scareIn: number;
  /** Firelight round each burning building. */
  lights: Map<StructureId, InstanceHandle>;
  sparkAcc: number;
  /** Roofs built outright this frame (a blast lights many buildings at once: one a frame, the rest wait). */
  built: number;
  time: number;
  off: () => void;
}


function pool(st: State, stage: LifeStage, k: string, mesh: () => MeshData): Pool {
  let p = st.pools.get(k);
  if (!p) st.pools.set(k, (p = new Pool(st.own.stage, mesh)));
  return p;
}

const HOUSELIKE = new Set<string>(['house', 'windmill', 'tower', 'lighthouse']);

/**
 * Where flames grow on a burning block, all rooted on what is really there: out of its windows and door
 * (licking up the wall), and on top of whatever is highest over it (the ridge and the eaves while the roof
 * stands, the broken wall tops and the floor of a shell once it has gone). `sample` is the height of the
 * structure's own top surface at a point.
 */
function spotsOf(shape: ShapePlan, cell: CellKey, sample: ((x: number, z: number, minY: number) => number | null) | null): Spot[] {
  const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
  const floor = y * CELL_H;
  const sid = shape.structureAt.get(cell);
  const kind = shape.kinds.get(cell) ?? '';
  const out: Spot[] = [];
  const top = sid === undefined || shape.structureAt.get(key(x, y + 1, z)) !== sid;
  const seed = hash(shape.world.seed, 'flames', cell);
  if (HOUSELIKE.has(kind)) {
    const feats = (sid === undefined ? [] : shape.featuresByStructure.get(sid) ?? []).filter(
      (f) => f.cell === cell && f.dir !== undefined && (f.type === 'window' || f.type === 'door'),
    );
    feats.sort((a, b) => hash(seed, a.id) - hash(seed, b.id));
    for (const f of feats.slice(0, fewerThanDesk() ? 1 : 2)) {
      const [dx, dz] = DIR4[f.dir!]!;
      const door = f.type === 'door';
      out.push({ x: x + 0.5 + dx * 0.5, y: floor + (door ? 0.04 : 0.26), z: z + 0.5 + dz * 0.5, size: door ? 0.6 : 0.5, top: false, window: true, nx: dx, nz: dz });
    }
  }
  if (!top && HOUSELIKE.has(kind)) return out;
  // On top: the highest surface over a few points of the cell (its middle and toward each side).
  const pts: [number, number][] = [[0.5, 0.5], [0.24, 0.5], [0.76, 0.5], [0.5, 0.24], [0.5, 0.76]];
  const cands: { x: number; y: number; z: number }[] = [];
  for (const [px, pz] of pts) {
    const h = sample ? sample(x + px, z + pz, floor - 0.01) : floor + CELL_H;
    if (h === null || h > floor + CELL_H * 2.5) continue;
    cands.push({ x: x + px, y: h, z: z + pz });
  }
  cands.sort((a, b) => b.y - a.y || a.x - b.x || a.z - b.z);
  const picked: typeof cands = [];
  for (const c of cands) {
    if (picked.length >= (fewerThanDesk() ? 2 : 3)) break;
    if (picked.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 0.2)) continue;
    picked.push(c);
  }
  picked.forEach((c, i) => {
    const tree = kind === 'tree';
    // In a tree the flames are in the crown; elsewhere they stand on the top, their base sunk into it.
    const y0 = tree ? c.y - 0.42 : c.y - 0.05;
    const size = (i === 0 ? 1 : 0.72) * (tree ? 0.95 : kind === 'dock' || kind === 'fence' ? 0.6 : HOUSELIKE.has(kind) ? 1 : 0.8);
    out.push({ x: c.x, y: y0, z: c.z, size, top: true, window: false, nx: 0, nz: 0 });
  });
  return out;
}

/** Chunks of it are in the air. (Not a block lifted out: another draws it.) */
function settlingOf(shape: ShapePlan, id: StructureId): boolean {
  const s = shape.structures.get(id);
  if (!s) return false;
  for (const c of s.cells) {
    const r = shape.world.blocks.get(c)?.ruin;
    if (ruinSettling(r) && !isLifted(r)) return true;
  }
  return false;
}

/** Chunks as one mesh, dusty as the pieces of the heap they become are. */
function* chunkSteps(chunks: readonly Chunk[]): Generator<void, MeshData> {
  const soup = new Soup();
  const dust = rgb(DAMAGE_COLORS.dust);
  let n = 0;
  for (const ch of chunks) for (const p of ch.polys) {
    const q = clonePoly(p);
    tint(q, dust, 0.12);
    q.pattern |= AIRBORNE;
    soup.add(q);
    if (++n % POLYS_PART === 0) yield;
  }
  if (n > POLYS_PART) yield;
  return soup.build();
}
/** Of a piece as big as a tower's top, so many of its faces at a time. */
const POLYS_PART = 400;
const runSteps = <T>(steps: Generator<void, T>): T => {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
};
const chunkMesh = (chunks: readonly Chunk[]): MeshData => runSteps(chunkSteps(chunks));

/** The middle of a chunk where it was (its polygons' mean). */
function centreOf(ch: Chunk): [number, number, number] {
  let x = 0, y = 0, z = 0, n = 0;
  for (const p of ch.polys) for (const v of p.v) {
    x += v[0]!;
    y += v[1]!;
    z += v[2]!;
    n++;
  }
  return n ? [x / n, y / n, z / n] : ch.from;
}

/** Chunks of one structure in the air at once, at most (desktop; a phone or the roughest levels). */
const FLY_MAX = 72;
const FLY_PHONE = 18;

/** Every k-th chunk, so a big break throws a few pieces from all over it. */
export function capChunks<T>(chunks: readonly T[], max: number): T[] {
  if (chunks.length <= max) return [...chunks];
  const step = chunks.length / max;
  return Array.from({ length: max }, (_, i) => chunks[Math.floor(i * step)]!);
}

/** The town shows this building as it is now (its redraw may wait its turn a few frames: src/render, spread rebuilds). */
function shownNow(st: State, id: StructureId): boolean {
  const s = st.shape?.structures.get(id);
  if (!s) return true;
  const reg = allGenerators() as ReturnType<typeof allGenerators> & Partial<Pick<ReturnType<typeof withDamage>, 'peek'>>;
  return reg.peek?.(id)?.hash === s.hash;
}

/** The longest its pieces wait on a redraw, at the start and at the end (seconds): a building too far off to be drawn whole never comes. */
const WAIT_START = 0.3;
const WAIT_END = 2;

function startFlight(st: State, stage: LifeStage, id: StructureId, prev: ShapePlan | null): void {
  const shape = st.shape;
  const s = shape?.structures.get(id);
  if (!shape || !s) return;
  const got = st.made.get(id), made = got?.hash === s.hash ? got : null;
  st.made.delete(id);
  const old = st.flights.get(id);
  if (great(s)) {
    // (Hit again: its rubble lies where it lay, and what flies flies on.)
    if (old || wasDown(prev, id)) return;
    st.soon.get(id)?.h?.release();
    st.soon.set(id, greatSoon(st, id, s, shape));
    return;
  }
  const sound = made?.sound ?? soundOf(s, shape);
  // What came off stands there in one piece while its pieces are worked out, a little a frame: a tower's crack.
  const whole = old || wasDown(prev, id) ? null : made ? made.whole : removedMesh(sound, s, shape);
  if (whole) {
    st.soon.get(id)?.h?.release();
    st.soon.set(id, { h: st.own.stage.spawnMesh(whole, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), steps: readySteps(blastSteps(sound, s, shape), sound, s, shape), age: 0, launch: (all) => launch(st, id, all, sound, s, shape) });
    return;
  }
  // (Platform 35) Not ready: nothing stands for them a few frames, rather than all of them cut in this one (Empire).
  if (!made?.all && footingCounts()) {
    st.soon.get(id)?.h?.release();
    st.soon.set(id, { h: null, steps: readySteps(blastSteps(sound, s, shape), sound, s, shape), age: 0, launch: (all) => (fromWhereTheyLie(all, st.flights.get(id), sound, prev, id), launch(st, id, all, sound, s, shape)) });
    return;
  }
  const all = made?.all ?? blastChunks(sound, s, shape);
  if (all.length === 0) return;
  fromWhereTheyLie(all, old, sound, prev, id);
  launch(st, id, all, sound, s, shape);
}

/**
 * (Fighting 38) As big as a wonder's whole wall: what came off it is not shown whole while its pieces are cut (that alone
 * took half a second), and they are cut in as many frames as they need.
 */
const great = (s: Structure): boolean => s.cells.length > 60 && footingCounts();
function greatSoon(st: State, id: StructureId, s: Structure, shape: ShapePlan): Soon {
  let sound: MeshData | null = null;
  const steps = function* (): Generator<void, Chunk[]> {
    sound = soundOf(s, shape);
    yield;
    return yield* readySteps(blastSteps(sound, s, shape), sound, s, shape);
  };
  return { h: null, great: true, steps: steps(), age: 0, launch: (all) => launch(st, id, all, sound!, s, shape) };
}

/** A building's drawing without its damage: the one it was drawn from, else made. */
function soundOf(s: Structure, shape: ShapePlan): MeshData {
  const reg = allGenerators() as ReturnType<typeof allGenerators> & Partial<Pick<ReturnType<typeof withDamage>, 'intact' | 'peek'>>;
  return (reg.peek?.(s.id)?.sound ?? (reg.intact ?? reg).build(s, shape, allParts())).mesh;
}

/** (Platform 33) What a building hit will fly with (`piecesAhead`): `whole` stands in while its pieces are cut; without one they are cut here. */
interface Made {
  /** The structure's as its town will have it. */
  hash: number;
  sound: MeshData;
  whole: MeshData | null;
  all: Chunk[] | null;
}
/**
 * (Platform 33) What flies off the town about to be shown, worked out before it is (a slice a frame). For a tree, or a
 * building hit again, nothing stands in for what came off: the pieces were cut and drawn in the very frame it broke in,
 * 7 to 20 ms of it.
 */
function* piecesAhead(st: State, next: ShapePlan): Generator<void, void> {
  for (const id of st.toFly) {
    const s = next.structures.get(id);
    if (!s || great(s) || !settlingOf(next, id)) continue;
    const sound = soundOf(s, next);
    yield;
    const whole = st.flights.has(id) || wasDown(st.shape, id) ? null : removedMesh(sound, s, next);
    yield;
    const all = whole ? null : yield* blastSteps(sound, s, next);
    if (all) yield* drawPieces(all, sound, s, next);
    st.made.set(id, { hash: s.hash, sound, whole, all });
  }
}

/** The pieces, then the drawing of each, then (in a frame of its own) they are there to fly. */
function* readySteps(steps: Generator<void, Chunk[]>, sound: MeshData, s: Structure, shape: ShapePlan): Generator<void, Chunk[]> {
  const all = yield* steps;
  yield* drawPieces(all, sound, s, shape);
  return all;
}
/** The drawing of each piece that flies by itself, of the rest in one, and of the heap they come to lie in. */
function* drawPieces(all: readonly Chunk[], sound: MeshData, s: Structure, shape: ShapePlan): Generator<void, void> {
  const one = flying(all);
  for (const c of one) {
    if (!drawnPieces.has(c)) drawnPieces.set(c, yield* chunkSteps([c]));
    yield;
  }
  if (all.length === 0) return;
  const heap = all.some((c) => c.path) ? yield* heapSteps(sound, s, shape) : null;
  yield;
  drawnRest.set(all, { heap, bulk: yield* bulkSteps(all, one) });
  yield;
}
/** What is over the most that fly one by one goes down as one (null: nothing is). */
function* bulkSteps(all: readonly Chunk[], one: readonly Chunk[]): Generator<void, MeshData | null> {
  if (one.length === all.length || !one[0]!.body || !all.some((c) => c.path)) return null;
  const alone = new Set(one);
  return yield* chunkSteps(all.filter((c) => !alone.has(c)));
}
const drawnPieces = new WeakMap<Chunk, MeshData>();
const drawnRest = new WeakMap<readonly Chunk[], { heap: MeshData | null; bulk: MeshData | null }>();

/** Milliseconds a frame (of a 60 Hz screen's) spends working out pieces, and the longest a building waits for its own (seconds). */
const SOON_MS = 4;
const SOON_MOST = 0.35;

/** Works out the pieces of what has just been hit, a little a frame; each flies as soon as its own are ready. */
function stepSoon(st: State, dt: number): void {
  if (st.soon.size === 0) return;
  // (And no longer than the frame has left: a second blow's pieces, on a slow machine, on top of all else.)
  const till = workTill('soon', SOON_MS, SOON_MS);
  let forced: StructureId | null = null;
  for (const [id, p] of st.soon) {
    p.age += dt;
    if (!settlingOf(st.shape!, id)) {
      p.h?.release();
      st.soon.delete(id);
      continue;
    }
    for (;;) {
      if (performance.now() >= till) {
        // (One that has waited long enough is finished whatever the frame has spent, but only one a frame.)
        if (p.great || p.age <= SOON_MOST * (st.d.unhurried ? 3 : 1) || (forced !== null && forced !== id)) break;
        forced = id;
      }
      const n = p.steps.next();
      if (!n.done) continue;
      p.h?.release();
      st.soon.delete(id);
      if (n.value.length > 0) p.launch(n.value);
      break;
    }
  }
}

/** Some of it lay in rubble already before this hit. */
function wasDown(prev: ShapePlan | null, id: StructureId): boolean {
  return !!prev?.structures.get(id)?.cells.some((c) => ruinStage(prev.world.blocks.get(c)?.ruin) === 3 && ruinCause(prev.world.blocks.get(c)?.ruin) === 'blast');
}

/** Of a building's pieces the ones that fly one by one: the biggest. What is over the most a flight has (fewer on phones) goes down as one. */
function flying(all: readonly Chunk[]): Chunk[] {
  const most = fewer() ? FLY_PHONE : FLY_MAX;
  return all.some((c) => c.path) ? [...all].sort((a, b) => (b.size ?? 0) - (a.size ?? 0)).slice(0, most) : capChunks(all, most);
}

function launch(st: State, id: StructureId, all: Chunk[], sound: MeshData, s: Structure, shape: ShapePlan): void {
  const old = st.flights.get(id);
  const paths = all.some((c) => c.path), chunks = flying(all);
  if (old) endFlight(st, id);
  const rest = drawnRest.get(all);
  drawnRest.delete(all);
  const heap = rest ? rest.heap : paths ? heapsOf(sound, s, shape) : null;
  const flight: Flight = { chunks, handles: [], age: 0, arcs: [], landed: chunks.map(() => false), heap: null, heapAt: Infinity, bulk: null, struck: false, waited: 0, ending: -1, still: chunks.reduce((a, c) => Math.max(a, c.path ? restsAt(c.path) : 0), 0) };
  if (heap) {
    for (let i = 0; i < heap.pattern.length; i++) heap.pattern[i]! |= AIRBORNE;
    flight.heap = st.own.stage.spawnMesh(heap, HIDDEN);
    const lands = all.filter((c) => c.path).map((c) => landsAt(c.path!)).sort((a, b) => a - b);
    flight.heapAt = lands[Math.floor(lands.length * 0.2)] ?? 0;
  }
  const bulk = rest ? rest.bulk : runSteps(bulkSteps(all, chunks));
  if (bulk) flight.bulk = st.own.stage.spawnMesh(bulk, HIDDEN);
  for (const ch of chunks) {
    const h = st.own.stage.spawnMesh(drawnPieces.get(ch) ?? chunkMesh([ch]), ch.path ? flightMatrix(ch, 0) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    flight.handles.push(h);
    const r = (n: string): number => rand(ch.key, n);
    flight.arcs.push({
      h: ch.topple ? 0 : 0.6 + r('arc') * 1.6,
      spin: ch.topple ? 0 : (r('spin') < 0.5 ? -1 : 1) * Math.PI * 2 * Math.floor(1 + r('turns') * 2),
      delay: ch.topple ? 0.05 : r('delay') * 0.12,
      dur: ch.topple ? 1.0 : 0.8 + r('dur') * 0.45,
    });
  }
  st.flights.set(id, flight);
}

/**
 * Rubble already down when a building is hit again stays down: a piece lying there (or still on its way from the
 * last hit) goes on from where it is, never back up to where it stood.
 */
function fromWhereTheyLie(chunks: readonly Chunk[], old: Flight | undefined, sound: MeshData, prev: ShapePlan | null, id: StructureId): void {
  const was = prev?.structures.get(id);
  if (!was || !chunks.some((c) => c.path) || !wasDown(prev, id)) return;
  const lay = new Map<number, { m: Mat4; from: readonly number[] }>();
  for (const c of old ? old.chunks : blastChunks(sound, was, prev!)) {
    if (!c.path || c.gone) continue;
    lay.set(c.key, { m: old ? flightMatrix(c, old.age) : restMatrix(c), from: c.from });
  }
  for (const c of chunks) {
    const l = lay.get(c.key);
    if (!l || !c.path) continue;
    const m = l.m, [x, y, z] = c.from;
    const p0: [number, number, number] = [m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, m[2]! * x + m[6]! * y + m[10]! * z + m[14]!];
    const r0 = [m[0]!, m[1]!, m[2]!, m[4]!, m[5]!, m[6]!, m[8]!, m[9]!, m[10]!];
    c.path = { ...pathOf({ loose: old ? 0 : (c.body?.strike ?? 0.3) * 0.8, p0, r0, up: 0.3, to: c.to, r1: c.lie!, hop: 0.02, sunk: c.gone === 'sunk' }), held: true };
  }
}

/** What a fallen tower strewed along the ground is no longer drawn once its mending begins: it is carried off, a piece at a time. */
function clearStrewn(st: State, prev: ShapePlan, next: ShapePlan): void {
  for (const s of newParts(prev, next).flatMap((p) => [...p.structures.values()])) {
    if (!SHAFT_KINDS.has(s.kind) || !s.cells.some((c) => ruinMending(next.world.blocks.get(c)?.ruin))) continue;
    const was = prev.structures.get(s.id);
    if (!was || shaftFall(was, prev.world) < 0 || st.flights.has(s.id)) continue;
    const reg = allGenerators() as ReturnType<typeof allGenerators> & Partial<Pick<ReturnType<typeof withDamage>, 'peek'>>;
    // (Never drawn: too far off to be seen going.)
    const sound = reg.peek?.(s.id)?.sound.mesh;
    if (!sound) continue;
    const strewn = blastChunks(sound, was, prev).filter((c) => c.thrown && !c.gone).sort((a, b) => (b.size ?? 0) - (a.size ?? 0)).slice(0, fewer() ? FLY_PHONE : FLY_MAX);
    for (const c of strewn) {
      const lie = restMatrix(c);
      st.clears.push({ h: st.own.stage.spawnMesh(chunkMesh([c]), lie), lie, at: c.to, wait: rand(c.key, 'clear') * CLEAR_S, age: 0 });
    }
  }
}
/** The strewn rubble is gone in this many seconds, each piece in a quarter of one. */
const CLEAR_S = 2.5;
const CLEAR_EACH = 0.25;

function endFlight(st: State, id: StructureId): void {
  const f = st.flights.get(id);
  if (!f) return;
  for (const h of f.handles) h.release();
  f.heap?.release();
  f.bulk?.release();
  st.flights.delete(id);
}

function onEvent(st: State, stage: LifeStage, signals: Signals, e: MischiefEvent): void {
  if (e.type === 'reset' || e.type === 'undo') {
    // Called off or undone (undo, a new town grown here, a different town): what is in the air goes
    // at once. (Flames, firelight, embers and fallen sails follow the town and the fires, and go with them.)
    for (const p of st.puffs) for (const h of [p.ink, p.mist]) h.release();
    for (const d of st.dust) for (const h of [d.ink, d.mist]) h.release();
    for (const x of [...st.sparks, ...st.spouts, ...st.clears, ...st.bombs.values()]) x.h.release();
    st.clears = [];
    for (const s of st.shakes) s.h?.release();
    for (const id of [...st.flights.keys()]) endFlight(st, id);
    for (const p of st.soon.values()) p.h?.release();
    st.soon.clear();
    st.puffs = [];
    st.dust = [];
    st.sparks = [];
    st.spouts = [];
    st.shakes = [];
    st.bombs.clear();
    st.toFly.clear();
    st.made.clear();
    st.toShake = [];
    return;
  }
  const fx = fxOf(stage);
  if (e.type === 'drop') {
    // The nuke's casing is drawn by nuke.system.ts.
    if (e.bomb.nuke) return;
    const h = st.own.stage.spawnMesh(bombMesh(), HIDDEN);
    st.bombs.set(e.bomb.id, { h, sparkIn: 0 });
  } else if (e.type === 'blast') {
    const b = st.bombs.get(e.bomb);
    if (b) {
      b.h.release();
      st.bombs.delete(e.bomb);
    }
    const [x, y, z] = e.blast.point;
    // Every bird in town takes off.
    scaresOf(stage).add(key(Math.floor(x), Math.max(0, Math.floor(y / CELL_H)), Math.floor(z)), 99, false, signals.time.seconds);
    if (e.blast.water) {
      st.spouts.push({ h: st.own.stage.spawnMesh(spoutMesh(), HIDDEN), age: 0, x, z });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        fx.play({ actor: 'puff', variant: 'mist' } as SpawnSpec, 1.6, (t, m) => {
          const s = 0.4 + t * 0.6;
          setPlace(m, x + Math.cos(a) * (0.3 + t * 0.7), SEA_Y + 0.9 * Math.sin(t * Math.PI) + 0.2, z + Math.sin(a) * (0.3 + t * 0.7), s);
        }, { glow: (t) => 0.8 * (1 - t) });
      }
      return;
    }
    // The nuke's flash, shockwave, cloud and shudders are drawn by nuke.system.ts.
    if (!e.nuke && !e.drawn) {
      // No drawn burst at the blast (removed at Derek's request, 2026-11-20): the dust, smoke and fire say it.
      // By the water (a pier, a house on stilts) the dust is thin, so what goes over into the water is seen.
      const wet = st.shape ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
        const cx = Math.floor(x) + dx!, cz = Math.floor(z) + dz!;
        return inColumnBounds(cx, cz) && st.shape!.terrain.height[columnIndex(cx, cz)] === 0;
      }) : false;
      addDust(st, stage, x, y, z, wet ? (fewerThanDesk() ? 4 : 6) : fewerThanDesk() ? 12 : 20, wet ? 1.1 : 1.6, e.bomb);
    }
    const hitStructures = new Map<StructureId, number>();
    for (const h of e.blast.hit) {
      const sid = st.shape?.structureAt.get(h.cell);
      if (sid !== undefined) hitStructures.set(sid, Math.max(hitStructures.get(sid) ?? 0, h.stage));
    }
    // Chunks fly from what broke near the middle; the rest of a big blast's work is done by dust. A few shake.
    let shaken = 0;
    for (const [sid, stg] of hitStructures) {
      if (stg >= 2) st.toFly.add(sid);
      else if (!e.nuke && shaken++ < 30) st.toShake.push({ id: sid, amp: 0.05 });
    }
  } else if (e.type === 'under') {
    for (const id of e.structures) st.toFly.add(id);
  } else if (e.type === 'knock') {
    st.toFly.add(e.structure);
    st.toShake.push({ id: e.structure, amp: 0.06 });
    const x = keyX(e.cell) + 0.5, y = keyY(e.cell) * CELL_H, z = keyZ(e.cell) + 0.5;
    addDust(st, stage, x, y, z, 7, 0.6, hash(e.cell, st.time * 1000));
  }
}

interface Dust {
  ink: InstanceHandle;
  mist: InstanceHandle;
  look: number;
  x0: number;
  y0: number;
  z0: number;
  dx: number;
  dz: number;
  far: number;
  rise: number;
  size: number;
  age: number;
  life: number;
  misted: boolean;
}

/** A blast's dust: puffs that burst out together into one cloud, hang, drift off with the wind and thin away. */
function addDust(st: State, stage: LifeStage, x: number, y: number, z: number, n: number, far: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const look = i % 3;
    const a = (i / n) * Math.PI * 2 + rand(seed, 'dust', i) * 0.5;
    st.dust.push({
      ink: pool(st, stage, `dust${look}`, () => dustMesh(look)).take(),
      mist: pool(st, stage, `mist${look}`, () => smokeMesh(true, look)).take(),
      look,
      x0: x,
      y0: y,
      z0: z,
      dx: Math.cos(a),
      dz: Math.sin(a),
      far: far * (0.45 + rand(seed, 'far', i) * 0.75),
      rise: far > 3 ? 0.1 + rand(seed, 'rise', i) * 0.25 : 0.25 + rand(seed, 'rise', i) * (0.4 + far * 0.3),
      size: (0.5 + rand(seed, 'size', i) * 0.4) * Math.min(1.15, 0.6 + far * 0.35),
      age: -rand(seed, 'delay', i) * 0.12,
      life: 3.2 + rand(seed, 'life', i) * 1.8,
      misted: false,
      owed: 0,
    });
  }
}

function setPlace(m: Mat4, x: number, y: number, z: number, s: number): void {
  m.fill(0);
  m[0] = s;
  m[5] = s;
  m[10] = s;
  m[12] = x;
  m[13] = y;
  m[14] = z;
  m[15] = 1;
}

/**
 * A flame's matrix: rooted at the spot, turned to face the reader (yaw of the camera), leaning downwind and,
 * out of a window, out from the wall; stretched by how fiercely it burns.
 */
function flameMatrix(sp: Spot, sx: number, sy: number, leanX: number, leanZ: number, yaw: number): Mat4 {
  const out = sp.window ? 0.35 : 0;
  const shear: Mat4 = [1, 0, 0, 0, leanX + sp.nx * out, 1, leanZ + sp.nz * out, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  // A window's flame sits a hair out from the wall so the wall never cuts its base.
  const px = sp.x + sp.nx * 0.04, pz = sp.z + sp.nz * 0.04;
  return compose(translation(px, sp.y, pz), shear, rotationY(yaw), scaling(sx, sy, sx));
}

/** The lowest of the destroyed blocks of one building stacked under and including `cell`: where they lie as rubble. */
export function footOfFall(shape: ShapePlan, cell: CellKey): CellKey {
  const sid = shape.structureAt.get(cell);
  let at = cell;
  while (keyY(at) > 0) {
    const below = key(keyX(at), keyY(at) - 1, keyZ(at));
    if (shape.structureAt.get(below) !== sid || ruinStage(shape.world.blocks.get(below)?.ruin) !== 3) break;
    at = below;
  }
  return at;
}

/** The structure's top surface, sampled from its own current drawing (cached by its hash). */
export function samplerOf(st: State, shape: ShapePlan, sid: StructureId | undefined): ((x: number, z: number, minY: number) => number | null) | null {
  if (sid === undefined) return null;
  const s = shape.structures.get(sid);
  if (!s) return null;
  const had = st.samplers.get(sid);
  // Drawing the building again to find its top is dear: at most every second and a half per building.
  if (had && (had.hash === s.hash || st.time - had.at < 1.5)) return had.sample;
  // Never draw it here: read the town's own drawing (the renderer's, kept by withDamage).
  const seen = (allGenerators() as Partial<ReturnType<typeof withDamage>>).peek?.(sid) ?? null;
  // A sampler already held stays until the town has drawn the current hash.
  if (had && seen?.hash !== s.hash) return had.sample;
  // Nothing drawn yet: build it, but one roof a frame; the others have no top until their turn (flames take no roof, then move).
  if (!seen && st.built++ > 0) return null;
  const out = seen?.out ?? allGenerators().build(s, shape, allParts());
  const sample = roofSamplerOfMesh(out.mesh, 0.22);
  st.samplers.set(sid, { hash: seen?.hash ?? s.hash, sample, at: st.time });
  return sample;
}

export default defineSystem<State>({
  id: 'mischief',
  order: 10,
  create(ctx) {
    const d = mischiefOf(ctx.stage);
    const st: State = {
      d,
      own: ownStage(ctx.stage),
      shape: null,
      flames: new Map(),
      aloft: new Map(),
      aloftOf: null,
      puffs: [],
      sparks: [],
      embers: new Map(),
      bombs: new Map(),
      flights: new Map(),
      soon: new Map(),
      toFly: new Set(),
      made: new Map(),
      shakes: [],
      toShake: [],
      spouts: [],
      clears: [],
      pools: new Map(),
      smokeAcc: new Map(),
      sails: new Map(),
      dust: [],
      samplers: new Map(),
      scareIn: 0,
      lights: new Map(),
      sparkAcc: 0,
      built: 0,
      time: 0,
      off: () => {},
    };
    st.off = d.on((e) => onEvent(st, ctx.stage, ctx.signals, e));
    d.piecesAhead = (next) => piecesAhead(st, next);
    return st;
  },
  sync(st, next, _prev, ctx) {
    st.shape = next.shape;
    st.d.sync(next.shape);
    // Chunks fly once the town shows the building broken (and without its heap); they land as the heap.
    for (const id of st.toFly) {
      if (settlingOf(next.shape, id)) {
        startFlight(st, ctx.stage, id, _prev?.shape ?? null);
        st.toFly.delete(id);
      }
    }
    for (const id of [...st.flights.keys()]) if (!settlingOf(next.shape, id)) {
      // Its pieces lie there until the town draws them as its rubble, so nothing blinks out between.
      const f = st.flights.get(id)!;
      if (!next.shape.structures.has(id)) endFlight(st, id);
      else if (f.ending < 0) f.ending = 0;
    }
    if (_prev) clearStrewn(st, _prev.shape, next.shape);
    // Neighbours shaken by a blast wobble once they are redrawn.
    for (const s of st.toShake) {
      if (!next.shape.structures.has(s.id)) continue;
      st.shakes.push({ id: s.id, h: st.own.stage.liftStructure(s.id), age: 0, amp: s.amp });
    }
    st.toShake = [];
    // A wrecked windmill's sails lie beside it; they fall there when the mill is wrecked before our eyes.
    for (const [id, sl] of st.sails) {
      const s = next.shape.structures.get(id);
      if (s && s.kind === 'windmill' && s.cells.some((c) => ruinUninhabitable(next.shape.world.blocks.get(c)?.ruin))) continue;
      sl.h.release();
      st.sails.delete(id);
    }
    for (const s of structuresOf(next.shape, 'windmill')) {
      if (st.sails.has(s.id)) continue;
      const ruins = s.cells.map((c) => next.shape.world.blocks.get(c)?.ruin);
      if (!ruins.some((r) => ruinUninhabitable(r))) continue;
      const burnt = ruins.some((r) => ruinCause(r) === 'fire' && ruinStage(r) >= 2);
      const top = Math.max(...s.cells.map((c) => keyY(c))) + 1;
      const low = Math.min(...s.cells.map((c) => keyY(c)));
      const c0 = s.cells[0]!;
      const a = Math.floor(rand(s.seed, 'sails-fall') * 4);
      const [dx, dz] = DIR4[a as 0]!;
      const yaw = Math.atan2(dx, dz);
      // Seen falling only if the mill was whole a moment ago.
      const was = _prev?.shape.structures.get(s.id);
      const fall = !!was && !was.cells.some((c) => ruinUninhabitable(_prev!.shape.world.blocks.get(c)?.ruin));
      const h = st.own.stage.spawnMesh(fallenSailsMesh(burnt), HIDDEN);
      st.sails.set(s.id, {
        h,
        burnt,
        age: fall ? 0 : 99,
        fall,
        x0: keyX(c0) + 0.5 + dx * 0.45,
        y0: top * CELL_H - 0.25,
        z0: keyZ(c0) + 0.5 + dz * 0.45,
        x1: keyX(c0) + 0.5 + dx * 1.05,
        y1: low * CELL_H + 0.05 + rand(s.seed, 'sails-lift') * 0.02,
        z1: keyZ(c0) + 0.5 + dz * 1.05,
        yaw,
      });
    }

    // A block that is gone (erased, undone) takes its embers with it.
    for (const [cell, e] of st.embers) {
      const r = next.shape.world.blocks.get(cell)?.ruin;
      if (ruinStage(r) !== 3 || ruinCause(r) !== 'fire') {
        st.pools.get('ember')?.give(e.h);
        st.embers.delete(cell);
      }
    }
  },
  update(st, dt, signals, ctx) {
    const stage = ctx.stage;
    st.time += dt;
    st.built = 0;
    const rain = (signals as unknown as { rain?: () => number }).rain?.() ?? 0;
    st.d.update(dt, { wind: (x, z) => signals.wind(x, z), rain });
    const shape = st.shape;
    if (!shape) return;
    const flamePools = [0, 1, 2].map((look) => pool(st, stage, `flame${look}`, () => flameMesh(look)));

    // ── flames ──────────────────────────────────────────────────────────
    // (Fighting 38: a block whose rubble fell away leaves no flames standing in the air.)
    if (st.aloftOf !== shape) [st.aloftOf, st.aloft] = [shape, new Map()];
    const burning = st.d.engine.burning().filter((b) => {
      let up = st.aloft.get(b.cell);
      if (up === undefined) st.aloft.set(b.cell, (up = fellTo(shape.world, shape.terrain, b.cell) >= 0));
      return !up;
    });
    const live = new Set<CellKey>();
    const fierce = new Map<StructureId, { i: number; x: number; y: number; z: number }>();
    const glowPool = pool(st, stage, 'window-glow', windowGlowMesh);
    const yaw = (st.d.camera.yaw * Math.PI) / 180;
    const release = (f: Flame): void => {
      f.handles.forEach((h, i) => flamePools[f.looks[i]!]!.give(h));
      for (const g of f.glows) if (g) glowPool.give(g);
      f.handles = [];
      f.glows = [];
    };
    for (const b of burning) {
      live.add(b.cell);
      const sid = b.structure;
      const sHash = sid === undefined ? 0 : (shape.structures.get(sid)?.hash ?? 0);
      let f = st.flames.get(b.cell);
      // The building's top as last sampled (refreshed now and then while it changes under the fire).
      const sample = samplerOf(st, shape, sid);
      const topHash = sid === undefined ? sHash : (st.samplers.get(sid)?.hash ?? -1);
      if (!f || f.shapeHash !== topHash) {
        // New, or its building changed under it (the roof fell in): find where the flames stand now.
        if (f) release(f);
        const spots = spotsOf(shape, b.cell, sample);
        const seed = hash(shape.world.seed, 'flame', b.cell);
        const looks = spots.map((_, i) => Math.floor(rand(seed, 'look', i) * 3));
        f = { cell: b.cell, spots, handles: [], looks, glows: [], phase: f?.phase ?? rand(seed, 'phase'), intensity: f?.intensity ?? 0, frame: -1, shapeHash: topHash };
        for (let i = 0; i < spots.length; i++) {
          const h = flamePools[looks[i]!]!.take();
          h.setParams(1);
          f.handles.push(h);
          const sp = spots[i]!;
          if (sp.window) {
            // The window itself glows with the fire inside.
            const g = glowPool.take();
            g.setMatrix(compose(translation(sp.x + sp.nx * 0.012, sp.y + 0.14, sp.z + sp.nz * 0.012), rotationY(Math.atan2(sp.nx, sp.nz)), scaling(0.17, 0.26, 1)));
            g.setParams(1);
            g.setVisible(true);
            f.glows.push(g);
          } else f.glows.push(null);
        }
        st.flames.set(b.cell, f);
      }
      f.intensity = b.intensity;
      if (sid !== undefined) {
        const top = f.spots.find((s) => s.top) ?? f.spots[0];
        const cur = fierce.get(sid);
        if (top && (!cur || top.y > cur.y)) fierce.set(sid, { i: (cur?.i ?? 0) + b.intensity, x: top.x, y: top.y, z: top.z });
        else if (cur) cur.i += b.intensity;
      }
    }
    for (const [cell, f] of st.flames) {
      if (live.has(cell)) continue;
      release(f);
      st.flames.delete(cell);
      // A burnt-out block keeps glowing embers in its ash for a while.
      const r = shape.world.blocks.get(cell)?.ruin;
      const kind = shape.kinds.get(cell);
      // A block that fell lies in the heap at the foot of what fell with it: its embers go there, one lot a
      // column (they used to hang in the air where each storey of a burnt-out tower had been).
      const ash = ruinStage(r) === 3 ? footOfFall(shape, cell) : cell;
      if (ruinStage(r) >= 2 && ruinCause(r) === 'fire' && !isLifted(r) && (kind === 'house' || kind === 'windmill' || kind === 'stall') && !st.embers.has(ash)) {
        const h = pool(st, stage, 'ember', emberMesh).take();
        const y = keyY(ash) * CELL_H + 0.05;
        h.setMatrix(compose(translation(keyX(ash) + 0.5, y, keyZ(ash) + 0.5), rotationY(rand(ash, 'ember') * 6)));
        h.setParams(1);
        h.setVisible(true);
        st.embers.set(ash, { h, age: 0, life: 35 + rand(ash, 'ember-life') * 20 });
      }
    }
    // Birds keep clear of a fire: every so often, a fright round each burning building.
    st.scareIn -= dt;
    if (st.scareIn <= 0 && fierce.size > 0) {
      st.scareIn = 0.4;
      for (const src of fierce.values()) {
        scaresOf(stage).add(key(Math.floor(src.x), Math.max(0, Math.floor(src.y / CELL_H)), Math.floor(src.z)), 6, false, signals.time.seconds);
      }
    }
    let n = 0;
    for (const f of st.flames.values()) {
      n++;
      const frame = Math.floor(st.time * FPS + f.phase * 2), at = f.spots[0];
      // (Fighting 58) Far from her, in its turn on a slow machine.
      if (frame === f.frame || (f.frame >= 0 && at && waits(at.x, at.z, n))) continue;
      f.frame = frame;
      f.spots.forEach((sp, i) => {
        const w = signals.wind(sp.x, sp.z);
        const j = rand(f.cell, 'jit', frame, i);
        const k = rand(f.cell, 'jit2', frame, i);
        const h = f.handles[i]!;
        // A fire inside shows first in the windows; it licks out of them once it has hold.
        const fierceness = Math.min(1, f.intensity * 1.15);
        if (sp.window && fierceness < 0.35) {
          h.setVisible(false);
          return;
        }
        const grow = sp.window ? (fierceness - 0.35) / 0.65 : 0.25 + 0.75 * fierceness;
        const sy = sp.size * (0.3 + 0.7 * grow) * (0.85 + 0.3 * j);
        const sx = sp.size * (0.7 + 0.3 * grow) * (0.92 + 0.16 * k);
        // Sway: a lean with the wind that swings a little drawing to drawing.
        const lean = (0.35 * w.strength + 0.1) * (0.7 + 0.6 * j);
        const m = flameMatrix(sp, sx, sy, w.dirX * lean + (k - 0.5) * 0.12, w.dirZ * lean + (j - 0.5) * 0.12, yaw);
        // A flame swaps its drawing now and then (a new lick), rather than morphing.
        if (k < 0.2) {
          const look = (f.looks[i]! + 1 + (j < 0.5 ? 1 : 0)) % 3;
          flamePools[f.looks[i]!]!.give(h);
          const nh = flamePools[look]!.take();
          nh.setParams(1);
          f.handles[i] = nh;
          f.looks[i] = look;
        }
        f.handles[i]!.setMatrix(m);
        f.handles[i]!.setVisible(true);
      });
    }

    // ── smoke: a column per burning building, leaning with the wind ─────
    const smokeInk = [0, 1, 2].map((l) => [0, 1, 2].map((sh) => pool(st, stage, `smoke${l}-${sh}`, () => smokeMesh(false, l, sh))));
    const smokeMist = [0, 1, 2].map((l) => pool(st, stage, `mist${l}`, () => smokeMesh(true, l)));
    for (const [sid, src] of fierce) {
      const acc = (st.smokeAcc.get(sid) ?? rand(sid, 'smoke')) + dt * (1.2 + 2.2 * Math.min(2.5, src.i)) * (fewerThanDesk() ? 0.5 : 1);
      let n = Math.floor(acc);
      st.smokeAcc.set(sid, acc - n);
      while (n-- > 0 && st.puffs.length < puffCap()) {
        const look = Math.floor(rand(sid, 'look', st.time * 100) * 3);
        const p: Puff = {
          ink: smokeInk[look]![0]!.take(),
          shade: 0,
          mist: smokeMist[look]!.take(),
          look,
          x: src.x + (rand(sid, 'px', st.time * 97) - 0.5) * 0.3,
          y: src.y + 0.5,
          z: src.z + (rand(sid, 'pz', st.time * 89) - 0.5) * 0.3,
          age: 0,
          life: 6 + rand(sid, 'pl', st.time * 83) * 2.5,
          size: 0.4 + 0.25 * Math.min(1, src.i),
          misted: false,
          owed: 0,
        };
        st.puffs.push(p);
      }
    }
    for (const sid of [...st.smokeAcc.keys()]) if (!fierce.has(sid)) st.smokeAcc.delete(sid);
    // Firelight: stronger as the day goes, so a fire at night lights the walls about it.
    const lightPool = pool(st, stage, 'firelight', firelightMesh);
    const dark = 1 - signals.time.light;
    for (const [sid, src] of fierce) {
      let h = st.lights.get(sid);
      if (!h) st.lights.set(sid, (h = lightPool.take()));
      const r = 1.6 + 0.7 * Math.min(2, src.i);
      h.setMatrix([r, 0, 0, 0, 0, r * 0.8, 0, 0, 0, 0, r, 0, src.x, src.y - 0.2, src.z, 1]);
      h.setParams((0.015 + 0.2 * dark * dark) * Math.min(1, src.i) * (0.9 + 0.1 * Math.sin(st.time * 9 + sid)));
      h.setVisible(true);
    }
    for (const [sid, h] of st.lights) {
      if (fierce.has(sid)) continue;
      lightPool.give(h);
      st.lights.delete(sid);
    }
    let kept = 0;
    let nth = 0;
    for (const p of st.puffs) {
      if (waits(p.x, p.z, nth++)) {
        p.owed += dt;
        st.puffs[kept++] = p;
        continue;
      }
      const fresh = p.age === 0, step = dt + p.owed;
      p.owed = 0;
      p.age += step;
      const t = p.age / p.life;
      if (t >= 1) {
        smokeInk[p.look]![p.shade]!.give(p.ink);
        smokeMist[p.look]!.give(p.mist);
        continue;
      }
      st.puffs[kept++] = p;
      const w = signals.wind(p.x, p.z);
      p.y += step * (0.75 - 0.35 * t);
      p.x += step * w.dirX * (0.25 + 0.9 * w.strength) * Math.min(1, t * 3);
      p.z += step * w.dirZ * (0.25 + 0.9 * w.strength) * Math.min(1, t * 3);
      const s = p.size * (1 + 2.6 * t);
      // Drawn puffs low down; past a third of the way up, a soft wash that thins to nothing.
      const misted = t > 0.4;
      // Paler as it rises: a new drawing of the puff in the next shade.
      const shade = t < 0.13 ? 0 : t < 0.26 ? 1 : 2;
      let swapped = false;
      if (!misted && shade !== p.shade) {
        smokeInk[p.look]![p.shade]!.give(p.ink);
        p.ink = smokeInk[p.look]![shade]!.take();
        p.shade = shade;
        swapped = true;
      }
      if (misted && !p.misted) {
        p.misted = true;
        p.ink.setVisible(false);
        p.mist.setVisible(true);
      } else if (!misted) p.ink.setVisible(true);
      const h = misted ? p.mist : p.ink;
      // Drawn on twos.
      if (swapped || Math.floor(st.time * FPS) !== Math.floor((st.time - step) * FPS) || fresh) {
        h.setMatrix([s, 0, 0, 0, 0, s * 0.9, 0, 0, 0, 0, s, 0, p.x, p.y, p.z, 1]);
        if (misted) h.setParams(0.75 * (1 - (t - 0.4) / 0.6) ** 1.3);
      }
    }
    st.puffs.length = kept;

    // ── dust clouds ─────────────────────────────────────────────────────
    let keptDust = 0;
    for (const d of st.dust) {
      d.age += dt;
      const t = d.age / d.life;
      if (t >= 1) {
        pool(st, stage, `dust${d.look}`, () => dustMesh(d.look)).give(d.ink);
        pool(st, stage, `mist${d.look}`, () => smokeMesh(true, d.look)).give(d.mist);
        continue;
      }
      st.dust[keptDust++] = d;
      if (d.age < 0) continue;
      // Out fast, then hanging and drifting off downwind.
      const burst = 1 - (1 - Math.min(1, t * 3)) ** 3;
      const w = signals.wind(d.x0, d.z0);
      const drift = Math.max(0, t - 0.3) * (0.4 + w.strength) * 1.2;
      const x = d.x0 + d.dx * d.far * burst + w.dirX * drift;
      const z = d.z0 + d.dz * d.far * burst + w.dirZ * drift;
      const y = d.y0 + 0.15 + d.rise * burst + t * 0.35;
      const sc = d.size * (0.55 + 0.7 * burst + 0.5 * t);
      const misted = t > 0.55;
      if (misted && !d.misted) {
        d.misted = true;
        d.ink.setVisible(false);
        d.mist.setVisible(true);
      } else if (!misted) d.ink.setVisible(true);
      const h = misted ? d.mist : d.ink;
      h.setMatrix([sc, 0, 0, 0, 0, sc * 0.85, 0, 0, 0, 0, sc, 0, x, y, z, 1]);
      if (misted) h.setParams(0.7 * (1 - (t - 0.55) / 0.45) ** 1.2);
    }
    st.dust.length = keptDust;

    // ── sparks ──────────────────────────────────────────────────────────
    const sparkPool = pool(st, stage, 'spark', sparkMesh);
    for (const f of st.flames.values()) {
      for (const sp of f.spots) {
        if (!sp.top) continue;
        if (rand(f.cell, 'spark', Math.floor(st.time * 30)) > dt * 6 * f.intensity) continue;
        if (st.sparks.length >= sparkCap()) break;
        const h = sparkPool.take();
        h.setParams(1);
        const a = rand(f.cell, 'sa', st.time) * Math.PI * 2;
        st.sparks.push({ h, x: sp.x, y: sp.y + 0.4, z: sp.z, vx: Math.cos(a) * 0.25, vy: 0.9 + rand(f.cell, 'sv', st.time) * 0.8, vz: Math.sin(a) * 0.25, age: 0, life: 1 + rand(f.cell, 'sl', st.time) * 1.2 });
      }
    }
    kept = 0;
    for (const s of st.sparks) {
      s.age += dt;
      if (s.age >= s.life) {
        sparkPool.give(s.h);
        continue;
      }
      st.sparks[kept++] = s;
      const w = signals.wind(s.x, s.z);
      s.vx += w.dirX * w.strength * dt * 0.8 + Math.sin(st.time * 7 + s.life * 9) * dt * 0.6;
      s.vz += w.dirZ * w.strength * dt * 0.8;
      s.vy -= dt * 0.25;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const k = 0.045 * (1 - (s.age / s.life) * 0.7);
      s.h.setMatrix([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, s.x, s.y, s.z, 1]);
      s.h.setVisible(true);
    }

    // ── embers dying down ───────────────────────────────────────────────
    for (const [cell, e] of st.embers) {
      e.age += dt;
      const t = e.age / e.life;
      if (t >= 1) {
        pool(st, stage, 'ember', emberMesh).give(e.h);
        st.embers.delete(cell);
        continue;
      }
      // Glow pulses gently and fades; the specks stay (they are ash).
      e.h.setParams((1 - t) * (0.75 + 0.25 * Math.sin(st.time * 3 + cell)));
    }

    // ── bombs: falling, landing, fizzing ────────────────────────────────
    for (const [id, draw] of st.bombs) {
      if (st.d.bombs.some((b) => b.id === id)) continue;
      // Taken back (undo) before it went off.
      draw.h.release();
      st.bombs.delete(id);
    }
    for (const b of st.d.bombs) {
      const draw = st.bombs.get(b.id);
      if (!draw) continue;
      const [x, y, z] = b.point;
      let m: Mat4;
      if (b.age < b.fall) {
        const t = b.age / b.fall;
        m = compose(translation(x, y + 6 * (1 - t * t), z), rotationY(t * 3));
      } else {
        const t = b.age - b.fall;
        // A bounce and a squash on landing, then a nervous wobble that grows as the fuse burns down.
        const bounce = Math.max(0, Math.sin(Math.min(1, t / 0.35) * Math.PI)) * 0.12 * Math.max(0, 1 - t / 0.35);
        const squash = t < 0.12 ? 1 - 0.25 * Math.sin((t / 0.12) * Math.PI) : 1;
        const wob = Math.sin(t * 30) * 0.04 * Math.min(1, t / 1.5);
        m = compose(translation(x, y + bounce, z), rotationY(3), [1, 0, 0, 0, wob, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], scaling(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)));
        draw.sparkIn -= dt;
        if (draw.sparkIn <= 0 && st.sparks.length < sparkCap() + 20) {
          draw.sparkIn = 0.04;
          const tip = multiply(m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, FUSE_TIP[0], FUSE_TIP[1] * (1 - 0.6 * Math.min(1, t / 1.8)), FUSE_TIP[2], 1]);
          const h = sparkPool.take();
          h.setParams(1);
          const a = rand(b.id, 'fs', st.time) * Math.PI * 2;
          st.sparks.push({ h, x: tip[12]!, y: tip[13]!, z: tip[14]!, vx: Math.cos(a) * 0.6, vy: 0.5 + rand(b.id, 'fv', st.time), vz: Math.sin(a) * 0.6, age: 0, life: 0.35 });
        }
      }
      draw.h.setMatrix(m);
      draw.h.setVisible(true);
    }

    // ── spouts ──────────────────────────────────────────────────────────
    kept = 0;
    for (const s of st.spouts) {
      s.age += dt;
      if (s.age > 1.6) {
        s.h.release();
        continue;
      }
      st.spouts[kept++] = s;
      const t = s.age / 1.6;
      const hgt = 2.2 * Math.sin(Math.min(1, t * 1.4) * Math.PI);
      s.h.setMatrix(compose(translation(s.x, SEA_Y - 0.05, s.z), scaling(0.6 + t * 0.6, Math.max(0.01, hgt), 0.6 + t * 0.6)));
      s.h.setVisible(true);
    }
    st.spouts.length = kept;

    // ── windmill sails coming down ──────────────────────────────────────
    for (const sl of st.sails.values()) {
      sl.age += dt;
      const t = Math.min(1, sl.age / 1.4);
      const e = t * t;
      const bounce = sl.age > 1.4 && sl.age < 1.7 ? Math.sin(((sl.age - 1.4) / 0.3) * Math.PI) * 0.05 : 0;
      const m = compose(
        translation(sl.x0 + (sl.x1 - sl.x0) * e, sl.y0 + (sl.y1 - sl.y0) * e + bounce, sl.z0 + (sl.z1 - sl.z0) * e),
        rotationY(sl.yaw),
        rotationX((-Math.PI / 2) * e),
        rotationZ(t * 2.2),
      );
      sl.h.setMatrix(m);
      sl.h.setVisible(true);
    }

    // ── chunks in the air ───────────────────────────────────────────────
    inSpare(() => stepSoon(st, dt));
    for (const [id, f] of st.flights) {
      if (f.ending >= 0) {
        f.ending += dt;
        if (f.ending > WAIT_END || (f.age >= f.still && shownNow(st, id))) {
          endFlight(st, id);
          continue;
        }
      }
      const body = f.chunks[0]?.body;
      // Till the town shows the stub, the tower only shudders where it stood.
      if (body && f.age + dt >= CRACK && f.waited < WAIT_START && f.ending < 0 && !shownNow(st, id)) f.waited += dt;
      else f.age += dt;
      if (body && !f.struck && f.age >= body.strike) {
        // It strikes along its whole length: dust all down it.
        f.struck = true;
        const top = f.chunks.reduce((a, c) => Math.max(a, c.from[1]), 0), low = f.chunks.reduce((a, c) => Math.min(a, c.to[1]), Infinity);
        const n = Math.min(fewerThanDesk() ? 4 : 9, 2 + Math.ceil(top - body.hinge[1]));
        for (let k = 0; k < n; k++) {
          const h = body.slid[body.slid.length - 1]! + ((top - body.hinge[1] - body.slid[body.slid.length - 1]!) * (k + 0.5)) / n;
          const { at } = sectionAt(body, body.strike, [body.hinge[0], body.hinge[1] + h, body.hinge[2]]);
          if (at[1] > low + 1) continue; // still up in the air there: it drops
          addDust(st, stage, at[0], Math.max(SEA_Y, at[1] - 0.2), at[2], 1, 0.4, f.chunks[0]!.key + k);
        }
      }
      if (f.bulk) {
        const on = !!body && f.age < body.strike;
        if (on) {
          const b = sectionAt(body, f.age, [0, 0, 0]);
          f.bulk.setMatrix(placed(b.turn, [0, 0, 0], b.at));
        }
        f.bulk.setVisible(on);
      }
      if (f.heap && f.age >= f.heapAt) {
        const u = Math.min(1, (f.age - f.heapAt) / 0.4);
        f.heap.setMatrix(translation(0, -0.36 * (1 - u) ** 2, 0));
        f.heap.setVisible(true);
      }
      f.chunks.forEach((ch, i) => {
        if (ch.path) {
          const h = f.handles[i]!;
          const land = landsAt(ch.path);
          if (!f.landed[i] && f.age >= land) {
            f.landed[i] = true;
            const [x, y, z] = ch.path.p1;
            if (ch.gone === 'sunk') {
              if ((ch.size ?? 0) > 0.6 && st.spouts.length < 8) st.spouts.push({ h: st.own.stage.spawnMesh(spoutMesh(), HIDDEN), age: 0, x, z });
            } else if ((ch.size ?? 0) > 0.3 && i % (fewerThanDesk() || body ? 5 : 2) === 0) addDust(st, stage, x, y - 0.1, z, 1, 0.15, ch.key);
          }
          if (ch.gone && f.age >= (ch.gone === 'dust' ? land + 0.06 : restsAt(ch.path))) h.setVisible(false);
          else if (f.age - dt < restsAt(ch.path) || ch.path.held) {
            h.setMatrix(flightMatrix(ch, f.age));
            h.setVisible(true);
          }
          return;
        }
        const arc = f.arcs[i]!;
        const t = Math.max(0, Math.min(1, (f.age - arc.delay) / arc.dur));
        // After landing: one heavy bounce, a quarter of a second.
        const after = f.age - arc.delay - arc.dur;
        const bounce = after > 0 && after < 0.28 ? Math.sin((after / 0.28) * Math.PI) * 0.06 : 0;
        if (t >= 1 && !f.landed[i]) {
          f.landed[i] = true;
          // Bigger pieces raise a bigger puff; a few of them, not every one, so the cloud stays one cloud.
          if (ch.topple?.drop) {
            // Over into the water: a splash where it comes down (half way along it, past its foot).
            const m = chunkMatrix(ch, ch.tip, 0, ch.to);
            const [cx, cy, cz] = centreOf(ch);
            const x = m[0]! * cx + m[4]! * cy + m[8]! * cz + m[12]!, z = m[2]! * cx + m[6]! * cy + m[10]! * cz + m[14]!;
            st.spouts.push({ h: st.own.stage.spawnMesh(spoutMesh(), HIDDEN), age: 0, x, z });
          } else if (i % 2 === 0) addDust(st, stage, ch.to[0], ch.to[1] - 0.1, ch.to[2], 1, 0.15, ch.key);
        }
        let m: Mat4;
        if (ch.topple) {
          // Falling over: slow at first, fast at the end, a little bounce.
          const e = t * t;
          m = chunkMatrix(ch, ch.tip * e - Math.sign(ch.tip) * bounce * 0.6, 0, ch.to);
        } else {
          const at: [number, number, number] = [
            ch.from[0] + (ch.to[0] - ch.from[0]) * t,
            ch.from[1] + (ch.to[1] - ch.from[1]) * t + arc.h * 4 * t * (1 - t),
            ch.from[2] + (ch.to[2] - ch.from[2]) * t,
          ];
          const ease = 1 - (1 - t) ** 2;
          m = chunkMatrix(ch, ch.tip * ease + arc.spin * ease, ch.yaw * ease, at);
          // The rest pose's tip and yaw are reached exactly at t = 1 (spin is whole turns).
          if (t >= 1) m = chunkMatrix(ch, ch.tip, ch.yaw, [ch.to[0], ch.to[1] + bounce, ch.to[2]]);
        }
        f.handles[i]!.setMatrix(m);
        f.handles[i]!.setVisible(true);
      });
    }

    // ── strewn rubble carried off ───────────────────────────────────────
    kept = 0;
    for (const c of st.clears) {
      c.age += dt;
      const k = 1 - (c.age - c.wait) / CLEAR_EACH;
      if (k <= 0) {
        c.h.release();
        continue;
      }
      st.clears[kept++] = c;
      if (k >= 1) continue;
      const [x, y, z] = c.at as [number, number, number];
      c.h.setMatrix(multiply(compose(translation(x, y + (1 - k) * 0.25, z), scaling(k), translation(-x, -y, -z)), c.lie));
    }
    st.clears.length = kept;

    // ── shaken neighbours ───────────────────────────────────────────────
    kept = 0;
    for (const s of st.shakes) {
      s.age += dt;
      if (!s.h || s.age > 0.7) {
        s.h?.release();
        continue;
      }
      st.shakes[kept++] = s;
      const k = s.amp * (1 - s.age / 0.7) * Math.sin(s.age * 45);
      s.h.setMatrix(multiply(translation(k, 0, k * 0.6), s.h.base));
    }
    st.shakes.length = kept;
  },
  dispose(st) {
    st.off();
    st.d.detach();
    for (const f of st.flames.values()) for (const h of f.handles) h.release();
    for (const p of st.puffs) {
      p.ink.release();
      p.mist.release();
    }
    for (const sp of st.sparks) sp.h.release();
    for (const d of st.dust) {
      d.ink.release();
      d.mist.release();
    }
    for (const e of st.embers.values()) e.h.release();
    for (const sl of st.sails.values()) sl.h.release();
    for (const h of st.lights.values()) h.release();
    for (const id of [...st.flights.keys()]) endFlight(st, id);
    for (const p of st.soon.values()) p.h?.release();
    st.soon.clear();
    for (const b of st.bombs.values()) b.h.release();
    for (const s of [...st.spouts, ...st.clears]) s.h.release();
    for (const s of st.shakes) s.h?.release();
    for (const p of st.pools.values()) p.dispose();
    // And whatever is still out (a window glow, a scorch, a puff in some list): none of it outlives the town.
    st.own.releaseAll();
  },
});
