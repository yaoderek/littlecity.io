// The working yards at work (Stage 4, chapter 5 "The town works"; pieces owner): the sawpit's and the
// quarry's people and stock. Their fixed things are the props' (K10, src/parts/lights/work-yard.ts).
//
//   a sawpit, staffed   the sawyer pair at the long saw: the top-sawyer up on the log, the pit-man under it,
//                       the saw going up and down between them (four held drawings a stroke, a stroke a
//                       second), the pair working back along the log as the cut goes, a minute a cut
//   a quarry, staffed   a quarryman at the face swinging his pick, another kneeling by the stack driving
//                       wedges into a block
//   the wood            now and then (a log a cut) a hand goes out to the sawpit's wood, trims a felled log
//                       with his axe, shoulders it and carries it in to where the logs wait under the shed
//   either, shut        nobody there, the saw leant against a trestle (the Work owner's Hands wanted board
//                       says why, src/life/lights/work/shut.system.ts)
//   the stock           planks racked under the shed, squared stones stacked by size beside the rail: one more
//                       each time the rules say a block was cut there (event `blocks`, why 'sawpit' or
//                       'quarry'), up to six; one fewer, from the fullest, each time the player spends a block
//
// When a yard is given hands while watched, the pair come out of the house's door and walk to their places
// (the top-sawyer steps up onto the log); when it loses them, they walk back in. Nothing appears or vanishes
// where it can be seen.
//
// (Home 18) A brickworks: a moulder at the bench, a stoker at the kiln's mouth, bricks stacked by the bench. And every
// yard shows its level (src/parts/lights/brick-yard.ts): at 2 a crane, a gantry or a drying shed; at 3 as well its
// landmark, moving while it works: the wind engine over the saw shed, the quarry's treadwheel crane, the kiln's tall
// stack and its thicker smoke. A level just bought drops into place with a puff of dust.
//
// (Home 19) A Brickworks laid whole has its stoker, a Factory a hand at the belt and one at the wagon, always out there (no
// door is seen). The Factory's flywheels turn, bricks ride its belt; at 2 its hoist goes to and fro over the bay. Both
// smoke from every chimney they have. A broken one stands still, with nothing on it. (19b) A Sawpit laid whole has its two
// sawyers at the log and its planks under the shed, a Quarry its two quarrymen, as theirs have always been.
//
// Caps: crews drawn 6 (3 on a phone, none at the rough levels, where only the stock and the saw show).

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { toolMesh } from '@/parts/people/extras';
import { poseOf, type Pose } from '@/parts/people/pose';
import { LOG, LOGS, logsMesh, pickMesh, pitSawMesh, planksMesh, RACK, SAW, STACK, stonesMesh } from '@/parts/lights/work-yard';
import { bricksMesh, dryingShedMesh, ENGINE_TOP, gantryMesh, greatCraneMesh, kilnTop, sawCraneMesh, STACK_TALL, tallStackMesh, TREAD, treadWheelMesh, windEngineMesh, windWheelMesh } from '@/parts/lights/brick-yard';
import {
  BELT, beltBrickMesh, brickworksMoreMesh, brickworksStackMesh, FACTORY_AT, FACTORY_TALL, FACTORY_TOPS, FACTORY_X, factoryTallMesh, FLYWHEEL, flywheelMesh, FURNACE_STACK, FURNACE_TOP,
  HOIST, hoistBridgeMesh, hoistMesh, SAW_ENGINE, SAW_PLANKS, SAWING, sawnPlanksMesh, sawpitCraneMesh, sawpitDeckMesh, SHED_VENT, STOKE_AT,
} from '@/parts/lights/whole-works';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { WINDY } from '@/style/animation';
import { place } from '../../motion/pose';
import { puffOpacity } from '../../wind/smoke.behaviour';
import { empireOf, type TownEmpire } from '../empire';
import { Paths } from '../paths';
import { capFor, MeshPool, rough } from '../view';
import { Walker } from '../walker';
import { Figure, restPose } from './figure';
import { onMap, Stock, yardsOf, type YardFrame, type YardPlace } from './yards';

/** Seconds of play between two readings of the rules' producers. */
const READ_EVERY = 0.5;
/** The log's top: where the top-sawyer's feet are. */
const LOG_TOP = SAW.logY + SAW.logR;
/** Seconds the step up onto the log (or down off it) takes. */
const STEP = 0.5;

type Role = 'top' | 'pit' | 'pick' | 'split' | 'mould' | 'stoke' | 'load';
interface Hand {
  role: Role;
  fig: Figure;
  walker: Walker;
  /** 'in' indoors (not drawn); 'out' walking to the place; 'up' stepping onto the log; 'work'; 'down' stepping off; 'home' walking back. */
  phase: 'in' | 'out' | 'up' | 'work' | 'down' | 'home';
  t: number;
}
/** A sawpit's log carrier: out of the door to the wood, trims a felled log there, shoulders it, brings it in. */
interface Carrier {
  walker: Walker;
  phase: 'in' | 'out' | 'trim' | 'back' | 'home';
  t: number;
  trips: number;
}
interface Crew {
  place: YardPlace;
  door: { x: number; y: number; z: number } | null;
  hands: Hand[];
  staffed: boolean;
  carrier: Carrier | null;
  /** Logs waiting under the shed (0–2): one more as each is carried in, one fewer at each cut. */
  logs: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  paths: Paths;
  places: YardPlace[];
  crews: Map<string, Crew>;
  stock: Stock;
  /** (Home 18) Each yard's level and Blocks a minute as last read, and when its level was last raised (clock; for the drop). */
  works: Map<string, { level: number; blocks: number; raised: number; on: boolean }>;
  blocks: number | null;
  clock: number;
  again: number;
  seen: boolean;
  pool: MeshPool;
  /** (Home 18) The kilns' smoke. */
  smoke: InstanceHandle[];
}

const M = new Array<number>(16).fill(0);
const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

/** (Home 18) The seconds one Block takes at this yard: a minute over its Blocks a minute (never quicker to the eye than 8). */
const cutSeconds = (st: State, key: string): number => Math.max(8, 60 / Math.max(0.05, st.works.get(key)?.blocks ?? 1));

/** Where the cut is along the log now (z in the shed's frame). */
const cutZ = (progress: number): number => LOG.cut0 + (LOG.cut1 - LOG.cut0) * progress;

/** (Home 19b) Where the sawing is: the yard's own line, or before the shed of a Sawpit laid whole. */
const sawAt = (p: YardPlace): YardFrame => (p.whole ? { ...onMap(p.at, SAWING.x, 0.02, SAWING.z), yaw: p.at.yaw } : p.at);

/** Each hand's place in the yard: where he stands, facing which way, and where he walks to before stepping up. */
function spotOf(c: Crew, role: Role, progress: number): { at: { x: number; y: number; z: number }; heading: number; foot?: { x: number; y: number; z: number } } {
  const p = c.place;
  const z = cutZ(progress);
  switch (role) {
    case 'top':
      return { at: onMap(sawAt(p), 0, LOG_TOP, z + 0.14), heading: p.at.yaw + Math.PI, foot: onMap(sawAt(p), 0.26, 0, z + 0.14) };
    case 'pit':
      return { at: onMap(sawAt(p), 0, 0.006, z - 0.14), heading: p.at.yaw };
    case 'pick': {
      const f = p.face ?? p.at;
      return { at: onMap(f, -0.12, 0, -0.06), heading: f.yaw };
    }
    case 'load':
      return { at: onMap(p.at, FACTORY_X + FACTORY_AT[1]![0], 0.025, FACTORY_AT[1]![2]), heading: p.at.yaw + Math.PI };
    case 'mould':
      if (p.kind === 'factory') return { at: onMap(p.at, FACTORY_X + FACTORY_AT[0]![0], 0.025, FACTORY_AT[0]![2]), heading: p.at.yaw + Math.PI / 2 };
      return { at: onMap(p.at, 0.02, 0, -0.12), heading: p.at.yaw + Math.PI / 2 };
    case 'stoke':
      if (p.whole) return { at: onMap(p.at, STOKE_AT[0], 0.025, STOKE_AT[2]), heading: p.at.yaw + Math.PI / 2 };
      return { at: onMap(p.at, 0.02, 0, 1.22), heading: p.at.yaw };
    case 'split':
      return { at: onMap(p.at, STACK.x + 0.02, 0, STACK.z + 0.25), heading: p.at.yaw + Math.PI };
  }
}

function crewOf(st: State, place: YardPlace, i: number): Crew {
  const roles: Role[] = place.kind === 'sawpit' ? ['top', 'pit'] : place.kind === 'quarry' ? ['pick', 'split'] : place.kind === 'factory' ? ['mould', 'load'] : place.whole ? ['stoke'] : ['mould', 'stoke'];
  const hands = roles.map((role, k): Hand => {
    const seed = st.seed + 104729 * (i + 1);
    const tool = role === 'pick' ? pickMesh() : role === 'split' ? toolMesh('hammer') : role === 'stoke' && place.whole ? toolMesh('spade') : null;
    return { role, fig: new Figure(st.stage, seed, k, tool), walker: new Walker(st.stage, seed, k), phase: 'in', t: 0 };
  });
  const carrier = place.kind === 'sawpit' && !place.whole ? { walker: new Walker(st.stage, st.seed + 104729 * (i + 1), 2), phase: 'in' as const, t: 20, trips: 0 } : null;
  return { place, door: null, hands, staffed: false, carrier, logs: 1 };
}

function release(c: Crew): void {
  for (const h of c.hands) {
    h.fig.release();
    h.walker.release();
  }
  c.carrier?.walker.release();
}

/** Seconds between the carrier's trips (a log a cut, from the wood a few steps off). */
const CARRY_EVERY = 45;
/** Seconds trimming the felled log before it is shouldered. */
const TRIM = 3;

/** The carrier's round, while the pit is worked: a log fetched from the wood whenever fewer than two wait. */
function stepCarrier(st: State, c: Crew, dt: number): void {
  const k = c.carrier;
  if (!k) return;
  const w = k.walker;
  k.t += dt;
  const working = c.staffed && c.hands.every((h) => h.phase === 'work');
  switch (k.phase) {
    case 'in': {
      const tree = c.place.wood[k.trips % Math.max(1, Math.min(3, c.place.wood.length))];
      if (!working || !c.door || !tree || c.logs >= 2 || k.t < CARRY_EVERY) return;
      // To the foot of a tree of the wood, on the side toward the yard.
      const dx = c.place.at.x - tree.x, dz = c.place.at.z - tree.z, d = Math.hypot(dx, dz) || 1;
      w.at(c.door, 0);
      w.walk(st.paths.way(c.door, { x: tree.x + (dx / d) * 0.45, z: tree.z + (dz / d) * 0.45 }));
      w.load = null;
      k.phase = 'out';
      k.t = 0;
      k.trips++;
      break;
    }
    case 'out':
      w.update(dt);
      if (w.arrived) {
        k.phase = 'trim';
        k.t = 0;
        w.still = 'hammer';
      }
      break;
    case 'trim':
      w.update(dt);
      if (k.t >= TRIM) {
        // Shouldered, and in to the shed's side where the logs wait.
        w.still = 'stand';
        w.load = 'beam';
        const drop = onMap(c.place.at, LOGS.x - 0.24, 0, (LOGS.z0 + LOGS.z1) / 2);
        w.walk(st.paths.way({ x: w.x, z: w.z }, drop));
        k.phase = 'back';
        k.t = 0;
      }
      break;
    case 'back':
      w.update(dt);
      if (w.arrived) {
        w.load = null;
        c.logs = Math.min(2, c.logs + 1);
        if (c.door) w.walk(st.paths.way({ x: w.x, z: w.z }, c.door));
        k.phase = 'home';
        k.t = 0;
      }
      break;
    case 'home':
      w.update(dt);
      if (w.arrived || !c.door) {
        w.hide();
        k.phase = 'in';
        k.t = 0;
      }
      break;
  }
}

/** Reads the rules' producers: who is staffed, where each door is; new yards and gone ones. */
function read(st: State): void {
  const e = st.empire!;
  const byKey = new Map(e.producers().map((p) => [p.key, p] as const));
  const keys = new Set(st.places.map((p) => p.key));
  st.stock.keep(keys);
  for (const k of st.works.keys()) if (!keys.has(k)) st.works.delete(k);
  for (const [k, c] of st.crews) {
    if (keys.has(k)) continue;
    release(c);
    st.crews.delete(k);
  }
  const first = !st.seen;
  st.seen = true;
  let crews = 0;
  const most = rough() ? 0 : capFor(6, 3, 0);
  st.places.forEach((place, i) => {
    st.stock.seen(place.key, st.clock);
    const p = byKey.get(place.key);
    const staffed = !!p && p.staffed;
    const w = st.works.get(place.key), level = p?.work?.level ?? w?.level ?? 1;
    st.works.set(place.key, { level, blocks: p?.work?.blocks ?? 1, raised: w && level > w.level ? st.clock : (w?.raised ?? -99), on: staffed });
    let c = st.crews.get(place.key);
    if (!c) {
      if (crews >= most) return;
      st.crews.set(place.key, (c = crewOf(st, place, i)));
      // Seen staffed as the town opens: already at work.
      if (staffed && (first || !p)) for (const h of c.hands) h.phase = 'work';
    }
    crews++;
    c.place = place;
    c.door = p && !place.whole ? centre(p.at) : null;
    if (staffed !== c.staffed) {
      c.staffed = staffed;
      for (const h of c.hands) {
        if (staffed && (h.phase === 'in' || h.phase === 'home')) goOut(st, c, h);
        else if (!staffed && h.phase !== 'in' && h.phase !== 'home') goHome(st, c, h);
      }
    }
  });
}

function goOut(st: State, c: Crew, h: Hand): void {
  const spot = spotOf(c, h.role, st.stock.progress(c.place.key, st.clock, cutSeconds(st, c.place.key)));
  if (!c.door) {
    h.phase = 'work';
    return;
  }
  h.walker.at(h.phase === 'home' ? { x: h.walker.x, y: h.walker.y, z: h.walker.z } : c.door, 0);
  h.walker.walk(st.paths.way({ x: h.walker.x, z: h.walker.z }, spot.foot ?? spot.at));
  h.phase = 'out';
  h.t = 0;
}

function goHome(st: State, c: Crew, h: Hand): void {
  if (!c.door) {
    h.phase = 'in';
    h.fig.hide();
    return;
  }
  if (h.role === 'top' && h.phase === 'work') {
    h.phase = 'down';
    h.t = 0;
    return;
  }
  const spot = spotOf(c, h.role, st.stock.progress(c.place.key, st.clock, cutSeconds(st, c.place.key)));
  const from = h.phase === 'out' ? { x: h.walker.x, y: h.walker.y, z: h.walker.z } : (spot.foot ?? spot.at);
  h.fig.hide();
  h.walker.at(from, spot.heading);
  h.walker.walk(st.paths.way(from, c.door));
  h.phase = 'home';
}

/** The working pose of a hand at time t (held drawings), with its hands on the saw or its tool. */
function workPose(h: Hand, t: number, saw: number): Pose {
  const p = restPose();
  switch (h.role) {
    case 'top': {
      // Up the stroke he straightens, pulling the saw up; down it he bends to drive it.
      p.legL = 0.16;
      p.legR = -0.12;
      p.lean = 0.22 + (0.06 - saw) * 2.2;
      h.fig.grip(p, 1, [0.05, 0.2 + saw + 0.705 - LOG_TOP, 0.14]);
      h.fig.grip(p, -1, [-0.05, 0.2 + saw + 0.705 - LOG_TOP, 0.14]);
      break;
    }
    case 'pit': {
      p.legL = 0.12;
      p.legR = -0.1;
      p.lean = 0.04;
      h.fig.grip(p, 1, [0.04, 0.2 + saw + 0.012, 0.14]);
      h.fig.grip(p, -1, [-0.04, 0.2 + saw + 0.012, 0.14]);
      break;
    }
    case 'pick': {
      const up = Math.floor(t * 1.4) % 2 === 0;
      p.legL = 0.25;
      p.legR = -0.15;
      p.armR = up ? 2.7 : 0.8;
      p.armL = up ? 2.5 : 0.75;
      p.outL = p.outR = 0.12;
      p.lean = up ? -0.06 : 0.34;
      break;
    }
    case 'load':
    case 'mould': {
      // Both hands on the mould, pressing the clay down and lifting off.
      const down = Math.floor(t * 1.6) % 2 === 0;
      p.lean = down ? 0.26 : 0.12;
      p.armL = p.armR = down ? 0.95 : 1.25;
      p.outL = p.outR = 0.1;
      break;
    }
    case 'stoke': {
      // On his feet: the spade down into the coal, up, and in at the fire.
      const k = Math.floor(t * 2.4) % 4;
      p.legL = 0.24;
      p.legR = -0.16;
      p.lean = [0.42, 0.34, 0.12, 0.2][k]!;
      p.armR = [0.55, 0.75, 1.3, 1.05][k]!;
      p.armL = [0.75, 0.9, 1.4, 1.2][k]!;
      p.outL = p.outR = 0.08;
      break;
    }
    case 'split': {
      const q = poseOf('dig', t);
      Object.assign(p, q);
      const up = Math.floor(t * 1.8) % 2 === 0;
      p.armR = up ? 2.1 : 0.75;
      p.armL = 0.85;
      break;
    }
  }
  return p;
}

/** The saw's stroke: four held drawings a second, up and down by this much. */
const strokeOf = (t: number): number => [0, 0.06, 0, -0.06][Math.floor(t * 4) % 4]!;

function stepCrew(st: State, c: Crew, dt: number): void {
  const progress = st.stock.progress(c.place.key, st.clock, cutSeconds(st, c.place.key));
  const t = st.clock;
  const saw = strokeOf(t + c.place.at.x * 0.37);
  for (const h of c.hands) {
    h.t += dt;
    const spot = spotOf(c, h.role, progress);
    switch (h.phase) {
      case 'in':
        h.fig.hide();
        break;
      case 'out':
        h.walker.update(dt);
        if (h.walker.arrived) {
          h.walker.hide();
          h.phase = h.role === 'top' ? 'up' : 'work';
          h.t = 0;
        }
        break;
      case 'home':
        h.walker.update(dt);
        if (h.walker.arrived) {
          h.walker.hide();
          h.phase = 'in';
        }
        break;
      case 'up':
      case 'down': {
        // The step up onto the log (or down off it): a short hop between the foot of the log and its top.
        const k = Math.min(1, h.t / STEP);
        const u = h.phase === 'up' ? k : 1 - k;
        const foot = spot.foot ?? spot.at;
        const lift = Math.sin(u * Math.PI) * 0.06;
        const pose = poseOf(k < 1 ? 'leap' : 'stand', 0);
        h.fig.draw(pose, foot.x + (spot.at.x - foot.x) * u, foot.y + (spot.at.y - foot.y) * u + lift, foot.z + (spot.at.z - foot.z) * u, spot.heading);
        if (k >= 1) {
          if (h.phase === 'up') h.phase = 'work';
          else {
            h.fig.hide();
            h.walker.at(foot, spot.heading);
            h.walker.walk(c.door ? st.paths.way(foot, c.door) : []);
            h.phase = 'home';
          }
          h.t = 0;
        }
        break;
      }
      case 'work': {
        const pose = workPose(h, t + h.fig.look.scale * 3, saw);
        h.fig.draw(pose, spot.at.x, spot.at.y, spot.at.z, spot.heading);
        break;
      }
    }
  }
}

function draw(st: State): void {
  st.pool.begin();
  for (const place of st.places) {
    const n = st.stock.stacks.get(place.key) ?? 0;
    const c = st.crews.get(place.key);
    const f = place.at;
    if (place.kind === 'sawpit') {
      const g = sawAt(place);
      if (place.whole) st.pool.draw(`sawn-planks:${n}`, () => sawnPlanksMesh(n), place3(onMap(f, ...SAW_PLANKS), f.yaw));
      else st.pool.draw(`planks:${n}`, () => planksMesh(n), place3(onMap(f, RACK.x, 0, 0), f.yaw));
      const logs = place.whole ? 0 : (c?.logs ?? 1);
      if (logs > 0) st.pool.draw(`logs:${logs}`, () => logsMesh(logs), place3(onMap(f, LOGS.x, 0, 0), f.yaw));
      const sawing = !!c && c.hands.some((h) => h.phase === 'work' && h.role === 'top') && c.hands.some((h) => h.phase === 'work' && h.role === 'pit');
      if (sawing) {
        const z = cutZ(st.stock.progress(place.key, st.clock, cutSeconds(st, place.key)));
        const s = onMap(g, 0, 0.2 + strokeOf(st.clock + f.x * 0.37), z);
        st.pool.draw('pit-saw', pitSawMesh, place3(s, f.yaw));
      } else {
        // Leant against the near trestle, out of the way.
        const s = onMap(g, 0.2, 0, -0.3);
        st.pool.draw('pit-saw', pitSawMesh, compose(translation(s.x, s.y, s.z), rotationY(f.yaw), rotationX(-0.22)));
      }
    } else if (place.whole && place.kind !== 'quarry') {
      if (place.kind === 'factory' && st.works.get(place.key)?.on) drawFactoryWork(st, place);
    } else if (place.kind === 'brickworks') {
      st.pool.draw(`bricks:${n}`, () => bricksMesh(n), place3(onMap(f, -0.3, 0, 0.3), f.yaw));
    } else {
      const s = onMap(f, STACK.x, 0, STACK.z);
      st.pool.draw(`stones:${n}`, () => stonesMesh(n), place3(s, f.yaw));
    }
  }
  for (const y of st.places) drawLevel(st, y);
  st.pool.end();
  drawSmoke(st);
}

/** Seconds a level's new things take to drop into place. */
const DROP = 0.55;
/** How a thing raised `t` seconds ago stands: lifted, then down with one soft squash. */
function settle(t: number): { up: number; sy: number } {
  if (t >= DROP * 1.6 || t < 0) return { up: 0, sy: 1 };
  if (t < DROP) return { up: 1.1 * (1 - (t / DROP) ** 2), sy: 1.06 };
  const k = (t - DROP) / (DROP * 0.6);
  return { up: 0, sy: 1 - 0.12 * Math.sin(k * Math.PI) };
}

/** (Home 18) What the yard has grown: level 2's gear, level 3's landmark, turning while it is worked. */
function drawLevel(st: State, place: YardPlace): void {
  const w = st.works.get(place.key);
  if (!w || w.level < 2 || (place.whole && !w.on)) return;
  const f = place.at;
  const fresh = settle(st.clock - w.raised);
  const put = (key: string, mesh: () => MeshData, x: number, y: number, z: number, of: number, turn = 0, axis: 'x' | 'z' | null = null, yaw = 0): void => {
    const s = of === w.level ? fresh : { up: 0, sy: 1 };
    const p = onMap(f, x, y * s.sy + s.up, z);
    const spin = axis === 'x' ? rotationX(turn) : axis === 'z' ? rotationZ(turn) : null;
    st.pool.draw(key, mesh, spin ? compose(translation(p.x, p.y, p.z), rotationY(f.yaw + yaw), spin) : compose(translation(p.x, p.y, p.z), rotationY(f.yaw + yaw), scaling(1, s.sy, 1)));
  };
  // Held drawings, eight a second, as everything here.
  const t = Math.floor(st.clock * 8) / 8;
  if (place.kind === 'factory') {
    put('factory-tall', factoryTallMesh, FACTORY_X, 0, 0, 2);
    put('factory-hoist', hoistMesh, FACTORY_X, 0, 0, 2);
    // To and fro over the bay, resting a moment at each end.
    const go = Math.max(-1, Math.min(1, Math.sin(t * 0.45 + f.x) * 1.5));
    put('factory-hoist-bridge', hoistBridgeMesh, FACTORY_X, HOIST.y, (HOIST.z0 + HOIST.z1) / 2 + (go * (HOIST.z1 - HOIST.z0 - 0.24)) / 2, 2);
  } else if (place.whole && place.kind === 'sawpit') {
    const { x, z, yaw } = SAW_ENGINE;
    put('sawpit-crane', sawpitCraneMesh, 0, 0, 0, 2);
    if (w.level < 3) return;
    put('sawpit-deck', sawpitDeckMesh, 0, 0, 0, 3);
    put('wind-engine', windEngineMesh, x, 0.18, z, 3, 0, null, yaw);
    put('wind-wheel', windWheelMesh, x - 0.19, ENGINE_TOP + 0.18, z, 3, t * 1.1, 'z', yaw);
  } else if (place.whole && place.kind === 'brickworks') {
    put('brickworks-more', brickworksMoreMesh, 0, 0, 0, 2);
    if (w.level >= 3) put('brickworks-stack', brickworksStackMesh, 0, 0, 0, 3);
  } else if (place.kind === 'sawpit') {
    put('saw-crane', sawCraneMesh, -0.42, 0, 0.42, 2);
    if (w.level < 3) return;
    put('wind-engine', windEngineMesh, 0, 0, 0.99, 3);
    put('wind-wheel', windWheelMesh, 0, ENGINE_TOP, 0.8, 3, t * 1.1, 'z');
  } else if (place.kind === 'quarry') {
    put('gantry', gantryMesh, 0, 0, 0.42, 2);
    if (w.level < 3) return;
    put('great-crane', greatCraneMesh, 0, 0, 0, 3);
    put('tread-wheel', treadWheelMesh, 0, TREAD.y, TREAD.z, 3, t * 0.7, 'x');
  } else {
    put('drying-shed', dryingShedMesh, 0, 0, 0, 2);
    if (w.level < 3) return;
    put('tall-stack', tallStackMesh, 0, kilnTop(place.storeys ?? 1), 2, 3);
  }
}

/** (Home 19) The Factory at work: a flywheel on each side wall, bricks riding down the belt. */
function drawFactoryWork(st: State, place: YardPlace): void {
  const f = place.at, t = Math.floor(st.clock * 12) / 12;
  for (const s of [1, -1]) {
    const p = onMap(f, FACTORY_X + s * FLYWHEEL.x, FLYWHEEL.y, FLYWHEEL.z);
    st.pool.draw('factory-flywheel', flywheelMesh, compose(translation(p.x, p.y, p.z), rotationY(f.yaw), rotationX(t * 1.5)));
  }
  const n = 5, tilt = Math.atan2(BELT.y0 - BELT.y1, BELT.z1 - BELT.z0);
  for (let i = 0; i < n; i++) {
    const k = (i + ((t * 0.32) % 1)) / n;
    const p = onMap(f, FACTORY_X + BELT.x, BELT.y0 + (BELT.y1 - BELT.y0) * k + 0.004, BELT.z0 + (BELT.z1 - BELT.z0) * k);
    st.pool.draw('factory-belt-brick', beltBrickMesh, compose(translation(p.x, p.y, p.z), rotationY(f.yaw), rotationX(tilt)));
  }
}

/** (Home 19) Where a building laid whole smokes from at its level: the mouth, and how many puffs hang over it. */
function mouths(place: YardPlace, level: number): readonly (readonly [at: readonly [number, number, number], puffs: number, size: number])[] {
  if (place.kind === 'factory') {
    const tops = level >= 2 ? [...FACTORY_TOPS, FACTORY_TALL] : FACTORY_TOPS;
    return tops.map((p, i) => [[p[0] + FACTORY_X, p[1], p[2]], 4 + level, i === 2 ? 1.6 : 1.25] as const);
  }
  if (place.kind !== 'brickworks') return [];
  return [[FURNACE_TOP, 3, 1.05], ...(level >= 2 ? [[SHED_VENT, 2, 0.75] as const] : []), ...(level >= 3 ? [[FURNACE_STACK, 5, 1.3] as const] : [])];
}

/** (Home 18) Puffs of the kilns' smoke, a slow plume each: fuller at each level. */
function drawSmoke(st: State): void {
  const t = Math.floor(st.clock * 8) / 8;
  let i = 0;
  const puff = (x: number, y0: number, z: number, a: number, size: number, spread: number): void => {
    const h = (st.smoke[i] ??= st.stage.spawn({ actor: 'puff', variant: 'mist', params: { look: i % 4 } }, translation(x, y0, z)));
    const s = WINDY.smokeSize * (1 + a * 1.6) * size;
    h.setMatrix(place(x + a * a * 0.7 * spread, y0 + 0.05 + a * 1.3 * spread, z - a * a * 0.25 * spread, i * 1.7, s, s, s, M));
    h.setParams(0.8 * puffOpacity(a), i);
    h.setVisible(true);
    i++;
  };
  for (const y of st.places) {
    if (y.whole) {
      const w = st.works.get(y.key);
      if (!w?.on || rough()) continue;
      mouths(y, w.level).forEach(([m, most, size], j) => {
        const p = onMap(y.at, m[0], m[1], m[2]), n = capFor(most, Math.ceil(most / 2), 0);
        for (let k = 0; k < n; k++) puff(p.x, p.y, p.z, (t * 0.14 + k / n + j * 0.37 + y.at.x * 0.13) % 1, size, size);
      });
      continue;
    }
    if (y.kind !== 'brickworks') continue;
    const level = st.works.get(y.key)?.level ?? 1;
    const top = kilnTop(y.storeys ?? 1) + (level === 3 ? STACK_TALL : 0);
    const n = rough() ? 0 : 2 + level;
    for (let k = 0; k < n; k++) {
      const a = (t * 0.16 + k / n + y.at.x * 0.13) % 1;
      const p = onMap(y.at, 0, top, 2);
      puff(p.x, p.y, p.z, a, 0.9 + level * 0.25, 1);
    }
  }
  for (; i < st.smoke.length; i++) st.smoke[i]!.setVisible(false);
}

const place3 = (p: { x: number; y: number; z: number }, yaw: number) => place(p.x, p.y, p.z, yaw, 1, 1, 1, M);

function attach(st: State, e: TownEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  for (const c of st.crews.values()) release(c);
  st.crews.clear();
  st.seen = false;
  st.blocks = null;
  st.empire = e;
  if (!e) return;
  st.offs.push(
    e.on('blocks', (b) => {
      if (b.why !== 'sawpit' && b.why !== 'quarry' && b.why !== 'brickworks' && b.why !== 'factory') return;
      // The yard whose producer is at that door (its gold's place), or the nearest of its kind.
      const p = e.producers().find((x) => x.kind === b.why && x.at === b.at);
      const key = p?.key ?? st.places.find((y) => y.kind === b.why)?.key;
      if (key) for (let i = 0; i < Math.max(1, b.n); i++) st.stock.cut(key, st.clock);
      // A sawpit's cut took a waiting log onto the trestles.
      const c = key ? st.crews.get(key) : undefined;
      if (c && c.place.kind === 'sawpit') c.logs = Math.max(0, c.logs - 1);
    }),
  );
}

const states = new WeakMap<LifeStage, State>();

/** The yards as the town shows them (tests, the pictures). */
export function yardsOn(stage: LifeStage): { yards: readonly { key: string; kind: string; stock: number; logs: number; carrier: string | null; crew: readonly { role: string; phase: string }[] }[] } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    yards: st.places.map((p) => ({
      key: p.key,
      kind: p.kind,
      stock: st.stock.stacks.get(p.key) ?? 0,
      logs: st.crews.get(p.key)?.logs ?? 0,
      carrier: st.crews.get(p.key)?.carrier?.phase ?? null,
      crew: (st.crews.get(p.key)?.hands ?? []).map((h) => ({ role: h.role, phase: h.phase })),
    })),
  };
}

export default defineSystem<State>({
  id: 'lights.pieces.yards',
  order: 45,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, seed: ctx.seed, empire: null, offs: [], shape: null, paths: new Paths(), places: [], crews: new Map(), stock: new Stock(), works: new Map(),
      blocks: null, clock: 0, again: 0, seen: false, pool: new MeshPool(ctx.stage), smoke: [],
    };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    st.paths.sync(next.shape, next.dressing);
    st.places = yardsOf(next.shape);
    st.again = 0;
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire || (st.places.length === 0 && st.crews.size === 0)) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      for (const h of st.smoke) h.setVisible(false);
      return;
    }
    st.clock += dt;
    // Blocks spent: taken from the stacks, the fullest first.
    const now = empire.blocks;
    if (st.blocks !== null && now < st.blocks) st.stock.spent(st.blocks - now);
    st.blocks = now;
    st.again -= dt;
    if (st.again <= 0) {
      st.again = READ_EVERY;
      read(st);
    }
    for (const c of st.crews.values()) {
      stepCrew(st, c, dt);
      stepCarrier(st, c, dt);
    }
    draw(st);
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    for (const h of st.smoke) h.release();
    st.smoke = [];
    states.delete(st.stage);
  },
});

