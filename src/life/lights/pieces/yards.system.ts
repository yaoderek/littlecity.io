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
// Caps: crews drawn 6 (3 on a phone, none at the rough levels, where only the stock and the saw show).

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationX, rotationY, translation } from '@/core/mat4';
import { defineSystem, type LifeStage } from '@/life/api';
import { toolMesh } from '@/parts/people/extras';
import { poseOf, type Pose } from '@/parts/people/pose';
import { LOG, LOGS, logsMesh, pickMesh, pitSawMesh, planksMesh, RACK, SAW, STACK, stonesMesh } from '@/parts/lights/work-yard';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { place } from '../../motion/pose';
import { empireOf, type TownEmpire } from '../empire';
import { Paths } from '../paths';
import { capFor, MeshPool, rough } from '../view';
import { Walker } from '../walker';
import { Figure, restPose } from './figure';
import { onMap, Stock, yardsOf, type YardPlace } from './yards';

/** Seconds of play between two readings of the rules' producers. */
const READ_EVERY = 0.5;
/** The log's top: where the top-sawyer's feet are. */
const LOG_TOP = SAW.logY + SAW.logR;
/** Seconds the step up onto the log (or down off it) takes. */
const STEP = 0.5;

type Role = 'top' | 'pit' | 'pick' | 'split';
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
  blocks: number | null;
  clock: number;
  again: number;
  seen: boolean;
  pool: MeshPool;
}

const M = new Array<number>(16).fill(0);
const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

/** Where the cut is along the log now (z in the shed's frame). */
const cutZ = (progress: number): number => LOG.cut0 + (LOG.cut1 - LOG.cut0) * progress;

/** Each hand's place in the yard: where he stands, facing which way, and where he walks to before stepping up. */
function spotOf(c: Crew, role: Role, progress: number): { at: { x: number; y: number; z: number }; heading: number; foot?: { x: number; y: number; z: number } } {
  const p = c.place;
  const z = cutZ(progress);
  switch (role) {
    case 'top':
      return { at: onMap(p.at, 0, LOG_TOP, z + 0.14), heading: p.at.yaw + Math.PI, foot: onMap(p.at, 0.26, 0, z + 0.14) };
    case 'pit':
      return { at: onMap(p.at, 0, 0.006, z - 0.14), heading: p.at.yaw };
    case 'pick': {
      const f = p.face ?? p.at;
      return { at: onMap(f, -0.12, 0, -0.06), heading: f.yaw };
    }
    case 'split':
      return { at: onMap(p.at, STACK.x + 0.02, 0, STACK.z + 0.25), heading: p.at.yaw + Math.PI };
  }
}

function crewOf(st: State, place: YardPlace, i: number): Crew {
  const roles: Role[] = place.kind === 'sawpit' ? ['top', 'pit'] : ['pick', 'split'];
  const hands = roles.map((role, k): Hand => {
    const seed = st.seed + 104729 * (i + 1);
    const tool = role === 'pick' ? pickMesh() : role === 'split' ? toolMesh('hammer') : null;
    return { role, fig: new Figure(st.stage, seed, k, tool), walker: new Walker(st.stage, seed, k), phase: 'in', t: 0 };
  });
  const carrier = place.kind === 'sawpit' ? { walker: new Walker(st.stage, st.seed + 104729 * (i + 1), 2), phase: 'in' as const, t: 20, trips: 0 } : null;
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
    const staffed = !!p && (p.worker !== undefined ? p.worker !== null : p.staffed);
    let c = st.crews.get(place.key);
    if (!c) {
      if (crews >= most) return;
      st.crews.set(place.key, (c = crewOf(st, place, i)));
      // Seen staffed as the town opens: already at work.
      if (staffed && (first || !p)) for (const h of c.hands) h.phase = 'work';
    }
    crews++;
    c.place = place;
    c.door = p ? centre(p.at) : null;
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
  const spot = spotOf(c, h.role, st.stock.progress(c.place.key, st.clock));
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
  const spot = spotOf(c, h.role, st.stock.progress(c.place.key, st.clock));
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
  const progress = st.stock.progress(c.place.key, st.clock);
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
      const rack = onMap(f, RACK.x, 0, 0);
      st.pool.draw(`planks:${n}`, () => planksMesh(n), place3(rack, f.yaw));
      const logs = c?.logs ?? 1;
      if (logs > 0) st.pool.draw(`logs:${logs}`, () => logsMesh(logs), place3(onMap(f, LOGS.x, 0, 0), f.yaw));
      const sawing = !!c && c.hands.some((h) => h.phase === 'work' && h.role === 'top') && c.hands.some((h) => h.phase === 'work' && h.role === 'pit');
      if (sawing) {
        const z = cutZ(st.stock.progress(place.key, st.clock));
        const s = onMap(f, 0, 0.2 + strokeOf(st.clock + f.x * 0.37), z);
        st.pool.draw('pit-saw', pitSawMesh, place3(s, f.yaw));
      } else {
        // Leant against the near trestle, out of the way.
        const s = onMap(f, 0.2, 0, -0.3);
        st.pool.draw('pit-saw', pitSawMesh, compose(translation(s.x, s.y, s.z), rotationY(f.yaw), rotationX(-0.22)));
      }
    } else {
      const s = onMap(f, STACK.x, 0, STACK.z);
      st.pool.draw(`stones:${n}`, () => stonesMesh(n), place3(s, f.yaw));
    }
  }
  st.pool.end();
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
      if (b.why !== 'sawpit' && b.why !== 'quarry') return;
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
      stage: ctx.stage, seed: ctx.seed, empire: null, offs: [], shape: null, paths: new Paths(), places: [], crews: new Map(), stock: new Stock(),
      blocks: null, clock: 0, again: 0, seen: false, pool: new MeshPool(ctx.stage),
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
    states.delete(st.stage);
  },
});

