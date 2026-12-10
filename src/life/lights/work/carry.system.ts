// Every working link carried, visibly; loads waiting where the chain jams (Stage 4, "Sacks at the door"), as
// it is seen. Owner: Work. The rules (`links()`, `Producer.waiting`) say how much; ./carry.ts says how it is
// shown:
//
//   carriers   one per working link, out of the source's door with the link's good (or pushing a handcart
//              of three loads on a paved link), to the next building's door, the load set down, and back;
//              off again when the next load is due. A handcart idle stands by the source's door. Paving the
//              lane turns the sack-carrier into a carter at her next trip.
//   stacks     the loads waiting at a source's door or a seller's counter, heaped against the wall (three,
//              two, one), one load more or less at a time, each with a little puff of dust
//
// Nothing is earned here (steady income is silent): what earns is read from who carries what where.
// Carriers come out of the source's door and go back in at it when their link stops; nothing appears in
// the open. Caps (./carry.ts): carriers 16 / 8 / 4 by device, awake within WAKE of the view's middle.

import { CELL_H, keyX, keyY, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { hash } from '@/core/rand';
import type { ChainLink, Producer } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { restingMesh } from '@/parts/people/loads';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { lifeFocus } from '../../focus';
import { fxOf } from '../../fx/fx';
import { place } from '../../motion/pose';
import type { Load } from '../../people/errand';
import { heapSpots, type Spot } from '../../town/board';
import { empireOf, type TownEmpire } from '../empire';
import type { Paths } from '../paths';
import { capFor, MeshPool } from '../view';
import { Walker } from '../walker';
import { awake, carriedLinks, departEvery, linkKey, loadBack, loadOut, SET_DOWN, stackOf, stackStep } from './carry';
import { pathsOf, syncPaths } from './paths';
import { reads } from './reads';
import { workSwitch } from './hooks';
import { anchorOf, outOf, placeCells } from './shut';

/** Seconds between two readings of the rules; seconds between two loads added to or taken from a stack. */
const READ_EVERY = 0.5, STACK_EVERY = 0.7;

interface Carrier {
  key: string;
  link: ChainLink;
  w: Walker;
  phase: 'wait' | 'go' | 'drop' | 'back' | 'home' | 'gone';
  /** Seconds in this phase; seconds of waiting left before the next load. */
  t: number;
  left: number;
  /** Seconds the last trip took (to wait only what is left of the interval). */
  trip: number;
}

interface Stack {
  at: CellKey;
  load: Load;
  spots: Spot[];
  shown: number;
  want: number;
  t: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  shape: ShapePlan | null;
  paths: Paths;
  carriers: Map<string, Carrier>;
  spare: Walker[];
  stacks: Map<string, Stack>;
  again: number;
  seq: number;
  pool: MeshPool;
  /** Trips made (tests). */
  trips: number;
}

const M = new Array<number>(16).fill(0);
const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

/** The way out of a producer's building to its door place, or a guess (the side facing the view). */
function dirOf(shape: ShapePlan, p: Producer): Dir4 {
  const { cells } = placeCells(shape, p);
  return outOf(cells, p.at) ?? (outOf([anchorOf(p.key)], p.at) ?? 2);
}

function walker(st: State): Walker {
  return st.spare.pop() ?? new Walker(st.stage, st.seed + 4241 * ++st.seq, 0);
}

function startCarrier(st: State, l: ChainLink): void {
  const key = linkKey(l);
  const w = walker(st);
  w.at(centre(l.fromAt), 0);
  w.load = null;
  w.still = 'stand';
  // Not all off at once: a seeded part of the first interval.
  const every = departEvery(l);
  const first = Math.min(8, Number.isFinite(every) ? every : 8) * ((hash(st.seed, key, 'first') % 1000) / 1000);
  st.carriers.set(key, { key, link: l, w, phase: 'wait', t: 0, left: first, trip: 0 });
}

function read(st: State): void {
  const e = reads(st.empire!);
  const links = e.links?.() ?? [];
  const chosen = carriedLinks(links, lifeFocus(), capFor(16, 8, 4));
  const want = new Map(chosen.map((l) => [linkKey(l), l] as const));
  for (const [k, c] of st.carriers) {
    const l = want.get(k);
    if (l) c.link = l;
    else if (c.phase !== 'home' && c.phase !== 'gone') {
      // Her link has stopped (or sleeps): home in at the source's door, whatever she holds.
      c.phase = 'home';
      c.t = 0;
      c.w.walk(st.paths.way({ x: c.w.x, z: c.w.z }, centre(c.link.fromAt)));
    }
  }
  for (const [k, l] of want) if (!st.carriers.has(k)) startCarrier(st, l);
  // Stacks.
  const shape = st.shape;
  if (!shape) return;
  const focus = lifeFocus();
  const seen = new Set<string>();
  for (const p of e.producers()) {
    if (!awake(p.at, focus)) continue;
    const s = stackOf(p, links);
    const had = st.stacks.get(p.key);
    if (!s) {
      if (had) had.want = 0;
      continue;
    }
    seen.add(p.key);
    if (had && had.load === s.load && had.at === p.at) {
      had.want = s.n;
      continue;
    }
    const d = dirOf(shape, p);
    // Against the wall beside the door (a counter: before it), on the side away from the doorway.
    const spots = heapSpots(p.at, d, keyY(p.at) * CELL_H, hash(p.at, 'side') % 2 ? 1 : -1, 0.2);
    st.stacks.set(p.key, { at: p.at, load: s.load, spots, shown: had?.shown ?? 0, want: s.n, t: 0 });
  }
  for (const [k, s] of st.stacks) if (!seen.has(k)) s.want = 0;
}

function stepCarrier(st: State, c: Carrier, dt: number): void {
  c.t += dt;
  const l = c.link;
  switch (c.phase) {
    case 'wait':
      c.left -= dt;
      if (c.left > 0) break;
      c.phase = 'go';
      c.t = 0;
      c.w.load = loadOut(l);
      c.w.still = 'stand';
      c.w.walk(st.paths.way({ x: c.w.x, z: c.w.z }, centre(l.toAt)));
      break;
    case 'go':
      c.trip += dt;
      if (!c.w.arrived) break;
      c.phase = 'drop';
      c.t = 0;
      c.w.still = 'tend';
      break;
    case 'drop':
      c.trip += dt;
      if (c.t < SET_DOWN) break;
      st.trips++;
      c.w.load = loadBack(l);
      c.w.still = 'stand';
      c.phase = 'back';
      c.t = 0;
      c.w.walk(st.paths.way({ x: c.w.x, z: c.w.z }, centre(l.fromAt)));
      break;
    case 'back':
      c.trip += dt;
      if (!c.w.arrived) break;
      c.phase = 'wait';
      c.t = 0;
      c.w.load = null;
      c.left = Math.max(0.5, departEvery(l) - c.trip);
      c.trip = 0;
      break;
    case 'home':
      if (!c.w.arrived) break;
      c.phase = 'gone';
      break;
    default:
      break;
  }
}

function puffAt(st: State, sp: Spot): void {
  fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.45, (t, m) => place(sp.x, sp.y + 0.04 + t * 0.12, sp.z, 0, 0.35 + t * 0.5, 0.35 + t * 0.5, 0.35 + t * 0.5, m));
}

function draw(st: State, dt: number): void {
  st.pool.begin();
  // The carriers, and a handcart parked by the source's door while its carter waits.
  for (const [k, c] of st.carriers) {
    stepCarrier(st, c, dt);
    if (c.phase === 'gone') {
      c.w.hide();
      st.spare.push(c.w);
      st.carriers.delete(k);
      continue;
    }
    c.w.update(dt);
    if (c.phase === 'wait' && c.link.cart) {
      const s = centre(c.link.fromAt);
      st.pool.draw('rest:cart', () => restingMesh('cart'), place(s.x + 0.32, s.y, s.z + 0.18, 0.6, 1, 1, 1, M));
    }
  }
  // The stacks, a load at a time.
  for (const [k, s] of st.stacks) {
    s.t += dt;
    if (s.shown !== s.want && s.t >= STACK_EVERY) {
      s.t = 0;
      const was = s.shown;
      s.shown = stackStep(s.shown, s.want);
      const sp = s.spots[Math.max(was, s.shown) - 1];
      if (sp) puffAt(st, sp);
    }
    if (s.shown === 0 && s.want === 0) {
      st.stacks.delete(k);
      continue;
    }
    for (let i = 0; i < s.shown && i < s.spots.length; i++) {
      const sp = s.spots[i]!;
      st.pool.draw(`rest:${s.load}`, () => restingMesh(s.load), place(sp.x, sp.y, sp.z, sp.yaw, 1, 1, 1, M));
    }
  }
  st.pool.end();
}

function detach(st: State): void {
  for (const c of st.carriers.values()) c.w.release();
  for (const w of st.spare) w.release();
  st.carriers.clear();
  st.spare = [];
  st.stacks.clear();
  st.pool.begin();
  st.pool.end();
}

const states = new WeakMap<LifeStage, State>();

/** The carriers and stacks as the town draws them (tests, the pictures). */
export function carryOn(stage: LifeStage): { carriers: readonly { link: string; phase: string; load: Load | null; cart: boolean; x: number; z: number }[]; stacks: Readonly<Record<string, number>>; trips: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    carriers: [...st.carriers.values()].map((c) => ({ link: c.key, phase: c.phase, load: c.w.load, cart: !!c.link.cart, x: c.w.x, z: c.w.z })),
    stacks: Object.fromEntries([...st.stacks].map(([k, s]) => [k, s.shown])),
    trips: st.trips,
  };
}

export default defineSystem<State>({
  id: 'lights.work.carry',
  order: 46,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, empire: null, shape: null, paths: pathsOf(ctx.stage), carriers: new Map(), spare: [], stacks: new Map(), again: 0, seq: 0, pool: new MeshPool(ctx.stage), trips: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    syncPaths(st.stage, next.shape, next.dressing);
    st.again = 0;
  },
  update(st, dt, _signals, ctx) {
    if (workSwitch.off) return;
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      detach(st);
      st.empire = empire;
    }
    if (!empire) return;
    st.again -= dt;
    if (st.again <= 0) {
      st.again = READ_EVERY;
      read(st);
    }
    draw(st, dt);
  },
  dispose(st) {
    detach(st);
    st.pool.release();
    states.delete(st.stage);
  },
});

