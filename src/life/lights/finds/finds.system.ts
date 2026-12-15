// The finds of chapter 3, "Into the mist", as they are drawn and tapped (design 4, 6, 8). Owner: Finds.
//
//   seen        a find is drawn from the moment its column is seen (the mist draws it in pencil until a
//               light reaches it); the first time, the rules are told (`found`: the bell, the name and the
//               map's mark are the interface's, on the Empire's `found` event)
//   a wreck     on her reef, broken, her ribs bare, a torn sail, gulls on her, her crates on her deck. With the
//               boat lying by her, a bubble (drawn by the interface as the sea's paper pill: `findBubbles`); a
//               tap and a davit at her side puts the rowing boat out (./davit.ts), a settler rows it across clear
//               of the wreck's rocks, the crates are lifted down into it one by one, he rows them back alongside
//               her, it is hoisted clear, and only then do the rules pay (`salvage`): the blocks
//               fly to the Blocks count as cards, the gold rises as the rules' coin
//   its reef    the voyage's rock columns (`find.reef`) heaped with broken wet rock, weed and foam round each
//   a ruin      the old empire's buildings (the world's own ruined blocks) with ivy on their walls, moss, a
//               fallen column, a carved stone, a lone arch or a temple's steps, crows on the broken tops.
//               The town does not mend them by itself (the mischief director's `keep`); once a light
//               reaches them, a mend bubble at its foot; a tap (`mend`) and the town's builders come with
//               scaffolding (the game's own mending), the crows fly off, and the mended building is the
//               player's (the rules pay its discovery)
//   a beacon    a tall dark stone lamp tower on its headland, cold, two gulls on its gallery. Relit: a
//               moment's nothing, a spark in the bowl, the fire growing to a flare half again its size and
//               settling (the gulls go up, the interface rings the bell: `tellFinds` 'lit'); then a flame
//               standing over the cage, flickering, a thin smoke, the stone under the gallery warmed, a red
//               pennant, the keeper's fire at its foot; at night a warm pool round its foot and a warm beam
//               turning slowly over the water (faded while it points at the eye)
//   a shoal     a patch of darker water with a bar of foam, fish shadows circling under it, a fish leaping now
//               and then, two gulls wheeling over it
//   a bottle    a green corked bottle with a chart in it, bobbing, glinting now and then; picked up (`salvage`)
//               from the boat it rises out of the water and is gone aboard
//   the timber  a stand of tall dark firs over the good timber's trees; the first one felled pays the rules'
//               salvage (`goodTimber` tells the jobs which trees they are)
//
// Tapping a find (not its bubble) tells the interface to open its card (`tellFinds`). A ruin is tapped on its
// own stones, the beacon on its tower, so the one behind the other is never opened by mistake.
// Caps: gulls 3/2/0 a wreck and 2/1/0 a beacon or shoal, crows 3/2/0 a ruin, ivy 3/2/1 a building, fish
// shadows 6/4/2 a shoal; at the rough levels no firelight, no smoke, no leaping fish, the lamp does not flicker.

import { CELL_H, key as keyOf, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { GREAT, GREAT_TALL, GREAT_WIDE, greatOnWonder } from '@/life/lights/lighthouses/chain';
import { lampOf, ownTower } from '@/life/lights/lighthouses/slot';
import { glintMesh } from '@/parts/lights/art';
import { hearthMesh, smokePuffMesh } from '@/parts/lights/landfall';
import {
  BEACON, BEACON_WIDTH, beaconBeamMesh, beaconMesh, bottleMesh, carvedStoneMesh, crateMesh, crowMesh, fallenColumnMesh, firMesh, fishMesh, fishShadowMesh, flyingGullMesh,
  ivyMesh, lampMesh, mossMesh, oldArchMesh, pennantMesh, reefCapMesh, reefFootMesh, reefMesh, reefWreckMesh, shoalMesh, templeStepsMesh, wreckCargo,
} from '@/parts/lights/finds';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { beamLevel, beamYaw } from '../../dusk/beam.behaviour';
import { fxOf } from '../../fx/fx';
import { firelightMesh, flameMesh } from '../../mischief/meshes';
import { mischiefOf } from '../../mischief/director';
import { arc, easeInOut, easeOut } from '../../motion/ease';
import { fly, place } from '../../motion/pose';
import { onTwos, Twos } from '../../motion/twos';
import { puffOpacity } from '../../wind/smoke.behaviour';
import { coinFrom, riseTo } from '../gold.system';
import { empireOf } from '../empire';
import { groundY } from '../paths';
import { addTapTargets, hitSphere, type TapTarget } from '../taps';
import { appView, capFor, rough } from '../view';
import { seaOf } from '../sea/show';
import { bubbleOf, findsOf, isHut, tellFinds, type Find, type FindsHost } from './finds';
import { beaconLay, ruinLay, timberTrees, wreckLay, type BeaconLay, type RuinLay, type WreckLay } from './layout';
import { heaveTo } from './heave';
import { layRoad, roadClear, ROW, rowingOn, rowOn, rowPose, STAND, wreckHull, type P, type Road, type RoadWorld, type Rowing } from './road';
import { rowingNow } from './rowing';
import { reefPlaces, rocksOf, type Rock } from './rocks';
import { BOAT_LOOK, DAVIT, DAVIT_REACH, DAVIT_TIME, davitMatrices, davitMesh, fallMesh, fallTo, hookMesh, OUT_TOTAL, railOf } from './davit';
import { PointWay } from '@/empire/voyage/keepoff';
import { directionOf, HULL, hullOf, type HullBox } from '@/empire/voyage/sailing';
import { WRECK_KEEP } from '@/empire/voyage/voyage';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

/** The relit beacon's catching: seconds of nothing, the spark, the flare's peak, settled. */
export const CATCH = { spark: 0.4, peak: 2.2, settled: 2.5, flare: 1.5 } as const;
/** The beam fades while it points within this of the eye (radians), gone at the inner edge. */
const BEAM_AWAY = { gone: (30 * Math.PI) / 180, full: (45 * Math.PI) / 180 } as const;

/** A bird sitting on a find, now and then turning its head (smoothly) to look about. */
interface Sitter {
  h: InstanceHandle;
  at: { x: number; y: number; z: number };
  yaw: number;
  from: number;
  to: number;
  turn: number;
  next: number;
  /** Flying off: seconds since it rose, or -1. */
  off: number;
  /** Drawn this much bigger than the part (to read from the whole view). */
  size: number;
}

interface Beacon {
  lay: BeaconLay;
  tower: InstanceHandle;
  /** (Lighthouses 05) Its number in the chain (0: none), and whether its own drawing draws its tower now (../lighthouses/slot: this one steps aside). */
  n: number;
  aside: boolean;
  /** How many times a lesser tower's height and width it stands (1; the Great one: GREAT_TALL and GREAT_WIDE). */
  tall: number;
  wide: number;
  /** The tower drawn lit (warmed stone, the pennant). */
  warm: boolean;
  lamp: InstanceHandle;
  /** (Lighthouses 06) The pennant flown from the top of its own drawing's lamp (the plain tower's is on its mesh). */
  flag: InstanceHandle | null;
  spark: InstanceHandle | null;
  flames: InstanceHandle[];
  beam: InstanceHandle | null;
  pool: InstanceHandle | null;
  keeper: InstanceHandle[];
  glow: InstanceHandle | null;
  puffs: { h: InstanceHandle; age: number; turn: number }[];
  twos: Twos;
  /** Seconds since it was seen to be relit (-1: dead; Infinity: lit before it was drawn). */
  t: number;
  seed: number;
}

interface Shoal {
  shadows: { h: InstanceHandle; r: number; speed: number; phase: number }[];
  jumper: InstanceHandle | null;
  next: number;
  jump: number;
  gulls: { h: [InstanceHandle, InstanceHandle]; r: number; speed: number; phase: number; h0: number }[];
}

interface Drawn {
  find: Find;
  handles: InstanceHandle[];
  sitters: Sitter[];
  /** (Sea 17b) `rocks`: every stone of her reef as drawn, as discs the salvage boat keeps off. */
  wreck?: { lay: WreckLay; hull: InstanceHandle; matrix: number[]; cargo: InstanceHandle[]; rocks: Rock[] };
  ruin?: { lay: RuinLay; ivy: InstanceHandle[]; mended: boolean };
  beacon?: Beacon;
  timber?: { firs: Map<CellKey, InstanceHandle> };
  shoal?: Shoal;
  bottle?: { h: InstanceHandle; glint: InstanceHandle | null; up: number };
  /** Where its name is written: the top of what is drawn. */
  top: { x: number; y: number; z: number };
  /** Where it is tapped: spheres (centre and radius). */
  taps: { x: number; y: number; z: number; r: number }[];
}

interface Row {
  find: Find;
  h: InstanceHandle;
  crates: InstanceHandle[];
  road: Road;
  /** Where she lay when the road was laid. */
  her: HullBox;
  /** Put out by the davit, rowing out, loading alongside the wreck, rowing back, hoisted clear (and paid), swung in and stowed. */
  phase: 'lower' | 'out' | 'load' | 'back' | 'hoist' | 'aboard';
  /** Seconds in this phase. */
  t: number;
  rowing: Rowing | null;
  /** Seconds rowed (the stroke keeps one beat the whole way). */
  rowed: number;
  paid: boolean;
  /** Called back (Esc): nothing more is loaded or paid. */
  recalled: boolean;
  /** At the helm: her heaving to, let go once the boat is aboard. */
  heave: ReturnType<typeof heaveTo> | null;
  pose: { x: number; z: number; yaw: number };
  /** How high over the water it hangs (lowered and taken up at her side). */
  y: number;
  /** (Sea 17b) The davit it is put out and taken up by: its post's foot and the way out from her side (where she lay as `her`), her rail's height, its fall's length now. */
  davit: { post: InstanceHandle; fall: InstanceHandle; hook: InstanceHandle; foot: P; out: P; rail: number; len: number; swing: number };
}

interface State {
  stage: LifeStage;
  signals: Signals;
  seed: number;
  host: FindsHost | null;
  shape: ShapePlan | null;
  drawn: Map<string, Drawn>;
  again: number;
  rows: Row[];
  /** The good timber's trees standing when last looked (a fall is a felling). */
  timberWas: Set<CellKey> | null;
  /** The ruins' buildings the town leaves as they are (not yet mended). */
  keep: Set<StructureId>;
  /** Bubbles this frame: where (world), for the interface's pills. */
  bubbles: Map<string, { x: number; y: number; z: number; kind: 'salvage' | 'mend' }>;
  untap: () => void;
}

const states = new WeakMap<LifeStage, State>();

/** A point in a drawn thing's own frame, carried into the world by its matrix (column-major). */
function apply(m: readonly number[], p: readonly number[]): { x: number; y: number; z: number } {
  const [x, y, z] = p as [number, number, number];
  return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
}

// ──────────────────────────────────────────────────────── drawing a find ──

function sitter(h: InstanceHandle, at: { x: number; y: number; z: number; yaw: number }, seed: number, size = 1): Sitter {
  const s: Sitter = { h, at, yaw: at.yaw, from: at.yaw, to: at.yaw, turn: 1, next: 2 + rand(seed, 'sit') * 5, off: -1, size };
  h.setMatrix(place(at.x, at.y, at.z, at.yaw, size, size, size, M));
  return s;
}

function makeDrawn(st: State, f: Find): Drawn | null {
  const shape = st.shape!;
  const stage = st.stage;
  const d: Drawn = { find: f, handles: [], sitters: [], top: { x: f.x + 0.5, y: 1, z: f.z + 0.5 }, taps: [] };
  const add = (mesh: MeshData, m: Mat4Like): InstanceHandle => {
    const h = stage.spawnMesh(mesh, m);
    d.handles.push(h);
    return h;
  };
  const status = st.host!.rules.status(f.id);
  if (f.kind === 'wreck') {
    const lay = wreckLay(shape, f, st.seed);
    // The reef under her, and the voyage's reef: broken wet rock heaped on each of its rock columns, weed and foam
    // round it (./rocks.ts: where each is drawn, and its stones as the salvage boat keeps off them).
    const reef = (f as { reef?: readonly { x: number; z: number }[] }).reef ?? [];
    const places = reefPlaces(lay, reef, st.seed, (x, z) => groundY(shape, x, z), SEA_Y);
    add(reefMesh(), place(places.main.x, lay.reef.y, places.main.z, places.main.yaw, places.main.wide, 1.2, places.main.wide, M));
    for (const c of places.caps) add(reefCapMesh(c.look), place(c.x, c.top, c.z, c.yaw, c.wide, 1, c.wide, M));
    for (const c of places.feet) add(reefFootMesh(c.look), place(c.x, SEA_Y, c.z, c.yaw, c.wide, 1, c.wide, M));
    const m = fly(lay.hull.x, lay.hull.y, lay.hull.z, lay.hull.yaw, lay.hull.pitch, lay.hull.roll, 1, new Array<number>(16));
    const hull = stage.spawnMesh(reefWreckMesh(true), m);
    // Her crates, apart from her, so they can be lifted down into the rowing boat.
    const cargo = status.done ? [] : wreckCargo().map((c) => stage.spawnMesh(crateMesh(), cratePose(m, c)));
    d.wreck = { lay, hull, matrix: m, cargo, rocks: rocksOf(places) };
    lay.perches.slice(0, capFor(3, 2, 0)).forEach((p, i) => d.sitters.push(sitter(stage.spawn({ actor: 'gull' }, HIDDEN), p, hash(st.seed, f.id, 'gull', i), 1.6)));
    d.top = { x: lay.hull.x, y: SEA_Y + 1.6, z: lay.hull.z };
    d.taps = [{ x: lay.hull.x, y: SEA_Y + 0.5, z: lay.hull.z, r: 1.6 }];
  } else if (f.kind === 'ruin') {
    const lay = ruinLay(shape, f, st.seed, isHut(f));
    const per = capFor(3, 2, 1);
    const ivy: InstanceHandle[] = [];
    lay.ivy.forEach((p, i) => {
      if (i % 3 >= per) return;
      ivy.push(add(ivyMesh(i), place(p.x, p.y, p.z, p.yaw, 1.6, 1.25, 1, M)));
    });
    lay.moss.forEach((p, i) => add(mossMesh(i), place(p.x, p.y, p.z, p.yaw, 1, 1, 1, M)));
    for (const p of lay.props) {
      const mesh = p.kind === 'arch' ? oldArchMesh() : p.kind === 'steps' ? templeStepsMesh() : p.kind === 'column' ? fallenColumnMesh() : carvedStoneMesh();
      add(mesh, place(p.x, p.y, p.z, p.yaw, 1, 1, 1, M));
      d.taps.push({ x: p.x, y: p.y + 0.5, z: p.z, r: p.kind === 'carved' ? 0.5 : 0.9 });
    }
    if (!status.done) {
      lay.crows.slice(0, capFor(3, 2, 0)).forEach((p, i) => d.sitters.push(sitter(stage.spawnMesh(crowMesh(), HIDDEN), p, hash(st.seed, f.id, 'crow', i), 1.5)));
    }
    d.ruin = { lay, ivy, mended: status.done };
    const big = lay.buildings[0];
    d.top = big ? { ...big.top, y: big.top.y + 0.3 } : { x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 1.4, z: f.z + 0.5 };
    // Tapped on its own stones.
    for (const b of lay.buildings) for (const c of b.cells) d.taps.push({ x: keyX(c) + 0.5, y: (keyY(c) + 0.5) * CELL_H, z: keyZ(c) + 0.5, r: 0.62 });
    if (d.taps.length === 0) d.taps.push({ x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 0.4, z: f.z + 0.5, r: 1.2 });
  } else if (f.kind === 'beacon' && (f.id.startsWith('wonder-') || (f.id === GREAT.id && greatOnWonder(f.x, f.z)))) {
    // (Slice 01c) A wonder's light: no beacon tower, the wonder is its tower. Its find is the water at its foot.
    // (World 05) So the Great one at the Great Lighthouse's foot: its light is the wonder's own top.
    d.top = { x: f.x + 0.5, y: SEA_Y + 2.4, z: f.z + 0.5 };
    d.taps = [{ x: f.x + 0.5, y: SEA_Y + 0.2, z: f.z + 0.5, r: 1.6 }];
  } else if (f.kind === 'beacon') {
    const lay = beaconLay(shape, f);
    const p = lay.foot;
    const lit = status.done;
    // (Lighthouses 04: the one place a beacon's height is chosen. The Great one stands twice a lesser one's, and broader.)
    const tall = f.id === GREAT.id ? GREAT_TALL : 1, wide = f.id === GREAT.id ? GREAT_WIDE : 1;
    const tower = stage.spawnMesh(beaconMesh(lit), place(p.x, p.y, p.z, p.yaw, BEACON_WIDTH * wide, tall, BEACON_WIDTH * wide, M));
    if (lay.fire) add(hearthMesh(), place(lay.fire.x, lay.fire.y, lay.fire.z, 0.3, 1.4, 1.4, 1.4, M));
    const lamp = stage.spawnMesh(lampMesh(), HIDDEN);
    const n = (empireOf(stage) as unknown as Pick<Empire, 'lighthouses'> | null)?.lighthouses?.().find((l) => l.id === f.id)?.n ?? 0;
    d.beacon = { lay, tower, n, aside: false, tall, wide, warm: lit, lamp, flag: null, spark: null, flames: [], beam: null, pool: null, keeper: [], glow: null, puffs: [], twos: new Twos(0.4), t: lit ? Infinity : -1, seed: hash(st.seed, 'beacon', f.id) };
    if (!lit) {
      // Two gulls on its gallery (they go up when it is lit).
      const r = 0.62 * BEACON_WIDTH * wide;
      for (let i = 0; i < capFor(2, 1, 0); i++) {
        const a = p.yaw + 0.9 + i * 2.4;
        d.sitters.push(sitter(stage.spawn({ actor: 'gull' }, HIDDEN), { x: p.x + Math.sin(a) * r, y: p.y + 3.84 * tall, z: p.z + Math.cos(a) * r, yaw: a }, hash(st.seed, f.id, 'gull', i), 1.4));
      }
    }
    d.top = { x: p.x, y: p.y + BEACON.top * tall + 0.3, z: p.z };
    for (const y of [0.8, 1.8, 2.8, 3.9]) d.taps.push({ x: p.x, y: p.y + y * tall, z: p.z, r: 0.6 * wide });
  } else if (f.kind === 'timber') {
    d.timber = { firs: new Map() };
    d.top = { x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 2.9, z: f.z + 0.5 };
    d.taps = [{ x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 1.2, z: f.z + 0.5, r: 2 }];
  } else if (f.kind === 'shoal') {
    const x = f.x + 0.5, z = f.z + 0.5;
    add(shoalMesh(), place(x, SEA_Y, z, rand(st.seed, 'shoal', f.id) * 6.28, 1, 1, 1, M)).setParams(0.55);
    const sh: Shoal = { shadows: [], jumper: null, next: 2 + rand(st.seed, 'jump', f.id) * 2, jump: -1, gulls: [] };
    for (let i = 0; i < capFor(6, 4, 2); i++) sh.shadows.push({ h: stage.spawnMesh(fishShadowMesh(), HIDDEN), r: 0.35 + 0.7 * rand(st.seed, f.id, 'r', i), speed: (0.35 + 0.3 * rand(st.seed, f.id, 's', i)) * (i % 2 ? 1 : -1), phase: rand(st.seed, f.id, 'p', i) * 6.28 });
    for (let i = 0; i < capFor(2, 1, 0); i++) {
      sh.gulls.push({ h: [stage.spawnMesh(flyingGullMesh(0), HIDDEN), stage.spawnMesh(flyingGullMesh(1), HIDDEN)], r: 1.3 + i * 0.5, speed: 0.45 - i * 0.08, phase: i * 3, h0: 2.0 + i * 0.5 });
    }
    d.shoal = sh;
    d.top = { x, y: SEA_Y + 2.4, z };
    d.taps = [{ x, y: SEA_Y + 0.2, z, r: 1.6 }];
  } else if (f.kind === 'fragment') {
    if (status.done) return null;
    const x = f.x + 0.5, z = f.z + 0.5;
    d.bottle = { h: stage.spawnMesh(bottleMesh(), HIDDEN), glint: rough() ? null : stage.spawnMesh(glintMesh(), HIDDEN), up: -1 };
    d.top = { x, y: SEA_Y + 0.5, z };
    d.taps = [{ x, y: SEA_Y + 0.1, z, r: 0.7 }];
  } else return null;
  return d;
}

/** Where crate `c` stands on her deck: the wreck's matrix carrying the crate's own place on her. */
function cratePose(hull: readonly number[], c: { at: readonly number[]; yaw: number; scale: number }): Mat4Like {
  const w = apply(hull, c.at);
  const yaw = Math.atan2(hull[8]!, hull[10]!);
  return place(w.x, w.y, w.z, yaw + c.yaw, c.scale, c.scale, c.scale, M2);
}

function release(d: Drawn): void {
  for (const h of d.handles) h.release();
  for (const s of d.sitters) s.h.release();
  if (d.wreck) {
    d.wreck.hull.release();
    for (const h of d.wreck.cargo) h.release();
  }
  const b = d.beacon;
  if (b) {
    for (const h of [b.tower, b.lamp, b.flag, b.spark, b.beam, b.pool, b.glow, ...b.flames, ...b.keeper, ...b.puffs.map((p) => p.h)]) h?.release();
  }
  if (d.timber) for (const h of d.timber.firs.values()) h.release();
  if (d.shoal) for (const h of [...d.shoal.shadows.map((s) => s.h), d.shoal.jumper, ...d.shoal.gulls.flatMap((g) => g.h)]) h?.release();
  if (d.bottle) {
    d.bottle.h.release();
    d.bottle.glint?.release();
  }
}

/** Birds sit, now and then turning to look about; a bird flying off rises and goes out over the land. */
function sit(d: Drawn, dt: number, seconds: number): void {
  for (const s of d.sitters) {
    if (s.off >= 0) {
      s.off += dt;
      const t = s.off;
      const up = easeOut(Math.min(1, t / 3)) * 3.5;
      const out = t * 2.2;
      s.h.setMatrix(t > 4 ? HIDDEN : place(s.at.x + Math.sin(s.yaw) * out, s.at.y + up, s.at.z + Math.cos(s.yaw) * out, s.yaw, s.size, s.size, s.size, M));
      continue;
    }
    s.next -= dt;
    if (s.next <= 0) {
      s.from = s.yaw;
      s.to = s.at.y > 0 ? s.from + (rand(seconds, s.at.x, 'look') - 0.5) * 2.2 : s.from;
      s.turn = 0;
      s.next = 4 + rand(seconds, s.at.z, 'wait') * 6;
    }
    if (s.turn < 1) {
      s.turn = Math.min(1, s.turn + dt / 0.6);
      s.yaw = s.from + (s.to - s.from) * easeInOut(s.turn);
      s.h.setMatrix(place(s.at.x, s.at.y, s.at.z, s.yaw, s.size, s.size, s.size, M));
    }
  }
}

/** How big the beacon's fire is at `t` seconds since it was relit: 0, a spark, the flare, settled at 1. */
export function lampSize(t: number): { fire: number; spark: number } {
  if (t < 0) return { fire: 0, spark: 0 };
  if (t < CATCH.spark) return { fire: 0, spark: 0 };
  const spark = t < CATCH.peak ? Math.min(1, (t - CATCH.spark) / 0.25) * (1 - Math.max(0, (t - CATCH.spark - 0.6) / 0.5)) : 0;
  if (t < CATCH.peak) return { fire: CATCH.flare * easeInOut((t - CATCH.spark) / (CATCH.peak - CATCH.spark)) ** 1.6, spark: Math.max(0, spark) };
  if (t < CATCH.settled) return { fire: CATCH.flare + (1 - CATCH.flare) * easeOut((t - CATCH.peak) / (CATCH.settled - CATCH.peak)), spark: 0 };
  return { fire: 1, spark: 0 };
}

function drawBeacon(st: State, d: Drawn, dt: number, lit: boolean): void {
  const b = d.beacon!;
  const p = b.lay.foot;
  const seconds = st.signals.time.seconds;
  if (lit && b.t < 0) b.t = 0;
  else if (b.t >= 0 && b.t !== Infinity) b.t += dt;
  const was = b.t - dt;
  // The flare's peak: the stone warms, the gulls go up, the bell (the interface's).
  if (b.t >= CATCH.peak && (was < CATCH.peak || !b.warm)) {
    if (!b.warm) {
      b.warm = true;
      b.tower.release();
      b.tower = st.stage.spawnMesh(beaconMesh(true), b.aside ? HIDDEN : place(p.x, p.y, p.z, p.yaw, BEACON_WIDTH * b.wide, b.tall, BEACON_WIDTH * b.wide, M));
    }
    for (const s of d.sitters) if (s.off < 0) s.off = 0;
    if (b.t !== Infinity) tellFinds(st.stage, { type: 'lit', find: d.find });
  }
  // (Lighthouses 05) A lighthouse whose own show draws its tower: the plain tower steps aside for that number, and comes back if the show goes.
  const aside = b.n > 0 && ownTower(b.n);
  if (aside !== b.aside) {
    b.aside = aside;
    b.tower.setMatrix(aside ? HIDDEN : place(p.x, p.y, p.z, p.yaw, BEACON_WIDTH * b.wide, b.tall, BEACON_WIDTH * b.wide, M));
  }
  // (Lighthouses 06) Its own drawing's lamp, if it says one (../lighthouses/slot `lampOf`): the fire burns, the
  // smoke rises and the pennant flies at that lamp's height, not the plain tower's.
  const own = b.aside ? lampOf(b.n) : null;
  if (own && b.warm) {
    b.flag ??= st.stage.spawnMesh(pennantMesh(), HIDDEN);
    b.flag.setMatrix(place(p.x, p.y + own.top, p.z, p.yaw, BEACON_WIDTH, 1, BEACON_WIDTH, M));
  } else b.flag?.setMatrix(HIDDEN);
  const { fire, spark } = lampSize(b.t === Infinity ? 99 : b.t);
  const bowl = p.y + (own ? own.bowl : BEACON.bowl * b.tall);
  const smoke = p.y + (own ? own.top + 0.3 : BEACON.top * b.tall + 0.9);
  // Flames are flat drawings: turned to the eye.
  const cam = appView()?.getCamera?.();
  const eye = cam ? (cam.yaw * Math.PI) / 180 : Math.PI / 4;
  if (spark > 0.01) {
    b.spark ??= st.stage.spawnMesh(glintMesh(), HIDDEN);
    b.spark.setMatrix(place(p.x, bowl + 0.12, p.z, seconds * 2, 2.4 * spark, 2.4 * spark, 2.4 * spark, M));
  } else b.spark?.setMatrix(HIDDEN);
  // The glowing core in the bowl and, over it, the flame standing above the cage's rim (drawn anew 8 times a
  // second at the sharp levels: a fire; steady at the rough ones).
  if (fire <= 0.01) b.lamp.setMatrix(HIDDEN);
  else {
    b.lamp.setMatrix(place(p.x, bowl - 0.02, p.z, seconds * 0.2, 0.75 * fire, 0.7 * fire, 0.75 * fire, M));
    b.lamp.setParams(1);
  }
  while (b.flames.length < 3) b.flames.push(st.stage.spawnMesh(flameMesh(b.flames.length), HIDDEN));
  const drawing = rough() ? 0 : Math.floor(onTwos(seconds) * 8);
  for (let k = 0; k < 3; k++) {
    const h = b.flames[k]!;
    if (fire < 0.05 || drawing % 3 !== k) {
      h.setMatrix(HIDDEN);
      continue;
    }
    // About 1.6 tall from the bowl: its tongues stand well over the cage's cap.
    const tall = 1.6 * fire * (0.9 + 0.2 * rand(drawing, 'beacon-flame'));
    h.setMatrix(place(p.x, bowl - 0.03, p.z, eye, 0.7 * fire, tall, 0.7 * fire, M));
    h.setParams(1);
  }
  const burning = Math.min(1, fire);
  // A thin smoke from the top.
  if (!rough() && burning > 0.05) {
    if (b.puffs.length === 0) for (let i = 0; i < 3; i++) b.puffs.push({ h: st.stage.spawnMesh(smokePuffMesh(i), HIDDEN), age: i / 3, turn: rand(b.seed, 'smoke', i) * 6.28 });
    const step = b.twos.tick(dt);
    if (step > 0) {
      for (const q of b.puffs) {
        q.age = (q.age + step / 5) % 1;
        const w = st.signals.wind(p.x, p.z);
        const a = q.age;
        const sz = 0.18 * (1 + 2 * easeOut(a));
        q.h.setMatrix(place(p.x + w.dirX * a * 1.2, smoke + 1.8 * easeOut(a), p.z + w.dirZ * a * 1.2, q.turn + a, sz, sz * 0.8, sz, M));
        q.h.setParams(0.55 * burning * puffOpacity(a), q.turn);
      }
    }
  } else for (const q of b.puffs) q.h.setMatrix(HIDDEN);
  // At night: a warm pool round its foot, and a warm beam turning slowly, faded while it points at the eye.
  const night = beamLevel(st.signals.time) * burning;
  if (night > 0.01) {
    const yaw = beamYaw(seconds * 0.6, b.seed);
    const off = Math.abs(Math.atan2(Math.sin(yaw - eye), Math.cos(yaw - eye)));
    const away = Math.max(0, Math.min(1, (off - BEAM_AWAY.gone) / (BEAM_AWAY.full - BEAM_AWAY.gone)));
    b.beam ??= st.stage.spawnMesh(beaconBeamMesh(), HIDDEN);
    b.beam.setMatrix(away > 0.01 ? place(p.x, bowl + 0.25, p.z, yaw, 1, 1, 1, M) : HIDDEN);
    b.beam.setParams(0.35 * night * away);
    if (!rough()) {
      b.pool ??= st.stage.spawnMesh(firelightMesh(), HIDDEN);
      b.pool.setMatrix(place(p.x, p.y - 0.1, p.z, 0, 3.2, 1.2, 3.2, M));
      b.pool.setParams(0.1 * night);
    }
  } else {
    b.beam?.setMatrix(HIDDEN);
    b.pool?.setMatrix(HIDDEN);
  }
  // The keeper's fire at its foot.
  const f = b.lay.fire;
  if (!f) return;
  while (b.keeper.length < 3) b.keeper.push(st.stage.spawnMesh(flameMesh(b.keeper.length), HIDDEN));
  const six = Math.floor(onTwos(seconds) * 6);
  for (let k = 0; k < 3; k++) {
    const h = b.keeper[k]!;
    if (burning < 0.05 || six % 3 !== k) {
      h.setMatrix(HIDDEN);
      continue;
    }
    h.setMatrix(place(f.x, f.y + 0.06, f.z, eye, 0.55 * burning, 0.75 * burning * (0.9 + 0.2 * rand(six, 'keeper')), 0.55 * burning, M));
    h.setParams(1);
  }
  if (!rough()) {
    b.glow ??= st.stage.spawnMesh(firelightMesh(), HIDDEN);
    const dark = 1 - st.signals.time.light;
    b.glow.setMatrix(burning > 0.05 ? place(f.x, f.y - 0.1, f.z, 0, 1.4, 1.1, 1.4, M) : HIDDEN);
    b.glow.setParams((0.01 + 0.14 * dark * dark) * burning);
  }
}

function drawShoal(st: State, d: Drawn, dt: number): void {
  const sh = d.shoal!;
  const x = d.find.x + 0.5, z = d.find.z + 0.5;
  const t = st.signals.time.seconds;
  for (const s of sh.shadows) {
    const a = s.phase + t * s.speed;
    s.h.setMatrix(place(x + Math.cos(a) * s.r, SEA_Y + 0.045, z + Math.sin(a) * s.r, -a + (s.speed > 0 ? 0 : Math.PI), 1.3, 1, 1.3, M));
    s.h.setParams(0.5);
  }
  // A fish leaping every 3 to 5 seconds.
  if (!rough()) {
    sh.next -= dt;
    if (sh.next <= 0 && sh.jump < 0) {
      sh.jump = 0;
      sh.next = 3 + rand(st.seed, d.find.id, 'next', Math.floor(t)) * 2;
    }
    if (sh.jump >= 0) {
      sh.jumper ??= st.stage.spawnMesh(fishMesh(), HIDDEN);
      sh.jump += dt / 0.7;
      const k = sh.jump;
      const a = rand(st.seed, d.find.id, 'leap', Math.floor(sh.next * 10)) * 6.28;
      const yaw = a + Math.PI / 2;
      const px = x + Math.cos(a) * 0.5 + Math.sin(yaw) * (k - 0.5) * 0.5, pz = z + Math.sin(a) * 0.5 + Math.cos(yaw) * (k - 0.5) * 0.5;
      sh.jumper.setMatrix(k >= 1 ? HIDDEN : fly(px, SEA_Y + arc(k) * 0.45, pz, yaw, (0.5 - k) * 2.2, 0, 1.6, M));
      if (k >= 1) {
        sh.jump = -1;
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.3, (q, out) => place(px, SEA_Y + 0.02, pz, 0, 0.2 + q * 0.3, 0.06, 0.2 + q * 0.3, out));
      }
    }
  }
  // Two gulls wheeling over it, wings beating on twos.
  const beat = Math.floor(onTwos(t) * 4) % 2;
  for (const g of sh.gulls) {
    const a = g.phase + t * g.speed;
    const px = x + Math.cos(a) * g.r, pz = z + Math.sin(a) * g.r;
    const yaw = Math.atan2(-Math.sin(a), Math.cos(a)) + (g.speed > 0 ? 0 : Math.PI);
    const m = fly(px, SEA_Y + g.h0 + 0.15 * Math.sin(a * 2), pz, yaw, 0, 0.25, 1.8, M);
    g.h[beat]!.setMatrix(m);
    g.h[1 - beat]!.setMatrix(HIDDEN);
  }
}

function drawBottle(st: State, d: Drawn, dt: number, done: boolean): void {
  const b = d.bottle!;
  const x = d.find.x + 0.5, z = d.find.z + 0.5;
  const t = st.signals.time.seconds;
  if (done && b.up < 0) b.up = 0;
  if (b.up >= 0) {
    // Picked up: it rises out of the water and goes aboard (the boat's side).
    b.up += dt;
    const boat = st.host?.boat();
    const k = Math.min(1, b.up / 1.1);
    const tx = boat ? boat.x + 0.5 : x, tz = boat ? boat.z + 0.5 : z;
    b.h.setMatrix(k >= 1 ? HIDDEN : place(x + (tx - x) * easeInOut(k), SEA_Y + arc(k) * 1.2, z + (tz - z) * easeInOut(k), t, 1.2, 1.2, 1.2, M));
    b.glint?.setMatrix(HIDDEN);
    return;
  }
  const bob = Math.sin(t * 1.6 + d.find.x) * 0.03;
  b.h.setMatrix(fly(x, SEA_Y + bob, z, 0.4 + Math.sin(t * 0.3) * 0.3, Math.sin(t * 1.6) * 0.08, Math.cos(t * 1.3) * 0.1, 1.2, M));
  if (b.glint) {
    // A glint every two seconds.
    const g = (t % 2) / 0.35;
    b.glint.setMatrix(g < 1 ? place(x + 0.1, SEA_Y + 0.2 + bob, z, 0, 2 * arc(g), 2 * arc(g), 2 * arc(g), M) : HIDDEN);
  }
}

/** The good timber's firs: one over each of its trees still standing. Returns the trees standing. */
function drawTimber(st: State, d: Drawn): Set<CellKey> {
  const firs = d.timber!.firs;
  const standing = new Set(timberTrees(st.shape!, d.find));
  for (const [c, h] of firs) {
    if (standing.has(c) && !felling.has(c)) continue;
    h.release();
    firs.delete(c);
  }
  for (const c of standing) {
    if (firs.has(c) || felling.has(c)) continue;
    const s = rand(st.seed, 'fir', c);
    firs.set(c, st.stage.spawnMesh(firMesh(c), place(keyX(c) + 0.5, keyY(c) * CELL_H, keyZ(c) + 0.5, s * 6.28, 0.92 + 0.16 * s, 0.92 + 0.16 * s, 0.92 + 0.16 * s, M)));
  }
  return standing;
}

// ─────────────────────────────────────────────────── salvage, by rowing boat ──
//
// (Sea 17) On E (or the bubble's tap) her boat is put over her side nearest the wreck while she loses her way (at
// the helm she heaves to: ./heave.ts), rows a road clear of every hull and of land (./road.ts) to lie off the
// wreck's side, takes the crates down one by one, comes about in an arc and rows back to come alongside her where
// she lies: the crates go up and are paid there, and the boat is taken aboard. Esc (./rowing.ts) calls it back:
// it returns with what it has loaded (nothing loaded, nothing paid). No road clear: it does not put off.

/** Her hull now: the craft at the helm (or last at it), else the boat the finds are told of. */
function herBox(st: State): HullBox | null {
  const v = seaOf(st.stage)?.voyage;
  if (v) {
    const [long, beam] = hullOf(v.craft.kind);
    return { x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long, beam };
  }
  const b = st.host?.boat();
  return b ? { x: b.x, z: b.z, heading: 0, long: HULL[0], beam: HULL[1] } : null;
}

/** What the boat's road keeps clear of: every hull afloat (hers and the wreck's among them), land, and what is built on the water. */
function roadWorld(st: State, f: Find, d: Drawn, her: HullBox): RoadWorld {
  const v = seaOf(st.stage)?.voyage;
  const shape = st.shape!;
  const land = (x: number, z: number): boolean => groundY(shape, x, z) > 0;
  // (The voyage keeps every hull off a ring round each wreck: the boat may go in to this one's side, where it is water.)
  const solid = v ? (x: number, z: number): boolean => (Math.hypot(Math.floor(x) - f.x, Math.floor(z) - f.z) <= WRECK_KEEP ? land(x, z) : v.solid(x, z)) : land;
  const lay = d.wreck!.lay.hull;
  const hulls: HullBox[] = [...(v?.afloat() ?? []), her, wreckHull(lay.x, lay.z, lay.yaw)];
  // (Sea 17b) Every rock drawn on the wreck's reef, as land is.
  return { solid, hulls, rocks: d.wreck!.rocks, ...(v ? {} : { size: Math.round(Math.sqrt(shape.terrain.height.length)) }) };
}

/** The road from her to a wreck now, or null: none clear. */
function roadTo(st: State, f: Find): { road: Road; her: HullBox } | null {
  const d = st.drawn.get(f.id);
  const her = herBox(st);
  if (!d?.wreck || !her) return null;
  const lay = d.wreck.lay.hull;
  const road = layRoad(her, wreckHull(lay.x, lay.z, lay.yaw), roadWorld(st, f, d, her));
  return road ? { road, her } : null;
}

/** A point carried with her from where she lay (`from`) to where she lies (`to`). */
function carried(p: P, from: HullBox, to: HullBox): P {
  const [ax, az] = directionOf(from.heading), [bx, bz] = directionOf(to.heading);
  const dx = p.x - from.x, dz = p.z - from.z;
  const u = dx * ax + dz * az, w = -dx * az + dz * ax;
  return { x: to.x + u * bx - w * bz, z: to.z + u * bz + w * bx };
}
const turnOf = (from: HullBox, to: HullBox): number => ((from.heading - to.heading) * Math.PI) / 180;

function startRow(st: State, f: Find): boolean {
  if (st.rows.length > 0) return false;
  const laid = roadTo(st, f);
  if (!laid) return false;
  const v = seaOf(st.stage)?.voyage;
  const heave = v?.helm ? heaveTo(v) : null;
  const h = st.stage.spawn({ actor: 'rower', params: { look: BOAT_LOOK } }, HIDDEN);
  const { road, her } = laid;
  const rail = railOf(her.beam);
  // The davit's post on her rail, in from where the boat lies alongside; its arm swings out the way out from her side.
  const foot = { x: road.side.x - road.off.x * DAVIT_REACH, z: road.side.z - road.off.z * DAVIT_REACH };
  const davit = { post: st.stage.spawnMesh(davitMesh(), HIDDEN), fall: st.stage.spawnMesh(fallMesh(), HIDDEN), hook: st.stage.spawnMesh(hookMesh(), HIDDEN), foot, out: road.off, rail, len: 0.1, swing: 0 };
  st.rows.push({ find: f, h, crates: [], road, her, phase: 'lower', t: 0, rowing: null, rowed: 0, paid: false, recalled: false, heave, pose: { x: foot.x - road.off.x * DAVIT_REACH, z: foot.z - road.off.z * DAVIT_REACH, yaw: road.putOff }, y: rail + DAVIT.stowed, davit });
  rowingNow.takeRecall();
  rowingNow.set(f.id, !!heave);
  return true;
}

/** The boat has pulled away: the road moved with her (she may have drifted as she lost her way), else laid afresh. */
function settleRoad(st: State, row: Row): boolean {
  const her = herBox(st);
  const d = st.drawn.get(row.find.id);
  if (!her || !d?.wreck) return false;
  const turn = turnOf(row.her, her);
  const move = (pts: readonly P[]): P[] => pts.map((p) => carried(p, row.her, her));
  const w = roadWorld(st, row.find, d, her);
  const moved: Road = { ...row.road, out: move(row.road.out), back: move(row.road.back), at: carried(row.road.at, row.her, her), putOff: row.road.putOff + turn };
  const tip = carried({ x: row.davit.foot.x + row.davit.out.x, z: row.davit.foot.z + row.davit.out.z }, row.her, her);
  row.davit.foot = carried(row.davit.foot, row.her, her);
  row.davit.out = { x: tip.x - row.davit.foot.x, z: tip.z - row.davit.foot.z };
  if (roadClear(moved.out.slice(1), w) && roadClear(moved.back.slice(0, -1), w)) {
    row.road = moved;
  } else {
    const lay = d.wreck.lay.hull;
    const fresh = layRoad(her, wreckHull(lay.x, lay.z, lay.yaw), w);
    if (!fresh) return false;
    // (From where the boat lies now, and back under the davit.)
    const home = { x: row.davit.foot.x + row.davit.out.x * (DAVIT_REACH + STAND), z: row.davit.foot.z + row.davit.out.z * (DAVIT_REACH + STAND) };
    row.road = { ...fresh, out: [{ x: row.pose.x, z: row.pose.z }, ...fresh.out], back: [...fresh.back, home] };
  }
  row.her = her;
  return true;
}

/** The road as far as `s` along a rowing, every quarter column. */
function sampled(r: Rowing, s0: number, s1: number): P[] {
  const out: P[] = [];
  const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 0.25));
  for (let k = 0; k <= n; k++) {
    const p = r.way.at(s0 + ((s1 - s0) * k) / n);
    out.push({ x: p.x, z: p.z });
  }
  return out;
}

/** Called back (Esc): lowered, it goes up again; rowing out, it loses way and rows home the way it came; loading, the crates go back on her deck first. */
function recall(row: Row): void {
  // (Coming back already, or aboard: it comes on with what it has.)
  if (row.recalled || row.phase === 'back' || row.phase === 'aboard') return;
  row.recalled = true;
  if (row.phase === 'lower') {
    // Being put out: taken up from wherever it hangs (hoisted if it is already going down, else swung back in).
    const low = row.t - DAVIT_TIME.up - DAVIT_TIME.swing;
    if (low > 0) {
      row.phase = 'hoist';
      row.t = DAVIT_TIME.hoist * (1 - Math.min(1, low / DAVIT_TIME.lower));
    } else {
      row.phase = 'aboard';
      row.t = DAVIT_TIME.swing * (1 - row.davit.swing);
    }
  } else if (row.phase === 'out' && row.rowing) {
    // Brought to rest within its stopping way, then home along what it rowed.
    const r = row.rowing;
    const stop = Math.min(r.way.length, r.s + (r.v * r.v) / (2 * (ROW.pace / ROW.gather) * 1.6) + 0.05);
    r.way = new PointWay(sampled(r, 0, stop));
  }
}

function pay(st: State, row: Row): void {
  row.paid = true;
  const got = st.host!.rules.salvage(row.find.id);
  const p = row.pose;
  for (const c of row.crates) c.release();
  row.crates = [];
  if (!got) return;
  // The crates go up as blocks to the Blocks count; the gold is one coin from where they are landed (Home 10:
  // the rules count it out at the find's own cell, which may be far off the screen).
  const y = SEA_Y + row.y + 0.3;
  if (got.gold > 0) coinFrom(st.stage, p.x, y, p.z, keyOf(row.find.x, 0, row.find.z));
  riseTo(st.stage, p.x, y, p.z, Math.min(4, Math.max(1, Math.round(got.blocks / 3))), { card: 'blocks', big: 1.1, up: 1.2, spread: 0.6 });
}

/** Where crate i rides in the rowing boat (its stern sheets), the boat at (x, z) heading `yaw`. */
function inBoat(x: number, z: number, yaw: number, y: number, i: number): Mat4Like {
  const back = -0.2 - i * 0.15;
  return place(x + Math.sin(yaw) * back, y + 0.07 + (i === 2 ? 0.12 : 0), z + Math.cos(yaw) * back, yaw + i * 0.4, 0.55, 0.55, 0.55, M2);
}

/** The davit's foot and way out now (carried with her from where she lay when they were set). */
function davitNow(st: State, row: Row): { foot: P; out: P } {
  const her = herBox(st) ?? row.her;
  const tip = carried({ x: row.davit.foot.x + row.davit.out.x, z: row.davit.foot.z + row.davit.out.z }, row.her, her);
  const foot = carried(row.davit.foot, row.her, her);
  return { foot, out: { x: tip.x - foot.x, z: tip.z - foot.z } };
}

/** Under the davit's head, the arm swung `k` of the way out (0 in over her deck, 1 out over the water). */
function underArm(row: Row, at: { foot: P; out: P }, k: number): { x: number; z: number; yaw: number } {
  // In and out through the end of her away from the wreck (the boat swings over her rail there).
  const o = Math.atan2(at.out.x, at.out.z);
  const aft = { x: -Math.sin(row.road.putOff), z: -Math.cos(row.road.putOff) };
  const turn = at.out.x * aft.z - at.out.z * aft.x > 0 ? -1 : 1;
  const yaw = o + turn * Math.PI * (1 - k);
  return { x: at.foot.x + Math.sin(yaw) * DAVIT_REACH, z: at.foot.z + Math.cos(yaw) * DAVIT_REACH, yaw };
}

const DAVIT_M = { post: new Array<number>(16).fill(0), fall: new Array<number>(16).fill(0), hook: new Array<number>(16).fill(0) };

function rowStep(st: State, row: Row, dt: number): boolean {
  const d = st.drawn.get(row.find.id);
  if (rowingNow.takeRecall()) recall(row);
  row.t += dt;
  row.heave?.step(dt);
  const ease = (k: number): number => easeInOut(Math.max(0, Math.min(1, k)));
  const T = DAVIT_TIME;
  const dv = row.davit;
  const at = davitNow(st, row);
  const hang = dv.rail + DAVIT.hang, stowed = dv.rail + DAVIT.stowed;
  let up = 1;
  let armYaw: number | null = null;
  let hooked = true;
  let pull = 0;
  switch (row.phase) {
    case 'lower': {
      // Up out of her waist as the post rises, swung out over her side, lowered to the water; she loses her way meanwhile.
      up = ease(row.t / T.up);
      dv.swing = ease((row.t - T.up) / T.swing);
      const arm = underArm(row, at, dv.swing);
      armYaw = arm.yaw;
      row.pose = { x: arm.x, z: arm.z, yaw: row.road.putOff + turnOf(row.her, herBox(st) ?? row.her) };
      row.y = row.t < T.up + T.swing ? stowed + (hang - stowed) * up : hang * (1 - ease((row.t - T.up - T.swing) / T.lower));
      // Shoved off her side, clear to turn.
      if (row.t > OUT_TOTAL) {
        const k = ease((row.t - OUT_TOTAL) / DAVIT_TIME.shove), to = row.road.out[0]!;
        row.pose = { ...row.pose, x: arm.x + (to.x - arm.x) * k, z: arm.z + (to.z - arm.z) * k };
      }
      if (row.t < Math.max(OUT_TOTAL + DAVIT_TIME.shove, ROW.heave)) break;
      if (!settleRoad(st, row)) {
        // (Nothing clear any more: taken up again, nothing done.)
        row.recalled = true;
        row.phase = 'hoist';
        row.t = 0;
        break;
      }
      row.y = 0;
      row.phase = 'out';
      row.t = 0;
      row.rowing = rowingOn(row.road.out, row.pose.yaw);
      break;
    }
    case 'out':
    case 'back': {
      const r = row.rowing!;
      const done = rowOn(r, dt, row.rowed);
      row.rowed += dt;
      row.pose = rowPose(r);
      row.y = 0;
      pull = r.v > 0.2 ? Math.max(0, Math.sin(row.rowed * ROW.stroke * Math.PI * 2)) : 0;
      // Unhooked as it pulls away; the fall comes down for it as it comes in alongside.
      hooked = row.phase === 'back' && r.way.length - r.s < 1.4;
      if (!done) break;
      row.t = 0;
      // (Come to rest alongside her, under the davit: hoisted clear before anything is paid.)
      if (row.phase === 'back') row.phase = 'hoist';
      else if (row.recalled) {
        row.phase = 'back';
        row.rowing = rowingOn(sampled(r, r.way.length, 0), row.pose.yaw, row.road.putOff);
      } else row.phase = 'load';
      break;
    }
    case 'load': {
      hooked = false;
      if (row.recalled) {
        // Called back while loading: what was lifted down goes back on her deck, quickly, then home empty.
        row.t -= dt * 4;
        if (row.t <= ROW.first) {
          row.phase = 'back';
          row.rowing = rowingOn(row.road.back, row.pose.yaw, row.road.putOff);
        }
      } else if (row.t >= ROW.load && d?.wreck) {
        // Handed down: the crates ride in the boat from here.
        row.crates = d.wreck.cargo;
        d.wreck.cargo = [];
        row.phase = 'back';
        row.t = 0;
        row.rowing = rowingOn(row.road.back, row.pose.yaw, row.road.putOff);
      }
      break;
    }
    case 'hoist': {
      // Hauled in alongside by the fall, then hoisted clear of the water under the davit's head; only then are the
      // crates handed up and paid.
      const arm = underArm(row, at, 1);
      armYaw = arm.yaw;
      const k = Math.min(1, dt * 14);
      // (Squared to her by the fall as it comes in: along her, whichever of her two ways it lies nearer.)
      const off = Math.atan2(Math.sin(row.road.putOff - row.pose.yaw), Math.cos(row.road.putOff - row.pose.yaw));
      const square = Math.abs(off) <= Math.PI / 2 ? off : off - Math.sign(off) * Math.PI;
      row.pose = { x: row.pose.x + (arm.x - row.pose.x) * k, z: row.pose.z + (arm.z - row.pose.z) * k, yaw: row.pose.yaw + square * k };
      row.y = Math.max(row.y, hang * ease((row.t - DAVIT_TIME.haul) / T.hoist));
      if (row.t < DAVIT_TIME.haul + T.hoist) break;
      if (!row.paid && !row.recalled) pay(st, row);
      row.phase = 'aboard';
      row.t = 0;
      break;
    }
    case 'aboard': {
      // Swung in over her rail, set down in her waist, and the post goes down.
      dv.swing = 1 - ease(row.t / T.swing);
      const arm = underArm(row, at, dv.swing);
      armYaw = arm.yaw;
      row.pose = { x: arm.x, z: arm.z, yaw: row.pose.yaw };
      const down = ease((row.t - T.swing) / T.stow);
      row.y = hang + (stowed - hang) * down;
      up = 1 - down;
      if (row.t >= T.swing + T.stow) {
        row.h.release();
        for (const c of row.crates) c.release();
        dv.post.release();
        dv.fall.release();
        dv.hook.release();
        row.heave?.release();
        rowingNow.set(null, false);
        return false;
      }
      break;
    }
  }
  const { x, z, yaw } = row.pose;
  const afloat = row.y <= 0.001;
  const bob = afloat ? Math.sin(st.signals.time.seconds * 1.8 + row.find.x) * 0.012 : 0;
  const y = SEA_Y + row.y + bob;
  // (The stroke shows as the boat's surge: its bow lifts a little on each pull.)
  row.h.setMatrix(fly(x, y, z, yaw, -pull * 0.035, bob * 2, 2, M));
  // The davit: swung out and waiting while the boat is away; its fall hooked to the boat's sling, or hauled up short.
  const want = hooked ? fallTo({ y: SEA_Y + dv.rail }, y) : 0.1;
  dv.len = row.phase === 'lower' || row.phase === 'hoist' || row.phase === 'aboard' ? want : dv.len + (want - dv.len) * Math.min(1, dt * 6);
  davitMatrices({ x: at.foot.x, y: SEA_Y + dv.rail, z: at.foot.z, yaw: armYaw ?? Math.atan2(at.out.x, at.out.z), up, fall: dv.len }, DAVIT_M);
  dv.post.setMatrix(DAVIT_M.post);
  dv.fall.setMatrix(DAVIT_M.fall);
  dv.hook.setMatrix(DAVIT_M.hook);
  if (row.phase === 'load' && d?.wreck) {
    // Alongside her: the crates lifted off her deck, up over her rail and down into the boat, one by one.
    const spots = wreckCargo();
    d.wreck.cargo.forEach((c, i) => {
      const k = Math.max(0, Math.min(1, (row.t - ROW.first - i * ROW.crate) / ROW.crate));
      const from = apply(d.wreck!.matrix, spots[i]!.at);
      if (k <= 0) return void c.setMatrix(cratePose(d.wreck!.matrix, spots[i]!));
      const to = inBoat(x, z, yaw, y, i);
      const tx = to[12]!, ty = to[13]!, tz = to[14]!;
      const s = spots[i]!.scale + (0.55 - spots[i]!.scale) * k;
      const e = easeInOut(k);
      c.setMatrix(place(from.x + (tx - from.x) * e, from.y + (ty - from.y) * e + arc(k) * 0.55, from.z + (tz - from.z) * e, yaw + i * 0.4 * k, s, s, s, M2));
    });
  } else row.crates.forEach((c, i) => c.setMatrix(inBoat(x, z, yaw, y, i)));
  return true;
}

/** Every 0.5 s: the wrecks in reach of her that have no clear road now (the act's word says so). */
function lookRoads(st: State): void {
  const her = herBox(st);
  const blocked = new Set<string>();
  if (her && st.rows.length === 0 && st.host) {
    for (const d of st.drawn.values()) {
      if (!d.wreck || st.host.rules.status(d.find.id).done) continue;
      if (Math.hypot(d.wreck.lay.hull.x - her.x, d.wreck.lay.hull.z - her.z) > SALVAGE_NEAR) continue;
      if (!roadTo(st, d.find)) blocked.add(d.find.id);
    }
  }
  rowingNow.blocked(blocked);
}
/** Columns from her middle within which a wreck's road is looked at (the act's reach and her half-length, and more). */
const SALVAGE_NEAR = 8;

// ───────────────────────────────────────────────────────────── the frame ──

/** Taps a find's bubble (the interface's pill): a wreck's salvage, a ruin's mend; a bottle picked up. True if it was done. */
export function tapBubble(stage: LifeStage, id: string): boolean {
  const st = states.get(stage);
  const host = st?.host;
  if (!st || !host) return false;
  const f = host.finds.find((q) => q.id === id);
  if (!f) return false;
  const b = st.bubbles.get(id);
  if (b) fxOf(stage).play({ actor: 'puff', variant: 'pop' }, 0.35, (t, out) => place(b.x, b.y, b.z, 0, 0.3 + t * 0.6, 0.3 + t * 0.6, 0.3 + t * 0.6, out), { smooth: true });
  if (f.kind === 'wreck') return startRow(st, f);
  if (f.kind === 'fragment') {
    const got = host.rules.salvage(id);
    return !!got;
  }
  if (f.kind === 'ruin') {
    if (!host.rules.mend(id)) return false;
    // The town's builders take it from here; the crows go.
    const d = st.drawn.get(id);
    if (d) for (const s of d.sitters) if (s.off < 0) s.off = 0;
    st.again = 0;
    return true;
  }
  return false;
}

function look(st: State): void {
  const host = st.host!;
  const shape = st.shape!;
  const keep = new Set<StructureId>();
  for (const f of host.finds) {
    const mist = host.mist(f.x, f.z);
    const s = host.rules.status(f.id);
    if (mist >= 1 && !s.found) host.rules.found(f.id);
    if (!st.drawn.has(f.id) && (mist >= 1 || s.found)) {
      const d = makeDrawn(st, f);
      if (d) st.drawn.set(f.id, d);
    }
    // The ruins not yet mended are left as they are: the town does not mend them by itself.
    if (f.kind === 'ruin' && !host.rules.status(f.id).done) {
      const lay = ruinLay(shape, f, st.seed, isHut(f));
      for (const b of lay.buildings) keep.add(b.sid);
      // The old empire's buildings came (or went) since it was laid out (a world given its ruins after it was
      // first seen): laid out again round them, before the player has touched it.
      const d = st.drawn.get(f.id);
      const cells = (l: RuinLay): string => l.buildings.map((b) => b.cells.join(',')).join('|');
      if (d?.ruin && cells(d.ruin.lay) !== cells(lay)) {
        release(d);
        st.drawn.delete(f.id);
        const again = makeDrawn(st, f);
        if (again) st.drawn.set(f.id, again);
      }
    }
  }
  st.keep = keep;
  // Timber: the first tree felled pays the stand's salvage.
  const timber = host.finds.find((f) => f.kind === 'timber');
  const d = timber && st.drawn.get(timber.id);
  if (timber && d?.timber) {
    const now = drawTimber(st, d);
    if (st.timberWas && !host.rules.status(timber.id).done) {
      const gone = [...st.timberWas].filter((c) => !now.has(c));
      if (gone.length && host.rules.status(timber.id).found) {
        const got = host.rules.salvage(timber.id);
        const c = gone[0]!;
        if (got) riseTo(st.stage, keyX(c) + 0.5, keyY(c) * CELL_H + 0.6, keyZ(c) + 0.5, Math.min(6, Math.max(1, Math.round(got.blocks / 2))), { card: 'blocks', big: 1.2 });
        // (Home 10) Any gold of it is one coin from the felled tree, not from the stand's own cell.
        if (got && got.gold > 0) coinFrom(st.stage, keyX(c) + 0.5, keyY(c) * CELL_H + 0.6, keyZ(c) + 0.5, keyOf(timber.x, 0, timber.z));
      }
    }
    st.timberWas = now;
  }
}

function frame(st: State, dt: number): void {
  const host = st.host!;
  const seconds = st.signals.time.seconds;
  st.again -= dt;
  if (st.again <= 0) {
    st.again = 0.5;
    look(st);
    lookRoads(st);
  }
  st.rows = st.rows.filter((r) => rowStep(st, r, dt));
  st.bubbles.clear();
  const boat = host.boat();
  for (const d of st.drawn.values()) {
    const f = d.find;
    sit(d, dt, seconds);
    const s = host.rules.status(f.id);
    if (d.beacon) drawBeacon(st, d, dt, s.done);
    if (d.shoal) drawShoal(st, d, dt);
    if (d.bottle) drawBottle(st, d, dt, s.done);
    if (d.ruin && !d.ruin.mended && s.done) {
      // Mended: the ivy goes with the scaffolding once the last building is sound again.
      const shape = st.shape!;
      const mending = d.ruin.lay.buildings.some((b) => b.cells.some((c) => !!shape.world.blocks.get(c)?.ruin));
      if (!mending) {
        d.ruin.mended = true;
        for (const h of d.ruin.ivy) h.setMatrix(HIDDEN);
      }
    }
    const kind = st.rows.some((r) => r.find.id === f.id) ? null : bubbleOf(f, s, host.mist(f.x, f.z), boat);
    if (!kind) continue;
    const at = kind === 'mend' ? d.ruin!.lay.bubble : d.wreck ? { x: d.wreck.lay.hull.x, y: SEA_Y + 1.5, z: d.wreck.lay.hull.z } : { x: f.x + 0.5, y: SEA_Y + 0.6, z: f.z + 0.5 };
    st.bubbles.set(f.id, { ...at, kind });
  }
}

function targets(st: State): TapTarget[] {
  const out: TapTarget[] = [];
  for (const d of st.drawn.values()) {
    if (d.bottle && d.bottle.up >= 0) continue;
    out.push({ hit: (o, dir) => {
      let best: number | null = null;
      for (const c of d.taps) {
        const t = hitSphere(o, dir, c, c.r);
        if (t !== null && (best === null || t < best)) best = t;
      }
      return best;
    }, act: () => tellFinds(st.stage, { type: 'tapped', find: d.find }) });
  }
  return out;
}

function clear(st: State): void {
  for (const d of st.drawn.values()) release(d);
  st.drawn.clear();
  for (const r of st.rows) {
    r.h.release();
    for (const c of r.crates) c.release();
    r.davit.post.release();
    r.davit.fall.release();
    r.davit.hook.release();
    r.heave?.release();
  }
  rowingNow.set(null, false);
  rowingNow.blocked(new Set());
  st.rows = [];
  st.bubbles.clear();
  st.timberWas = null;
  st.keep = new Set();
  // (Looked at again at once: the ruins are kept from the town's mending without a gap.)
  st.again = 0;
}

// ─────────────────────────────────────────────────────────── for others ──

/** Trees the jobs are felling now (their own falling tree is drawn; the fir over it steps aside). */
const felling = new Set<CellKey>();
let goodTrees: ReadonlySet<CellKey> = new Set();

/**
 * The good timber's trees (for the jobs: felling one of these pays more). Read any time; empty outside an
 * empire or before the stand has been seen.
 */
export function goodTimber(): ReadonlySet<CellKey> {
  return goodTrees;
}

/** The jobs are felling this tree (true) or done with it (false): the fir drawn over it steps aside meanwhile. */
export function fellingTimber(cell: CellKey, on: boolean): void {
  if (on) felling.add(cell);
  else felling.delete(cell);
}

/** Where a find's name is written (the top of what is drawn), or null if it is not drawn yet. */
export function findTop(stage: LifeStage, id: string): { x: number; y: number; z: number } | null {
  const d = states.get(stage)?.drawn.get(id);
  return d ? { ...d.top } : null;
}

/** Is a find drawn now (something on the land or the water to see)? */
export function findDrawn(stage: LifeStage, id: string): boolean {
  return states.get(stage)?.drawn.has(id) ?? false;
}

/** The bubbles to show now (the interface draws them as the sea's paper pills): where, and how dark the scene is (0 day, 1 night). */
export function findBubbles(stage: LifeStage): { id: string; kind: 'salvage' | 'mend'; x: number; y: number; z: number; dark: number }[] {
  const st = states.get(stage);
  if (!st) return [];
  const dark = 1 - st.signals.time.light;
  return [...st.bubbles].map(([id, b]) => ({ id, ...b, dark }));
}

/** The finds as the town draws them (tests, the pictures). */
export function findsOn(stage: LifeStage): { drawn: string[]; bubbles: { id: string; kind: string }[]; rows: { id: string; leg: number; loaded: boolean }[]; keep: number[]; clean: string[]; lit: { id: string; t: number; warm: boolean }[]; firs: number; sitters: number; cargo: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  const ds = [...st.drawn.values()];
  return {
    drawn: ds.map((d) => d.find.id),
    bubbles: [...st.bubbles].map(([id, b]) => ({ id, kind: b.kind })),
    rows: st.rows.map((r) => ({ id: r.find.id, leg: r.phase === 'back' || r.phase === 'hoist' || r.phase === 'aboard' ? 1 : 0, loaded: r.phase === 'back' || r.phase === 'hoist' || r.phase === 'aboard' })),
    keep: [...st.keep],
    clean: ds.filter((d) => d.wreck && d.wreck.cargo.length === 0).map((d) => d.find.id),
    lit: ds.filter((d) => d.beacon).map((d) => ({ id: d.find.id, t: d.beacon!.t, warm: d.beacon!.warm })),
    firs: ds.reduce((n, d) => n + (d.timber?.firs.size ?? 0), 0),
    sitters: ds.reduce((n, d) => n + d.sitters.filter((s) => s.off < 0).length, 0),
    cargo: ds.reduce((n, d) => n + (d.wreck?.cargo.length ?? 0), 0),
  };
}

export default defineSystem<State>({
  id: 'lights.finds',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, signals: ctx.signals, seed: ctx.seed, host: null, shape: null, drawn: new Map(), again: 0, rows: [], timberWas: null, keep: new Set(), bubbles: new Map(), untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    // The ruins of the old empire wait for the player: the town's own mending leaves them be.
    // (Until the finds are given, in an empire every ruin waits: the old empire's must never start mending
    // before they are known.)
    mischiefOf(ctx.stage).keep = (sid) => (st.host ? st.keep.has(sid) : empireOf(ctx.stage) !== null);
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    // (What is drawn stays where it was laid out; the ruins' buildings are looked at afresh in `look`.)
    st.shape = next.shape;
    st.again = 0;
  },
  update(st, dt, _signals, ctx) {
    const host = findsOf(ctx.stage);
    if (host !== st.host) {
      clear(st);
      st.host = host;
    }
    if (!host || !st.shape) {
      goodTrees = new Set();
      return;
    }
    frame(st, dt);
    const timber = host.finds.find((f) => f.kind === 'timber');
    goodTrees = timber && st.timberWas ? st.timberWas : new Set();
  },
  dispose(st) {
    st.untap();
    clear(st);
    states.delete(st.stage);
  },
});
