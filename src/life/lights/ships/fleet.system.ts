// The player's ships afloat (design 12; CONTRACTS Stage 4). Owner: Ships. The base game's yard builds and
// launches them (./hooks.ts); from the moment one comes to rest off the end of the slip she is drawn here.
//
//   launched  handed over with her drawing where she came to rest: her sail is set and she makes her way, slowly,
//             to lie off the yard beside the launching lane (never in it), bow to the sea; her sail is furled
//   idle      lying off her yard (or at the quay, once called home), riding the swell
//   on route  the cog plies her friendly town's route over open water (./ply.ts): from where she lay to the quay,
//             out to their pier, loads, home laden; at the quay her gangplank slides out and two of her crew carry
//             the crates down it to a stack at the pier's land end, one each a trip; then out again. No coins:
//             her steady income is the rules' and shows nowhere
//   a skiff   a small cog; while the player has her helm (or where the helm left her) she is where her voyage is
//
// Caps: the player's ships (a handful); two crew each, only at the quay; six crates in the stack. Out of view
// costs little: a ship lying far from the view is not posed.

import { key, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { ShipKind } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { swellAt, wakeRing, type Swell } from '@/life/boats/afloat';
import { lifeFocus } from '@/life/focus';
import { easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
/** A frame for where a vessel stands without her bob, heel or sway (bubbles and cards over her stand still: Derek, 2026-12-09). */
const STEADY: number[] = new Array<number>(16).fill(0);

import { raidsOf } from '@/life/raid/raids';
import { battlePose } from '../battle/afloat';
import { ShipBody } from '@/life/ships/body';
import { anchorOf, onSlip, type ShipyardChain, type YardGeo } from '@/life/town/chains/shipyard';
import { Keeper, laneOf, type Lane } from '@/empire/voyage/keepoff';
import { hullOf, type Afloat, type Solid } from '@/empire/voyage/sailing';
import { nearestClear } from '@/empire/voyage/solid';
import { crateMesh, plankMesh } from '@/parts/lights/towns';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { SHIPS } from '@/style/ships';
import { groundY, isLand, Paths } from '../paths';
import type { Landing } from '../towns/landing';
import { seaOf } from '../sea/show';
import { SeaRoute } from '../towns/trader';
import { capFor, rough } from '../view';
import { Walker, type Pt } from '../walker';
import { drawingOf, lookOf } from './director';
import { Ply } from './ply';
import { shipsOf, type ShipsShow } from './show';
import { heavingTo } from '../finds/rowing';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Her bow lies this far short of the quay's column, and of their pier (columns). */
const OFF = 1.6;
/** Seconds to make her way from where she came off the ways to where she lies off the yard. */
const GLIDE = 9;
/** Beyond this from the view's middle, lying still, she is not posed. */
const FAR = 70;
/** Crates in the stack at the quay, at most. */
const STACK = 6;
/** Seconds her gangplank takes to slide out (or in). */
const PLANK_TIME = 0.8;

export interface Pose {
  x: number;
  z: number;
  yaw: number;
}

interface Crew {
  w: Walker;
  task: 'aboard' | 'out' | 'back';
}

interface Drawn {
  id: number;
  kind: ShipKind;
  scale: number;
  /** Battle (Stage 5a, marked): at sea with the fleet (the battle says where she is), and how far she has settled. */
  battled?: boolean;
  sink?: number;
  body: ShipBody;
  /** Drawn now. */
  x: number;
  z: number;
  yaw: number;
  lastX: number;
  lastZ: number;
  wake: number;
  speed: number;
  swell: Swell;
  /** Where she lies idle, and where (`yard`'s slot, or the quay's). */
  moor: Pose | null;
  at: 'yard' | 'quay';
  slot: number;
  /** Making her way to her mooring: from where, seconds in. */
  glide: { from: Pose; t: number } | null;
  ply: Ply | null;
  route: SeaRoute | null;
  join: SeaRoute | null;
  town: string | null;
  quay: Landing | null;
  /** No route found for her: seconds to the next try. */
  retry: number;
  deck: InstanceHandle[];
  crew: Crew[];
  plank: number;
  plankH: InstanceHandle | null;
  /** Her masthead, where she is drawn (taps, the card). */
  top: { x: number; y: number; z: number };
  m: Mat4;
  /** (Sea 18) Keeping her off every other hull while she sails by herself, and the leg it keeps her on. */
  keep: Keeper | null;
  /** (Sea 19c) The voyage's solid her mooring was last moved clear of (anything built: laid again, looked at again). */
  clearOf?: Solid;
  leg: unknown;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  paths: Paths;
  /** The town's dressing last synced, and the one the paths were made for. */
  dressing: DressingPlan | null;
  pathsFor: DressingPlan | null;
  show: ShipsShow | null;
  ships: Map<number, Drawn>;
  /** The crates at the quay: where, and the instances. */
  stack: { x: number; y: number; z: number; key: string; h: InstanceHandle[] } | null;
  m2: Mat4;
  m3: Mat4;
}

const states = new WeakMap<LifeStage, State>();

/** Battle (Stage 5a, marked): a ship's frame as drawn now (bow +Z, the waterline y = 0, her scale in it) and her rig. */
export function drawnHull(stage: LifeStage, id: number): { m: Mat4; rig: ShipBody['rig'] } | null {
  const d = states.get(stage)?.ships.get(id);
  return d && d.m[15] === 1 ? { m: d.m, rig: d.body.rig } : null;
}

/** A ship as drawn now (taps, the map, her card): where, her masthead, what she is doing. */
export interface FleetShip {
  id: number;
  kind: ShipKind;
  x: number;
  z: number;
  yaw: number;
  top: { x: number; y: number; z: number };
  /** Lying (idle, or at either end of her route), sailing her route, or making her way to her mooring. */
  doing: 'lying' | 'plying' | 'mooring';
  town: string | null;
  /** Her route's line over the water (columns), or null. */
  line: readonly { x: number; z: number }[] | null;
  /** (Sea 19c) Her route is built across from shore to shore: she lies at the quay (her card says so). */
  walled: boolean;
}

/** The player's ships as drawn on this stage (empty outside Empire). */
export function fleetOf(stage: LifeStage): FleetShip[] {
  const st = states.get(stage);
  if (!st) return [];
  const out: FleetShip[] = [];
  for (const d of st.ships.values()) {
    out.push({
      id: d.id,
      kind: d.kind,
      x: d.x,
      z: d.z,
      yaw: d.yaw,
      top: d.top,
      // (Battle, Stage 5a, marked: at sea with the fleet she is under way: she parts the cloud as a plying ship does.)
      doing: d.battled ? 'plying' : d.glide ? 'mooring' : d.ply && !d.ply.lying ? 'plying' : 'lying',
      town: d.town,
      line: d.route?.points ?? null,
      walled: !!d.route?.walled,
    });
  }
  return out;
}

/** The crates in the stack at the quay (tests). */
export function stackOf(stage: LifeStage): number {
  return states.get(stage)?.stack?.h.length ?? 0;
}

// ───────────────────────────────────────────────────────────── where she lies ──

/** Half her length and half her beam, from her hull as the rules say it (`hullOf`). */
const lengthOf = (kind: ShipKind): { half: number; beam: number } => {
  const [long, beam] = hullOf(kind);
  return { half: long / 2, beam: beam / 2 };
};

/** Open water under a hull lying at a pose (her bow, stern and both sides): no land, no dock. */
function clearAt(shape: ShapePlan, p: Pose, kind: ShipKind): boolean {
  const { half, beam } = lengthOf(kind);
  const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw);
  for (const [a, b] of [[half + 0.4, 0], [-half - 0.4, 0], [0, beam + 0.4], [0, -beam - 0.4], [half * 0.6, beam], [-half * 0.6, -beam]] as const) {
    const x = p.x + sx * a + sz * b, z = p.z + sz * a - sx * b;
    if (isLand(shape, x, z) || shape.kinds.has(key(Math.floor(x), 0, Math.floor(z)))) return false;
  }
  return true;
}

/** The yard a ship was built at, as the base game's chain has it (its slip's geometry), or null. */
function yardGeo(st: State, yardKey: string): YardGeo | null {
  const anchor = Number(yardKey.slice(yardKey.indexOf('@') + 1));
  const chain = raidsOf(st.stage).board?.chains.find((c) => c.id === 'shipyard') as ShipyardChain | undefined;
  const y = chain?.yards.find((o) => !o.dead && anchorOf(o.geo) === anchor);
  return y?.geo ?? st.show?.pieceYards().find((p) => p.key === yardKey)?.geo ?? null;
}

/**
 * Where a ship lies off her yard: alongside its side decks (never in the launching lane past the slip's end), bow
 * to the shore, in the light (never out in the mist); further out, a second beside the first. Else beyond the end,
 * to one side of the lane.
 */
export function yardMooring(shape: ShapePlan, g: YardGeo, kind: ShipKind, taken: readonly number[], lit: (x: number, z: number) => boolean = () => true): { pose: Pose; slot: number } | null {
  const { half, beam } = lengthOf(kind);
  const along = Math.max(half + 0.2, Math.min(g.n - 0.3, g.n * 0.55 + half * 0.4));
  const tries: [number, number, number][] = [];
  for (const k of [1, 2, 3]) for (const side of [1, -1]) tries.push([side * k, side * (1.5 + 0.35 + beam + (k - 1) * (2 * beam + 0.7)), along]);
  for (const k of [1, 2]) for (const side of [1, -1]) tries.push([side * (k + 3), side * k * (2 * beam + 2.4), g.n + 1.4 + half]);
  for (const [slot, across, u] of tries) {
    if (taken.includes(slot)) continue;
    const p = onSlip(g, across, u);
    // Alongside: bow to the shore, as she came in off the ways; past the end: bow to the sea.
    const pose = { x: p.x, z: p.z, yaw: Math.abs(slot) <= 3 ? g.yaw + Math.PI : g.yaw };
    if (clearAt(shape, pose, kind) && lit(p.x, p.z)) return { pose, slot };
  }
  return null;
}

/** Where a ship lies at the quay: off its water, bow out to the open sea; the k-th further out. */
function quayMooring(q: Landing, size: number, kind: ShipKind, k: number): Pose {
  const wx = (q.water % size) + 0.5, wz = Math.floor(q.water / size) + 0.5;
  const ox = (q.open % size) + 0.5, oz = Math.floor(q.open / size) + 0.5;
  const d = Math.hypot(ox - wx, oz - wz) || 1;
  const dx = (ox - wx) / d, dz = (oz - wz) / d;
  const out = OFF + k * (lengthOf(kind).half * 2 + 1);
  return { x: wx + dx * out, z: wz + dz * out, yaw: Math.atan2(dx, dz) };
}

/**
 * Battle (Stage 5a, marked): where the k-th idle ship lies at the quay. A quay whose water is itself the open
 * sea's edge has no "out", and every idle ship lay in the one place (three cogs in one hull): there the second
 * and later lie a ship's length apart.
 */
export function quayLie(shape: ShapePlan, q: Landing, size: number, kind: ShipKind, k: number, lit: (x: number, z: number) => boolean): Pose {
  const at = quayMooring(q, size, kind, k);
  return q.open === q.water && k > 1 ? quayApart(shape, q, kind, k, at, lit) : at;
}

/**
 * Battle (Stage 5a, marked): the k-th idle ship's place at a quay with no way "out" (its water is the open
 * sea's edge): k − 1 ships' lengths from the first, away from the shore if that is clear, lit water, else to
 * either side; the first's place if nowhere is (as before).
 */
function quayApart(shape: ShapePlan, q: Landing, kind: ShipKind, k: number, at: Pose, lit: (x: number, z: number) => boolean): Pose {
  const ax = at.x - q.shore.x, az = at.z - q.shore.z;
  const l = Math.hypot(ax, az) || 1;
  const ux = ax / l, uz = az / l;
  const step = (k - 1) * (lengthOf(kind).half * 2 + 1);
  for (const [dx, dz] of [[ux, uz], [-uz, ux], [uz, -ux], [ux - uz, uz + ux], [ux + uz, uz - ux]] as const) {
    const n = Math.hypot(dx, dz) || 1;
    const p = { x: at.x + (dx / n) * step, z: at.z + (dz / n) * step, yaw: at.yaw };
    if (clearAt(shape, p, kind) && lit(p.x, p.z)) return p;
  }
  return at;
}

// ─────────────────────────────────────────────────────────────── her route ──

/** Her route from the quay (s = OFF) to their pier (OFF short of its end), and a join leg from where she lies. */
function makeRoute(show: ShipsShow, town: string, from: Pose | null): { route: SeaRoute; join: SeaRoute | null; quay: Landing } | null {
  const q = show.quay();
  const berth = show.berthOf(town);
  if (!q || !berth) return null;
  const size = show.size;
  const bcol = Math.floor(berth.x) + Math.floor(berth.z) * size;
  const way = show.way(q.open, bcol);
  if (!way) return null;
  const route = SeaRoute.fromColumns([q.water, ...way], size);
  let join: SeaRoute | null = null;
  if (from) {
    const start = route.at(OFF);
    const fcol = Math.floor(from.x) + Math.floor(from.z) * size;
    const jw = show.way(fcol, q.open);
    if (jw && jw.length) {
      const pts = jw.map((c) => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 }));
      join = new SeaRoute([{ x: from.x, z: from.z }, ...pts, { x: start.x, z: start.z }]);
    } else join = new SeaRoute([{ x: from.x, z: from.z }, { x: start.x, z: start.z }]);
  }
  return { route, join, quay: q };
}

/** Where on her leg she is now, and which way she faces along it. */
function plyPose(d: Drawn): Pose {
  const ply = d.ply!;
  if (ply.state === 'joining' && d.join) {
    const at = d.join.at(ply.p * d.join.length);
    return { x: at.x, z: at.z, yaw: at.yaw };
  }
  const r = d.route!;
  const s = OFF + ply.p * Math.max(0, r.length - 2 * OFF);
  const at = r.at(s);
  const back = ply.speed < -0.01 || ply.state === 'back' || ply.state === 'home' || ply.state === 'idle';
  return { x: at.x, z: at.z, yaw: back ? at.yaw + Math.PI : at.yaw };
}

// ──────────────────────────────────────────────────────────────── drawing ──

function newDrawn(st: State, id: number, kind: ShipKind): Drawn {
  const dr = drawingOf(kind);
  const a = st.show!.director.take(id);
  const body = (a?.body as ShipBody | null) ?? new ShipBody(st.stage, dr.hull, lookOf(id), HIDDEN, 0);
  const d: Drawn = {
    id, kind, scale: dr.scale, body,
    x: a?.x ?? 0, z: a?.z ?? 0, yaw: a?.yaw ?? 0, lastX: a?.x ?? 0, lastZ: a?.z ?? 0, wake: 0, speed: 0,
    swell: { heave: 0, roll: 0, pitch: 0 },
    moor: null, at: 'yard', slot: 0, glide: a ? { from: { x: a.x, z: a.z, yaw: a.yaw }, t: 0 } : null,
    ply: null, route: null, join: null, town: null, quay: null, retry: 0,
    deck: [], crew: [], plank: 0, plankH: null, top: { x: a?.x ?? 0, y: 3, z: a?.z ?? 0 },
    m: new Array<number>(16).fill(0), keep: null, leg: null,
  };
  return d;
}

/**
 * (Sea 19c) Where she may lie: a mooring in something built on the water (a pier, a quay, a span: `solid`, the
 * voyage's) is moved out to the nearest open water where her whole hull lies clear, as the voyage moves a helm saved
 * in a pier (voyage.ts `okPose`). None within reach, or no voyage yet: where it was.
 */
export function clearMooring(p: Pose, kind: ShipKind, solid: Solid | null): Pose {
  if (!solid) return p;
  const [long, beam] = hullOf(kind);
  const h = headingOf(p.yaw);
  const at = nearestClear(solid, { x: p.x, z: p.z, heading: h, long, beam });
  if (!at || (at.x === p.x && at.z === p.z && at.heading === h)) return p;
  return { x: at.x, z: at.z, yaw: at.heading === h ? p.yaw : yawOf(at.heading) };
}

/** Where an idle ship should lie, found (once) from her yard or the quay. */
function settle(st: State, d: Drawn, yardKey: string, prefer: 'yard' | 'quay'): void {
  const show = st.show!;
  d.clearOf = undefined;
  const shape = st.shape;
  if (!shape) return;
  if (prefer === 'yard') {
    const g = yardGeo(st, yardKey);
    if (g) {
      const taken = [...st.ships.values()].filter((o) => o !== d && o.at === 'yard' && o.moor && !o.ply).map((o) => o.slot);
      const m = yardMooring(shape, g, d.kind, taken, show.lit);
      if (m) {
        d.moor = m.pose;
        d.slot = m.slot;
        d.at = 'yard';
        return;
      }
    }
  }
  const q = show.quay();
  if (q) {
    // (Slot 0 is the route's berth at the quay: the idle lie further out.)
    const k = [...st.ships.values()].filter((o) => o !== d && o.at === 'quay' && o.moor && !o.ply).length + 1;
    d.moor = quayLie(shape, q, show.size, d.kind, k, show.lit);
    d.at = 'quay';
    d.slot = k;
  }
}

/** The helm's degrees (0 toward −z) of a drawn yaw (bow +Z), and back. */
const headingOf = (yaw: number): number => ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
const yawOf = (heading: number): number => ((heading - 180) * Math.PI) / 180;

/**
 * (Sea 18) She sails by herself along a leg (`leg`: its identity; `lane`, `length`), her model asking for `want`
 * columns along it: kept off every other hull (keepoff.ts). Returns where she is and whether she was held.
 */
function keptOn(d: Drawn, leg: unknown, lane: Lane, length: number, want: number, dt: number, sea: Sea, turn: number): { pose: Pose; s: number; held: boolean } {
  if (!d.keep || d.leg !== leg) {
    const [long, beam] = hullOf(d.kind);
    // From where she is drawn now (a new leg begins where the last ended), facing as she does.
    d.keep = new Keeper(long, beam, lane, want, d.m[15] === 1 ? headingOf(d.yaw) : undefined);
    d.leg = leg;
  }
  const me = `ship:${d.id}`;
  const k = d.keep.step(lane, length, want, dt, sea.hulls.filter((h) => h.what !== me), sea.solid, turn);
  return { pose: { x: k.x, z: k.z, yaw: yawOf(k.heading) }, s: k.s, held: k.held };
}

/** Every craft afloat this frame (her ships' entries kept up as each moves), and land. */
interface Sea {
  hulls: Afloat[];
  solid: Solid | null;
}

function stepShip(st: State, d: Drawn, rules: { state: string; route: string | null; yard: string }, dt: number, signals: Signals, sea: Sea): void {
  const show = st.show!;
  // ── the model: her route, or where she lies ──
  if (rules.state === 'route' && rules.route && (!d.ply || d.town !== rules.route)) {
    // Opened already on her route (never drawn yet): she starts from the quay.
    if (d.m[15] !== 1 && !d.glide) d.at = 'quay';
    d.retry -= dt;
    if (d.retry <= 0) {
      const r = makeRoute(show, rules.route, d.ply ? null : { x: d.x, z: d.z, yaw: d.yaw });
      if (r) {
        d.route = r.route;
        d.join = d.at === 'quay' && !d.glide ? null : r.join;
        d.quay = r.quay;
        d.town = rules.route;
        d.ply = new Ply(r.route.length, d.join?.length ?? 0);
        if (!d.join) d.ply.state = 'idle';
        d.moor = null;
        d.glide = null;
      } else d.retry = 10;
    }
  }
  // (Sea 19b) Her route and her join leg laid again round anything built across them, her berths where her whole
  // hull lies clear (the same ways while nothing new is built). (Sea 19c) Laid before her model steps: a route built
  // across from shore to shore keeps her at the quay.
  if (d.ply && d.route && sea.solid) {
    const [long, beam] = hullOf(d.kind);
    const r = SeaRoute.round(d.route, sea.solid, long, beam);
    if (r !== d.route) [d.route, d.ply.routeLength] = [r, r.length];
    const j = d.join ? SeaRoute.round(d.join, sea.solid, long, beam) : null;
    if (j && j !== d.join) [d.join, d.ply.joinLength] = [j, j.length];
  }
  if (d.ply) {
    const unloading = d.crew.some((c) => c.task !== 'aboard');
    d.ply.step(dt, rules.state === 'route', unloading, !!d.route?.walled);
    if (d.ply.state === 'idle' && rules.state !== 'route') {
      // Home and idle: she makes her way from where she came in to lie at the quay, clear of the route's berth.
      d.ply = null;
      d.route = null;
      d.town = null;
      d.moor = null;
      settle(st, d, rules.yard, 'quay');
      if (d.moor) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
    }
  } else if (!d.moor && !d.glide) settle(st, d, rules.yard, show.lying[d.id] ?? 'yard');
  else if (d.glide && !d.moor) settle(st, d, rules.yard, 'yard');
  // (Sea 19c) An idle ship never lies in anything built on the water: as a save opens (her mooring found again from
  // her yard or the quay, where a pier may now stand) and whenever something new is built (the voyage's solid laid
  // again), her mooring is moved out to open water, and she glides there if she is drawn already.
  if (d.moor && !d.ply && sea.solid && d.clearOf !== sea.solid) {
    d.clearOf = sea.solid;
    const m = clearMooring(d.moor, d.kind, sea.solid);
    if (m !== d.moor) {
      if (d.m[15] === 1 && !d.glide) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
      d.moor = m;
    }
  }

  // ── where she is drawn ──
  // Battle (Stage 5a, marked): at sea with the fleet she is where the battle has her; let go, she glides to her mooring.
  const battle = battlePose(st.stage, d.id);
  if (battle) d.battled = true;
  else if (d.battled) {
    d.battled = false;
    if (d.moor) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
  }
  d.sink = battle?.sink ?? 0;
  const helm = battle ?? (d.kind === 'skiff' ? show.helmed(d.id) : null);
  let want: Pose;
  let sailing = false;
  let kept = false;
  if (helm) d.leg = null;
  if (helm) {
    want = { x: helm.x, z: helm.z, yaw: (helm.heading * Math.PI) / 180 + Math.PI };
    sailing = Math.abs(helm.speed) > 0.15 || helm.throttle !== 0;
    d.speed = helm.speed;
  } else if (d.ply) {
    want = plyPose(d);
    sailing = !d.ply.lying;
    d.speed = Math.abs(d.ply.speed);
    // (Sea 18) Kept off every other hull on her leg: the join leg, or her route (OFF short of each end).
    const ply = d.ply;
    const join = ply.state === 'joining' && d.join ? d.join : null;
    const r = d.route!;
    const length = join ? join.length : Math.max(0, r.length - 2 * OFF);
    if (length > 0.5) {
      const back = !join && (ply.speed < -0.01 || ply.state === 'back' || ply.state === 'home' || ply.state === 'idle');
      const lane = join ? laneOf(join) : laneOf(r, OFF, back);
      const k = keptOn(d, join ?? r, lane, length, ply.p * length, dt, sea, d.speed > 0.2 ? 1.6 : 0.6);
      if (k.held && !ply.lying) {
        ply.p = Math.max(0, Math.min(1, k.s / length));
        ply.speed *= 0.5;
      }
      want = k.pose;
      kept = true;
    }
  } else if (d.glide && d.moor) {
    d.glide.t += dt;
    const k = Math.min(1, d.glide.t / GLIDE);
    const e = easeInOut(k);
    const f = d.glide.from;
    // A gentle arc out and round, her sail set while she makes her way.
    want = { x: f.x + (d.moor.x - f.x) * e, z: f.z + (d.moor.z - f.z) * e, yaw: f.yaw + angleTo(f.yaw, d.moor.yaw) * easeInOut(Math.min(1, k * 1.25)) };
    sailing = k > 0.08 && k < 0.85;
    d.speed = Math.hypot(d.moor.x - f.x, d.moor.z - f.z) / GLIDE;
    // (Sea 18) Kept off every other hull on her way to her mooring; held, her glide waits (its clock stands).
    const length = Math.hypot(d.moor.x - f.x, d.moor.z - f.z);
    if (length > 0.5) {
      const m = d.moor;
      const lane: Lane = (s) => {
        const u = Math.max(0, Math.min(1, s / length));
        return { x: f.x + (m.x - f.x) * u, z: f.z + (m.z - f.z) * u, heading: headingOf(f.yaw + angleTo(f.yaw, m.yaw) * easeInOut(Math.min(1, u * 1.25))) };
      };
      const kk = keptOn(d, d.glide, lane, length, e * length, dt, sea, Infinity);
      // (Held at the very end too: her glide is not over until she lies at her mooring.)
      if (kk.held) d.glide.t = Math.min(d.glide.t - dt, GLIDE - 1e-6);
      want = kk.pose;
      kept = true;
    }
    if (d.glide.t >= GLIDE) {
      d.glide = null;
      show.lying[d.id] = d.at;
      show.keep();
    }
  } else if (d.moor) {
    want = d.moor;
    d.speed = 0;
  } else {
    want = { x: d.x, z: d.z, yaw: d.yaw };
  }
  // First drawn: where she is. Else turned smoothly toward her heading.
  if (d.lastX === 0 && d.lastZ === 0 && d.x === 0 && d.z === 0) {
    d.x = d.lastX = want.x;
    d.z = d.lastZ = want.z;
    d.yaw = want.yaw;
  }
  d.x = want.x;
  d.z = want.z;
  d.yaw += angleTo(d.yaw, want.yaw) * (helm || d.glide || kept ? 1 : Math.min(1, dt * (d.speed > 0.2 ? 1.6 : 0.6)));
  if (!kept && !helm) d.leg = null;
  // (Sea 18) Her entry in this frame's list of craft afloat, where she is now (the next ship keeps off her here).
  const mine = sea.hulls.find((h) => h.what === `ship:${d.id}`);
  if (mine) [mine.x, mine.z, mine.heading] = [d.x, d.z, headingOf(d.yaw)];
  const f = lifeFocus();
  const lying = !sailing && d.speed < 0.05;
  if (lying && f && Math.hypot(f.x - d.x, f.z - d.z) > FAR && d.m[15] === 1) return;
  const w = signals.wind(d.x, d.z);
  const sin = Math.sin(d.yaw), cos = Math.cos(d.yaw);
  // (Sea 17) A ship of hers at the helm, hove to while her salvage boat is away: her sail drawn down.
  d.body.setAll(sailing && !(helm && heavingTo()) ? 1 : 0);
  d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, SHIPS.sailTime);
  const way = Math.min(1, d.speed / 2);
  swellAt(signals.time.seconds, (d.id * 0.137) % 1, (d.body.rig.bow - d.body.rig.stern) * 0.35 * d.scale, w.strength * (1 + way), d.swell);
  const calm = lying ? 0.45 : 0.6;
  const heel = -0.05 * Math.min(1, w.strength) * d.body.canvas * (w.dirX * cos - w.dirZ * sin);
  // (Battle, marked: a ship going down settles by the stern and lists, under the water, never shrunk.)
  const sk = d.sink ?? 0;
  fly(d.x, SEA_Y + d.swell.heave * calm - sk * sk * 3.2, d.z, d.yaw, d.swell.pitch * calm - way * 0.02 - sk * 0.3, d.swell.roll * calm + heel + sk * (battle?.list ?? 1) * 0.45, d.scale, d.m);
  d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), d.scale);
  const mast = d.body.rig.masts[0];
  // (Over her mast without the swell: the card over her follows her, never her bob or heel.)
  fly(d.x, SEA_Y, d.z, d.yaw, 0, 0, d.scale, STEADY);
  const top = mulInto(st.m3, STEADY, place(0, mast ? mast.head + 0.3 : 3, 0, 0, 1, 1, 1, st.m2));
  d.top = { x: top[12]!, y: top[13]!, z: top[14]! };
  // Wake: rings behind her as she makes way.
  const moved = Math.hypot(d.x - d.lastX, d.z - d.lastZ);
  d.lastX = d.x;
  d.lastZ = d.z;
  if (!rough() && d.speed > 0.3) {
    d.wake += moved;
    if (d.wake >= 1.2 * capFor(1, 2, 2)) {
      d.wake = 0;
      wakeRing(st.stage, d.x - sin * 2 * d.scale, d.z - cos * 2 * d.scale, 0.4 + way * 0.3, 2.8 + way, 2.4);
    }
  }
  stepDeck(st, d);
  stepCrew(st, d, dt);
}

function angleTo(from: number, to: number): number {
  const a = to - from;
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** A point of her hull's frame (bow +Z) in the world, where she is drawn now. */
function onHull(d: Drawn, p: readonly [number, number, number]): Pt {
  const m = d.m;
  return { x: m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y: m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, z: m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! };
}

/** Crates on her deck, amidships (what she brings home). */
function stepDeck(st: State, d: Drawn): void {
  const want = Math.min(4, d.ply?.deck ?? 0);
  while (d.deck.length < want) d.deck.push(st.stage.spawnMesh(crateMesh(), HIDDEN));
  while (d.deck.length > want) d.deck.pop()!.release();
  const hull = d.body.rig.hull;
  d.deck.forEach((h, i) => {
    const tt = 0.4 + (i % 2) * 0.12;
    const y = hull.deck(tt) + Math.floor(i / 2) * 0.26;
    const x = ((i % 2) - 0.5) * 0.36;
    h.setMatrix(mulInto(st.m3, d.m, place(x, y, hull.z(tt, y), 0.1 * i, 1, 1, 1, st.m2)));
  });
}

/** The stack of crates at the quay's land end: where, made once a quay is known. */
function stackAt(st: State, q: Landing): State['stack'] {
  const k = `${q.water}`;
  if (st.stack?.key === k) return st.stack;
  for (const h of st.stack?.h ?? []) h.release();
  const shape = st.shape;
  let best: { x: number; z: number } | null = null, bd = Infinity;
  if (shape) {
    for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) {
      const x = Math.floor(q.shore.x) + dx, z = Math.floor(q.shore.z) + dz;
      if (!isLand(shape, x + 0.5, z + 0.5) || shape.kinds.has(key(x, Math.round(groundY(shape, x + 0.5, z + 0.5) / 0.8), z))) continue;
      const dd = Math.hypot(dx, dz);
      if (dd < bd) [bd, best] = [dd, { x: x + 0.5, z: z + 0.5 }];
    }
  }
  const at = best ?? { x: q.shore.x, z: q.shore.z };
  st.stack = { x: at.x, y: groundY(shape, at.x, at.z), z: at.z, key: k, h: [] };
  return st.stack;
}

/** Puts the crates of the stack where they stand (two rows of three, side by side). */
function poseStack(s: NonNullable<State['stack']>, m: Mat4): void {
  s.h.forEach((h, i) => {
    const row = Math.floor(i / 3), col = i % 3;
    h.setMatrix(place(s.x + (col - 1) * 0.34, s.y + row * 0.27, s.z + (row % 2) * 0.08, 0.05 * col, 1, 1, 1, m));
  });
}

/** Her plank from her rail toward the shore, slid out `k` (0 in … 1 out). */
function poseLink(h: InstanceHandle, a: Pt, b: Pt, k: number, m: Mat4): void {
  const ex = (b.x - a.x) * k, ey = (b.y - a.y) * k, ez = (b.z - a.z) * k;
  const len = Math.max(0.01, Math.hypot(ex, ey, ez));
  const fx = ex / len, fy = ey / len, fz = ez / len;
  let rx = fz, rz = -fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ux = rz * fy, uy = rx * fz - rz * fx, uz = -rx * fy;
  m[0] = rx; m[1] = 0; m[2] = rz; m[3] = 0;
  m[4] = ux; m[5] = uy; m[6] = uz; m[7] = 0;
  m[8] = fx * len; m[9] = fy * len; m[10] = fz * len; m[11] = 0;
  m[12] = a.x + ex / 2; m[13] = a.y + ey / 2; m[14] = a.z + ez / 2; m[15] = 1;
  h.setMatrix(m);
}

/**
 * At the quay, laden: her plank slides out to the pier; her two crew carry a crate each down it to the stack at
 * the pier's land end and come back up it, until her deck is bare. Cast off, the plank is drawn in. Her crew are
 * made only while she lies at the quay (they stand on her deck: never from nowhere), and put away when she sails.
 */
function stepCrew(st: State, d: Drawn, dt: number): void {
  const ply = d.ply;
  const q = d.quay;
  const home = !!ply && !!q && ply.state === 'home';
  const ashore = d.crew.some((c) => c.task !== 'aboard');
  st.paths.shape = st.shape;
  if (!home && !ashore) {
    if (d.plank > 0 && d.plankH) {
      d.plank = Math.max(0, d.plank - dt / PLANK_TIME);
      if (d.plank <= 0) {
        d.plankH.release();
        d.plankH = null;
      }
    }
    if (d.crew.length && d.plank <= 0) {
      for (const c of d.crew) c.w.release();
      d.crew = [];
    }
    if (d.plankH && q) poseLink(d.plankH, plankTop(d, q.shore), q.shore, easeInOut(d.plank), st.m2);
    for (const c of d.crew) {
      c.w.at(crewSpot(d, d.crew.indexOf(c)), d.yaw);
      c.w.update(dt);
    }
    return;
  }
  if (!q || !ply) return;
  while (d.crew.length < 2) {
    const w = new Walker(st.stage, 0x5a11 + d.id, d.crew.length + 21);
    w.pace = 1.05;
    w.at(crewSpot(d, d.crew.length), d.yaw);
    d.crew.push({ w, task: 'aboard' });
  }
  d.plank = Math.min(1, d.plank + dt / PLANK_TIME);
  d.plankH ??= st.stage.spawnMesh(plankMesh(), HIDDEN);
  const top = plankTop(d, q.shore);
  poseLink(d.plankH, top, q.shore, easeInOut(d.plank), st.m2);
  const stack = stackAt(st, q)!;
  if (st.pathsFor !== st.dressing && st.shape) {
    st.paths.sync(st.shape, st.dressing);
    st.pathsFor = st.dressing;
  }
  const down: Pt = { x: q.shore.x, y: q.shore.y, z: q.shore.z };
  d.crew.forEach((c, i) => {
    if (c.task === 'aboard') {
      const on = crewSpot(d, i);
      if (ply.deck > 0 && d.plank >= 1 && c.w.left <= 0.01) {
        // A crate off the deck, down the plank, along the pier to the stack.
        ply.deck--;
        c.w.load = 'crate';
        c.task = 'out';
        const spot = { x: stack.x + (i - 0.5) * 0.6, z: stack.z + 0.5 };
        c.w.at(on, d.yaw);
        c.w.walk([top, down, ...st.paths.way(down, spot)]);
      } else if (c.w.left <= 0.01) c.w.at(on, d.yaw);
    } else if (c.task === 'out' && c.w.arrived) {
      // Set down on the stack; back up the plank.
      c.w.load = null;
      c.task = 'back';
      if (stack.h.length < STACK) {
        stack.h.push(st.stage.spawnMesh(crateMesh(), HIDDEN));
        poseStack(stack, st.m2);
      }
      c.w.walk([...st.paths.way({ x: c.w.x, z: c.w.z }, down), down, top, crewSpot(d, i)]);
    } else if (c.task === 'back' && c.w.arrived) c.task = 'aboard';
    c.w.update(dt);
  });
}

/** Where her crew stand on her deck. */
function crewSpot(d: Drawn, i: number): Pt {
  const spots = d.body.rig.crew;
  const p = spots[i % Math.max(1, spots.length)] ?? [0, d.body.rig.hull.deck(0.5), 0];
  return onHull(d, [p[0], p[1], p[2]]);
}

/** Where her plank leaves her rail: the gangway on her side nearest the shore, or her bow. */
function plankTop(d: Drawn, shore: Pt): Pt {
  const g = d.body.rig.gangway;
  const deck = d.body.rig.hull.deck(0.9);
  const tries = [onHull(d, [g[0], g[1], g[2]]), onHull(d, [-g[0], g[1], g[2]]), onHull(d, [0, deck + 0.05, d.body.rig.bow * 0.82])];
  return tries.sort((a, b) => Math.hypot(a.x - shore.x, a.z - shore.z) - Math.hypot(b.x - shore.x, b.z - shore.z))[0]!;
}

// ───────────────────────────────────────────────────────────────── system ──

function releaseShip(d: Drawn): void {
  d.body.release();
  for (const h of d.deck) h.release();
  d.deck = [];
  for (const c of d.crew) c.w.release();
  d.crew = [];
  d.plankH?.release();
  d.plankH = null;
}

function release(st: State): void {
  for (const d of st.ships.values()) releaseShip(d);
  st.ships.clear();
  for (const h of st.stack?.h ?? []) h.release();
  st.stack = null;
}

export default defineSystem<State>({
  id: 'lights.ships',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, paths: new Paths(), dressing: null, pathsFor: null, show: null, ships: new Map(), stack: null, m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0) };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    // Nothing worked out on an edit: the walking graph is taken up only when her crew next walk ashore.
    st.shape = next.shape;
    st.dressing = next.dressing;
    st.pathsFor = null;
  },
  update(st, dt, signals, ctx) {
    const show = shipsOf(ctx.stage);
    if (show !== st.show) {
      release(st);
      st.show = show;
    }
    if (!show || !st.shape) return;
    const director = show.director;
    const seen = new Set<number>();
    // (Sea 18) Every craft afloat this frame, as the voyage has them (hers as drawn), and land: what her ships keep off.
    const v = seaOf(ctx.stage)?.voyage;
    const sea: Sea = { hulls: v && typeof v.afloat === 'function' ? v.afloat() : [], solid: v?.solid ?? null };
    for (const s of director.ships) {
      if (s.state === 'building' || director.onSlip(s.id)) continue;
      seen.add(s.id);
      let d = st.ships.get(s.id);
      if (!d) st.ships.set(s.id, (d = newDrawn(st, s.id, s.kind)));
      stepShip(st, d, s, dt, signals, sea);
    }
    for (const [id, d] of st.ships) {
      if (seen.has(id)) continue;
      releaseShip(d);
      st.ships.delete(id);
    }
  },
  dispose(st) {
    release(st);
    states.delete(st.stage);
  },
});
