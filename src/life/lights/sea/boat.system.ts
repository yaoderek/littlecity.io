// The boat of chapter 3 at sea, as it is seen (design 4, 8; CONTRACTS Stage 2; art-2 fixes 3, 4, 14, 15). Owner: Voyage.
//
//   the repair  the moment the Rules say she is repaired, three of the town's own people come out of their doors
//               (the nearest homes; up from the fire if there are none) and walk down to the wreck by the town's
//               ways (Sea 23: nobody appears out of nowhere; the mend waits for them, and her launch with it), work
//               on her (hammers, 2 s), the mast is stepped, they put their shoulders to her and (Sea 46) she goes
//               down the sand into the water in one move of 1.5 s, stern first, her bow coming round to the open
//               water as she takes to it, a ring of water as she floats and a small settle; she lies there, and
//               they walk back home and go in. From the click that pays she can be clicked (`launchHull`): her helm
//               held, the mend skips to its last stroke and she goes at once. (The town's wreck is put away in the
//               same frame the mending starts: the wreck drawn here is the same mesh, where it lay.)
//   afloat      she rides the swell (src/life/boats/afloat.ts); the yard is braced 25° to the wind's side,
//               the sail raised and lowered from it over a second (furled, a bundle on the yard; not drawn
//               from the bow's eyes)
//   the wind    a red pennant at the masthead streams downwind, and faint streaks on the water round her
//               drift with it: the wind has a face, and sailing before it pays (src/empire/voyage/sailing.ts)
//   under way   her bow lifts with her way, she heels to leeward and out of a turn; her wake is a V of short
//               strokes off the bow and a short trail astern, each gone in 2 s (sinking, never popping)
//   her lantern at the masthead, drawn lit
//   helmsman    a settler at the tiller while she is sailed, comes in or waits for a rower
//
// Caps: one boat; wake strokes 24 (12 on a phone, none at the rough levels); wind streaks 6 (3, 0).

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { swellAt } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { mulInto, fly, place } from '@/life/motion/pose';
/** A frame for where a vessel stands without her bob, heel or sway (bubbles and cards over her stand still: Derek, 2026-12-09). */
const STEADY: number[] = new Array<number>(16).fill(0);

import { wreckMesh } from '@/parts/lights/landfall';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { walksOf } from '@/resolve/walks';
import { nodeCentre } from '../../people/walk';
import { drawnHullOf, HELM, mastheadOf } from '@/empire/voyage/sailing';
import { flicker, useWarmLight, warmLights, type WarmLight } from '@/render/warmlight';
import { LAUNCH_WAIT } from '@/empire/voyage/voyage';
import { groundY, isLand, Paths } from '../paths';
import { capFor, rough } from '../view';
import { crewActs } from '../films/hold';
import { Walker, type Pt } from '../walker';
import { gloom } from '@/render/gloom';
import { boatMesh, capMesh, furlMesh, glintMesh, lanternMesh, pennantMesh, RIG, SAIL_RENTS, sailMesh, sprayMesh, strokeMesh, yardMesh } from './meshes';
import { rigOf } from './rig';
import { contentOf } from '@/empire/lights/shared/content';
import { hullShape } from '@/parts/actors/boats/hull';
import { hopeSpec } from '@/parts/lights/hope';
import { canvasLocal, canvasShape, newCanvas, trimCanvas, type Canvas } from './canvas';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { empireOf, landingOf } from '../empire';
import fleet from '../fighting/fleet/fleet.rules';
import duel from '../fighting/duel/duel.rules';
import { diveOf } from '../ships/boats/motion';
import { Dress, levelsOn, type DressHull } from '../ships/dress';
import { canvasOn } from '@/life/lights/sea/treasure/worn';
import { HAUL } from '@/life/lights/sea/treasure/haul';
import { huntNow } from '@/life/lights/sea/treasure/hunt';
import type { Levels } from '@/empire/lights/sea/upgrades';
import { seaOf, type SeaShow } from './show';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { waveSwellOf } from '../fighting/wonder-fights/swell';
import { roughHere } from './hostile/rough-sea/swell';
import dolphins from './met/dolphins/dolphins.rules';
import { Fx } from './acts/gun.show';
import { crownMesh } from './life/splash';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The repair, seconds from the moment she is mended: walking down, mending, the mast, the push, the settle. */
export const REPAIR = { mend: 1.2, mast: 3.2, push: 3.6, afloat: LAUNCH_WAIT } as const;
/** (Sea 46) Her bow comes round to the open water: from this long after the push begins, over this long. */
const SWING = { from: 0.45, over: 1.75 } as const;
/** Columns of way between two strokes of the bow's V, and of the trail astern. */
const WAKE = 0.55;
/** The yard braced off square, radians. */
const BRACE = (25 * Math.PI) / 180;

interface Stroke {
  h: InstanceHandle;
  /** Seconds lived, and how long it lives. */
  t: number;
  life: number;
  x: number;
  z: number;
  yaw: number;
  len: number;
  /** Columns a second it moves, and which way. */
  vx: number;
  vz: number;
  wind: boolean;
  /** (Sea, order 03) A glint on lit water, a whitecap or the bow's spray in a heavy sea; else the wake's and the wind's. */
  mark?: 'glint' | 'cap' | 'spray';
  /** (03b) Which mesh the slot draws (a slot keeps its own), and a mark's width or size in columns. */
  kind: 'line' | 'glint' | 'cap' | 'spray';
  wide?: number;
}

/** (03b) The sea's marks are white bodies of their own, lit by themselves so the dark water's veil never dulls them. */
const MARKS = {
  glint: { mesh: glintMesh, most: (): number => capFor(100, 40, 0) },
  cap: { mesh: capMesh, most: (): number => capFor(72, 28, 0) },
  spray: { mesh: sprayMesh, most: (): number => capFor(36, 16, 0) },
};
/** An instance's fourth number at 2: fully self-lit and never under the mist (render/shaders/surface.ts). */
const SELF_LIT = 2;


interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  show: SeaShow | null;
  hull: InstanceHandle | null;
  /** The sail drawn: one of `sails`, whole or with as many rents as her rig is told. */
  sail: InstanceHandle | null;
  /** Her sail whole (0) and with 1 … SAIL_RENTS rents, all spawned at once so a hit never builds a mesh. */
  sails: InstanceHandle[];
  /** (Sea 42) The canvas they are drawn in: 0 her own. */
  canvasNow: number;
  furl: InstanceHandle | null;
  /** (Look 01) Her yard, braced with the sail but never squeezed with it. */
  yard: InstanceHandle | null;
  /** (Look 01) How her sail fills, luffs and flutters (./canvas.ts): at the helm, and following in her fleet. */
  canvas: Canvas;
  follows: Canvas;
  cloth: { belly: number; swing: number };
  pennant: InstanceHandle | null;
  lantern: InstanceHandle | null;
  /** Her lantern unlit (Sea, order 04): drawn dark until she is mended. */
  lanternDark: InstanceHandle | null;
  /** (Sea 46) She is being mended or slides down the beach this frame (`m` is her hull's matrix). */
  sliding: boolean;
  /** Her hull as drawn this frame (its matrix is `m`), or null: the kit aboard is drawn on it (./kit.show.ts). */
  pose: { x: number; y: number; z: number; yaw: number } | null;
  wreck: InstanceHandle | null;
  dinghy: InstanceHandle | null;
  helmsman: Walker | null;
  rower: Walker | null;
  hands: Walker[];
  /** (Sea 23) The door each hand came out of (and goes back in at), or the fire's side. */
  doors: Pt[];
  /** (Sea 23) Seconds the mend has waited for its hands to get there. */
  waited: number;
  /** (Sea 46) How far her bow comes round as she takes to the water (radians), told as she begins to slide. */
  swing: number | null;
  dressing: DressingPlan | null;
  paths: Paths;
  /** (Sea, order 03) Two of the crew bailing as she takes water. */
  bailers: Walker[];
  /** The heavy sea and the water she has taken, as drawn (eased), and the marks' counters. */
  heavy: number;
  low: number;
  glintSeq: number;
  capSeq: number;
  /** (Sea 36) Since the last spray of the dolphins' rush. */
  rush: number;
  foam: Fx | null;
  plunged: boolean;
  /** The sail as drawn: 0 furled … 1 full. */
  set: number;
  brace: number;
  /** She was repaired when last looked at (null: not looked yet). */
  was: boolean | null;
  /** Seconds into the repair, or null. */
  repair: number | null;
  wake: number;
  trail: number;
  strokes: Stroke[];
  streakSeq: number;
  lastX: number;
  lastZ: number;
  lastHeading: number;
  turnRate: number;
  speedWas: number;
  drawn: { x: number; y: number; z: number } | null;
  m: number[];
  m2: number[];
  m3: number[];
  /** (Slice 05) Her upgrades as she shows them (iron bands, guns): ../ships/dress.ts. */
  dress?: Dress;
  /**
   * (Slice 05) A ship of hers at the helm: the first boat drawn where her fleet has her (following, or at her
   * berth), on her own matrix (`fm`; `m` stays the helm craft's), with her way and her sail as drawn.
   */
  fm?: number[];
  follow?: { x: number; z: number; speed: number; set: number } | null;
}

/** (Slice 05) The first boat's hull as the dress needs it: the fishing boat's shape at the wreck's scale. */
let firstHull: DressHull | null = null;
function firstDressHull(): DressHull {
  if (firstHull) return firstHull;
  const h = hullShape(hopeSpec()), S = WRECK_SCALE;
  return (firstHull = {
    name: 'first-boat',
    z: (t, y) => h.z(t, y / S) * S,
    outer: (t, y) => h.outer(t, y / S) * S,
    top: (t) => h.sheer(t) * S,
    keel: (t) => h.keel(t) * S,
    halfBeam: h.outer(0.5, h.sheer(0.5) * 0.7) * S,
    length: (h.z(1, h.sheer(1)) - h.z(0, h.sheer(0))) * S,
    small: true,
    yard: [0, RIG.yardY, RIG.mastZ],
  });
}

/** (Slice 05) Her upgrades (bands, guns, her canvas's scale) as the empire has them; (05b) a level bought, its moment. */
function dressFirst(st: State, dt: number): { dress: Dress; up: Levels } {
  const up = levelsOn(st.stage, 'first');
  reclothe(st, canvasOn(st.stage, 'first'));
  st.dress ??= new Dress(st.stage, firstDressHull());
  st.dress.set(up, dt);
  return { dress: st.dress, up };
}

/** (Sea 42) Her sail and its furl drawn in another canvas (a treasure's: ./treasure), when it is another. */
function reclothe(st: State, canvas: number): void {
  if (st.canvasNow === canvas || !st.furl) return;
  st.canvasNow = canvas;
  for (const h of [...st.sails, st.furl]) h.release();
  st.sails = Array.from({ length: SAIL_RENTS + 1 }, (_, n) => st.stage.spawnMesh(sailMesh(n, false, canvas), HIDDEN));
  st.sail = st.sails[0]!;
  st.furl = st.stage.spawnMesh(furlMesh(false, canvas), HIDDEN);
}

const states = new WeakMap<LifeStage, State>();

/** Where the boat is drawn now (world units, the top of her mast), or null: the bubbles over her use it. */
export function drawnBoat(stage: LifeStage): { x: number; y: number; z: number } | null {
  return states.get(stage)?.drawn ?? null;
}
/** (For tests and pictures) The sea's marks alive now, and how she rides: the heavy sea and her taken water as drawn. */
export function seaMarks(stage: LifeStage): { glints: number; caps: number; spray: number; heavy: number; low: number; bailers: number; free: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  const n = (m: Stroke['mark']): number => st.strokes.filter((k) => k.mark === m && k.t < k.life).length;
  return { glints: n('glint'), caps: n('cap'), spray: n('spray'), heavy: st.heavy, low: st.low, bailers: st.low > 0.12 ? st.bailers.length : 0, free: RIG.free };
}
/** Her hull as drawn this frame: its matrix and where she is (world units, her yaw), or null while she is not drawn afloat. */
export function hullOf(stage: LifeStage): { m: readonly number[]; x: number; y: number; z: number; yaw: number } | null {
  const st = states.get(stage);
  return st?.pose ? { m: st.m, ...st.pose } : null;
}

/** The repair as drawn (for tests and the shell's camera): seconds into it, or null. */
export function repairing(stage: LifeStage): number | null {
  const r = states.get(stage)?.repair ?? null;
  return r !== null && r < REPAIR.afloat ? r : null;
}
/** (Sea 46) Her hull while she is mended and slides down to the water, as drawn this frame: she can be clicked from the click that pays. */
export function launchHull(stage: LifeStage): { m: readonly number[] } | null {
  const st = states.get(stage);
  return st && st.sliding ? { m: st.m } : null;
}

function ensure(st: State): void {
  if (st.hull) return;
  st.hull = st.stage.spawnMesh(boatMesh(), HIDDEN);
  st.sails = Array.from({ length: SAIL_RENTS + 1 }, (_, n) => st.stage.spawnMesh(sailMesh(n, false), HIDDEN));
  st.sail = st.sails[0]!;
  st.furl = st.stage.spawnMesh(furlMesh(false), HIDDEN);
  st.yard = st.stage.spawnMesh(yardMesh(), HIDDEN);
  st.pennant = st.stage.spawnMesh(pennantMesh(), HIDDEN);
  st.lantern = st.stage.spawnMesh(lanternMesh(), HIDDEN);
  st.lantern.setParams(1);
  st.lanternDark = st.stage.spawnMesh(lanternMesh(false), HIDDEN);
  st.helmsman = new Walker(st.stage, 0x5eaf00d, 3);
  st.helmsman.still = 'sit';
  st.helmsman.hide();
}

function release(st: State): void {
  for (const h of [st.hull, ...st.sails, st.furl, st.yard, st.pennant, st.lantern, st.lanternDark, st.wreck, st.dinghy]) h?.release();
  for (const s of st.strokes) s.h.release();
  st.helmsman?.release();
  st.rower?.release();
  for (const w of st.hands) w.release();
  for (const w of st.bailers) w.release();
  st.bailers = [];
  st.sails = [];
  st.canvasNow = 0;
  st.dress?.release();
  st.dress = undefined;
  st.hull = st.sail = st.furl = st.yard = st.pennant = st.lantern = st.lanternDark = st.wreck = st.dinghy = null;
  st.pose = null;
  st.strokes = [];
  st.hands = [];
  st.helmsman = st.rower = null;
  st.drawn = null;
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));

/** (Sea 23) Hands of the mend: seconds between one stepping out of a door and the next, their pace, the most the mend waits for them, and the most they take to get home again after. */
const HAND_APART = 0.5;
const HAND_PACE = 2.6;
const HAND_WAIT = 3;
const HOME_MOST = 16;

/**
 * (Sea 23) Where the mend's `n` hands come from: the outside step of the town's house doors nearest `near` (a house
 * each, then again from the nearest), else the fire's side (they were sitting by it). Never a spot in the open.
 */
function townDoors(st: State, near: { x: number; z: number }, n: number): Pt[] {
  const nav = st.dressing ? walksOf(st.dressing) : null, shape = st.shape;
  const doors: { p: Pt; d: number }[] = [];
  if (nav && shape)
    for (const s of shape.structures.values()) {
      if (s.kind !== 'house') continue;
      const door = nav.doorsOf(s.id).find((d) => d.node >= 0 && !d.hatch);
      if (!door) continue;
      const o = nodeCentre(nav, door.node);
      doors.push({ p: { x: o.x, y: groundY(shape, o.x, o.z) + 0.02, z: o.z }, d: Math.hypot(o.x - near.x, o.z - near.z) });
    }
  doors.sort((a, b) => a.d - b.d);
  const out: Pt[] = [];
  const fire = landingOf(st.stage)?.fire;
  for (let i = 0; i < n; i++) {
    if (doors.length) out.push({ ...doors[i % Math.min(doors.length, n)]!.p });
    else {
      const x = (fire ? fire.x + 0.5 : near.x) + (i - 1) * 0.6, z = (fire ? fire.z + 0.5 : near.z) + 1.2;
      out.push({ x, y: groundY(shape, x, z) + 0.02, z });
    }
  }
  return out;
}

// ─────────────────────────────────────────────────────────── the repair ──

/**
 * Draws the repair at `t` seconds: the wreck mended where it lay, then pushed stern first down the sand to
 * where the voyage floats her. True while it is still being drawn (the boat's own drawing waits).
 */
function drawRepair(st: State, dt: number): boolean {
  const show = st.show!;
  const w = show.wreck;
  const v = show.voyage;
  if (st.repair === null || !w) return false;
  st.repair += dt;
  // (Sea 46) Her helm taken while they work on her: the last stroke now, and down she goes.
  if (v.helm && st.repair < REPAIR.mast) st.repair = REPAIR.mast;
  let t = st.repair;
  const b = v.boat;
  if (w.afloat) return drawMendAfloat(st, t, dt);
  const sx = Math.sin(w.yaw), sz = Math.cos(w.yaw);
  // Across her: the side vector; her stern toward the water.
  const ax = sz, az = -sx;
  const ground = (x: number, z: number): number => groundY(st.shape, x, z) + 0.02;
  // (Sea 23) Three of the town's own people, out of their doors one after another and down to her by the town's ways.
  if (st.hands.length === 0) st.doors = townDoors(st, w, 3);
  while (st.hands.length < 3 && t >= st.hands.length * HAND_APART) {
    const i = st.hands.length;
    const h = new Walker(st.stage, 0xbea7 + i * 31, i + 11);
    const from = st.doors[i]!;
    const side = i === 1 ? 0 : i === 0 ? 1 : -1;
    const at = { x: w.x + ax * side * 1.0 + sx * (side === 0 ? 1.9 : 0.2), z: w.z + az * side * 1.0 + sz * (side === 0 ? 1.9 : 0.2) };
    h.at(from, Math.atan2(at.x - from.x, at.z - from.z));
    h.pace = HAND_PACE;
    h.walk(st.paths.way(from, at));
    st.hands.push(h);
  }
  // The mend waits for the first of its hands (and her launch with it), at most HAND_WAIT s; the others join in.
  if (t > REPAIR.mend && t < REPAIR.mast && st.waited < HAND_WAIT && !st.hands.some((h) => h.arrived)) {
    st.waited += dt;
    st.repair = t = REPAIR.mend;
  }
  v.floatsIn?.(REPAIR.afloat - t);
  st.hull!.setVisible(true);
  if (t < REPAIR.mast) {
    // The wreck as it lay, with them at work on it: hammers, two strokes a second.
    st.wreck ??= st.stage.spawnMesh(wreckMesh(), HIDDEN);
    st.wreck.setMatrix(fly(w.x, w.y, w.z, w.yaw, w.pitch, w.roll, 1, st.m));
    st.hull!.setMatrix(HIDDEN);
    for (const h of st.hands) {
      if (h.arrived) {
        h.face(w.x, w.z);
        h.still = t > REPAIR.mend ? 'hammer' : 'stand';
      }
      h.update(dt);
    }
    return true;
  }
  st.wreck?.release();
  st.wreck = null;
  // Mended: righted over the mast's 0.4 s, then pushed stern first down the sand (eased in), afloat.
  const u = clamp01((t - REPAIR.push) / (REPAIR.afloat - REPAIR.push));
  const k = ease(u);
  const right = ease(clamp01((t - REPAIR.mast) / 0.4));
  const x = w.x + (b.x - w.x) * k, z = w.z + (b.z - w.z) * k;
  const y = w.y + (SEA_Y - 0.03 - w.y) * ease(u);
  const yaw = (b.heading * Math.PI) / 180 + Math.PI + swinging(st, w.yaw);
  st.hull!.setMatrix(fly(x, y, z, yaw, w.pitch * (1 - right), w.roll * (1 - right), 1, st.m));
  st.furl!.setMatrix(mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, 0, 1, 1, 1, st.m2)));
  st.yard!.setMatrix(st.m3);
  st.sail!.setMatrix(HIDDEN);
  if (u > 0 && t - dt <= REPAIR.afloat && t > REPAIR.afloat) wakeRing(st.stage, x, z, 0.6, 4, 2.4);
  for (let i = 0; i < st.hands.length; i++) {
    const h = st.hands[i]! as Walker & { home?: boolean; there?: boolean };
    h.there ??= h.arrived;
    if (h.there && t >= REPAIR.push && t < REPAIR.afloat - 0.45) {
      // Shoulders to her bow and quarters, walking her down till the water takes her.
      const side = i === 1 ? 0 : i === 0 ? 1 : -1;
      const px = x + ax * side * 0.9 + sx * (side === 0 ? 2 : 0.8), pz = z + az * side * 0.9 + sz * (side === 0 ? 2 : 0.8);
      h.still = 'carry';
      if (st.shape && isLand(st.shape, px, pz)) h.at({ x: px, y: ground(px, pz), z: pz }, w.yaw + Math.PI);
    } else if (t >= REPAIR.push && !h.home && (!h.there || t >= REPAIR.afloat)) {
      // (Sea 23) Back to the door they came out of, and in.
      h.home = true;
      h.still = 'stand';
      h.walk(st.paths.way(h, st.doors[i] ?? h));
    } else if (h.home && h.arrived) h.hide();
    else if (!h.home) h.still = 'stand';
    h.update(dt);
  }
  if (t > REPAIR.afloat + SWING.over && (t > REPAIR.afloat + HOME_MOST || st.hands.every((h) => (h as { home?: boolean }).home && h.arrived))) endRepair(st);
  return t < REPAIR.afloat;
}

/** (Sea 46) How far her bow still is from the way she will lie, sliding off the beach and just after (radians, eased to 0). */
function swinging(st: State, from: number): number {
  if (st.repair === null) return 0;
  const to = (st.show!.voyage.first.heading * Math.PI) / 180 + Math.PI;
  st.swing ??= Math.atan2(Math.sin(from - to), Math.cos(from - to));
  return st.swing * (1 - ease(clamp01((st.repair - REPAIR.push - SWING.from) / SWING.over)));
}

/** The mend is over and its hands are home. */
function endRepair(st: State): void {
  for (const h of st.hands) h.release();
  st.hands = [];
  st.repair = null;
  st.swing = null;
  st.waited = 0;
}

/**
 * (Sea 16) The mend where she lies afloat at her pier: three come out along the pier and work on her from it;
 * mended, she rights and rises where she lies. The same seconds as the mend on the sand (REPAIR).
 */
function drawMendAfloat(st: State, t: number, dt: number): boolean {
  const show = st.show!;
  const w = show.wreck!;
  const b = show.voyage.boat;
  const m = show.mend ?? null;
  // (Sea 23) Out of the town's own doors, along the pier to her.
  if (st.hands.length === 0 && m && t < REPAIR.mast) {
    st.doors = townDoors(st, m.from, 3);
    m.spots.slice(0, 3).forEach((at, i) => {
      const h = new Walker(st.stage, 0xbea7 + i * 31, i + 11);
      const from = st.doors[i]!;
      h.at(from, Math.atan2(m.from.x - from.x, m.from.z - from.z));
      h.pace = HAND_PACE;
      h.walk([...st.paths.way(from, m.from), at]);
      st.hands.push(h);
    });
  }
  if (t > REPAIR.mend && t < REPAIR.mast && st.waited < HAND_WAIT && !st.hands.some((h) => h.arrived)) {
    st.waited += dt;
    st.repair = t = REPAIR.mend;
  }
  show.voyage.floatsIn?.(REPAIR.afloat - t);
  st.hull!.setVisible(true);
  if (t < REPAIR.mast) {
    st.wreck ??= st.stage.spawnMesh(wreckMesh(), HIDDEN);
    st.wreck.setMatrix(fly(w.x, w.y, w.z, w.yaw, w.pitch, w.roll, 1, st.m));
    st.hull!.setMatrix(HIDDEN);
    for (const h of st.hands) {
      if (h.arrived) {
        h.face(w.x, w.z);
        h.still = t > REPAIR.mend ? 'hammer' : 'stand';
      }
      h.update(dt);
    }
    return true;
  }
  st.wreck?.release();
  st.wreck = null;
  const right = ease(clamp01((t - REPAIR.mast) / 0.4));
  const u = ease(clamp01((t - REPAIR.mast) / (REPAIR.afloat - REPAIR.mast)));
  const x = w.x + (b.x - w.x) * u, z = w.z + (b.z - w.z) * u;
  const y = w.y + (SEA_Y - 0.03 - w.y) * u;
  st.hull!.setMatrix(fly(x, y, z, w.yaw, w.pitch * (1 - right), w.roll * (1 - right), 1, st.m));
  st.furl!.setMatrix(mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, 0, 1, 1, 1, st.m2)));
  st.yard!.setMatrix(st.m3);
  st.sail!.setMatrix(HIDDEN);
  if (t - dt <= REPAIR.afloat && t > REPAIR.afloat) wakeRing(st.stage, x, z, 0.6, 4, 2.4);
  for (const h of st.hands) {
    if (t >= REPAIR.afloat && m && !(h as { home?: boolean }).home) {
      // Back along the pier to the shore, home, and in.
      (h as { home?: boolean }).home = true;
      h.still = 'stand';
      h.walk([m.from, ...st.paths.way(m.from, st.doors[st.hands.indexOf(h)] ?? m.from)]);
    } else if ((h as { home?: boolean }).home && h.arrived) h.hide();
    else if (t < REPAIR.afloat) h.still = 'stand';
    h.update(dt);
  }
  if (t > REPAIR.afloat + 3 && (t > REPAIR.afloat + HOME_MOST || st.hands.every((h) => (h as { home?: boolean }).home && h.arrived))) endRepair(st);
  return t < REPAIR.afloat;
}

// ───────────────────────────────────────────────────── wake and streaks ──

function stroke(st: State, s: Omit<Stroke, 'h' | 't' | 'kind'>): void {
  // (The wake's and the wind's keep their own share: each of the sea's marks is counted by itself.)
  const kind = s.mark ?? 'line';
  const cap = s.mark ? MARKS[s.mark].most() : capFor(24, 12, 0);
  if (cap === 0) return;
  const same = st.strokes.filter((k) => k.kind === kind);
  if (!s.mark && same.filter((k) => k.t < k.life).length >= cap) return;
  let slot = same.find((k) => k.t >= k.life);
  if (!slot) {
    if (same.length >= cap) return;
    const h = st.stage.spawnMesh(s.mark ? MARKS[s.mark].mesh() : strokeMesh(), HIDDEN);
    if (s.mark) h.setParams(1, 0, 0, SELF_LIT);
    slot = { h, t: 0, life: 0, x: 0, z: 0, yaw: 0, len: 0, vx: 0, vz: 0, wind: false, kind };
    st.strokes.push(slot);
  }
  Object.assign(slot, { mark: undefined, wide: undefined }, s, { t: 0 });
}

/**
 * (Sea 36) The rush: her bow wave breaking white. Small crowns of foam (the sea life's own, ./life/splash.ts) curl up
 * either side of her bow by turns, thrown out and falling back alongside as she runs on through them.
 */
function rushing(st: State, x: number, z: number, yaw: number, speed: number, rush: number, dt: number): void {
  st.rush += dt * rush;
  if (st.rush < 0.11) return;
  st.rush = 0;
  const [long, beam] = drawnHullOf(st.show!.voyage.craft.kind), sx = Math.sin(yaw), sz = Math.cos(yaw), n = st.capSeq++, side = n % 2 ? 1 : -1;
  const wx = sz * side, wz = -sx * side, size = (0.5 + 0.28 * rand(n, 'rush', 'size')) * (0.6 + 0.4 * rush), out = 1.1 + 0.7 * rand(n, 'rush', 'out');
  const bow = long * 0.3, x0 = x + sx * bow + wx * beam * 0.5, z0 = z + sz * bow + wz * beam * 0.5, life = 0.62, on = speed * 0.45;
  (st.foam ??= new Fx(st.stage)).play('life-crown', () => crownMesh(6), life, (t, m) => {
    // Up as her bow meets it, over and outward, then flat on the water: it never pops.
    const up = Math.sin(Math.PI * Math.min(1, t * 1.02) ** 0.7), wide = size * (0.5 + 0.8 * t) * Math.min(1, (1 - t) * 4);
    place(x0 + (wx * out + sx * on) * t * life, SEA_Y - 0.03, z0 + (wz * out + sz * on) * t * life, n * 1.9, wide, Math.max(0.01, size * 1.25 * up), wide, m);
  });
}

function stepStrokes(st: State, dt: number): void {
  for (const s of st.strokes) {
    if (s.t >= s.life) continue;
    s.t += dt;
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    const u = clamp01(s.t / s.life);
    if (u >= 1) {
      s.h.setMatrix(HIDDEN);
      continue;
    }
    // In over the first fifth, then sinking under the water as it goes (it never pops).
    const rise = Math.min(1, u * 5);
    if (s.mark) {
      // A glint comes and goes where it is (it swells and thins, never pops); a whitecap rolls on with the swell,
      // lengthening as it breaks; the spray flies out from the bow and falls.
      const bell = Math.sin(Math.PI * u);
      const wide = s.wide ?? 0.2;
      if (s.mark === 'glint') {
        const k = s.len * Math.sqrt(bell);
        s.h.setMatrix(place(s.x, SEA_Y + 0.02, s.z, s.yaw, k, 1, k, st.m2));
      } else if (s.mark === 'cap') {
        // (It breaks: thin, then full, then drawn out thin again as the swell leaves it.)
        const full = Math.min(1, u * 4) * Math.min(1, (1 - u) * 2.5);
        s.h.setMatrix(place(s.x, SEA_Y + 0.02, s.z, s.yaw, wide * (0.25 + 0.75 * full), 1, s.len * (0.55 + 0.45 * Math.min(1, u * 2.5)), st.m2));
      } else {
        // (A drop: up and out from the bow, falling, smaller as it goes.)
        const k = wide * (1 - 0.55 * u);
        s.h.setMatrix(place(s.x, SEA_Y + 0.1 + 1.2 * bell * s.len, s.z, s.yaw, k, k, k, st.m2));
      }
      continue;
    }
    const y = SEA_Y + 0.012 - (1 - rise) * 0.03 - u * u * 0.045;
    const len = s.len * (s.wind ? 1 : 0.8 + u * 0.6);
    const wide = s.wind ? 0.05 : 0.07 * (1 - u * 0.5);
    s.h.setMatrix(place(s.x, y, s.z, s.yaw, wide, 1, len, st.m2));
  }
}

function wind(st: State, x: number, z: number, w: { dirX: number; dirZ: number; strength: number }, dt: number): void {
  // Faint streaks on the water round her, drifting with the wind: a few at a time, upwind of her and across.
  const want = rough() ? 0 : capFor(6, 3, 0);
  const live = st.strokes.filter((s) => s.wind && s.t < s.life).length;
  if (live >= want || !st.shape) return;
  if (rand(st.streakSeq, 'streak-due') > dt * 3) {
    st.streakSeq++;
    return;
  }
  const n = st.streakSeq++;
  const len = Math.hypot(w.dirX, w.dirZ) || 1;
  const dx = w.dirX / len, dz = w.dirZ / len;
  const a = rand(n, 'streak-a') * Math.PI * 2, r = 3 + rand(n, 'streak-r') * 9;
  const px = x + Math.cos(a) * r - dx * 3, pz = z + Math.sin(a) * r - dz * 3;
  if (isLand(st.shape, px, pz)) return;
  const speed = 0.4 + 0.6 * Math.min(1.2, w.strength);
  stroke(st, { life: 4, x: px, z: pz, yaw: Math.atan2(dx, dz), len: 1.1 + w.strength, vx: dx * speed, vz: dz * speed, wind: true });
}

// ───────────────────────────────────────── lit water's glitter, a heavy sea ──

/** The long swells' way in a heavy sea (as the mist's shader rolls them: render/mist.ts) and their pace, columns a second. */
const SWELL = { dx: 0.844, dz: 0.537, pace: 1.07 };
/** She pitches and rolls this much at most in a heavy sea (radians: 6 degrees). */
const TOSS = (6 * Math.PI) / 180;

/**
 * Lit water glitters (03b): four-pointed sparks, white, where the sun lies on it: in patches a few columns across
 * (never an even scatter, which reads as dirt, and never one alone, which reads as a gull), a few close round her;
 * thinning to nothing along the lit water's edge.
 */
/** A patch of sun on lit water is about this many columns across. */
const SUN_PATCH = 5;
function glitter(st: State, v: SeaShow['voyage'], x: number, z: number, dt: number): void {
  if (rough() || !st.shape) return;
  for (let due = dt * 330 + rand(st.glintSeq, 'glint-due'); due >= 1; due--) {
    const n = st.glintSeq++;
    const a = rand(n, 'glint-a') * Math.PI * 2, r = 1.2 + Math.sqrt(rand(n, 'glint-r')) * 11;
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    // The sun's patches: a cell in three, fullest at its middle.
    const cx = Math.floor(px / SUN_PATCH), cz = Math.floor(pz / SUN_PATCH);
    const mid = Math.hypot(px / SUN_PATCH - cx - 0.5, pz / SUN_PATCH - cz - 0.5) * 2;
    const sunny = rand(cx, 'sun', cz) < 0.45 ? 1 - Math.min(1, mid * mid * 1.2) : 0;
    if (rand(n, 'glint-sun') >= Math.max(sunny, r < 3.5 ? 0.12 : 0) * (1 - gloom())) continue; // (No sun on it in the Harpooners' dark.)
    if (isLand(st.shape, px, pz) || v.darkAt(px, pz) > 0) continue;
    // Toward the edge fewer and fewer: how many of four points a little way off are lit too.
    let lit = 0;
    for (const [ox, oz] of [[5, 0], [-5, 0], [0, 5], [0, -5]] as const) if (v.darkAt(px + ox, pz + oz) <= 0 && !isLand(st.shape, px + ox * 0.2, pz + oz * 0.2)) lit++;
    if (rand(n, 'glint-edge') * 4 >= lit) continue;
    stroke(st, { mark: 'glint', life: 1.1 + rand(n, 'glint-life') * 1.1, x: px, z: pz, yaw: 0.5 + (rand(n, 'glint-yaw') - 0.5) * 0.4, len: 0.26 + rand(n, 'glint-len') ** 2 * 0.42, vx: 0, vz: 0, wind: false });
  }
  st.glintSeq++;
}

/**
 * A heavy sea's whitecaps (03b): short white crests with a pencil line under them, lying along the swell and
 * rolling on with it, more of them and thicker as the sea grows heavier. Only on explored water: they are lit by
 * themselves and would lie over the cloud otherwise.
 */
function whitecaps(st: State, x: number, z: number, heavy: number, dt: number): void {
  if (heavy < 0.15 || rough() || !st.shape) return;
  const seen = st.show?.seen;
  for (let due = dt * 44 * heavy + rand(st.capSeq, 'cap-due'); due >= 1; due--) {
    const n = st.capSeq++;
    const a = rand(n, 'cap-a') * Math.PI * 2, r = 1.2 + Math.sqrt(rand(n, 'cap-r')) * 12;
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    // (Where it will be when it dies, too: it rolls on about three columns.)
    const tx = px + SWELL.dx * 3.4, tz = pz + SWELL.dz * 3.4;
    if (isLand(st.shape, px, pz) || isLand(st.shape, tx, tz) || (seen && !(seen(px, pz) && seen(tx, tz)))) continue;
    // Along the crest (across the swell's way), a little askew.
    const yaw = Math.atan2(-SWELL.dz, SWELL.dx) + (rand(n, 'cap-yaw') - 0.5) * 0.4;
    const len = 0.3 + rand(n, 'cap-len') * (0.25 + 0.45 * heavy);
    stroke(st, { mark: 'cap', life: 1.8 + rand(n, 'cap-life') * 1.4, x: px, z: pz, yaw, len, wide: 0.035 + (0.025 + 0.06 * rand(n, 'cap-wide')) * heavy, vx: SWELL.dx * SWELL.pace, vz: SWELL.dz * SWELL.pace, wind: false });
  }
  st.capSeq++;
}

// ─────────────────────────────────────────────────────────────── drawing ──

function draw(st: State, dt: number, seconds: number, w: { dirX: number; dirZ: number; strength: number }): void {
  const show = st.show!;
  const v = show.voyage;
  const b = v.boat;
  stepStrokes(st, dt);
  st.foam?.step(dt);
  if (!v.repaired) {
    st.drawn = null;
    st.pose = null;
    return;
  }
  ensure(st);
  // (Fighting 12) The first boat sunk and not laid again: nothing of her is drawn.
  if (rigOf(st.stage).gone && v.craft.kind === 'first') {
    for (const h of [st.hull, st.sail, st.furl, st.yard, st.pennant, st.lantern, st.lanternDark]) h?.setMatrix(HIDDEN);
    st.dress?.hide();
    st.helmsman!.hide();
    st.drawn = null;
    st.pose = null;
    return;
  }
  if (st.was === false && st.repair === null && show.wreck) st.repair = 0;
  st.was = true;
  st.sliding = false;
  if (drawRepair(st, dt)) {
    st.pennant!.setMatrix(HIDDEN);
    st.lantern!.setMatrix(HIDDEN);
    st.lanternDark!.setMatrix(HIDDEN);
    st.helmsman!.hide();
    st.drawn = null;
    st.pose = null;
    st.sliding = true;
    return;
  }
  // Her way and how fast she is turning (degrees a second, + to port), smoothed.
  const dh = ((((b.heading - st.lastHeading) % 360) + 540) % 360) - 180;
  st.lastHeading = b.heading;
  st.turnRate += ((dt > 0 ? dh / dt : 0) - st.turnRate) * Math.min(1, dt * 3);
  const way = Math.min(1, b.speed / HELM.top);
  const accel = dt > 0 ? (b.speed - st.speedWas) / dt : 0;
  st.speedWas = b.speed;
  // (Sea 46) Just off the beach her bow is still coming round, and she settles as the water takes her.
  const launched = st.repair !== null && v.craft.kind === 'first' && show.wreck && !show.wreck.afloat ? st.repair - REPAIR.afloat : null;
  const settle = launched === null ? 0 : Math.sin(launched * 9) * 0.03 * Math.max(0, 1 - launched * 2);
  const yaw = (b.heading * Math.PI) / 180 + Math.PI + (launched === null ? 0 : swinging(st, show.wreck!.yaw));
  const swell = joltOf(st.stage, b.x, b.z, seconds, swellAt(seconds, 0.61, 3.2, w.strength * (1 + way))); // (Fighting 19) a hit shakes her
  // Heel: to leeward with the wind across her sail, out of a turn; the bow lifts with her way.
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  const across = (w.dirX * sz - w.dirZ * sx) * Math.min(1.2, w.strength);
  const heel = across * 0.07 * st.set + Math.max(-0.08, Math.min(0.08, st.turnRate * way * 0.0035));
  const lift = -(way * 0.035 + Math.max(-0.02, Math.min(0.03, accel * 0.04)));
  // (Sea, order 03) A heavy sea: long swells lift and drop her, she pitches and rolls (6 degrees at most, two
  // uneven beats each, so no two are alike); as she takes water she rides lower, to a quarter of her freeboard.
  // (Sea 30) Rough water is a heavy sea to her (./hostile/rough-sea): she pitches and rolls, spray over her bow.
  st.heavy += ((v.helm ? Math.max(v.heavy, roughHere(st.stage, b.x, b.z)) : 0) - st.heavy) * Math.min(1, dt * 0.7);
  st.low += ((v.helm ? v.taking : 0) - st.low) * Math.min(1, dt * 0.8);
  const hv = st.heavy;
  // (Sea 51) In rough water and storms half as much again.
  const wild = 1 + 0.5 * (v.helm ? roughHere(st.stage, b.x, b.z) : 0), most = TOSS * wild;
  const toss = (k: number): number => Math.max(-most, Math.min(most, k));
  // (Heavy with water she pitches less.)
  const hPitch = wild * hv * (1 - 0.65 * st.low) * (Math.sin(seconds * 1.13) * 0.078 + Math.sin(seconds * 0.61 + 1.1) * 0.03);
  const hRoll = wild * hv * (Math.sin(seconds * 0.83 + 0.7) * 0.07 + Math.sin(seconds * 1.71 + 2) * 0.026);
  const hHeave = wild * hv * (Math.sin(seconds * 1.13 - 1.3) * 0.1 + Math.sin(seconds * 0.61) * 0.05);
  // (Fighting 12) Going down: she heels hard over, settles by the stern, and is under in the duel's three seconds.
  const sink = rigOf(st.stage).sink ?? 0, under = sink * sink;
  // (Slice 05b) An upgrade's moment kicks her hull (../ships/dress.ts).
  const dressed = dressFirst(st, dt), kick = dressed.dress.kick();
  // (Fighting 25) A wonder's great wave: she climbs it end on, or it rolls her.
  const crest = waveSwellOf(st.stage, b.x, b.z, yaw);
  const x = b.x, y = SEA_Y - 0.03 + settle + swell.heave * (1 - way * 0.4) + hHeave + crest.heave - st.low * RIG.free * 0.75 - under * (RIG.headY + 1) + kick.heave, z = b.z;
  st.hull!.setMatrix(fly(x, y, z, yaw, toss(swell.pitch + lift + hPitch) + crest.pitch - 0.3 * Math.min(1, sink * 1.6) + kick.pitch, toss(swell.roll + heel + hRoll) + crest.roll + 0.55 * Math.min(1, sink * 2) + kick.roll, 1, st.m));
  st.pose = { x, y, z, yaw };
  // Spray breaks at her bow as it comes down into a swell.
  const down = hv > 0.3 && Math.sin(seconds * 1.13) * 0.078 + Math.sin(seconds * 0.61 + 1.1) * 0.03 > 0.05;
  if (down && !st.plunged && !rough()) {
    const n = st.capSeq++;
    const bx = x + sx * (RIG.bow - 0.1), bz = z + sz * (RIG.bow - 0.1);
    for (let i = 0; i < 22; i++) {
      // (Out to both sides and on ahead, high enough to be seen past her sail from astern.)
      const side = i % 2 ? 1 : -1, out = 0.9 + rand(n, 'spray-out', i) * 1.9, on = 0.1 + rand(n, 'spray-on', i) * 1.0;
      stroke(st, { mark: 'spray', life: 0.9 + rand(n, 'spray-life', i) * 0.6, x: bx + sz * side * 0.15, z: bz - sx * side * 0.15, yaw: 0, len: 0.3 + rand(n, 'spray-len', i) * 0.6, wide: 0.11 + rand(n, 'spray-wide', i) * 0.15, vx: sz * side * out + sx * on, vz: -sx * side * out + sz * on, wind: false });
    }
  }
  st.plunged = down;
  // The yard braced to the wind's side; the sail set as the helm sets it (none from the bow's eyes).
  const braceTo = across === 0 ? 0 : -Math.sign(across) * BRACE;
  st.brace += (braceTo - st.brace) * Math.min(1, dt * 1.5);
  // The sail fills with her way and furls as she stops (a look: nothing is set by the player).
  // (Held at her lamp's end, or pinned on a shore, with the helm asking for way: the sail stays set, shortened.)
  const asked = v.helm && v.throttle > 0.1 ? 0.5 : 0;
  // (Sea 11) Her rig as a fight tells it: torn, the sail drawn has a rent at each hit she has taken; lowered, it
  // comes down on the yard.
  const rig = rigOf(st.stage);
  const struck = rig.lowered;
  const cloth = st.sails[Math.max(0, Math.min(SAIL_RENTS, rig.torn))] ?? st.sail!;
  if (cloth !== st.sail) {
    st.sail!.setMatrix(HIDDEN);
    st.sail = cloth;
  }
  // (Slice 05b) A sails moment lets her sail fall where she lies, to show it larger. (Sea 45: and a treasure come aboard, it may be her canvas.)
  // (Sea 37: sailing in to moor, it comes down at once.)
  const dug = huntNow()?.dig;
  const want = struck || v.sailingIn ? 0 : Math.max(asked, Math.min(1, b.speed / (HELM.top * 0.6)), dressed.dress.sailOut(), dug && !dug.whale && dug.t > HAUL.there - 0.2 ? 1 : 0);
  st.set += (want - st.set) * Math.min(1, dt * (struck ? 4.5 : 2.2));
  // (Slice 05) Her upgrades: iron bands and guns on her hull, her canvas larger.
  dressed.dress.pose(st.m);
  const grow = dressed.dress.sail(dressed.up.sails);
  // (Look 01) The cloth fills with the wind on her quarter, luffs and flaps headed up or losing way (./canvas.ts).
  trimCanvas(st.canvas, dt, w.dirX * sx + w.dirZ * sz, w.strength, way);
  if (show.brailed) {
    st.sail!.setMatrix(HIDDEN);
    st.furl!.setMatrix(HIDDEN);
    st.yard!.setMatrix(HIDDEN);
  } else drawCanvas(st, st.m, st.brace, grow, st.set, st.canvas, seconds);
  // The lantern at the masthead; the pennant above it, streaming downwind (with a flutter).
  const head = mulInto(st.m3, st.m, place(0, RIG.headY, RIG.mastZ, 0, 1, 1, 1, st.m2));
  const hx = head[12]!, hy = head[13]!, hz = head[14]!;
  // (Lit once she is mended.)
  const oil = show.lit ?? true;
  (oil ? st.lantern : st.lanternDark)!.setMatrix(place(hx, hy + 0.02, hz, yaw, 1, 1, 1, st.m2));
  (oil ? st.lanternDark : st.lantern)!.setMatrix(HIDDEN);
  const windYaw = Math.atan2(w.dirX, w.dirZ) + Math.sin(seconds * 7.3) * 0.12 * Math.min(1, w.strength) + Math.sin(seconds * 3.1) * 0.05;
  st.pennant!.setMatrix(show.brailed ? HIDDEN : place(hx, hy + 0.12, hz, windYaw, 1, 1, 0.6 + 0.5 * Math.min(1.2, w.strength), st.m2));
  // (The wheel and relight bubbles over her masthead, without the swell: they follow her, never her bob or heel.)
  const still = mulInto(st.m3, fly(x, SEA_Y - 0.03, z, yaw, 0, 0, 1, STEADY), place(0, RIG.headY, RIG.mastZ, 0, 1, 1, 1, st.m2));
  st.drawn = { x: still[12]!, y: still[13]! + 0.5, z: still[14]! };
  // The helmsman at the tiller while she is sailed.
  const aboard = v.helm;
  if (aboard && st.helmsman) {
    // (Home 32) On her stern bench beside the tiller, heeling with her.
    const b0 = RIG.sits[0]!;
    st.helmsman.sitAboard(st.m, b0.x, b0.y, b0.z);
    st.helmsman.update(dt);
  } else if (st.helmsman) st.helmsman.hide();
  // Two of the crew bail as she takes water: bent over the bilge either side of the mast, turn about.
  if (st.low > 0.12 && aboard && !crewActs()) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < 2; i++) {
      const h = (st.bailers[i] ??= new Walker(st.stage, 0xba11 + i * 97, i + 21));
      const side = i ? 1 : -1, along = RIG.mastZ + (i ? 0.55 : -0.5);
      const stoop = Math.sin(seconds * 2.1 + i * Math.PI) > 0;
      h.still = stoop ? 'tend' : 'stand';
      h.at({ x: x + s * along + c * side * 0.16, y: y + RIG.seat.y - 0.04, z: z + c * along - s * side * 0.16 }, yaw + side * (Math.PI / 2));
      h.update(dt);
    }
  } else for (const h of st.bailers) h.hide();
  glitter(st, v, x, z, dt);
  whitecaps(st, x, z, hv, dt);
  // Wake: a V of short strokes off her bow, a trail astern; only under way.
  const moved = Math.hypot(b.x - st.lastX, b.z - st.lastZ);
  st.lastX = b.x;
  st.lastZ = b.z;
  // (Sea 43: none over the submersible while she is under; her bubbles are drawn by ./boatyard/submersible.)
  if (b.speed > 0.3 && !(v.craft.ship !== null && diveOf(st.stage, v.craft.ship) > 0.5)) {
    // (Sea 36) Carried along by dolphins: her wake brighter (longer strokes and more of them), and spray flying off her bow.
    const e = empireOf(st.stage), rush = (e && contentOf(e, dolphins)?.rush) || 0;
    st.wake += moved * (1 + 0.5 * rush);
    st.trail += moved * (1 + 0.5 * rush);
    if (rush > 0.05 && !rough()) rushing(st, x, z, yaw, b.speed, rush, dt);
    if (st.wake >= WAKE) {
      st.wake = 0;
      const out = 0.25 + way * 0.25;
      for (const side of [1, -1]) {
        // Off the bow, angled back and out, moving out a little.
        const ox = x + sx * (RIG.bow - 0.3) + sz * side * 0.35, oz = z + sz * (RIG.bow - 0.3) - sx * side * 0.35;
        const ay = yaw + Math.PI + side * 0.6;
        stroke(st, { life: 2, x: ox, z: oz, yaw: ay, len: 0.5 + way * 0.5 + rush * 0.4, vx: sz * side * out, vz: -sx * side * out, wind: false });
      }
    }
    if (st.trail >= WAKE * 1.4) {
      st.trail = 0;
      stroke(st, { life: 2, x: x + sx * RIG.stern, z: z + sz * RIG.stern, yaw: yaw + Math.PI, len: 0.6 + way * 0.6 + rush * 0.5, vx: 0, vz: 0, wind: false });
    }
  }
  // (Lighthouses 08b) A ship of hers at the helm (her galleon, a cog): the Ships owner draws that ship where she is
  // (the fleet's drawing gives her pose); the first boat is not drawn over her. Her pose stays (tags, the gun, wake).
  if (v.craft.ship !== null) {
    for (const h of [st.hull, st.sail, ...st.sails, st.furl, st.yard, st.pennant, st.lantern, st.lanternDark, st.dinghy]) h?.setMatrix(HIDDEN);
    for (const w of [st.helmsman, ...st.hands, ...st.bailers]) w?.hide();
    // (Slice 05) Her first boat sails in her fleet like any ship of hers: drawn where the fleet has her.
    if (!drawFollowing(st, dt, seconds, w)) st.dress?.hide();
  } else st.follow = null;
  wind(st, x, z, w, dt);
}

/** (Look 09) Her masthead lamp on her own deck by night: how dark it is when it begins to tell and when it tells all, how strong, how far past her ends. */
const DECK = { from: 0.4, full: 0.8, strong: 0.5, past: 1.1 } as const;
let deckLit: WarmLight | null = null;
/**
 * (Look 09) The craft at the helm lit by her own lamp: by night she was one black shape on the sea, under a lamp that burned.
 * In the slot of the boat's lantern (render/warmlight.ts), which raiders' brands on her deck take before it.
 */
function deckLight(seconds: number, dark: number, show: SeaShow | null): void {
  const now = warmLights()[1] ?? null;
  if (now !== null && now !== deckLit) return;
  const u = clamp01((dark - DECK.from) / (DECK.full - DECK.from)), v = show?.voyage;
  if (!v || !v.helm || u <= 0 || rough() || !(show.lit ?? true)) {
    if (deckLit) useWarmLight(1, null);
    deckLit = null;
    return;
  }
  const mast = mastheadOf(v.craft.kind), [long] = drawnHullOf(v.craft.kind);
  deckLit = { x: v.boat.x, y: SEA_Y + (mast === null ? 1.5 : mast * 0.45), z: v.boat.z, reach: long / 2 + DECK.past, strength: DECK.strong * u * u * (3 - 2 * u) * flicker(seconds, 1) };
  useWarmLight(1, deckLit);
}

/**
 * (Slice 05) A ship of hers at the helm: the first boat, mended and afloat, drawn where her fleet has her (in her line
 * astern, or lying at her berth): riding the swell, her sail set with her way, her lantern and pennant, her upgrades.
 * Nobody at her tiller. False: the fleet has no first boat afloat (lost, or not mended).
 */
function drawFollowing(st: State, dt: number, seconds: number, w: { dirX: number; dirZ: number; strength: number }): boolean {
  const e = empireOf(st.stage);
  // (Fighting 19) Going down after command passed from her (she was at her helm, now another's): where she went down.
  const d = e ? contentOf(e, duel) : null;
  const sink = d?.goingShare('first') ?? null;
  const going = sink !== null ? d!.sinkings.find((k) => k.key === 'first') : undefined;
  const rec = e ? contentOf(e, fleet)?.ships().find((s) => s.ship === 'first') : undefined;
  // (Sea 37) Not out with the fleet, she lies where the voyage has her (her berth), not at the rules' spot round the pier.
  const f = going ?? (rec && !rec.out && st.show ? st.show.voyage.first : rec);
  if (!f || !Number.isFinite(f.x) || !Number.isFinite(f.z)) return false;
  const was = st.follow;
  const moved = was ? Math.hypot(f.x - was.x, f.z - was.z) : 0;
  const speed = was ? was.speed + ((dt > 0 ? moved / dt : 0) - was.speed) * Math.min(1, dt * 2) : 0;
  const set0 = was?.set ?? 0;
  const set = set0 + (Math.min(1, speed / (HELM.top * 0.6)) - set0) * Math.min(1, dt * 2.2);
  st.follow = { x: f.x, z: f.z, speed, set };
  const m = (st.fm ??= new Array<number>(16).fill(0));
  const yaw = (f.heading * Math.PI) / 180 + Math.PI;
  const way = Math.min(1, speed / HELM.top);
  const swell = joltOf(st.stage, f.x, f.z, seconds, swellAt(seconds, 0.61, 3.2, w.strength * (1 + way))); // (Fighting 19) a hit shakes her
  const y = SEA_Y - 0.03 + swell.heave * (1 - way * 0.4);
  const dressed = dressFirst(st, dt), kick = dressed.dress.kick();
  // (Going down: she settles by the stern and lists, under in the duel's three seconds.)
  const sk = going && sink !== null ? sink * sink * (3 - 2 * sink) : 0;
  st.hull!.setMatrix(fly(f.x, y + kick.heave - sk * sk * (RIG.headY + 1), f.z, yaw, swell.pitch - way * 0.035 + kick.pitch - sk * 0.3, swell.roll + kick.roll + sk * 0.55, 1, m));
  dressed.dress.pose(m);
  const grow = dressed.dress.sail(dressed.up.sails);
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  const across = (w.dirX * sz - w.dirZ * sx) * Math.min(1.2, w.strength);
  const brace = across === 0 ? 0 : -Math.sign(across) * BRACE;
  trimCanvas(st.follows, dt, w.dirX * sx + w.dirZ * sz, w.strength, way);
  drawCanvas(st, m, brace, grow, set, st.follows, seconds);
  const head = mulInto(st.m3, m, place(0, RIG.headY, RIG.mastZ, 0, 1, 1, 1, st.m2));
  const hx = head[12]!, hy = head[13]!, hz = head[14]!;
  const oil = st.show?.lit ?? true;
  (oil ? st.lantern : st.lanternDark)!.setMatrix(place(hx, hy + 0.02, hz, yaw, 1, 1, 1, st.m2));
  const windYaw = Math.atan2(w.dirX, w.dirZ) + Math.sin(seconds * 7.3) * 0.12 * Math.min(1, w.strength);
  st.pennant!.setMatrix(place(hx, hy + 0.12, hz, windYaw, 1, 1, 0.6 + 0.5 * Math.min(1.2, w.strength), st.m2));
  return true;
}

/**
 * (Look 01) Her yard, braced, as long as her canvas is wide; the sail hanging from it as far as it is `set`, as full
 * as the wind in it and flapping as it luffs (./canvas.ts); furled, the bundle on the yard. On the hull's matrix `m`.
 */
function drawCanvas(st: State, m: readonly number[], brace: number, grow: number, set: number, c: Canvas, seconds: number): void {
  st.yard!.setMatrix(mulInto(st.m3, m, place(0, RIG.yardY, RIG.mastZ, brace, grow, 1, 1, st.m2)));
  if (set > 0.06) {
    canvasShape(c, seconds, st.cloth);
    st.sail!.setMatrix(mulInto(st.m3, m, canvasLocal(st.m2, 0, RIG.yardY, RIG.mastZ, brace, grow, set * grow, st.cloth)));
  } else st.sail!.setMatrix(HIDDEN);
  // (Slice 05b: furled, a larger sail is a fatter roll on a longer yard, so it reads at her pier.)
  if (set < 0.3) st.furl!.setMatrix(mulInto(st.m3, m, place(0, RIG.yardY, RIG.mastZ, brace, grow, grow * grow, grow * grow, st.m2)));
  else st.furl!.setMatrix(HIDDEN);
}

export default defineSystem<State>({
  id: 'lights.sea.boat',
  order: 41,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, show: null, hull: null, sail: null, sails: [], canvasNow: 0, furl: null, yard: null, canvas: newCanvas(1), follows: newCanvas(2), cloth: { belly: 1, swing: 0 }, pennant: null, lantern: null, lanternDark: null, pose: null, wreck: null, dinghy: null, helmsman: null, rower: null, hands: [], doors: [], waited: 0, swing: null, sliding: false, dressing: null, paths: new Paths(), bailers: [], heavy: 0, low: 0, glintSeq: 1, capSeq: 1, rush: 0, foam: null, plunged: false,
      set: 0, brace: 0, was: null, repair: null, wake: 0, trail: 0, strokes: [], streakSeq: 1, lastX: 0, lastZ: 0, lastHeading: 0, turnRate: 0, speedWas: 0, drawn: null,
      m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0),
    };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (next.dressing) st.dressing = next.dressing;
    st.paths.sync(next.shape, next.dressing);
  },
  update(st, dt, signals, ctx) {
    const show = seaOf(ctx.stage);
    if (show !== st.show) {
      release(st);
      st.show = show;
      st.was = null;
      if (show) {
        st.lastX = show.voyage.boat.x;
        st.lastZ = show.voyage.boat.z;
        st.lastHeading = show.voyage.boat.heading;
        st.set = 0;
      }
    }
    if (!show) return;
    if (st.was === null) st.was = show.voyage.repaired;
    if (!show.voyage.repaired) st.was = false;
    const b = show.voyage.boat;
    draw(st, dt, signals.time.seconds, signals.wind(b.x, b.z));
    deckLight(signals.time.seconds, 1 - signals.time.light, st.show);
  },
  dispose(st) {
    deckLight(0, 0, null);
    st.foam?.release();
    release(st);
    states.delete(st.stage);
  },
});
