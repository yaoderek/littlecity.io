// The block works at work (Stage 4; Home 19: each laid whole, bought with gold): their people, their stock, what each grows by
// level, their smoke. Their buildings are the pieces' own (src/parts/lights/whole-works.ts).
//
//   a Sawpit      two sawyers at the long saw before the shed, the saw going up and down between them, the pair working back along
//                 the log as the cut goes; planks racked under the shed
//   a Quarry      a quarryman at the face swinging his pick, another driving wedges into a block; squared stones by the rail
//   a Brickworks  a stoker at the furnace
//   a Factory     a hand at the belt and one at the wagon; its flywheels turn, bricks ride its belt; at 2 its hoist goes to and fro
//   the stock     one more each time the rules say a block was cut there (event `blocks`), up to six; one fewer, from the fullest,
//                 each time the player spends a block
//
// What a level adds drops into place with a puff of dust. A broken one stands still, with nothing on it.
//
// Caps: crews drawn 6 (3 on a phone, none at the rough levels, where only the stock and the saw show).

import { compose, rotationX, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { toolMesh } from '@/parts/people/extras';
import { poseOf, type Pose } from '@/parts/people/pose';
import { LOG, pickMesh, pitSawMesh, SAW, STACK, stonesMesh } from '@/parts/lights/work-yard';
import { ENGINE_TOP, gantryMesh, greatCraneMesh, TREAD, treadWheelMesh, windEngineMesh, windWheelMesh } from '@/parts/lights/brick-yard';
import {
  BELT, beltBrickMesh, brickworksMoreMesh, brickworksStackMesh, FACTORY_AT, FACTORY_TALL, FACTORY_TOPS, FACTORY_X, factoryTallMesh, FLYWHEEL, flywheelMesh, FURNACE_STACK, FURNACE_TOP,
  HOIST, hoistBridgeMesh, hoistMesh, SAW_ENGINE, SAW_PLANKS, SAWING, sawnPlanksMesh, sawpitCraneMesh, sawpitDeckMesh, SHED_VENT, STOKE_AT,
} from '@/parts/lights/whole-works';
import type { ShapePlan } from '@/resolve/plan';
import { WINDY } from '@/style/animation';
import { place } from '../../motion/pose';
import { puffOpacity } from '../../wind/smoke.behaviour';
import { empireOf, type TownEmpire } from '../empire';
import { capFor, MeshPool, rough } from '../view';
import { Figure, restPose } from './figure';
import { onMap, Stock, yardsOf, type YardFrame, type YardPlace } from './yards';

/** Seconds of play between two readings of the rules' producers. */
const READ_EVERY = 0.5;
/** The log's top: where the top-sawyer's feet are. */
const LOG_TOP = SAW.logY + SAW.logR;

type Role = 'top' | 'pit' | 'pick' | 'split' | 'mould' | 'stoke' | 'load';
interface Hand {
  role: Role;
  fig: Figure;
}
interface Crew {
  place: YardPlace;
  hands: Hand[];
  on: boolean;
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  offs: (() => void)[];
  places: YardPlace[];
  crews: Map<string, Crew>;
  stock: Stock;
  /** (Home 18) Each yard's level and Blocks a minute as last read, and when its level was last raised (clock; for the drop). */
  works: Map<string, { level: number; blocks: number; raised: number; on: boolean }>;
  blocks: number | null;
  clock: number;
  again: number;
  pool: MeshPool;
  /** (Home 18) The kilns' smoke. */
  smoke: InstanceHandle[];
}

const M = new Array<number>(16).fill(0);

/** (Home 18) The seconds one Block takes at this yard: a minute over its Blocks a minute (never quicker to the eye than 8). */
const cutSeconds = (st: State, key: string): number => Math.max(8, 60 / Math.max(0.05, st.works.get(key)?.blocks ?? 1));

/** Where the cut is along the log now (z in the shed's frame). */
const cutZ = (progress: number): number => LOG.cut0 + (LOG.cut1 - LOG.cut0) * progress;

/** (Home 19b) Where the sawing is: before the shed. */
const sawAt = (p: YardPlace): YardFrame => ({ ...onMap(p.at, SAWING.x, 0.02, SAWING.z), yaw: p.at.yaw });

/** Each hand's place in the yard: where he stands, facing which way. */
function spotOf(c: Crew, role: Role, progress: number): { at: { x: number; y: number; z: number }; heading: number } {
  const p = c.place;
  const z = cutZ(progress);
  switch (role) {
    case 'top':
      return { at: onMap(sawAt(p), 0, LOG_TOP, z + 0.14), heading: p.at.yaw + Math.PI };
    case 'pit':
      return { at: onMap(sawAt(p), 0, 0.006, z - 0.14), heading: p.at.yaw };
    case 'pick': {
      const f = p.face ?? p.at;
      return { at: onMap(f, -0.12, 0, -0.06), heading: f.yaw };
    }
    case 'load':
      return { at: onMap(p.at, FACTORY_X + FACTORY_AT[1]![0], 0.025, FACTORY_AT[1]![2]), heading: p.at.yaw + Math.PI };
    case 'mould':
      return { at: onMap(p.at, FACTORY_X + FACTORY_AT[0]![0], 0.025, FACTORY_AT[0]![2]), heading: p.at.yaw + Math.PI / 2 };
    case 'stoke':
      return { at: onMap(p.at, STOKE_AT[0], 0.025, STOKE_AT[2]), heading: p.at.yaw + Math.PI / 2 };
    case 'split':
      return { at: onMap(p.at, STACK.x + 0.02, 0, STACK.z + 0.25), heading: p.at.yaw + Math.PI };
  }
}

function crewOf(st: State, place: YardPlace, i: number): Crew {
  const roles: Role[] = place.kind === 'sawpit' ? ['top', 'pit'] : place.kind === 'quarry' ? ['pick', 'split'] : place.kind === 'factory' ? ['mould', 'load'] : ['stoke'];
  const hands = roles.map((role, k): Hand => ({ role, fig: new Figure(st.stage, st.seed + 104729 * (i + 1), k, role === 'pick' ? pickMesh() : role === 'split' ? toolMesh('hammer') : role === 'stoke' ? toolMesh('spade') : null) }));
  return { place, hands, on: false };
}

function release(c: Crew): void {
  for (const h of c.hands) h.fig.release();
}

/** Reads the rules' producers: which works are sound; new ones and gone ones. */
function read(st: State): void {
  const byKey = new Map(st.empire!.producers().map((p) => [p.key, p] as const));
  const keys = new Set(st.places.map((p) => p.key));
  st.stock.keep(keys);
  for (const k of st.works.keys()) if (!keys.has(k)) st.works.delete(k);
  for (const [k, c] of st.crews) {
    if (keys.has(k)) continue;
    release(c);
    st.crews.delete(k);
  }
  let crews = 0;
  const most = rough() ? 0 : capFor(6, 3, 0);
  st.places.forEach((place, i) => {
    st.stock.seen(place.key, st.clock);
    const p = byKey.get(place.key), on = !!p && p.staffed;
    const w = st.works.get(place.key), level = p?.work?.level ?? w?.level ?? 1;
    st.works.set(place.key, { level, blocks: p?.work?.blocks ?? 1, raised: w && level > w.level ? st.clock : (w?.raised ?? -99), on });
    let c = st.crews.get(place.key);
    if (!c) {
      if (crews >= most) return;
      st.crews.set(place.key, (c = crewOf(st, place, i)));
    }
    crews++;
    c.place = place;
    c.on = on;
  });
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

function drawCrew(st: State, c: Crew): void {
  const progress = st.stock.progress(c.place.key, st.clock, cutSeconds(st, c.place.key));
  const saw = strokeOf(st.clock + c.place.at.x * 0.37);
  for (const h of c.hands) {
    if (!c.on) {
      h.fig.hide();
      continue;
    }
    const spot = spotOf(c, h.role, progress);
    h.fig.draw(workPose(h, st.clock + h.fig.look.scale * 3, saw), spot.at.x, spot.at.y, spot.at.z, spot.heading);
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
      st.pool.draw(`sawn-planks:${n}`, () => sawnPlanksMesh(n), place3(onMap(f, ...SAW_PLANKS), f.yaw));
      if (c?.on) {
        const z = cutZ(st.stock.progress(place.key, st.clock, cutSeconds(st, place.key)));
        const s = onMap(g, 0, 0.2 + strokeOf(st.clock + f.x * 0.37), z);
        st.pool.draw('pit-saw', pitSawMesh, place3(s, f.yaw));
      } else {
        // Leant against the near trestle, out of the way.
        const s = onMap(g, 0.2, 0, -0.3);
        st.pool.draw('pit-saw', pitSawMesh, compose(translation(s.x, s.y, s.z), rotationY(f.yaw), rotationX(-0.22)));
      }
    } else if (place.kind === 'factory') {
      if (st.works.get(place.key)?.on) drawFactoryWork(st, place);
    } else if (place.kind === 'quarry') {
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
  if (!w || w.level < 2 || !w.on) return;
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
  } else if (place.kind === 'sawpit') {
    const { x, z, yaw } = SAW_ENGINE;
    put('sawpit-crane', sawpitCraneMesh, 0, 0, 0, 2);
    if (w.level < 3) return;
    put('sawpit-deck', sawpitDeckMesh, 0, 0, 0, 3);
    put('wind-engine', windEngineMesh, x, 0.18, z, 3, 0, null, yaw);
    put('wind-wheel', windWheelMesh, x - 0.19, ENGINE_TOP + 0.18, z, 3, t * 1.1, 'z', yaw);
  } else if (place.kind === 'brickworks') {
    put('brickworks-more', brickworksMoreMesh, 0, 0, 0, 2);
    if (w.level >= 3) put('brickworks-stack', brickworksStackMesh, 0, 0, 0, 3);
  } else if (place.kind === 'quarry') {
    put('gantry', gantryMesh, 0, 0, 0.42, 2);
    if (w.level < 3) return;
    put('great-crane', greatCraneMesh, 0, 0, 0, 3);
    put('tread-wheel', treadWheelMesh, 0, TREAD.y, TREAD.z, 3, t * 0.7, 'x');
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
    const w = st.works.get(y.key);
    if (!w?.on || rough()) continue;
    mouths(y, w.level).forEach(([m, most, size], j) => {
      const p = onMap(y.at, m[0], m[1], m[2]), n = capFor(most, Math.ceil(most / 2), 0);
      for (let k = 0; k < n; k++) puff(p.x, p.y, p.z, (t * 0.14 + k / n + j * 0.37 + y.at.x * 0.13) % 1, size, size);
    });
  }
  for (; i < st.smoke.length; i++) st.smoke[i]!.setVisible(false);
}

const place3 = (p: { x: number; y: number; z: number }, yaw: number) => place(p.x, p.y, p.z, yaw, 1, 1, 1, M);

function attach(st: State, e: TownEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  for (const c of st.crews.values()) release(c);
  st.crews.clear();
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
    }),
  );
}

export default defineSystem<State>({
  id: 'lights.pieces.yards',
  order: 45,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, seed: ctx.seed, empire: null, offs: [], places: [], crews: new Map(), stock: new Stock(), works: new Map(),
      blocks: null, clock: 0, again: 0, pool: new MeshPool(ctx.stage), smoke: [],
    };
    return st;
  },
  sync(st, next: { shape: ShapePlan }) {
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
    for (const c of st.crews.values()) drawCrew(st, c);
    draw(st);
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    for (const h of st.smoke) h.release();
    st.smoke = [];
  },
});

