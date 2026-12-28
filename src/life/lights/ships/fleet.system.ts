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

import { hyp } from '@/core/hyp';
import { key, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { ShipKind } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { shipWake } from '@/life/lights/sea/wake.show';
import { lifeFocus } from '@/life/focus';
import { easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
/** A frame for where a vessel stands without her bob, heel or sway (bubbles and cards over her stand still: Derek, 2026-12-09). */
const STEADY: number[] = new Array<number>(16).fill(0);

import { raidsOf } from '@/life/raid/raids';
import { carrierAt, lieOf } from '../fighting/carrier/end';
import { fleetPose as battlePose } from '../fighting/fleet/afloat';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { anchorOf, hullOnSlip, onSlip, type ShipyardChain, type YardGeo } from '@/life/town/chains/shipyard';
import { Keeper, laneOf, type Lane } from '@/empire/voyage/keepoff';
import type { Empire } from '@/empire/lights-api';
import { guardedBy, HOME } from '@/empire/lights/home/realm';
import { drawnHullOf, HULL, hullsWithin, hullMiddleOf, hullOf, type Afloat, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { depthIn, nearestClear, SOLID_TOL } from '@/empire/voyage/solid';
import { crateMesh, plankMesh } from '@/parts/lights/towns';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { SHIPS } from '@/style/ships';
import { groundY, isLand, Paths } from '../paths';
import type { Landing } from '../towns/landing';
import { seaOf } from '../sea/show';
import { SeaRoute } from '../towns/trader';
import { capFor, rough } from '../view';
import { BOAT_KINDS, hasDeck, hasTubes, isBoat } from '@/empire/lights/sea/boats';
import { BoatMotion, DIVE_DEPTH, diveOf, MOVES } from './boats/motion';
import { Walker, type Pt } from '../walker';
import { drawingOf, lookOf } from './director';
import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import routeRaid from '@/life/lights/home/routes/route-raid.rules';
import fleet from '../fighting/fleet/fleet.rules';
import { CRUISE, EASE, Ply } from './ply';
import { billowSails } from './billow';
import { ItemChange, type Changing } from './change';
import { Dress, levelsOn, rigHull } from './dress';
import { canvasOn } from '@/life/lights/sea/treasure/worn';
import { shipsOf, type ShipsShow } from './show';
import { smokePuff, smokeSeen } from './funnel-smoke';
import { wayOff, type WayOff } from './way-off';
import { IRON_LOOK, ironFunnels } from '@/parts/actors/ships/rig';
import { berthWayIn, berthWayOut, harbourLies, LIE_GAP, pierOfHead, pierOfYard } from './harbour';
import { alongside, HULL as HULL_AT, laneClear, type Lie, type Pier } from '@/empire/lights/sea/berths';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { roughSwellOf } from '@/life/lights/sea/hostile/rough-sea/swell';
import { waveSwellOf } from '@/life/lights/fighting/wonder-fights/swell';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Her bow lies this far short of the quay's column, and of their pier (columns). */
const OFF = 1.6;
/** (Sea 06b) Seconds after the fleet is first drawn before an idle ship finds where she lies. */
const SETTLE_AFTER = 0.3;
/** Seconds to make her way from where she came off the ways to where she lies off the yard. */
const GLIDE = 9;
/** (Sea 40) Seconds the ironclad is held on her way to her mooring before she looks for another. */
const OFF_AFTER = 1.2;
/** (Sea 47) The same for any ship: seconds held before she finds a way clear of what lies there. */
const SHUT_AFTER = 5;
/** (Sea 06b) Her pace coming in to her berth at the most, and casting off from it (columns a second). */
const IN_PACE = 1.4;
const CAST_PACE = 0.9;
/** Beyond this from the view's middle, lying still, she is not posed. */
const FAR = 70;
/** Crates in the stack at the quay, at most. */
const STACK = 6;
/** Seconds her gangplank takes to slide out (or in). */
const PLANK_TIME = 0.8;
/** (Sea 40) An ironclad's smoke: seconds between puffs from each funnel under way, and lying with her fires banked; a puff's biggest, its climb, its life. */
const FUNNEL = { way: 0.75, lying: 3.2, size: 1.05, rise: 1.9, life: 3.8 } as const;
let funnels: ReturnType<typeof ironFunnels> | null = null;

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
  /** (Slice 05) Her upgrades as she shows them (./dress.ts): made the first time she is posed. */
  dress?: Dress;
  /** (Fighting 33) The beaten giant's item she is changed by, and the change going over her. */
  change?: ItemChange;
  /** Drawn now. */
  x: number;
  z: number;
  yaw: number;
  lastX: number;
  lastZ: number;
  wake: number;
  /** (Sea 40) An ironclad's funnels: seconds to the next puff, how many so far. */
  smoke: number;
  puffs: number;
  /** (Sea 43) A Boatyard boat's own way of moving and her wake (./boats/motion.ts). */
  boat?: BoatMotion;
  speed: number;
  swell: Swell;
  /** Where she lies idle, and where (`yard`'s slot, or the quay's). */
  moor: Pose | null;
  at: 'yard' | 'quay';
  slot: number;
  /** Making her way to her mooring: from where, seconds in. */
  glide: { from: Pose; t: number; held?: number; by?: WayOff } | null;
  /** (Sea 47) Seconds held casting off or coming in to her berth by its lane (a ship lies moored across it). */
  shut?: number;
  /**
   * (Sea 06b) Her berth at a pier (the home pier, or her yard's slip; `berths.ts`), when she lies at one; her way
   * in along the lane (the glide's, laid once) and how far along it the lane begins; her way out while casting off.
   */
  berth: { pier: Pier; lie: Lie<number> } | null;
  way: { lane: Lane; length: number; laneFrom: number } | null;
  out: { lane: Lane; length: number; s: number } | null;
  /** (Sea 06b) Under way in her side's lane at her pier this frame (casting off, or coming in past the lane's end). */
  inLane: boolean;
  ply: Ply | null;
  route: SeaRoute | null;
  join: SeaRoute | null;
  town: string | null;
  /** (Home 18) The near end of her route (HOME: her landing's quay), the ship she guards, and whether raiders have her cargo. */
  from: string;
  guards: number | null;
  robbed: boolean;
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
  /** (Sea 06b) Each other craft afloat (not hers): where it was last frame and how long it has lain there (s). */
  still: Map<string, { x: number; z: number; t: number }>;
  /** (Sea 06b) Seconds this fleet has been drawn: the others afloat (the trader's cog) are listed from the second frame. */
  age: number;
}

const states = new WeakMap<LifeStage, State>();

/** Battle (Stage 5a, marked): a ship's frame as drawn now (bow +Z, the waterline y = 0, her scale in it) and her rig. */
export function drawnHull(stage: LifeStage, id: number): { m: Mat4; rig: ShipBody['rig'] } | null {
  const d = states.get(stage)?.ships.get(id);
  return d && d.m[15] === 1 ? { m: d.m, rig: d.body.rig } : null;
}

/** (Fighting 33) The item a ship of hers is seen changed by (its number, 0 none), and the change going over her now, or null. */
export const changingOf = (stage: LifeStage, id: number): { item: number; now: Changing | null } | null => {
  const d = states.get(stage)?.ships.get(id);
  return d && d.m[15] === 1 ? { item: d.body.item, now: d.change?.now ?? null } : null;
};

/** A ship as drawn now (taps, the map, her card): where, her masthead, what she is doing. */
export interface FleetShip {
  id: number;
  kind: ShipKind;
  x: number;
  z: number;
  yaw: number;
  top: { x: number; y: number; z: number };
  /** (Home 32) Where she lies when she is home, once it is found. */
  moor: Pose | null;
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
      moor: d.moor,
      // (Battle, Stage 5a, marked: at sea with the fleet she is under way: she parts the cloud as a plying ship does.)
      doing: d.battled ? 'plying' : d.glide ? 'mooring' : d.ply && !d.ply.lying ? 'plying' : 'lying',
      // (A guard sails her trader's route: one line on the map for the two.)
      town: d.guards === null ? d.town : null,
      line: d.guards === null ? (d.route?.points ?? null) : null,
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

/** (Fighting 48) The water a long ship on the slip takes: from her bow on it to her stern where she comes to rest off its end. */
function slipLane(st: State, yardKey: string, kind: ShipKind): HullBox | null {
  const g = yardGeo(st, yardKey);
  if (!g) return null;
  const dr = drawingOf(kind), h = hullOnSlip(dr.hull, dr.scale), from = h.u0 - h.fwd, to = g.n + 2 * h.aft + 1.6, p = onSlip(g, 0, (from + to) / 2);
  return { x: p.x, z: p.z, heading: headingOf(g.yaw), long: to - from, beam: hullOf(kind)[1] };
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

/** (Sea 43) Half the launching lane off a Boatyard's slip, and a place's width beside it: her widest boat, and water round her. */
const BOAT_LANE = Math.max(...BOAT_KINDS.filter((k) => !hasDeck(k)).map((k) => hullOf(k)[1])) / 2 + 0.6;
const BOAT_PLACE = 2 * BOAT_LANE;

/**
 * (Sea 43) Where a Boatyard's boat lies: in rows off its slip's end, either side of the launching lane and never in it,
 * bowsprits to the sea. (Not alongside: Docks are built onto its sides.) Every place is as wide as her widest boat, so
 * boats of any kinds lie side by side clear of one another. `free`: nothing else lies there.
 */
export function boatMooring(shape: ShapePlan, g: YardGeo, kind: ShipKind, free: (p: Pose) => boolean): Pose | null {
  const { half } = lengthOf(kind);
  for (const row of [0, 1, 2]) for (const k of [1, 2, 3]) for (const side of [1, -1]) {
    const p = onSlip(g, side * k * BOAT_PLACE, g.n + 1.4 + half + row * 7);
    const pose = { x: p.x, z: p.z, yaw: g.yaw };
    if (clearAt(shape, pose, kind) && free(pose)) return pose;
  }
  return null;
}

/** Where a ship lies at the quay: off its water, bow out to the open sea; the k-th further out. */
function quayMooring(q: Landing, size: number, kind: ShipKind, k: number): Pose {
  const wx = (q.water % size) + 0.5, wz = Math.floor(q.water / size) + 0.5;
  const ox = (q.open % size) + 0.5, oz = Math.floor(q.open / size) + 0.5;
  const d = hyp(ox - wx, oz - wz) || 1;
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
  const l = hyp(ax, az) || 1;
  const ux = ax / l, uz = az / l;
  const step = (k - 1) * (lengthOf(kind).half * 2 + 1);
  for (const [dx, dz] of [[ux, uz], [-uz, ux], [uz, -ux], [ux - uz, uz + ux], [ux + uz, uz - ux]] as const) {
    const n = hyp(dx, dz) || 1;
    const p = { x: at.x + (dx / n) * step, z: at.z + (dz / n) * step, yaw: at.yaw };
    if (clearAt(shape, p, kind) && lit(p.x, p.z)) return p;
  }
  return at;
}

// ─────────────────────────────────────────────────────────────── her route ──

/**
 * Her route from its near end (s = OFF) to its far end (OFF short of it), and a join leg from where she lies. The near end is
 * her landing's quay, or (Home 18) any harbour: a settlement's pier, a friendly town's. `beside`: a guard's, laid that many
 * columns to one side of her trader's.
 */
function makeRoute(show: ShipsShow, near: string, town: string, from: Pose | null, beside = 0): { route: SeaRoute; join: SeaRoute | null; quay: Landing | null } | null {
  const size = show.size;
  const col = (p: { x: number; z: number } | null): number | null => (p ? Math.floor(p.x) + Math.floor(p.z) * size : null);
  const q = near === HOME ? show.quay() : null;
  const start = q ? q.open : near === HOME ? null : col(show.berthOf(near));
  const end = col(show.berthOf(town));
  if (start === null || end === null) return null;
  const way = show.way(start, end);
  if (!way) return null;
  let route = SeaRoute.fromColumns(q ? [q.water, ...way] : way, size);
  if (beside) route = besideRoute(route, beside, (x, z) => show.open(x, z));
  let join: SeaRoute | null = null;
  if (from) {
    const at = route.at(OFF);
    const fcol = Math.floor(from.x) + Math.floor(from.z) * size;
    const jw = show.way(fcol, start);
    if (jw && jw.length) {
      const pts = jw.map((c) => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 }));
      join = new SeaRoute([{ x: from.x, z: from.z }, ...pts, { x: at.x, z: at.z }]);
    } else join = new SeaRoute([{ x: from.x, z: from.z }, { x: at.x, z: at.z }]);
  }
  return { route, join, quay: q };
}

/**
 * A route's line moved up to `by` columns to its right hand, by less where the shore is near: eased in and out, so she draws
 * in astern of her trader through a narrow place and comes up beside her again after it.
 */
export function besideRoute(r: SeaRoute, by: number, open: (x: number, z: number) => boolean): SeaRoute {
  const n = Math.max(2, Math.ceil(r.length)), at = Array.from({ length: n + 1 }, (_v, i) => r.at((i / n) * r.length));
  const room = (x: number, z: number): boolean => {
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (!open(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
    return true;
  };
  const wide = at.map((p) => {
    let k = 0;
    while (k < by && room(p.x + Math.cos(p.yaw) * Math.min(by, k + 0.5), p.z - Math.sin(p.yaw) * Math.min(by, k + 0.5))) k = Math.min(by, k + 0.5);
    return k;
  });
  const REACH = 6;
  const near = (list: readonly number[], i: number): number[] => list.slice(Math.max(0, i - REACH), i + REACH + 1);
  const least = wide.map((_v, i) => Math.min(...near(wide, i)));
  return new SeaRoute(
    at.flatMap((p, i) => {
      if (i % 2 && i !== n) return [];
      const all = near(least, i), k = all.reduce((a, v) => a + v, 0) / all.length;
      return [{ x: p.x + Math.cos(p.yaw) * k, z: p.z - Math.sin(p.yaw) * k }];
    }),
  );
}

/**
 * (Home 18) A guard beside her trader: she makes for the trader's own place along the way, half as fast again when she has
 * to catch her up, and lies when the trader lies.
 */
export function escortStep(ply: Ply, lead: { p: number; speed: number }, dt: number): void {
  const L = Math.max(1, ply.routeLength), gap = (lead.p - ply.p) * L;
  const near = Math.abs(gap) < 0.25 && Math.abs(lead.speed) < 0.05;
  const want = near ? 0 : Math.max(-CRUISE * 1.6, Math.min(CRUISE * 1.6, lead.speed + gap * 0.4));
  const most = ((CRUISE * 1.6) / EASE) * dt;
  ply.speed += Math.max(-most, Math.min(most, want - ply.speed));
  if (near && Math.abs(ply.speed) < 0.06) ply.speed = 0;
  ply.p = Math.max(0, Math.min(1, ply.p + (ply.speed * dt) / L));
  ply.deck = 0;
  ply.state = ply.speed === 0 ? (ply.p < 0.5 ? 'home' : 'there') : ply.speed > 0 ? 'out' : 'back';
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
  const body = (a?.body as ShipBody | null) ?? new ShipBody(st.stage, dr.hull, lookOf(id), HIDDEN, 0, { style: EMPIRE_STYLE.hers });
  const d: Drawn = {
    id, kind, scale: dr.scale, body,
    x: a?.x ?? 0, z: a?.z ?? 0, yaw: a?.yaw ?? 0, lastX: a?.x ?? 0, lastZ: a?.z ?? 0, wake: 0, smoke: 0, puffs: 0, speed: 0,
    swell: { heave: 0, roll: 0, pitch: 0 },
    moor: null, at: 'yard', slot: 0, glide: a ? { from: { x: a.x, z: a.z, yaw: a.yaw }, t: 0 } : null, berth: null, way: null, out: null, inLane: false,
    ply: null, route: null, join: null, town: null, from: HOME, guards: null, robbed: false, quay: null, retry: 0,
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

/** (Sea 22b) Water kept between idle hulls lying apart (columns, edge to edge, by the rules' hulls: the drawn ones are up to 0.8 longer), and how far out she may be moved for it. */
const APART = 1.5;
const APART_REACH = 16;

/**
 * (Sea 22b) Where she lies, moved to the nearest place where her whole hull is clear of every other hull by APART
 * (her sisters lying or coming to lie, the first boat, the trader's and the route's places: `othersOf`), on open,
 * lit water clear of land and anything built; her heading kept. A quay or a yard with four ships of mixed sizes
 * laid them hull in hull: a slot a ship's length out was a cog's length, never a galleon's. None within reach:
 * where it was.
 */
function apart(st: State, d: Drawn, p: Pose, sea: Sea): Pose {
  const shape = st.shape;
  if (!shape) return p;
  const others = othersOf(st, d, sea, null);
  const [long, beam] = hullOf(d.kind);
  const heading = headingOf(p.yaw);
  const free = (x: number, z: number): boolean => {
    const me: HullBox = { x, z, heading, long, beam };
    return !others.some((o) => hullsWithin(me, o, APART));
  };
  if (free(p.x, p.z)) return p;
  const lit = st.show!.lit;
  for (let r = 1; r <= APART_REACH; r += 0.5) {
    const n = Math.max(8, Math.ceil(2 * Math.PI * r));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI;
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      const q = { x, z, yaw: p.yaw };
      if (!lit(x, z) || !clearAt(shape, q, d.kind)) continue;
      if (sea.solid && depthIn(sea.solid, { x, z, heading, long, beam }) > SOLID_TOL) continue;
      if (free(x, z)) return q;
    }
  }
  return p;
}

/** (Sea 47) Her place clear of every hull lying there (hull against hull: no water asked for between). */
function placeFree(st: State, d: Drawn, p: Pose, sea: Sea): boolean {
  const [long, beam] = hullOf(d.kind);
  const me: HullBox = { x: p.x, z: p.z, heading: headingOf(p.yaw), long, beam };
  for (const h of sea.hulls) if (!h.what.startsWith('ship:') && hullsWithin(me, h, 0)) return false;
  if (sea.first && hullsWithin(me, sea.first, 0)) return false;
  for (const o of st.ships.values()) {
    if (o === d) continue;
    const [ol, ob] = hullOf(o.kind);
    for (const q of [o.m[15] === 1 ? { x: o.x, z: o.z, yaw: o.yaw } : null, o.battled || o.ply ? null : o.moor]) if (q && hullsWithin(me, { x: q.x, z: q.z, heading: headingOf(q.yaw), long: ol, beam: ob }, 0)) return false;
  }
  return !(sea.solid && depthIn(sea.solid, me) > SOLID_TOL);
}

/** (Sea 47) As a save opens: she lies where she lay when it was made, her berth there hers again. False: no place kept, or taken. */
function layAgain(st: State, d: Drawn, yardKey: string, sea: Sea): boolean {
  const show = st.show!, p = show.places?.[d.id];
  if (!p || ![p.x, p.z, p.yaw].every(Number.isFinite) || !show.lit(p.x, p.z) || !placeFree(st, d, p, sea)) return false;
  const at = show.lying[d.id] ?? 'yard';
  d.moor = { x: p.x, z: p.z, yaw: p.yaw };
  d.at = at;
  d.slot = 0;
  const g = at === 'yard' ? yardGeo(st, yardKey) : null;
  const pier = p.berth ? (g ? pierOfYard(g) : at === 'quay' ? harbourPier(st) : null) : null;
  if (pier) {
    const dx = p.x - pier.x, dz = p.z - pier.z, u = dx * pier.dx + dz * pier.dz, across = -dx * pier.dz + dz * pier.dx;
    // (The pier still runs there: she lies along its side.)
    if (Math.abs(Math.abs(across) - alongside(pier, HULL_AT[d.kind].beam)) < 0.1) d.berth = { pier, lie: { id: d.id, kind: d.kind, x: p.x, z: p.z, yaw: p.yaw, at: 'berth', side: across > 0 ? 1 : -1, u, across } };
  }
  return true;
}

/** (Sea 47) She has come to lie: her place kept with the empire. */
function keepPlace(show: ShipsShow, d: Drawn): void {
  show.lying[d.id] = d.at;
  if (show.places && d.moor) show.places[d.id] = { x: d.moor.x, z: d.moor.z, yaw: d.moor.yaw, berth: d.berth?.lie.at === 'berth' };
  show.keep();
}

/** Where an idle ship should lie, found (once) from her yard or the quay: (Sea 06b) at a berth there if one is free. */
function settle(st: State, d: Drawn, yardKey: string, prefer: 'yard' | 'quay', sea: Sea): void {
  const show = st.show!;
  d.clearOf = undefined;
  d.berth = null;
  d.way = null;
  const shape = st.shape;
  if (!shape) return;
  if (prefer === 'yard') {
    const g = yardGeo(st, yardKey);
    // (Fighting 48: the carrier lies as the big ships do.)
    if (g && isBoat(d.kind) && !hasDeck(d.kind)) {
      const others = othersOf(st, d, sea, null);
      const [long, beam] = hullOf(d.kind);
      const m = boatMooring(shape, g, d.kind, (p) => {
        const me: HullBox = { x: p.x, z: p.z, heading: headingOf(p.yaw), long, beam };
        return show.lit(p.x, p.z) && !(sea.solid && depthIn(sea.solid, me) > SOLID_TOL) && !others.some((o) => hullsWithin(me, o, LIE_GAP));
      });
      if (m) {
        d.moor = m;
        d.at = 'yard';
        d.slot = 0;
        return;
      }
    }
    // (Never at anchor off a slip's end: that is the launching lane. No berth free: the home pier.)
    if (g && berthAt(st, d, pierOfYard(g), 'yard', sea, false)) return;
    if (g && !harbourPier(st)) {
      const taken = [...st.ships.values()].filter((o) => o !== d && o.at === 'yard' && o.moor && !o.ply).map((o) => o.slot);
      const m = yardMooring(shape, g, d.kind, taken, show.lit);
      if (m) {
        d.moor = apart(st, d, m.pose, sea);
        d.slot = m.slot;
        d.at = 'yard';
        return;
      }
    }
  }
  const pier = harbourPier(st);
  if (pier && berthAt(st, d, pier, 'quay', sea, true)) return;
  const q = show.quay();
  if (q) {
    // (Slot 0 is the route's berth at the quay: the idle lie further out.)
    const k = [...st.ships.values()].filter((o) => o !== d && o.at === 'quay' && o.moor && !o.ply).length + 1;
    d.moor = apart(st, d, quayLie(shape, q, show.size, d.kind, k, show.lit), sea);
    d.at = 'quay';
    d.slot = k;
    return;
  }
  // (Fighting 06c) No berth in the light and no quay: she lies where the fleet's rules moor her (open water round
  // the home pier, FLEET.moor clear of her sisters), never left at the world's corner where nobody sees her.
  const e = empireOf(st.stage);
  const m = e ? contentOf(e, fleet)?.ships().find((v) => v.ship === d.id && !v.out) : undefined;
  if (m && Number.isFinite(m.x) && Number.isFinite(m.z)) d.moor = apart(st, d, { x: m.x, z: m.z, yaw: yawOf(m.heading) }, sea);
}

/** (Sea 06b) The home pier: the quay's dock run from its head back to the shore, or null (a landing beach, no quay). */
function harbourPier(st: State): Pier | null {
  const q = st.show?.quay();
  const shape = st.shape;
  if (!q || !q.pier || !shape) return null;
  return pierOfHead(q.shore, (x, z) => shape.kinds.get(key(x, 0, z)) === 'dock', (x, z) => isLand(shape, x + 0.5, z + 0.5));
}

/**
 * Every hull an idle ship must lie clear of: the other craft afloat (not hers), the first boat, her sisters (at rest,
 * or on their way to rest, where they will lie; else where they are now) and the quay's own places (where a ship on
 * her route and the trader come alongside). `pier`: the trader's place reckoned along it (else the home pier's).
 */
function othersOf(st: State, d: Drawn, sea: Sea, pier: Pier | null): HullBox[] {
  const others: HullBox[] = [];
  for (const h of sea.hulls) if (h.what !== `ship:${d.id}` && !h.what.startsWith('ship:')) others.push(h);
  if (sea.first) others.push(sea.first);
  for (const o of st.ships.values()) {
    if (o === d) continue;
    // A sister at rest (or on her way to rest) where she will lie; else where she is now.
    const p = o.moor && !o.ply ? o.moor : { x: o.x, z: o.z, yaw: o.yaw };
    const [long, beam] = hullOf(o.kind);
    others.push({ x: p.x, z: p.z, heading: headingOf(p.yaw), long, beam });
    // (Sea 47) One moored by hand, or out, lies where she is drawn too, not only at the place kept for her.
    if (o.battled && p === o.moor) others.push({ x: o.x, z: o.z, heading: headingOf(o.yaw), long, beam });
  }
  const q = st.show?.quay();
  if (q) {
    // The quay's own place (her route's end, the trader's mooring): a cog's hull there, kept free.
    const size = st.show!.size;
    const wx = (q.water % size) + 0.5, wz = Math.floor(q.water / size) + 0.5;
    const ox = (q.open % size) + 0.5, oz = Math.floor(q.open / size) + 0.5;
    const [dx, dz] = q.open !== q.water ? [ox - wx, oz - wz] : [wx - q.shore.x, wz - q.shore.z];
    const n = hyp(dx, dz) || 1;
    // (From the quay's water column's shore edge outward: never back across the pier.)
    const [long, beam] = hullOf('cog');
    const len = long + OFF + 1;
    const c = len / 2 - 0.5;
    others.push({ x: wx + (dx / n) * c, z: wz + (dz / n) * c, heading: headingOf(Math.atan2(dx, dz)), long: len, beam });
    // (The trader's cog moors at the quay's water alongside the pier, a little out from it: her place kept too.)
    const along = pier ?? harbourPier(st);
    if (along) {
      const ax = -along.dz, az = along.dx;
      const out = (wx - along.x) * ax + (wz - along.z) * az >= 0 ? 1 : -1;
      others.push({ x: wx + ax * out * 0.75, z: wz + az * out * 0.75, heading: headingOf(Math.atan2(along.dx, along.dz)), long: long + 1.5, beam: beam + 1.2 });
    }
  }
  return others;
}

/**
 * (Sea 22c) Water a ship keeps from every other hull at a berth (her yard's or the quay's): a big hull (longer than a
 * cog: the pathfinder, the galleon, the frigate) keeps APART, as at a free mooring, so two big ships side by side
 * never look drawn into each other; a cog the harbour's own LIE_GAP.
 */
export function berthGap(kind: ShipKind): number {
  return hullOf(kind)[0] > hullOf('cog')[0] ? APART : LIE_GAP;
}

/**
 * (Sea 06b) Lays her at her berth at this pier (berths.ts, by ./harbour.ts): clear of land and anything built, of every
 * hull lying or moored there (the first boat, the trader's cog, her sisters at their berths), and of the quay's own
 * place where a ship on her route and the trader come alongside. False: no berth (and no anchorage, unless `anchor`).
 */
function berthAt(st: State, d: Drawn, pier: Pier, at: 'yard' | 'quay', sea: Sea, anchor: boolean): boolean {
  const others = othersOf(st, d, sea, pier);
  const [lie] = harbourLies(pier, [{ id: d.id, kind: d.kind }], sea.solid, others, st.show!.lit, berthGap(d.kind));
  // (Nowhere fits, not even at anchor: the rule's last place may be out in the mist or on something: the old place.)
  if (lie && !st.show!.lit(lie.x, lie.z)) return false;
  if (!lie || (lie.at === 'anchorage' && !anchor)) return false;
  d.berth = { pier, lie };
  d.moor = { x: lie.x, z: lie.z, yaw: lie.yaw };
  d.at = at;
  d.slot = 0;
  return true;
}

/** (Sea 06b) Another ship is under way in her side's lane at her pier now (`berths.ts` `laneClear`): she waits. */
function laneBusy(st: State, d: Drawn): boolean {
  const b = d.berth;
  if (!b || !b.lie.side) return false;
  const moving: { id: number; side: 1 | -1 | 0 }[] = [];
  for (const o of st.ships.values()) {
    const ob = o.berth;
    if (o === d || !o.inLane || !ob) continue;
    if (Math.abs(ob.pier.x - b.pier.x) > 1e-6 || Math.abs(ob.pier.z - b.pier.z) > 1e-6 || ob.pier.dx !== b.pier.dx || ob.pier.dz !== b.pier.dz) continue;
    moving.push({ id: o.id, side: ob.lie.side });
  }
  return !laneClear(b.lie.side, d.id, moving);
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
  /** (Sea 06b) The first boat where she lies (she is drawn lying at her berth, but listed afloat only at the helm). */
  first: HullBox | null;
  /** (Sea 06b) The other craft lying still (a second or more: the trader's cog moored at the quay, …). */
  resting: HullBox[];
}

/** Her route's near end and whether she was robbed, from the realm (Home 18); a guard's are her trader's. */
interface Sent {
  from: string;
  robbed: boolean;
  /** Raiders lie alongside: she is held where she is. */
  held: boolean;
}

function stepShip(st: State, d: Drawn, rules: { state: string; route: string | null; yard: string }, sent: Sent, dt: number, signals: Signals, sea: Sea): void {
  const show = st.show!;
  // ── the model: her route, or where she lies ──
  const guards = rules.state === 'route' ? guardedBy(rules.route) : null;
  const lead = guards === null ? null : (st.ships.get(guards) ?? null);
  if (rules.state === 'route' && rules.route && (!d.ply || d.town !== rules.route || d.from !== sent.from)) {
    // Opened already on her route (never drawn yet): she starts from the quay.
    // (Sea 06b) Lying at her berth, drawn there: she casts off by her side's lane, once nobody is under way in it,
    // and joins her route from the lane's end.
    const berthed = !d.ply && !d.glide && !d.out && d.berth && d.moor && d.m[15] === 1 ? d.berth : null;
    const cast = berthed ? berthWayOut(berthed.pier, berthed.lie) : null;
    if (d.m[15] !== 1 && !d.glide) d.at = 'quay';
    d.retry -= dt;
    if (berthed && laneBusy(st, d)) d.retry = Math.max(d.retry, 0.25);
    if (d.retry <= 0) {
      const end = cast ? cast.lane(cast.length) : null;
      // (Home 18: sent anew while under way, from where she is; a guard waits till her trader's way is known.)
      const far = guards === null ? rules.route : lead?.guards === null && lead.ply ? lead.town : null;
      const side = guards === null ? 0 : lengthOf(d.kind).beam + lengthOf(lead?.kind ?? 'cog').beam + APART;
      const r = far === null ? null : makeRoute(show, sent.from, far, end ? { x: end.x, z: end.z, yaw: yawOf(end.heading) } : { x: d.x, z: d.z, yaw: d.yaw }, side);
      if (r) {
        d.route = r.route;
        d.join = d.at === 'quay' && !d.glide && !cast && !d.ply && sent.from === HOME && guards === null ? null : r.join;
        if (cast) d.out = { lane: cast.lane, length: cast.length, s: 0 };
        d.quay = guards === null ? r.quay : null;
        d.town = rules.route;
        d.from = sent.from;
        d.guards = guards;
        d.ply = new Ply(r.route.length, d.join?.length ?? 0);
        if (!d.join) d.ply.state = 'idle';
        const under = show.under?.[d.id];
        if (under !== undefined) {
          delete show.under![d.id];
          d.join = null;
          [d.ply.state, d.ply.p, d.ply.speed] = ['out', under, CRUISE];
        }
        d.moor = null;
        d.glide = null;
      } else d.retry = guards === null ? 10 : 0.5;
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
  if (d.ply && !d.out) {
    const unloading = d.crew.some((c) => c.task !== 'aboard');
    // (Home 18) Robbed: her deck bare, she makes for home and lies there till she is mended.
    if (sent.robbed && !d.robbed) d.ply.deck = 0;
    d.robbed = sent.robbed;
    if (sent.held) d.ply.speed *= Math.max(0, 1 - dt * 1.5);
    else if (guards !== null && d.ply.state !== 'joining' && lead?.ply) escortStep(d.ply, { p: lead.ply.state === 'joining' ? 0 : lead.ply.p, speed: lead.ply.state === 'joining' || lead.ply.lying ? 0 : lead.ply.speed }, dt);
    else {
      if (d.guards !== null && rules.state !== 'route' && d.ply.p > 0.02 && (d.ply.state === 'home' || d.ply.state === 'there')) d.ply.state = 'back';
      d.ply.step(dt, rules.state === 'route' && !sent.robbed, unloading, !!d.route?.walled);
    }
    const homeward = d.ply.state === 'idle' && rules.state !== 'route' && d.from !== HOME ? makeRoute(show, HOME, d.from, null) : null;
    if (homeward) {
      // (Home 18) Called home from a route between two other harbours: from its near end she sails on to her own quay.
      d.route = homeward.route;
      d.quay = null;
      d.town = null;
      d.from = HOME;
      d.ply = new Ply(homeward.route.length);
      [d.ply.state, d.ply.p, d.ply.lie] = ['back', 1, 0];
    } else if (d.ply.state === 'idle' && rules.state !== 'route') {
      // Home and idle: she makes her way from where she came in to lie at the quay, clear of the route's berth.
      d.ply = null;
      d.route = null;
      d.town = null;
      d.from = HOME;
      d.guards = null;
      d.moor = null;
      settle(st, d, rules.yard, 'quay', sea);
      if (d.moor) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
    }
  } else if (d.out) {
    // (Casting off: her route waits for her at the lane's end.)
  } else if (!d.moor && !d.glide) {
    // (Sea 06b) Not in the first moments: every other craft afloat known first, so she never lies on one.
    if (st.age >= SETTLE_AFTER && !layAgain(st, d, rules.yard, sea)) {
      settle(st, d, rules.yard, show.lying[d.id] ?? 'yard', sea);
      // (Sea 47: an older save's, laid as it always was, and kept there from now on.)
      if (d.moor && !battlePose(st.stage, d.id)) keepPlace(show, d);
    }
  }
  else if (d.glide && !d.moor) settle(st, d, rules.yard, 'yard', sea);
  else if (d.moor && !d.glide && d.m[15] === 1 && sea.resting.length) {
    // (Sea 06b) Another craft has come to lie where she lies (the trader's cog moored at the quay after her): she
    // finds her berth again, clear of it, and makes her way there.
    const [long, beam] = hullOf(d.kind);
    const me: HullBox = { x: d.moor.x, z: d.moor.z, heading: headingOf(d.moor.yaw), long, beam };
    if (sea.resting.some((h) => hullsWithin(me, h, LIE_GAP / 2))) {
      d.moor = null;
      settle(st, d, rules.yard, d.at === 'yard' ? 'yard' : 'quay', sea);
      if (d.moor) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
    }
  }
  // (Sea 19c) An idle ship never lies in anything built on the water: as a save opens (her mooring found again from
  // her yard or the quay, where a pier may now stand) and whenever something new is built (the voyage's solid laid
  // again), her mooring is moved out to open water, and she glides there if she is drawn already.
  if (d.moor && !d.ply && sea.solid && d.clearOf !== sea.solid) {
    d.clearOf = sea.solid;
    // (Sea 22b) Moved out to where no sister lies either: `nearestClear` reads only what is built and land.
    const out = clearMooring(d.moor, d.kind, sea.solid);
    const m = out !== d.moor ? apart(st, d, out, sea) : out;
    if (m !== d.moor) {
      // (Moved out of something built: no longer at her berth.)
      d.berth = null;
      d.way = null;
      // (Sea 22b) Drawn already where she was: not at the world's corner, where she waits before she first lies.
      if (d.m[15] === 1 && !d.glide && (d.x !== 0 || d.z !== 0)) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
      d.moor = m;
    }
  }

  // ── where she is drawn ──
  // Battle (Stage 5a, marked): at sea with the fleet she is where the battle has her; let go, she glides to her mooring.
  const battle = battlePose(st.stage, d.id);
  if (battle) {
    d.battled = true;
    // (Sea 48) Called off her route where she was and sent home by herself: the route's way is hers no more, and a berth
    // is found for her to come to.
    if (d.ply && rules.state !== 'route') {
      d.ply = d.route = d.join = d.town = d.guards = d.moor = d.out = d.glide = null;
      d.from = HOME;
      settle(st, d, rules.yard, 'quay', sea);
    }
  }
  else if (d.battled) {
    d.battled = false;
    // (Sea 47) Her old place taken while she was away: another is found, and whoever lies there stays.
    if (d.moor && !placeFree(st, d, d.moor, sea)) {
      d.moor = null;
      settle(st, d, rules.yard, d.at, sea);
    }
    if (d.moor) d.glide = { from: { x: d.x, z: d.z, yaw: d.yaw }, t: 0 };
  }
  d.sink = battle?.sink ?? 0;
  const wasInLane = d.inLane;
  d.inLane = false;
  const helm = battle;
  let want: Pose;
  let sailing = false;
  let kept = false;
  if (helm) d.leg = null;
  if (helm) {
    want = { x: helm.x, z: helm.z, yaw: (helm.heading * Math.PI) / 180 + Math.PI };
    sailing = !helm.furl && (Math.abs(helm.speed) > 0.15 || helm.throttle !== 0);
    d.speed = helm.speed;
  } else if (d.ply && !d.out) {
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
  } else if (d.out) {
    // (Sea 06b) Casting off: sideways off her berth into the fairway, then stern first along it to the lane's end.
    const o = d.out;
    o.s = Math.min(o.length, o.s + dt * CAST_PACE * Math.min(1, 0.35 + o.s));
    const k = keptOn(d, o, o.lane, o.length, o.s, dt, sea, Infinity);
    if (k.held) o.s = k.s;
    // (Sea 47) A ship lies moored across her lane: out to its end another way, clear of her.
    d.shut = k.held ? (d.shut ?? 0) + dt : 0;
    if (d.shut > SHUT_AFTER) {
      d.shut = 0;
      const end = o.lane(o.length), way = wayOff(k.pose, { x: end.x, z: end.z, yaw: yawOf(end.heading) }, hullOf(d.kind), sea.hulls.filter((h) => h.what !== `ship:${d.id}`), sea.solid);
      if (way) d.out = { lane: way.lane, length: way.length, s: 0 };
    }
    want = k.pose;
    kept = true;
    sailing = o.s > 0.3;
    d.speed = CAST_PACE;
    d.inLane = true;
    if (o.s >= o.length - 1e-3) {
      d.out = null;
      d.berth = null;
      d.inLane = false;
    }
  } else if (d.glide && d.moor && d.berth) {
    // (Sea 06b) To her berth: to the lane's end, then up the fairway and in sideways; she waits short of the lane
    // while another ship is under way in it.
    d.way ??= berthWayIn(d.glide.from, d.berth.pier, d.berth.lie);
    const way = d.way;
    const T = Math.max(GLIDE, way.length / IN_PACE);
    const next = easeInOut(Math.min(1, (d.glide.t + dt) / T)) * way.length;
    if (wasInLane || next < way.laneFrom || !laneBusy(st, d)) d.glide.t += dt;
    const k = Math.min(1, d.glide.t / T);
    const s = easeInOut(k) * way.length;
    const kk = keptOn(d, d.glide, way.lane, way.length, s, dt, sea, Infinity);
    if (kk.held) d.glide.t = Math.min(d.glide.t - dt, T - 1e-6);
    // (Sea 47) A ship lies moored across the lane: in by the open water, not by it.
    d.shut = kk.held ? (d.shut ?? 0) + dt : 0;
    if (d.shut > SHUT_AFTER) {
      d.shut = 0;
      d.berth = d.way = null;
      d.glide = { from: kk.pose, t: 0 };
    }
    want = kk.pose;
    kept = true;
    sailing = k > 0.05 && k < 0.8;
    d.speed = way.length / T;
    d.inLane = kk.s >= way.laneFrom - 0.5;
    if (d.glide && d.berth && d.glide.t >= T) {
      d.glide = null;
      d.way = null;
      d.inLane = false;
      keepPlace(show, d);
    }
  } else if (d.glide && d.moor) {
    d.glide.t += dt;
    const k = Math.min(1, d.glide.t / GLIDE);
    const e = easeInOut(k);
    const f = d.glide.from;
    // A gentle arc out and round, her sail set while she makes her way.
    want = { x: f.x + (d.moor.x - f.x) * e, z: f.z + (d.moor.z - f.z) * e, yaw: f.yaw + angleTo(f.yaw, d.moor.yaw) * easeInOut(Math.min(1, k * 1.25)) };
    sailing = k > 0.08 && k < 0.85;
    d.speed = hyp(d.moor.x - f.x, d.moor.z - f.z) / GLIDE;
    // (Sea 18) Kept off every other hull on her way to her mooring; held, her glide waits (its clock stands).
    const length = hyp(d.moor.x - f.x, d.moor.z - f.z);
    if (length > 0.5) {
      const m = d.moor;
      const by = d.glide.by;
      const lane: Lane = by?.lane ?? ((s) => {
        const u = Math.max(0, Math.min(1, s / length));
        return { x: f.x + (m.x - f.x) * u, z: f.z + (m.z - f.z) * u, heading: headingOf(f.yaw + angleTo(f.yaw, m.yaw) * easeInOut(Math.min(1, u * 1.25))) };
      });
      const all = by?.length ?? length;
      const kk = keptOn(d, d.glide, lane, all, e * all, dt, sea, Infinity);
      // (Held at the very end too: her glide is not over until she lies at her mooring.)
      if (kk.held) d.glide.t = Math.min(d.glide.t - dt, GLIDE - 1e-6);
      want = kk.pose;
      kept = true;
      // (Sea 40) The ironclad, too long to swing past a ship lying off the yard: held, she finds a way clear of it, or lies here.
      d.glide.held = kk.held ? (d.glide.held ?? 0) + dt : 0;
      if (d.glide.held > (d.kind === 'ironclad' || d.kind === 'carrier' ? OFF_AFTER : SHUT_AFTER)) {
        const from = { x: want.x, z: want.z, yaw: want.yaw };
        const way = wayOff(from, m, hullOf(d.kind), sea.hulls.filter((h) => h.what !== `ship:${d.id}`), sea.solid);
        if (way) d.glide = { from, t: 0, by: way };
        else [d.moor, d.glide] = [from, { from, t: GLIDE }];
      }
    }
    if (d.glide.t >= GLIDE) {
      d.glide = null;
      keepPlace(show, d);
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
  if (lying && f && hyp(f.x - d.x, f.z - d.z) > FAR && d.m[15] === 1) return;
  const w = signals.wind(d.x, d.z);
  const sin = Math.sin(d.yaw), cos = Math.cos(d.yaw);
  // (Slice 05b) A sails moment lets her canvas fall where she lies, to show it larger.
  d.body.setAll(Math.max(sailing ? 1 : 0, d.dress?.sailOut() ?? 0));
  d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, SHIPS.sailTime);
  const way = Math.min(1, d.speed / 2);
  swellAt(signals.time.seconds, (d.id * 0.137) % 1, (d.body.rig.bow - d.body.rig.stern) * 0.35 * d.scale, w.strength * (1 + way), d.swell);
  joltOf(st.stage, d.x, d.z, signals.time.seconds, d.swell); // (Fighting 19) a hit shakes her
  // (Sea 30) Rough water: big swells pitch, roll and heave her (not eased by `calm`: added after it).
  const seas = roughSwellOf(st.stage, d.x, d.z, signals.time.seconds);
  // (Fighting 25) A wonder's great wave: she climbs it end on, or it rolls her.
  const crest = waveSwellOf(st.stage, d.x, d.z, d.yaw);
  const calm = (lying ? 0.45 : 0.6) * (isBoat(d.kind) ? MOVES[d.kind].swell : 1);
  const boat = isBoat(d.kind) && !d.sink ? (d.boat ??= new BoatMotion(st.stage, d.kind)) : null;
  const dive = d.kind === 'submersible' ? diveOf(st.stage, d.id) : 0;
  boat?.step({ x: d.x, z: d.z, yaw: d.yaw, speed: d.speed, canvas: d.body.canvas, dive }, w, dt);
  const heel = boat ? boat.heel : -0.05 * Math.min(1, w.strength) * d.body.canvas * (w.dirX * cos - w.dirZ * sin);
  // (Battle, marked: a ship going down settles by the stern and lists, under the water, never shrunk.)
  const sk = d.sink ?? 0;
  // (Look 10) The carrier has a way of her own (../fighting/carrier/end.ts).
  const lie = d.kind === 'carrier' && sk > 0 ? lieOf(sk) : null, down = lie ? lie.drop : sk * sk * 3.2, tips = lie ? lie.pitch : -sk * 0.3, lists = lie ? lie.roll : sk * (battle?.list ?? 1) * 0.45;
  // (Fighting 06c) Her drawing laid so its hull's middle is where she is: the rules' rectangle (`hullOf`) covers it.
  const mid = hullMiddleOf(d.kind), dx = d.x - sin * mid, dz = d.z - cos * mid;
  // (Slice 05) Her upgrades: iron bands, guns over her rails, her canvas larger. (05b) A level bought is a moment on
  // her: her hull kicked, the part growing in (./dress.ts).
  const up = levelsOn(st.stage, d.id);
  d.dress ??= new Dress(st.stage, rigHull(d.body.rig));
  // (Fighting 44) Her upgrade of guns is a tube more in her fan: no cannon on her rail.
  d.dress.set(hasTubes(d.kind) && up.guns ? { ...up, guns: 0 } : up, dt);
  const kick = d.dress.kick();
  d.change ??= new ItemChange();
  const turned = d.change.step(st.stage, d.body, d.id, d.m, dt);
  d.body.recloth(canvasOn(st.stage, d.id)); // (Sea 42) a treasure's canvas on the ship she steers
  fly(dx, SEA_Y + (boat?.rise ?? 0) - dive * DIVE_DEPTH + d.swell.heave * calm + seas.heave + crest.heave - down + kick.heave * d.scale + turned.heave, dz, d.yaw, d.swell.pitch * calm + seas.pitch + crest.pitch - (boat ? boat.bow : way * 0.02) + tips + kick.pitch, d.swell.roll * calm + seas.roll + crest.roll + heel + lists + kick.roll + turned.roll, d.scale, d.m);
  if (d.kind === 'carrier' && battle) carrierAt(st.stage, d.id, d.m, sk);
  d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), d.scale);
  d.dress.pose(d.m);
  // (Look 01) Her canvas grown by the dress, and filling, breathing and luffing with the wind and her way (./billow.ts).
  billowSails(d.body, d.m, d.dress.sail(up.sails), w.dirX * sin + w.dirZ * cos, w.strength, way, dt, signals.time.seconds, d.id);
  const mast = d.body.rig.masts[0];
  // (Over her mast without the swell: the card over her follows her, never her bob or heel.)
  fly(dx, SEA_Y, dz, d.yaw, 0, 0, d.scale, STEADY);
  const top = mulInto(st.m3, STEADY, place(0, mast ? mast.head + 0.3 : 3, 0, 0, 1, 1, 1, st.m2));
  d.top = { x: top[12]!, y: top[13]!, z: top[14]! };
  // Her wake as she makes way.
  const moved = hyp(d.x - d.lastX, d.z - d.lastZ);
  d.lastX = d.x;
  d.lastZ = d.z;
  if (!boat && !rough() && d.speed > 0.3) {
    d.wake += moved;
    if (d.wake >= 1.2 * capFor(1, 2, 2)) {
      d.wake = 0;
      shipWake(st.stage, d.x, d.z, d.yaw, drawnHullOf(d.kind)[0] * d.scale, way);
    }
  }
  if (sk === 0 && (d.kind === 'ironclad' || (boat && d.body.rig.funnel))) stepFunnels(st, d, dt, lying, w);
  stepDeck(st, d);
  stepCrew(st, d, dt);
}

/** (Sea 40) Smoke from her ironclad's two funnels in turn: a line of it astern under way, a wisp at her berth. */
function stepFunnels(st: State, d: Drawn, dt: number, lying: boolean, wind: { dirX: number; dirZ: number; strength: number }): void {
  d.smoke -= dt;
  if (d.smoke > 0) return;
  d.smoke = (lying ? FUNNEL.lying : FUNNEL.way) / 2;
  if (!smokeSeen(d.x, d.z)) return;
  // (Sea 43) A Boatyard's steamer has one, and smaller.
  const one = d.kind === 'ironclad' ? null : d.body.rig.funnel;
  funnels ??= ironFunnels(IRON_LOOK.ironclad, 'ironclad');
  const p = onHull(d, one ?? funnels[d.puffs % funnels.length]!);
  smokePuff(st.stage, p.x, p.y, p.z, wind, d.puffs++, FUNNEL.size * (lying ? 0.6 : 1) * (one ? 0.7 : 1), FUNNEL.rise, FUNNEL.life);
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
      const dd = hyp(dx, dz);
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
  const rl = hyp(rx, rz) || 1;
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
  return tries.sort((a, b) => hyp(a.x - shore.x, a.z - shore.z) - hyp(b.x - shore.x, b.z - shore.z))[0]!;
}

// ───────────────────────────────────────────────────────────────── system ──

function releaseShip(d: Drawn): void {
  d.body.release();
  d.boat?.release();
  d.dress?.release();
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
    const st: State = { stage: ctx.stage, shape: null, paths: new Paths(), dressing: null, pathsFor: null, show: null, ships: new Map(), stack: null, m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0), still: new Map(), age: 0 };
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
    const sent = new Map((director.ships.some((s) => s.state === 'route') ? ((empireOf(ctx.stage) as Partial<Empire> | null)?.realm?.routes() ?? []) : []).map((r) => [r.ship, r]));
    const e = empireOf(ctx.stage), raid = e ? contentOf(e, routeRaid)?.raider : null;
    const held = raid?.phase === 'alongside' ? raid.ship : null;
    const seen = new Set<number>();
    // (Sea 18) Every craft afloat this frame, as the voyage has them (hers as drawn), and land: what her ships keep off.
    const v = seaOf(ctx.stage)?.voyage;
    let hulls: Afloat[] = v && typeof v.afloat === 'function' ? v.afloat() : [];
    const b = v?.boat;
    const first = v && b && v.craft?.kind === 'first' && !hulls.some((h) => h.what === 'first') ? { x: b.x, z: b.z, heading: b.heading, long: HULL[0], beam: HULL[1] } : null;
    st.age += dt;
    // (Sea 06b) Which of the others have lain still a second or more.
    let resting: HullBox[] = [];
    const live = new Set<string>();
    for (const h of hulls) {
      if (h.what.startsWith('ship:')) continue;
      live.add(h.what);
      const was = st.still.get(h.what);
      const t = was && hyp(h.x - was.x, h.z - was.z) < 0.02 ? was.t + dt : 0;
      st.still.set(h.what, { x: h.x, z: h.z, t });
      // (Sea 47: her first boat moored beside one of hers is no reason for that one to move.)
      if (t >= 1 && h.what !== 'first') resting.push(h);
    }
    for (const k of [...st.still.keys()]) if (!live.has(k)) st.still.delete(k);
    // (Fighting 48) A carrier on the slip is longer than it: her ships at anchor make room for her, and for her launch.
    for (const s of director.ships) {
      const lane = s.kind === 'carrier' && (s.state === 'building' || director.onSlip(s.id)) ? slipLane(st, s.yard, s.kind) : null;
      if (lane) [hulls, resting] = [[...hulls, { what: `slip:${s.id}`, ...lane }], [...resting, lane]];
    }
    const sea: Sea = { hulls, solid: v?.solid ?? null, first, resting };
    for (const s of director.ships) {
      if (s.state === 'building' || director.onSlip(s.id)) continue;
      seen.add(s.id);
      let d = st.ships.get(s.id);
      if (!d) st.ships.set(s.id, (d = newDrawn(st, s.id, s.kind)));
      const guarded = guardedBy(s.route), way = sent.get(guarded ?? s.id);
      stepShip(st, d, s, { from: way?.from ?? HOME, robbed: guarded === null && (way?.robbed ?? 0) > 0, held: held !== null && held === (guarded ?? s.id) }, dt, signals, sea);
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
