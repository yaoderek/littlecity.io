// Settlers arriving (design 7.3), as it is seen. Owner: Town.
//
// On each `settlers` event a skiff comes in out of the mist under sail to the landing's shore (a pier's
// head when the town has one near the landing): its people sit in it with their bundles; at the shore
// they stand and step off one by one, and walk with their bundles to the town's homes, and go in at the
// doors. The boatman stays aboard; the skiff backs off, turns, and sails back out into the mist, and is
// let go only far out in it. Nobody appears or vanishes in the open.
//
// Round A (discovery-a proposal 7(a), "the boats are seen"): on the rules' `boat` event the skiff's sail
// shows at the edge of the light and she comes in over `landsIn` seconds, landing inside the light on the
// beach nearest the newest home (never out of frame of the landing unless that home is). The rules count her
// people when she lands (`settlers`); the interface's People count leaves out those still aboard
// (`aboardOn`), so it ticks up as each steps onto the sand. A `settlers` with no `boat` before it (older rules)
// launches a skiff from far out as before.
//
// Sea 23 (Derek, 2026-12-15: "it phases through everything. It doesn't even sail like a normal boat does"): she sails
// as the town's other craft do. Her way in is laid round whatever is solid on the water (land, a pier, a quay, a span:
// the trader's `SeaRoute.round`, Sea 19b), and the Keeper (Sea 18) takes her round or holds her clear of every hull
// afloat (her boat lying at her berth too); her bow comes round at a boat's rate, she eases up to the sand, heels a
// little to the wind and out of a turn, and leaves rings of wake. Going, she backs off, comes about as she gathers way
// and sails out along her way. A shore for her is never beside a dock (`findLandfall`: a block on the water is no water).
//
// Caps: skiffs at sea at once 2 (1 at the rough levels; more wait their turn); people drawn per skiff 6
// (4 on a phone, 3 at the rough levels: the counts already hold the rest).

import { CELL_H, DIR4, key, keyX, keyY, keyZ, SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { SKIFF_SEATS, skiffMesh } from '@/parts/lights/landfall';
import { hullOf, type Afloat, type HullBox } from '@/empire/voyage/sailing';
import { Keeper, laneOf } from '@/empire/voyage/keepoff';
import { wakeRing } from '@/life/boats/afloat';
import { SeaRoute } from './towns/trader';
import { seaOf } from './sea/show';
import { rough } from './view';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import { easeOut } from '../motion/ease';
import { fly } from '../motion/pose';
import { onTwos } from '../motion/twos';
import { nodeCentre } from '../people/walk';
import { empireOf, landingOf, type TownEmpire } from './empire';
import { clearLandOf } from './shore/clear';
import { takePromised, type BowLamp } from './shore/promised';
import { groundY, isLand, Paths, type P2 } from './paths';
import { capFor } from './view';
import { Walker, type Pt } from './walker';

/** How far out in the mist a skiff comes from and goes back to (columns). */
export const FAR = 30;
/** Shores tried for a way in before a landing is said to have none. */
const TRIES = 24;
/** Sailing speed, columns a second. */
const SPEED = 1.6;
/** (Home 06a) Seconds a boat's people stand on the sand with their bundles, all of them off, before they go up to their doors; and how far apart they stand (columns). */
export const STAND = 2.4;
const STAND_APART = 0.5;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** (Sea 23) Her rectangle on the water (the skiff mesh is about 1.9 long), as the Keeper and the laying round take it. */
export const SKIFF_LONG = 2;
export const SKIFF_BEAM = 0.8;
/** (Sea 23) How quickly her bow comes round to her way (the Keeper's turn, 1/s), how she gathers way going out (columns/s²), how far she backs off the sand. */
const TURN = 1.4;
const GATHER = 0.6;
const BACK = 1.2;
const M = new Array<number>(16).fill(0);

/** Where a skiff comes to: its berth in the water, its heading there, and the shore point people step onto. */
export interface Landfall {
  berth: P2;
  yaw: number;
  shore: Pt;
  /** Out in the mist where it comes from and goes back to. */
  far: P2;
}

/**
 * Where skiffs come in for a landing (pure): a land column at the lowest level beside the water, near the
 * cove, a little apart from the wreck; the berth just off it; the way in a straight run of open water from
 * FAR columns out (the bearing nearest straight out to sea that is clear all the way). `ok(x, z)`: the shore
 * column may be used (Round A: inside the light, within frame of the landing); `r` how far round `cove` to look.
 * Home 05b: where the shore nearest the cove has no way in (the cove's head is a stream), the next that has
 * one is taken: the nearest `side` when one is given (the fire: the town's own bank), else the next nearest the cove.
 */
export function findLandfall(shape: ShapePlan, cove: P2, avoid: P2 | null, ok: (x: number, z: number) => boolean = () => true, r = 9, side: P2 | null = null): Landfall | null {
  // (Sea 23) A dock, a pier or a quay on the water is no water for her: she never lands beside one nor comes in through it.
  const blocks = shape.world.blocks;
  const water = (x: number, z: number): boolean => !isLand(shape, x, z) && !blocks.has(key(Math.floor(x), 0, Math.floor(z)));
  const found: { x: number; z: number; d: number; dir: number }[] = [];
  const cx = Math.floor(cove.x), cz = Math.floor(cove.z);
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx, z = cz + dz;
      if (!isLand(shape, x + 0.5, z + 0.5) || groundY(shape, x + 0.5, z + 0.5) > CELL_H + 1e-6) continue;
      if (avoid && Math.hypot(x + 0.5 - avoid.x, z + 0.5 - avoid.z) < 2.2) continue;
      if (!ok(x, z)) continue;
      for (let d = 0; d < 4; d++) {
        const [ax, az] = DIR4[d]!;
        if (!water(x + ax + 0.5, z + az + 0.5) || !water(x + 2 * ax + 0.5, z + 2 * az + 0.5)) continue;
        found.push({ x, z, d: Math.hypot(dx, dz), dir: d });
      }
    }
  }
  // The nearest the cove that has a way in (Home 05b: where the cove's head is a stream the nearest shore
  // has none, and no boat ever came). A shore beside one that had no way in is passed over, and at most
  // TRIES are tried.
  found.sort((a, b) => a.d - b.d);
  if (side && found.length > 1) {
    const from = (f: { x: number; z: number }): number => Math.hypot(f.x + 0.5 - side.x, f.z + 0.5 - side.z);
    const rest = found.slice(1).sort((a, b) => from(a) - from(b));
    found.length = 1;
    found.push(...rest);
  }
  const failed: { x: number; z: number }[] = [];
  for (const best of found) {
    if (failed.length >= TRIES) break;
    if (failed.some((f) => Math.abs(f.x - best.x) + Math.abs(f.z - best.z) <= 2)) continue;
    const [ax, az] = DIR4[best.dir]!;
    const shore = { x: best.x + 0.5 + ax * 0.35, y: CELL_H + 0.02, z: best.z + 0.5 + az * 0.35 };
    const berth = { x: best.x + 0.5 + ax * 1.5, z: best.z + 0.5 + az * 1.5 };
    // The way out: the bearing nearest straight out from the shore with open water all the way.
    const out = Math.atan2(ax, az);
    for (let k = 0; k <= 18; k++) {
      const a = out + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 18);
      const sx = Math.sin(a), sz = Math.cos(a);
      let clear = true;
      for (let s = 1; s <= FAR && clear; s += 0.5) clear = water(berth.x + sx * s, berth.z + sz * s) && water(berth.x + sx * s + sz * 0.8, berth.z + sz * s - sx * 0.8) && water(berth.x + sx * s - sz * 0.8, berth.z + sz * s + sx * 0.8);
      if (!clear) continue;
      // It comes in bow first: heading from far to the berth.
      return { berth, yaw: a + Math.PI, shore, far: { x: berth.x + sx * FAR, z: berth.z + sz * FAR } };
    }
    failed.push(best);
  }
  return null;
}

interface Passenger {
  w: Walker;
  seat: number;
  /** 'aboard' → 'ashore' (walking to the shore point) → 'home' (walking to a door) → 'in'. */
  at: 'aboard' | 'ashore' | 'home' | 'in';
  door: Pt | null;
}

interface Skiff {
  /** Where this one comes in (Round A: the beach nearest the newest home). */
  lf: Landfall;
  /** Sailing speed for this one: set so she lands `landsIn` seconds after her sail shows. */
  speed: number;
  /** People she brings (the rules' n), whether the rules have counted them yet (`settlers`), and how many are ashore. */
  owed: number;
  counted: boolean;
  stepped: number;
  hull: InstanceHandle;
  boatman: Walker;
  people: Passenger[];
  /** 'in' sailing in, 'off' people stepping off, 'out' going back, 'gone'. */
  phase: 'in' | 'off' | 'out' | 'gone';
  /** Distance along the way in (0 far out, FAR at the berth). */
  s: number;
  wait: number;
  /** (Home 06a) Seconds her people have stood on the sand, all of them off. */
  stood: number;
  x: number;
  z: number;
  yaw: number;
  seed: number;
  turn: number;
  /** Home 05b: she is the boat that was promised, and this is her bow lantern (posed with her hull, let go with her). */
  lamp?: BowLamp;
  /** (Sea 23) Her way in, straight from far out to the berth; as laid round what is solid now; the Keeper that sails her on it. */
  way: SeaRoute;
  laid: SeaRoute | null;
  keep: Keeper | null;
  /** (Sea 23) Her way through the water now (columns a second), her yaw a frame ago, her heel as drawn, wake laid since the last ring. */
  v: number;
  lastYaw: number;
  heel: number;
  wake: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  off: (() => void) | null;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  paths: Paths;
  landfall: Landfall | null;
  /** The landfall was worked out for this shape. */
  for: ShapePlan | null;
  skiffs: Skiff[];
  /** Arrivals waiting for a skiff (people each; `boat`: due in `landsIn` s, not yet counted by the rules). */
  queue: { n: number; landsIn: number | null; counted: boolean }[];
  /** Settlers sent to each home this session (spread them over the homes). */
  sent: Map<StructureId, number>;
  seq: number;
  /** Arrived and gone in (tests). */
  housed: number;
}

/** The skiff's pose on its way: far → berth is s from 0 to FAR. */
function poseAt(lf: Landfall, s: number): { x: number; z: number } {
  const u = Math.max(0, Math.min(1, s / FAR));
  return { x: lf.far.x + (lf.berth.x - lf.far.x) * u, z: lf.far.z + (lf.berth.z - lf.far.z) * u };
}

/** The homes' doors (outside step and threshold), nearest the shore first, the least sent-to first. */
function homeDoor(st: State, from: P2): Pt | null {
  const nav = st.dressing?.nav, shape = st.shape;
  if (!nav || !shape) return null;
  let best: { sid: StructureId; door: Pt; score: number } | null = null;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house') continue;
    for (const di of nav.doorsOf.get(s.id) ?? []) {
      const d = nav.doors[di]!;
      if (d.node < 0 || d.hatch) continue;
      const o = nodeCentre(nav, d.node);
      const score = Math.hypot(o.x - from.x, o.z - from.z) + (st.sent.get(s.id) ?? 0) * 12;
      if (!best || score < best.score) {
        const c = d.cell;
        best = { sid: s.id, score, door: { x: (o.x + keyX(c) + 0.5) / 2, y: keyY(c) * CELL_H + 0.02, z: (o.z + keyZ(c) + 0.5) / 2 } };
      }
    }
  }
  if (!best) return null;
  st.sent.set(best.sid, (st.sent.get(best.sid) ?? 0) + 1);
  return best.door;
}

/** The newest house of the town (its newest block), where the newest settlers are bound: its door's outside, or null. */
function newestHome(st: State): P2 | null {
  const nav = st.dressing?.nav, shape = st.shape;
  if (!nav || !shape) return null;
  let best: { at: P2; seq: number } | null = null;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house') continue;
    let seq = -1;
    for (const c of s.cells) seq = Math.max(seq, shape.world.blocks.get(c)?.seq ?? -1);
    const di = (nav.doorsOf.get(s.id) ?? []).find((i) => nav.doors[i]!.node >= 0 && !nav.doors[i]!.hatch);
    if (di === undefined) continue;
    if (!best || seq > best.seq) best = { at: nodeCentre(nav, nav.doors[di]!.node), seq };
  }
  return best?.at ?? null;
}

/** Columns from the fire within which a landing is in frame of the landing's own view. */
export const IN_FRAME = 14;

/**
 * Where a skiff bound for `home` comes in (Round A): the beach nearest the home, inside the light; within
 * frame of the landing unless the home itself is not. Else the landing's own.
 */
export function landfallFor(shape: ShapePlan, home: P2 | null, fire: P2 | null, clear: ((x: number, z: number) => boolean) | null, fallback: Landfall | null, avoid: P2 | null): Landfall | null {
  if (!home) return fallback;
  const homeFar = !fire || Math.hypot(home.x - fire.x, home.z - fire.z) > IN_FRAME;
  const ok = (x: number, z: number): boolean => (!clear || clear(x, z)) && (homeFar || !fire || Math.hypot(x + 0.5 - fire.x, z + 0.5 - fire.z) <= IN_FRAME);
  return findLandfall(shape, home, avoid, ok, 12) ?? fallback;
}

/** Seconds to sail in from `s` to the berth at speed 1 (it eases in over the last few columns). */
export function sailTime(s: number): number {
  let t = 0;
  for (let u = s; u < FAR; u += 0.05) t += 0.05 / Math.max(0.18, Math.min(1, (FAR - u) / 4));
  return t;
}

/** Where on her way in a skiff's sail shows at the edge of the light: just past the light's reach from the fire. */
export function showFrom(lf: Landfall, fire: P2 | null, reach: number): number {
  if (!fire) return 0;
  for (let s = 0; s < FAR - 2; s += 0.25) {
    const p = poseAt(lf, s);
    if (Math.hypot(p.x - fire.x, p.z - fire.z) <= reach + 1.5) return Math.max(0, s - 0.5);
  }
  return Math.max(0, FAR - 6);
}

function launch(st: State, q: { n: number; landsIn: number | null; counted: boolean }): void {
  const fire = landingOf(st.stage)?.fire ?? null;
  const fireC = fire ? { x: fire.x + 0.5, z: fire.z + 0.5 } : null;
  // Home 05b: a boat promised on the first night lies out there already (src/life/lights/shore/lantern.system.ts).
  // She is the boat the rules have sent (for an empty home, or for the bed the fire's fourth survivor was
  // owed): she comes in from where she lies, with whom she has aboard.
  const waiting = takePromised<Landfall>(st.stage);
  const lf = waiting?.run ?? (q.landsIn !== null ? landfallFor(st.shape!, newestHome(st), fireC, clearLandOf(st.stage), st.landfall, null) : null) ?? st.landfall!;
  // Timed: her sail shows at the edge of the light and she lands `landsIn` seconds later.
  const s0 = waiting ? waiting.s : q.landsIn !== null ? showFrom(lf, fireC, (st.empire as { fire?: { reach: number } } | null)?.fire?.reach ?? 10) : 0;
  const speed = q.landsIn !== null ? sailTime(s0) / Math.max(1, q.landsIn) : SPEED;
  const n = q.n;
  const seed = ++st.seq;
  const hull = waiting?.hull ?? st.stage.spawnMesh(skiffMesh(), HIDDEN);
  const boatman = waiting?.boatman ?? new Walker(st.stage, st.seed + 7919 * seed, 0);
  boatman.still = 'sit';
  // (Nobody is added to the promised boat as she lies in sight: the last ashore brings the rest of the count.)
  const shown = waiting ? waiting.people.length : Math.min(n, capFor(6, 4, 3), SKIFF_SEATS.length - 1);
  const people: Passenger[] = [];
  for (let i = 0; i < shown; i++) {
    const w = waiting?.people[i] ?? new Walker(st.stage, st.seed + 104729 * seed, i + 1, rand(seed, 'child', i) < 0.2);
    w.still = 'sit';
    if (!waiting?.people[i]) w.load = rand(seed, 'bundle', i) < 0.7 ? 'sack' : 'crate';
    people.push({ w, seat: i, at: 'aboard', door: null });
  }
  const p0 = poseAt(lf, s0);
  st.skiffs.push({ lf, speed, owed: n, counted: q.counted, stepped: 0, hull, boatman, people, phase: 'in', s: s0, wait: 0, stood: 0, x: p0.x, z: p0.z, yaw: lf.yaw, seed, turn: 0, lamp: waiting?.lamp, way: new SeaRoute([lf.far, lf.berth], false), laid: null, keep: null, v: speed, lastYaw: lf.yaw, heel: 0, wake: 0 });
}

/** (Sea 23) Every other hull afloat she keeps off: the voyage's craft, and her boat lying idle at her berth (drawn there). */
function hullsFor(st: State): HullBox[] {
  const v = seaOf(st.stage)?.voyage;
  if (!v || typeof v.afloat !== 'function') return [];
  const out: Afloat[] = v.afloat();
  if (v.repaired && !out.some((h) => h.what === 'first')) {
    const [long, beam] = hullOf('first');
    out.push({ what: 'first', x: v.first.x, z: v.first.z, heading: v.first.heading, long, beam });
  }
  return out;
}

/** (Sea 23) Her way as laid round what is solid on the water now (itself where her hull fits all along it). */
function wayOf(st: State, k: Skiff): SeaRoute {
  const solid = seaOf(st.stage)?.voyage.solid ?? null;
  return SeaRoute.round(k.way, solid, SKIFF_LONG, SKIFF_BEAM);
}

/**
 * (Sea 23) A frame of her sailing along `route` toward `want` columns along it, by the Keeper (round or clear of every
 * hull, her bow brought round at TURN): where she lies now. `back`: going out, her bow away from the shore.
 */
function sailOn(st: State, k: Skiff, route: SeaRoute, want: number, dt: number, back: boolean): void {
  const lane = laneOf(route, 0, back);
  if (!k.keep) k.keep = new Keeper(SKIFF_LONG, SKIFF_BEAM, lane, k.s, ((k.yaw * 180) / Math.PI + 180 + 360) % 360);
  if (k.laid !== route) {
    k.keep.onto(Math.max(0, Math.min(route.length, k.s)));
    k.laid = route;
  }
  const kept = k.keep.step(lane, route.length, Math.max(0, Math.min(route.length, want)), dt, hullsFor(st), seaOf(st.stage)?.voyage.solid ?? null, TURN);
  if (kept.held) k.v *= 0.5;
  k.s = kept.s;
  k.x = kept.x;
  k.z = kept.z;
  k.yaw = ((kept.heading - 180) * Math.PI) / 180;
}

/** Seat i of a skiff at (x, z, yaw): world point (the walker sits on the thwart). */
function seatAt(k: Skiff, i: number): Pt {
  const [sx, sz] = SKIFF_SEATS[i] ?? [0, -0.6];
  const c = Math.cos(k.yaw), s = Math.sin(k.yaw);
  return { x: k.x + c * sx + s * sz, y: SEA_Y + 0.1, z: k.z - s * sx + c * sz };
}

function stepSkiff(st: State, k: Skiff, dt: number, seconds: number): void {
  const lf = k.lf;
  const wasX = k.x, wasZ = k.z;
  k.lastYaw = k.yaw;
  if (k.phase === 'in') {
    // Easing in over the last few columns: she glides up to the shore and stops. (Sea 23: along her way laid round
    // what is solid, and round or clear of every hull.)
    const route = wayOf(st, k);
    const end = route.length;
    const left = end - k.s;
    k.v = k.speed * Math.max(0.18, Math.min(1, left / 4));
    sailOn(st, k, route, Math.min(end, k.s + dt * k.v), dt, false);
    if (k.s >= end - 1e-3) {
      k.phase = 'off';
      k.wait = 0.8;
      k.v = 0;
    }
  } else if (k.phase === 'off') {
    k.wait -= dt;
    const next = k.people.find((p) => p.at === 'aboard');
    if (next && k.wait <= 0) {
      // Up, over the bow, onto the shore.
      next.at = 'ashore';
      // The count takes each one as they step onto the sand (the last drawn brings the rest not drawn).
      k.stepped = k.people.some((p) => p.at === 'aboard') ? k.stepped + 1 : k.owed;
      next.w.still = 'stand';
      next.w.pace = 0.9;
      const bow = { x: k.x + Math.sin(k.yaw) * 0.85, y: SEA_Y + 0.25, z: k.z + Math.cos(k.yaw) * 0.85 };
      // (Home 06a) Each to a place of their own on the sand, side by side across the way up from the boat.
      const side = (next.seat - (k.people.length - 1) / 2) * STAND_APART;
      next.w.walk([bow, { x: lf.shore.x + Math.cos(k.yaw) * side, y: lf.shore.y, z: lf.shore.z - Math.sin(k.yaw) * side }]);
      k.wait = 0.9;
    }
    if (!next) k.stepped = k.owed;
    if (!next && k.wait <= -1.2) {
      k.phase = 'out';
      k.turn = 0;
    }
  } else if (k.phase === 'out') {
    const route = k.laid ?? wayOf(st, k);
    if (k.turn < 1) {
      // Backs off the sand, stern first along the way she came, her bow still to the shore.
      const was = k.turn;
      k.turn = Math.min(1, k.turn + dt / 2);
      const s = route.length - easeOut(k.turn) * BACK;
      const p = route.at(s);
      k.v = -((easeOut(k.turn) - easeOut(was)) * BACK) / Math.max(dt, 1e-6);
      k.s = s;
      k.x = p.x;
      k.z = p.z;
      if (k.turn >= 1) {
        // Comes about as she gathers way: her bow brought round to her way out by the Keeper.
        k.keep = null;
        k.v = 0;
      }
    } else {
      k.v = Math.min(SPEED, k.v + GATHER * dt);
      sailOn(st, k, route, k.s - dt * k.v, dt, true);
      if (k.s <= 1e-3) k.phase = 'gone';
    }
  }
  // The hull, bobbing and heeling a little (posed on twos). (Sea 23) Under way she heels to her sail and out of a turn,
  // eased, and her bow lifts a little with her way; lying at the sand she sits level.
  const t = onTwos(seconds, k.seed * 0.37);
  const turning = dt > 0 ? Math.atan2(Math.sin(k.yaw - k.lastYaw), Math.cos(k.yaw - k.lastYaw)) / dt : 0;
  const under = Math.min(1, Math.abs(k.v) / SPEED);
  const lean = (k.phase === 'off' ? 0 : 0.05 * under) + Math.max(-0.08, Math.min(0.08, -turning * 0.06 * under));
  k.heel += (lean - k.heel) * Math.min(1, dt * 2.5);
  const bob = Math.sin(t * 2.1) * 0.02, heel = Math.sin(t * 1.3) * 0.03 + k.heel;
  k.hull.setMatrix(fly(k.x, SEA_Y - 0.02 + bob, k.z, k.yaw, -0.03 * under, heel, 1, M));
  // Rings of wake behind her as she makes way (none at the rough levels).
  if (!rough() && Math.abs(k.v) > 0.3) {
    k.wake += Math.hypot(k.x - wasX, k.z - wasZ);
    if (k.wake >= 1.4) {
      k.wake = 0;
      const back = k.v > 0 ? -1 : 1;
      wakeRing(st.stage, k.x + Math.sin(k.yaw) * back * 0.9, k.z + Math.cos(k.yaw) * back * 0.9, 0.25, 1.6, 2);
    }
  }
  k.lamp?.pose(M);
  k.boatman.at(seatAt(k, SKIFF_SEATS.length - 1), k.yaw);
  k.boatman.y += bob;
  k.boatman.update(dt);
  if (k.phase !== 'in' && k.phase !== 'off') k.stepped = k.owed;
  // (Home 06a) They stand on the sand with their bundles until the last of them is off the boat, and a moment
  // more (never held by one who cannot get there: the boat pulling away sends them on).
  if (k.people.every((p) => p.at !== 'aboard') && (k.people.every((p) => p.at !== 'ashore' || p.w.arrived) || k.phase !== 'off')) k.stood += dt;
  for (const p of k.people) {
    if (p.at === 'aboard') {
      const q = seatAt(k, p.seat);
      p.w.at({ x: q.x, y: q.y + bob, z: q.z }, k.yaw);
    } else if (p.at === 'ashore' && p.w.arrived && k.stood >= STAND) {
      // On the shore: on to a home, by the town's ways.
      p.at = 'home';
      p.w.pace = 0.8;
      p.door = homeDoor(st, lf.shore);
      const fire = landingOf(st.stage)?.fire;
      const to = p.door ?? (fire ? { x: fire.x + 0.5 + rand(k.seed, 'fx', p.seat) * 2 - 1, z: fire.z + 1.6 } : lf.shore);
      p.w.walk(st.paths.way(lf.shore, to));
    } else if (p.at === 'home' && p.w.arrived && p.door) {
      p.at = 'in';
      p.w.hide();
      st.housed++;
    }
    if (p.at !== 'in') p.w.update(dt);
  }
}

function release(k: Skiff): void {
  k.lamp?.release();
  k.hull.release();
  k.boatman.release();
  for (const p of k.people) p.w.release();
}

const states = new WeakMap<LifeStage, State>();

/**
 * Round A: how many people the rules have counted who are still aboard a skiff (the interface's People count
 * leaves them out, so it ticks up as each steps onto the sand).
 */
export function aboardOn(stage: LifeStage): number {
  const st = states.get(stage);
  if (!st) return 0;
  let n = 0;
  for (const k of st.skiffs) if (k.counted) n += Math.max(0, k.owed - k.stepped);
  for (const q of st.queue) if (q.counted) n += q.n;
  return n;
}

/** The skiffs as the town draws them (tests, the pictures). */
export function settlersOn(stage: LifeStage): { landfall: Landfall | null; skiffs: { phase: string; promised: boolean; x: number; z: number; shore: Pt; people: { at: string; x: number; z: number }[] }[]; queue: number; housed: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    landfall: st.landfall,
    skiffs: st.skiffs.map((k) => ({ phase: k.phase, promised: !!k.lamp, x: k.x, z: k.z, shore: k.lf.shore, people: k.people.map((p) => ({ at: p.at, x: p.w.x, z: p.w.z })) })),
    queue: st.queue.length,
    housed: st.housed,
  };
}

function attach(st: State, e: TownEmpire | null): void {
  st.off?.();
  st.off = null;
  st.empire = e;
  if (!e) return;
  // Round A: the sail shows on `boat`; the rules count her people on `settlers` as she lands. A `settlers`
  // with no boat of its own under way (older rules) sends one from far out, already counted.
  const offBoat = e.on('boat', (p) => st.queue.push({ n: p.n, landsIn: p.landsIn, counted: false }));
  const offSettlers = e.on('settlers', (p) => {
    const k = st.skiffs.find((q) => !q.counted && q.owed === p.n) ?? st.skiffs.find((q) => !q.counted);
    if (k) return void (k.counted = true);
    const q = st.queue.find((w) => !w.counted && w.n === p.n) ?? st.queue.find((w) => !w.counted);
    if (q) return void (q.counted = true);
    st.queue.push({ n: p.n, landsIn: null, counted: true });
  });
  st.off = () => {
    offBoat();
    offSettlers();
  };
}

export default defineSystem<State>({
  id: 'lights.settlers',
  order: 39,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, empire: null, off: null, shape: null, dressing: null, paths: new Paths(), landfall: null, for: null, skiffs: [], queue: [], sent: new Map(), seq: 0, housed: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (next.dressing) st.dressing = next.dressing;
    st.paths.sync(next.shape, next.dressing);
  },
  update(st, dt, signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire || !st.shape) return;
    // Where skiffs land: worked out again when the town changes and no skiff is under way.
    if (st.for !== st.shape && st.skiffs.length === 0) {
      st.for = st.shape;
      const l = landingOf(ctx.stage);
      if (l) st.landfall = findLandfall(st.shape, { x: l.cove.x, z: l.cove.z }, { x: l.cove.x + 0.5 + (l.fire.x - l.cove.x) * 0.15, z: l.cove.z + 0.5 + (l.fire.z - l.cove.z) * 0.15 }, undefined, 9, { x: l.fire.x + 0.5, z: l.fire.z + 0.5 });
    }
    if (!st.landfall) {
      st.queue = [];
      return;
    }
    while (st.queue.length && st.skiffs.filter((k) => k.phase === 'in' || k.phase === 'off').length < capFor(2, 2, 1)) launch(st, st.queue.shift()!);
    for (const k of st.skiffs) stepSkiff(st, k, dt, signals.time.seconds);
    // A skiff far out in the mist again, with everybody it brought indoors (or still walking, drawn on): let go.
    st.skiffs = st.skiffs.filter((k) => {
      if (k.phase !== 'gone' || k.people.some((p) => p.at === 'ashore' || (p.at === 'home' && p.door))) return true;
      release(k);
      return false;
    });
  },
  dispose(st) {
    attach(st, null);
    for (const k of st.skiffs) release(k);
    st.skiffs = [];
    states.delete(st.stage);
  },
});
