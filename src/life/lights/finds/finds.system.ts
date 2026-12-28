// The finds of chapter 3, "Into the mist", as they are drawn and tapped (design 4, 6, 8). Owner: Finds.
//
//   seen        a find is drawn from the moment its column is seen (the mist draws it in pencil until a
//               light reaches it); the first time, the rules are told (`found`: the bell, the name and the
//               map's mark are the interface's, on the Empire's `found` event)
//   a wreck     on her reef, broken, her ribs bare, a torn sail, gulls on her, her crates on her deck. With the
//               boat lying by her, a bubble (drawn by the interface as the sea's paper pill: `findBubbles`); a
//               tap (or E alongside) takes her crates at once and the rules pay (`salvage`): the crates are
//               gone from her deck, the blocks fly to the Blocks count, the gold rises as the rules' coin
//   its reef    the voyage's rock columns (`find.reef`) heaped with broken wet rock, weed and foam round each
//   a ruin      the old empire's buildings (the world's own ruined blocks) with ivy on their walls, moss, a
//               fallen column, a carved stone, a lone arch or a temple's steps, crows on the broken tops.
//               The town does not mend them by itself (the mischief director's `keep`); once a light
//               reaches them, a mend bubble at its foot; a tap (`mend`) and the town's builders come with
//               scaffolding (the game's own mending), the crows fly off, and the mended building is the
//               player's (the rules pay its discovery)
//   a beacon    a lighthouse: drawn by ../lighthouses/towers.show.ts; here only where it is tapped and named
//   a shoal     a patch of darker water, fish shadows circling under it, a fish leaping now
//               and then, two gulls wheeling over it
//   a bottle    a green corked bottle with a chart in it, bobbing, glinting now and then; picked up (`salvage`)
//               from the boat it rises out of the water and is gone aboard
//   the timber  a stand of tall dark firs over the good timber's trees; the first one felled pays the rules'
//               salvage (`goodTimber` tells the jobs which trees they are)
//
// Tapping a find (not its bubble) tells the interface to open its card (`tellFinds`). A ruin is tapped on its
// own stones, the beacon on its tower, so the one behind the other is never opened by mistake.
// Caps: gulls 3/2/0 a wreck (sitting), 1/1/0 a shoal (wheeling: Sea 31, it was 2/1/0), crows 3/2/0 a ruin, ivy 3/2/1 a building, fish
// shadows 6/4/2 a shoal; at the rough levels no firelight, no smoke, no leaping fish.

import { CELL_H, key as keyOf, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { GREAT, greatOnWonder } from '@/life/lights/lighthouses/chain';
import { contentOf } from '@/empire/lights/shared/content';
import fallenTower, { COURSES } from '@/life/lights/lighthouses/fallen-tower/fallen-tower.rules';
import { towerLook } from '@/life/lights/lighthouses/towers';
import { STUMP } from '@/parts/lights/great/chain';
import { towerSize } from '@/parts/lights/lighthouse';
import { glintMesh } from '@/parts/lights/art';
import {
  bottleMesh, carvedStoneMesh, crateMesh, crowMesh, fallenColumnMesh, firMesh, fishShadowMesh,
  ivyMesh, mossMesh, oldArchMesh, reefCapMesh, reefFootMesh, reefMesh, reefWreckMesh, shoalMesh, templeStepsMesh, wreckCargo,
} from '@/parts/lights/finds';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { fxOf } from '../../fx/fx';
import { mischiefOf } from '../../mischief/director';
import { arc, easeInOut, easeOut } from '../../motion/ease';
import { fly, place } from '../../motion/pose';
import { coinsFrom, riseTo } from '../gold.system';
import { empireOf } from '../empire';
import { SeaGull } from '../sea/life/seabirds';
import { fishMesh as leapingFishMesh } from '../sea/life/sealife.meshes';
import { groundY } from '../paths';
import { addTapTargets, hitSphere, type TapTarget } from '../taps';
import { capFor, rough } from '../view';
import { bubbleOf, findsOf, isHut, tellFinds, type Find, type FindsHost } from './finds';
import { RUIN_ART } from '@/parts/lights/ruins';
import { isLongBurnt } from '@/world/damage';
import { footOf, mendRuin } from '../ruins/ruins.show';
import { beaconLay, ruinLay, timberTrees, wreckLay, type RuinLay, type WreckLay } from './layout';
import { reefPlaces, rocksOf, type Rock } from './rocks';

/** A shoal's leaping fish: silver, pale beneath. */
const F_FISH = ['#9fb6c8', '#eef2f2'] as const;
const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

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

interface Shoal {
  shadows: { h: InstanceHandle; r: number; speed: number; phase: number }[];
  jumper: InstanceHandle | null;
  next: number;
  jump: number;
  /** The Free game's own gulls, wheeling over it (src/life/lights/sea/life/seabirds.ts). */
  gulls: SeaGull[];
}

interface Drawn {
  find: Find;
  handles: InstanceHandle[];
  sitters: Sitter[];
  /** (Sea 17b) `rocks`: every stone of her reef as drawn, as discs the salvage boat keeps off. */
  wreck?: { lay: WreckLay; hull: InstanceHandle; matrix: number[]; cargo: InstanceHandle[]; rocks: Rock[] };
  ruin?: { lay: RuinLay; ivy: InstanceHandle[]; mended: boolean };
  timber?: { firs: Map<CellKey, InstanceHandle> };
  shoal?: Shoal;
  bottle?: { h: InstanceHandle; glint: InstanceHandle | null; up: number };
  /** Where its name is written: the top of what is drawn. */
  top: { x: number; y: number; z: number };
  /** Where it is tapped: spheres (centre and radius). */
  taps: { x: number; y: number; z: number; r: number }[];
}

interface State {
  stage: LifeStage;
  signals: Signals;
  seed: number;
  host: FindsHost | null;
  shape: ShapePlan | null;
  drawn: Map<string, Drawn>;
  again: number;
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
    // Her crates on her deck, apart from her, so they go once she is salvaged.
    const cargo = status.done ? [] : wreckCargo().map((c) => stage.spawnMesh(crateMesh(), cratePose(m, c)));
    d.wreck = { lay, hull, matrix: m, cargo, rocks: rocksOf(places) };
    lay.perches.slice(0, capFor(3, 2, 0)).forEach((p, i) => d.sitters.push(sitter(stage.spawn({ actor: 'gull' }, HIDDEN), p, hash(st.seed, f.id, 'gull', i), 1.6)));
    d.top = { x: lay.hull.x, y: SEA_Y + 1.6, z: lay.hull.z };
    d.taps = [{ x: lay.hull.x, y: SEA_Y + 0.5, z: lay.hull.z, r: 1.6 }];
  } else if (f.what) {
    // (Home 35) A building of its own, drawn and mended by ../ruins/ruins.show.ts: here its name's place and its click.
    const y = footOf(shape, f), tall = RUIN_ART[f.what].top;
    d.top = { x: f.x + 0.5, y: y + tall + 0.2, z: f.z + 0.5 };
    for (const [up, r] of [[0.7, 2.4], [2.2, 1.9], [3.6, 1.4]] as const) if (up < tall) d.taps.push({ x: f.x + 0.5, y: y + up, z: f.z + 0.5, r });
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
    const p = beaconLay(shape, f).foot;
    const size = towerSize(towerLook({ id: f.id, kind: 'headland' }) ?? 'stripes');
    d.top = { x: p.x, y: p.y + size.top + 0.3, z: p.z };
    for (let y = 0.8; y < size.top; y += 1.1) d.taps.push({ x: p.x, y: p.y + y, z: p.z, r: size.r });
  } else if (f.kind === 'timber') {
    d.timber = { firs: new Map() };
    d.top = { x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 2.9, z: f.z + 0.5 };
    d.taps = [{ x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 1.2, z: f.z + 0.5, r: 2 }];
  } else if (f.kind === 'shoal') {
    const x = f.x + 0.5, z = f.z + 0.5;
    add(shoalMesh(), place(x, SEA_Y, z, rand(st.seed, 'shoal', f.id) * 6.28, 1, 1, 1, M)).setParams(0.55);
    const sh: Shoal = { shadows: [], jumper: null, next: 2 + rand(st.seed, 'jump', f.id) * 2, jump: -1, gulls: [] };
    for (let i = 0; i < capFor(6, 4, 2); i++) sh.shadows.push({ h: stage.spawnMesh(fishShadowMesh(), HIDDEN), r: 0.35 + 0.7 * rand(st.seed, f.id, 'r', i), speed: (0.35 + 0.3 * rand(st.seed, f.id, 's', i)) * (i % 2 ? 1 : -1), phase: rand(st.seed, f.id, 'p', i) * 6.28 });
    // (Sea 31: one gull wheeling over a shoal, not two: Derek, 2026-12-16, "a little too many".)
    for (let i = 0; i < capFor(1, 1, 0); i++) {
      sh.gulls.push(new SeaGull(stage, hash(st.seed, f.id, 'gull', i), i, 1));
    }
    d.shoal = sh;
    d.top = { x, y: SEA_Y + 2.4, z };
    d.taps = [{ x, y: SEA_Y + 0.2, z, r: 1.6 }];
  } else if (f.kind === 'fragment') {
    if (status.done) return null;
    const x = f.x + 0.5, z = f.z + 0.5;
    d.bottle = { h: stage.spawnMesh(bottleMesh(), HIDDEN), glint: rough() ? null : stage.spawnMesh(glintMesh(), HIDDEN), up: -1 };
    d.bottle.glint?.setParams(1, 0.01);   // (Look 11: a mark, not a lamp: it lays no light on the water.)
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
  if (d.timber) for (const h of d.timber.firs.values()) h.release();
  if (d.shoal) {
    for (const h of [...d.shoal.shadows.map((s) => s.h), d.shoal.jumper]) h?.release();
    for (const g of d.shoal.gulls) g.release();
  }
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
      sh.jumper ??= st.stage.spawnMesh(leapingFishMesh('silver', F_FISH[0], F_FISH[1]), HIDDEN);
      sh.jump += dt / 0.7;
      const k = sh.jump;
      const a = rand(st.seed, d.find.id, 'leap', Math.floor(sh.next * 10)) * 6.28;
      const yaw = a + Math.PI / 2;
      const px = x + Math.cos(a) * 0.5 + Math.sin(yaw) * (k - 0.5) * 0.5, pz = z + Math.sin(a) * 0.5 + Math.cos(yaw) * (k - 0.5) * 0.5;
      // (Its nose along its arc: up as it leaves, down as it goes back in.)
      sh.jumper.setMatrix(k >= 1 ? HIDDEN : fly(px, SEA_Y - 0.05 + 0.5 * 4 * k * (1 - k), pz, yaw, Math.atan2(0.5 * 4 * (1 - 2 * k), 0.7), 0, 1.4, M));
      if (k >= 1) {
        sh.jump = -1;
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.3, (q, out) => place(px, SEA_Y + 0.02, pz, 0, 0.2 + q * 0.3, 0.06, 0.2 + q * 0.3, out));
      }
    }
  }
  // Two gulls wheeling over it: the Free game's own.
  for (const g of sh.gulls) g.wheel(x, z, dt, { sits: false, wide: 0.75 }, rough());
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
  if (f.kind === 'wreck' || f.kind === 'fragment') {
    // (Slice 03) Her crates are taken at once, as E alongside takes them (../sea/acts/salvage.act.ts): the coin
    // rises from the wreck as it is tapped, and her blocks fly to the Blocks count.
    const got = host.rules.status(id).done ? null : host.rules.salvage(id);
    if (!got) return false;
    const at = b ?? { x: f.x + 0.5, y: SEA_Y + 0.6, z: f.z + 0.5 };
    if (got.gold > 0) coinsFrom(stage, keyOf(f.x, 0, f.z), at.x, at.y, at.z);
    if (got.blocks > 0) riseTo(stage, at.x, at.y, at.z, Math.min(4, Math.max(1, Math.round(got.blocks / 3))), { card: 'blocks', big: 1.1, up: 1.2, spread: 0.6 });
    return true;
  }
  if (f.what) return mendRuin(stage, f);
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

/** (World 23) A tree of a hill burnt long ago: it does not grow back. */
function burntHill(st: State, sid: StructureId): boolean {
  const s = st.shape?.structures.get(sid);
  return s?.kind === 'tree' && s.cells.some((c) => isLongBurnt(st.shape!.world.blocks.get(c)?.ruin));
}

function look(st: State): void {
  const host = st.host!;
  const shape = st.shape!;
  const keep = new Set<StructureId>();
  for (const f of host.finds) {
    const mist = host.mist(f.x, f.z);
    const s = host.rules.status(f.id);
    if (mist >= 1 && !s.found && (host.near?.(f.x, f.z) ?? true)) host.rules.found(f.id);
    if (!st.drawn.has(f.id) && (mist >= 1 || s.found)) {
      const d = makeDrawn(st, f);
      if (d) st.drawn.set(f.id, d);
    }
    // The ruins not yet mended are left as they are: the town does not mend them by itself.
    if (f.kind === 'ruin' && !f.what && !host.rules.status(f.id).done) {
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
        // Any gold of it pours from the felled tree, not from the stand's own cell.
        if (got && got.gold > 0) coinsFrom(st.stage, keyOf(timber.x, 0, timber.z), keyX(c) + 0.5, keyY(c) * CELL_H + 0.6, keyZ(c) + 0.5);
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
  }
  st.bubbles.clear();
  const boat = host.boat();
  for (const d of st.drawn.values()) {
    const f = d.find;
    sit(d, dt, seconds);
    const s = host.rules.status(f.id);
    if (d.wreck && s.done && d.wreck.cargo.length > 0) {
      // Salvaged: her crates are gone from her deck.
      for (const h of d.wreck.cargo) h.release();
      d.wreck.cargo = [];
    }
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
    const kind = bubbleOf(f, s, host.mist(f.x, f.z), boat);
    if (!kind) continue;
    const at = f.what ? { ...d.top, y: d.top.y - RUIN_ART[f.what].top + RUIN_ART[f.what].low } : kind === 'mend' ? d.ruin!.lay.bubble : d.wreck ? { x: d.wreck.lay.hull.x, y: SEA_Y + 1.5, z: d.wreck.lay.hull.z } : { x: f.x + 0.5, y: SEA_Y + 0.6, z: f.z + 0.5 };
    st.bubbles.set(f.id, { ...at, kind });
  }
}

function targets(st: State): TapTarget[] {
  const out: TapTarget[] = [];
  for (const d of st.drawn.values()) {
    if (d.bottle && d.bottle.up >= 0) continue;
    // (Home 35: a ruin mended has nothing more to click, but the Sundial, which turns the day.)
    if (d.find.what && d.find.what !== 'sundial' && st.host!.rules.status(d.find.id).done) continue;
    out.push({ ...(d.find.what ? { shows: true } : {}), hit: (o, dir) => {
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
  if (!d) return null;
  // (Lighthouses 11) The Fallen Tower in pieces: over its stump, not where its lantern will hang.
  const e = empireOf(stage), fallen = e && contentOf(e, fallenTower);
  if (fallen && fallen.place?.id === id && fallen.up() < COURSES) return { ...d.top, y: d.top.y - towerSize('stone').top + STUMP + 0.8 };
  return { ...d.top };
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
export function findsOn(stage: LifeStage): { drawn: string[]; bubbles: { id: string; kind: string }[]; keep: number[]; clean: string[]; firs: number; sitters: number; cargo: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  const ds = [...st.drawn.values()];
  return {
    drawn: ds.map((d) => d.find.id),
    bubbles: [...st.bubbles].map(([id, b]) => ({ id, kind: b.kind })),
    keep: [...st.keep],
    clean: ds.filter((d) => d.wreck && d.wreck.cargo.length === 0).map((d) => d.find.id),
    firs: ds.reduce((n, d) => n + (d.timber?.firs.size ?? 0), 0),
    sitters: ds.reduce((n, d) => n + d.sitters.filter((s) => s.off < 0).length, 0),
    cargo: ds.reduce((n, d) => n + (d.wreck?.cargo.length ?? 0), 0),
  };
}

export default defineSystem<State>({
  id: 'lights.finds',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, signals: ctx.signals, seed: ctx.seed, host: null, shape: null, drawn: new Map(), again: 0, timberWas: null, keep: new Set(), bubbles: new Map(), untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    // The ruins of the old empire wait for the player: the town's own mending leaves them be.
    // (Until the finds are given, in an empire every ruin waits: the old empire's must never start mending
    // before they are known.)
    mischiefOf(ctx.stage).keep = (sid) => (st.host ? st.keep.has(sid) || burntHill(st, sid) : empireOf(ctx.stage) !== null);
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
