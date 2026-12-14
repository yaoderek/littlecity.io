// Shut means shut (discovery round A, proposal 3: Hands wanted), as it is seen. Owner: Work.
//
// (Home 12) The rules leave no place without a worker now, so in the game this draws nothing shut and puts up
// no board; it still offers the carried legs' veto (./shut.ts CARRIED_LEGS) to the crowd and the board, and
// src/ui/lights/wanted.ts still reads `wantedOn` (always empty). What it would draw:
//
// Every producer the rules leave without a worker (`Producer.worker` null, ./shut.ts) is shut:
//
//   shutters      the building's windows are shuttered (the mood's shutters, mood.system.ts, on its own
//                 windows)
//   a stall       a canvas sheet is tied down over its counter and goods
//   a mill        its sails run down and stand still (the sails' seam, ./hooks.ts)
//   nobody works  the crowd sends nobody to work there and the town's work chains offer no plan at or
//                 beside it (the crowd's and the board's seams, ./hooks.ts): no farmhand mows a field the
//                 rules count as idle, no fisher stands on a shut pier
//   the board     a small "Hands wanted" board stands by the door (a field's or an orchard's at its corner)
//
// A place that loses its worker while watched swings its shutters to and has its board put up (popped,
// with a puff). When a worker is given (`worker` becomes a door), she comes out of that door and walks to
// the building; as she arrives she takes the board up, the shutters swing open (the sheet rolls back,
// the sails start) and she goes in at its door (a place without one: she carries the board home).
// The interface writes "Hands wanted" over each board (`wantedOn`, through t()).
//
// Caps: arrivals walking at once 3 (2 on a phone, 1 at the rough levels; any more open at once, unseen);
// shuttered windows 80 (40 on a phone, none at the rough levels, where the board and the sheet show it).

import { CELL_H, DIR4, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationY, translation, type Mat4Like } from '@/core/mat4';
import { phrase } from '@/core/phrase';
import { defineSystem, type LifeStage } from '@/life/api';
import { shutterMesh } from '@/parts/lights/art';
import { stallCoverMesh, WANTED, wantedBoardMesh } from '@/parts/lights/work';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import { STALL } from '@/style/props';
import { crowdOf } from '../../doors/table';
import { carryOf } from '../../feedback/carry';
import { fxOf } from '../../fx/fx';
import { easeInOut, pop } from '../../motion/ease';
import { place } from '../../motion/pose';
import { empireOf, type Producer, type TownEmpire } from '../empire';
import type { Paths } from '../paths';
import { pathsOf, syncPaths } from './paths';
import { capFor, MeshPool, rough, zoomScale } from '../view';
import { Walker } from '../walker';
import { setMillsStill, setShutHooks, workSwitch, type ShutHooks } from './hooks';
import { jobShut, planShut, shutPlaces, vetoesOf, type ShutPlace, type Vetoes } from './shut';

/** What the interface writes over a board (through t(): the line is found here by tools/translate). */
export const HANDS_WANTED = phrase('Hands wanted');

/** Seconds the shutters take to swing; the board's pop. */
const SWING = 0.7, BOARD_POP = 0.4;
/** Seconds between two readings of the rules' producers. */
const READ_EVERY = 0.5;

interface Look {
  place: ShutPlace;
  /** 1 shut, 0 open: as drawn now, and where it is going. */
  shut: number;
  to: 0 | 1;
  /** The board: 0 down, 1 up; and whether a worker has it in her hands. */
  board: number;
  boardTo: 0 | 1;
  taken: boolean;
}

interface Arrival {
  key: string;
  w: Walker;
  door: CellKey;
  phase: 'out' | 'take' | 'in' | 'done';
  t: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  shape: ShapePlan | null;
  paths: Paths;
  looks: Map<string, Look>;
  /** The worker each producer had at the last reading (undefined: not seen yet). */
  workers: Map<string, CellKey | null>;
  arrivals: Arrival[];
  windows: Map<StructureId, string[]>;
  vetoes: Vetoes;
  hooks: ShutHooks;
  crowd: object | null;
  again: number;
  seen: boolean;
  seq: number;
  pool: MeshPool;
  /** Arrivals walked so far (tests). */
  walked: number;
}

const M = new Array<number>(16).fill(0);
const IDENT: Mat4Like = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

/** The windows of every building, by building (their sockets), a few each. */
function windowsOf(shape: ShapePlan): Map<StructureId, string[]> {
  const out = new Map<StructureId, string[]>();
  for (const s of shape.sockets) {
    if (s.type !== 'window' || s.structure === undefined) continue;
    const list = out.get(s.structure);
    if (!list) out.set(s.structure, [s.id]);
    else if (list.length < 6) list.push(s.id);
  }
  return out;
}

/** The vetoes now: the places drawn shut or shutting (one being opened by its new worker stays shut until she is there). */
function refreshVetoes(st: State): void {
  st.vetoes = vetoesOf([...st.looks.values()].filter((l) => l.to === 1).map((l) => l.place));
}

/** A worker has been given to a shut place: she sets off from her door (or, past the cap, it simply opens). */
function arrive(st: State, look: Look, door: CellKey): void {
  if (st.arrivals.length >= capFor(3, 2, 1) || !st.shape) {
    look.to = 0;
    look.boardTo = 0;
    return;
  }
  const w = new Walker(st.stage, st.seed + 7907 * ++st.seq, 0);
  const from = centre(door);
  w.at(from, 0);
  const b = look.place.board;
  w.walk(st.paths.way(from, { x: b.x + Math.sin(b.yaw) * 0.3, z: b.z + Math.cos(b.yaw) * 0.3 }));
  st.arrivals.push({ key: look.place.key, w, door, phase: 'out', t: 0 });
  st.walked++;
}

function read(st: State): void {
  const e = st.empire!, shape = st.shape;
  if (!shape) return;
  const list: readonly Producer[] = e.producers();
  const places = new Map(shutPlaces(shape, list).map((p) => [p.key, p] as const));
  const first = !st.seen;
  st.seen = true;
  for (const p of list) {
    const was = st.workers.get(p.key);
    const now = p.worker !== undefined ? p.worker : p.staffed ? -1 : null;
    st.workers.set(p.key, now);
    const look = st.looks.get(p.key);
    const shutNow = places.get(p.key);
    if (shutNow) {
      if (look) {
        look.place = shutNow;
        if (look.to === 0 && !st.arrivals.some((a) => a.key === p.key)) {
          // Lost its worker again: shut once more.
          look.to = 1;
          look.boardTo = 1;
          look.taken = false;
        }
      } else {
        const known = first || was === undefined;
        st.looks.set(p.key, { place: shutNow, shut: known ? 1 : 0, to: 1, board: known ? 1 : 0, boardTo: 1, taken: false });
        if (!known) boardPuff(st, shutNow);
      }
    } else if (look && look.to === 1 && !st.arrivals.some((a) => a.key === p.key)) {
      // A worker now: she walks over from her door (a door given; otherwise it simply opens).
      if (typeof now === 'number' && now >= 0 && was === null) arrive(st, look, now);
      else {
        look.to = 0;
        look.boardTo = 0;
      }
    }
  }
  // Gone from the rules' list (built over, under mist, burnt): no longer shown.
  const keys = new Set(list.map((p) => p.key));
  for (const k of [...st.looks.keys()]) if (!keys.has(k)) st.looks.delete(k);
  for (const k of [...st.workers.keys()]) if (!keys.has(k)) st.workers.delete(k);
  refreshVetoes(st);
}

function boardPuff(st: State, p: ShutPlace): void {
  const b = p.board;
  fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.45, (t, m) => place(b.x, b.y + 0.05 + t * 0.12, b.z, 0, 0.35 + t * 0.5, 0.35 + t * 0.5, 0.35 + t * 0.5, m));
}

function stepArrivals(st: State, dt: number): void {
  let kept = 0;
  for (const a of st.arrivals) {
    a.t += dt;
    a.w.update(dt);
    const look = st.looks.get(a.key);
    if (!look) a.phase = a.phase === 'done' ? 'done' : 'in';
    if (a.phase === 'out' && a.w.arrived) {
      a.phase = 'take';
      a.t = 0;
      a.w.still = 'tend';
      if (look) a.w.face(look.place.board.x, look.place.board.z);
    } else if (a.phase === 'take' && a.t > 0.8) {
      // She takes the board up; the shutters swing open; in at the door (or home with the board).
      a.phase = 'in';
      a.w.still = 'stand';
      if (look) {
        look.taken = true;
        look.to = 0;
        look.boardTo = 0;
        a.w.load = 'plank';
        refreshVetoes(st);
        const to = look.place.out !== null ? centre(look.place.at) : centre(a.door);
        const p = look.place.out !== null ? { x: to.x - DIR4[look.place.out]![0] * 0.45, z: to.z - DIR4[look.place.out]![1] * 0.45 } : to;
        a.w.walk(st.paths.way({ x: a.w.x, z: a.w.z }, p));
      }
    } else if (a.phase === 'in' && a.w.arrived) {
      a.phase = 'done';
    }
    if (a.phase === 'done') {
      a.w.hide();
      a.w.release();
      continue;
    }
    st.arrivals[kept++] = a;
  }
  st.arrivals.length = kept;
}

function draw(st: State, dt: number): void {
  st.pool.begin();
  const big = zoomScale(1, 1.8);
  const windowsLeft = { n: capFor(80, 40, 0) };
  for (const [key, l] of st.looks) {
    if (l.shut !== l.to) l.shut = l.to > l.shut ? Math.min(1, l.shut + dt / SWING) : Math.max(0, l.shut - dt / SWING);
    if (l.board !== l.boardTo) l.board = l.boardTo > l.board ? Math.min(1, l.board + dt / BOARD_POP) : Math.max(0, l.board - dt / BOARD_POP);
    if (l.to === 0 && l.shut === 0 && l.board === 0) {
      st.looks.delete(key);
      continue;
    }
    const p = l.place;
    // The board, unless she has it in her hands (or it was never up).
    if (!l.taken && l.board > 0) {
      const k = (l.boardTo === 1 ? pop(l.board) : l.board) * big;
      const b = p.board;
      st.pool.draw('wanted', wantedBoardMesh, place(b.x, b.y, b.z, b.yaw, k, k, k, M));
    }
    if (l.shut <= 0) continue;
    const u = easeInOut(l.shut);
    if (p.kind === 'stall' && p.structure !== null && p.out !== null) {
      // The sheet over the counter, rolled back toward the back as it opens.
      const c = centre(p.cells[0]!);
      const yaw = Math.atan2(DIR4[p.out]![0], DIR4[p.out]![1]);
      const m = compose(translation(c.x, c.y, c.z), rotationY(yaw), translation(0, 0, -0.12), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, Math.max(0.02, u), 0, 0, 0, 0, 1], translation(0, 0, 0.12));
      st.pool.draw('stall-cover', () => stallCoverMesh(STALL.halfWidth, STALL.counter), m);
    }
    if (p.structure === null || rough()) continue;
    const a = (1 - u) * Math.PI * 0.95;
    const carry = carryOf(st.stage, p.structure);
    for (const sock of st.windows.get(p.structure) ?? []) {
      if (windowsLeft.n-- <= 0) break;
      const frame = st.stage.socket(sock);
      if (!frame) continue;
      const base: Mat4Like = carry ? compose(carry, frame) : frame;
      for (const side of [1, -1]) st.pool.draw('shutter', shutterMesh, compose(base, translation(side * -0.155, 0.0, -0.036), rotationY(-side * a), side < 0 ? rotationY(Math.PI) : IDENT));
    }
  }
  st.pool.end();
}

function detach(st: State): void {
  if (st.crowd) setShutHooks(st.crowd, null);
  st.crowd = null;
  setMillsStill(st.stage, null);
  for (const a of st.arrivals) a.w.release();
  st.arrivals = [];
  st.looks.clear();
  st.workers.clear();
  st.seen = false;
  st.vetoes = { structures: new Set(), cells: new Set() };
  st.pool.begin();
  st.pool.end();
}

const states = new WeakMap<LifeStage, State>();

/** The structures drawn shut now (mood.system.ts leaves their windows to this one). */
export function shutNow(stage: LifeStage): ReadonlySet<StructureId> {
  return states.get(stage)?.vetoes.structures ?? EMPTY;
}
const EMPTY: ReadonlySet<StructureId> = new Set();

/** The Hands wanted boards up now, for the interface to write the words over (HANDS_WANTED, through t()). */
export function wantedOn(stage: LifeStage): readonly { key: string; x: number; y: number; z: number }[] {
  const st = states.get(stage);
  if (!st) return [];
  const out: { key: string; x: number; y: number; z: number }[] = [];
  for (const [key, l] of st.looks) if (!l.taken && l.boardTo === 1) out.push({ key, x: l.place.board.x, y: l.place.board.y + WANTED.cy + WANTED.hh + 0.08, z: l.place.board.z });
  return out;
}

/** What is drawn shut (tests, the pictures). */
export function shutOn(stage: LifeStage): { shut: readonly string[]; opening: readonly string[]; walking: number; walked: number; vetoes: Vetoes } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    shut: [...st.looks.entries()].filter(([, l]) => l.to === 1).map(([k]) => k),
    opening: [...st.looks.entries()].filter(([, l]) => l.to === 0).map(([k]) => k),
    walking: st.arrivals.length,
    walked: st.walked,
    vetoes: st.vetoes,
  };
}

export default defineSystem<State>({
  id: 'lights.work.shut',
  order: 43,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, seed: ctx.seed, empire: null, shape: null, paths: pathsOf(ctx.stage), looks: new Map(), workers: new Map(), arrivals: [], windows: new Map(),
      vetoes: { structures: new Set(), cells: new Set() }, hooks: null!, crowd: null, again: 0, seen: false, seq: 0, pool: new MeshPool(ctx.stage), walked: 0,
    };
    st.hooks = { job: (s, cell) => jobShut(st.vetoes, s, cell), plan: (chain, steps) => planShut(st.vetoes, chain, steps) };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    syncPaths(st.stage, next.shape, next.dressing);
    st.windows = windowsOf(next.shape);
    st.again = 0;
  },
  update(st, dt, _signals, ctx) {
    if (workSwitch.off) return;
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      detach(st);
      st.empire = empire;
      if (empire) setMillsStill(st.stage, (id) => st.vetoes.structures.has(id));
    }
    if (!empire) return;
    const crowd = crowdOf(ctx.stage);
    if (crowd !== st.crowd) {
      if (st.crowd) setShutHooks(st.crowd, null);
      st.crowd = crowd;
      if (crowd) setShutHooks(crowd, st.hooks);
    }
    st.again -= dt;
    if (st.again <= 0) {
      st.again = READ_EVERY;
      read(st);
    }
    stepArrivals(st, dt);
    draw(st, dt);
  },
  dispose(st) {
    detach(st);
    st.pool.release();
    states.delete(st.stage);
  },
});
