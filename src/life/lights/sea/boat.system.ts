// The boat of chapter 3 at sea, as it is seen (design 4, 8; CONTRACTS Stage 2; art-2 fixes 3, 4, 14, 15). Owner: Voyage.
//
//   the repair  the moment the Rules say she is repaired, three settlers walk down to the wreck and work on
//               her (hammers, 2.5 s), the mast is stepped, they put their shoulders to her and she goes stern
//               first straight down the sand into the water (1.5 s, easing in), a ring of water as she
//               floats and a small settle; then one of them steps aboard at the tiller and she makes her
//               own way out to her berth (the voyage's), and the others walk back up to the fire. She never
//               turns on the sand. (The town's wreck is put away in the same frame the mending starts: the
//               wreck drawn here is the same mesh, where it lay.)
//   afloat      she rides the swell (src/life/boats/afloat.ts); the yard is braced 25° to the wind's side,
//               the sail raised and lowered from it over a second (furled, a bundle on the yard; not drawn
//               from the bow's eyes)
//   the wind    a red pennant at the masthead streams downwind, and faint streaks on the water round her
//               drift with it: the wind has a face, and sailing before it pays (src/empire/voyage/sailing.ts)
//   under way   her bow lifts with her way, she heels to leeward and out of a turn; her wake is a V of short
//               strokes off the bow and a short trail astern, each gone in 2 s (sinking, never popping)
//   her lantern at the masthead, drawn lit
//   helmsman    a settler at the tiller while she is sailed, comes in or waits for a rower
//   relighting  the dinghy is lowered from her side, a settler with a lantern on a pole rows ashore, walks
//               up to the beacon and goes in at its foot; the lamp catches (the Finds owner's), he comes
//               out, walks down and rows back aboard. `torchAt` says where his lantern is (the shell keeps a
//               warm point there that never shrinks under 10 pixels)
//
// Caps: one boat; wake strokes 24 (12 on a phone, none at the rough levels); wind streaks 6 (3, 0).

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { swellAt, wakeRing } from '@/life/boats/afloat';
import { mulInto, fly, place } from '@/life/motion/pose';
/** A frame for where a vessel stands without her bob, heel or sway (bubbles and cards over her stand still: Derek, 2026-12-09). */
const STEADY: number[] = new Array<number>(16).fill(0);

import { wreckMesh } from '@/parts/lights/landfall';
import type { ShapePlan } from '@/resolve/plan';
import { HELM } from '@/empire/voyage/sailing';
import { CLIMB, LAUNCH_WAIT, ROW, type Relighting } from '@/empire/voyage/voyage';
import { groundY, isLand } from '../paths';
import { capFor, rough } from '../view';
import { Walker, type Pt } from '../walker';
import { setDownAt } from '../lighthouses/plain.show';
import { boatMesh, capMesh, dinghyMesh, furlMesh, glintMesh, lanternMesh, pennantMesh, RIG, SAIL_RENTS, sailMesh, sprayMesh, strokeMesh } from './meshes';
import { rigOf } from './rig';
import { seaOf, type SeaShow } from './show';
import { heavingTo } from '../finds/rowing';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The repair, seconds from the moment she is mended: walking down, mending, the mast, the push, the settle. */
export const REPAIR = { mend: 1.2, mast: 3.2, push: 3.6, afloat: 5.1, aboard: LAUNCH_WAIT } as const;
/** Columns of way between two strokes of the bow's V, and of the trail astern. */
const WAKE = 0.55;
/** The yard braced off square, radians. */
const BRACE = (25 * Math.PI) / 180;
/** The rower's way back aboard, seconds: out of the tower and down, rowing. */
const BACK_WALK = 2.6;
const BACK_ROW = 3;
/** Lowering the dinghy from her side, seconds (part of the row). */
const LOWER = 0.6;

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
  furl: InstanceHandle | null;
  pennant: InstanceHandle | null;
  lantern: InstanceHandle | null;
  /** Her lantern with no oil in it (Sea, order 04): drawn dark until the lamp oil is aboard. */
  lanternDark: InstanceHandle | null;
  /** Her hull as drawn this frame (its matrix is `m`), or null: the kit aboard is drawn on it (./kit.show.ts). */
  pose: { x: number; y: number; z: number; yaw: number } | null;
  wreck: InstanceHandle | null;
  dinghy: InstanceHandle | null;
  helmsman: Walker | null;
  rower: Walker | null;
  hands: Walker[];
  /** (Sea, order 03) Two of the crew bailing as she takes water. */
  bailers: Walker[];
  /** The heavy sea and the water she has taken, as drawn (eased), and the marks' counters. */
  heavy: number;
  low: number;
  glintSeq: number;
  capSeq: number;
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
  errand: { r: Relighting; back: number | null; inside: boolean; turned?: boolean } | null;
  drawn: { x: number; y: number; z: number } | null;
  torch: { x: number; y: number; z: number } | null;
  m: number[];
  m2: number[];
  m3: number[];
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

/** Where the relighting settler's lantern is (world units), or null. */
export function torchAt(stage: LifeStage): { x: number; y: number; z: number } | null {
  return states.get(stage)?.torch ?? null;
}
/** The relighting settler is still out (rowing back, or ashore): the wheel waits for him. */
export function rowerOut(stage: LifeStage): boolean {
  return (states.get(stage)?.errand ?? null) !== null;
}
/** The repair as drawn (for tests and the shell's camera): seconds into it, or null. */
export function repairing(stage: LifeStage): number | null {
  const r = states.get(stage)?.repair ?? null;
  return r !== null && r < REPAIR.aboard ? r : null;
}

function ensure(st: State): void {
  if (st.hull) return;
  st.hull = st.stage.spawnMesh(boatMesh(), HIDDEN);
  st.sails = Array.from({ length: SAIL_RENTS + 1 }, (_, n) => st.stage.spawnMesh(sailMesh(n), HIDDEN));
  st.sail = st.sails[0]!;
  st.furl = st.stage.spawnMesh(furlMesh(), HIDDEN);
  st.pennant = st.stage.spawnMesh(pennantMesh(), HIDDEN);
  st.lantern = st.stage.spawnMesh(lanternMesh(), HIDDEN);
  st.lantern.setParams(1);
  st.lanternDark = st.stage.spawnMesh(lanternMesh(false), HIDDEN);
  st.helmsman = new Walker(st.stage, 0x5eaf00d, 3);
  st.helmsman.still = 'sit';
  st.helmsman.hide();
}

function release(st: State): void {
  for (const h of [st.hull, ...st.sails, st.furl, st.pennant, st.lantern, st.lanternDark, st.wreck, st.dinghy]) h?.release();
  for (const s of st.strokes) s.h.release();
  st.helmsman?.release();
  st.rower?.release();
  for (const w of st.hands) w.release();
  for (const w of st.bailers) w.release();
  st.bailers = [];
  st.sails = [];
  st.hull = st.sail = st.furl = st.pennant = st.lantern = st.lanternDark = st.wreck = st.dinghy = null;
  st.pose = null;
  st.strokes = [];
  st.hands = [];
  st.helmsman = st.rower = null;
  st.errand = null;
  st.drawn = st.torch = null;
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));

/** A walk over the ground from a to b in a few steps (the walker's y follows the land). */
function overland(shape: ShapePlan | null, a: { x: number; z: number }, b: { x: number; z: number }): Pt[] {
  const out: Pt[] = [];
  for (let k = 1; k <= 4; k++) {
    const x = a.x + ((b.x - a.x) * k) / 4, z = a.z + ((b.z - a.z) * k) / 4;
    out.push({ x, y: groundY(shape, x, z) + 0.02, z });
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
  const t = st.repair;
  const b = v.boat;
  if (w.afloat) return drawMendAfloat(st, t, dt);
  const sx = Math.sin(w.yaw), sz = Math.cos(w.yaw);
  // Across her: the side vector; her stern toward the water.
  const ax = sz, az = -sx;
  const ground = (x: number, z: number): number => groundY(st.shape, x, z) + 0.02;
  if (st.hands.length === 0) {
    // Three settlers come down from the fire's side (up the beach from her bow).
    for (let i = 0; i < 3; i++) {
      const h = new Walker(st.stage, 0xbea7 + i * 31, i + 11);
      const from = { x: w.x + sx * (4 + i) + ax * (i - 1) * 1.2, z: w.z + sz * (4 + i) + az * (i - 1) * 1.2 };
      h.at({ x: from.x, y: ground(from.x, from.z), z: from.z }, w.yaw + Math.PI);
      h.pace = 1.2;
      const side = i === 1 ? 0 : i === 0 ? 1 : -1;
      const at = { x: w.x + ax * side * 1.0 + sx * (side === 0 ? 1.9 : 0.2), z: w.z + az * side * 1.0 + sz * (side === 0 ? 1.9 : 0.2) };
      h.walk([...overland(st.shape, from, at)]);
      st.hands.push(h);
    }
  }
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
  const k = u * u;
  const right = ease(clamp01((t - REPAIR.mast) / 0.4));
  const x = w.x + (b.x - w.x) * k, z = w.z + (b.z - w.z) * k;
  const y = w.y + (SEA_Y - 0.03 - w.y) * ease(u);
  const settle = t > REPAIR.afloat ? Math.sin((t - REPAIR.afloat) * 9) * 0.03 * Math.max(0, 1 - (t - REPAIR.afloat) * 2) : 0;
  st.hull!.setMatrix(fly(x, y + settle, z, w.yaw, w.pitch * (1 - right), w.roll * (1 - right), 1, st.m));
  st.furl!.setMatrix(mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, 0, 1, 1, 1, st.m2)));
  st.sail!.setMatrix(HIDDEN);
  if (u > 0 && t - dt <= REPAIR.afloat && t > REPAIR.afloat) wakeRing(st.stage, x, z, 0.6, 4, 2.4);
  for (let i = 0; i < st.hands.length; i++) {
    const h = st.hands[i]!;
    if (t >= REPAIR.push && t < REPAIR.afloat) {
      // Shoulders to her bow and quarters, walking her down.
      const side = i === 1 ? 0 : i === 0 ? 1 : -1;
      const px = x + ax * side * 0.9 + sx * (side === 0 ? 2 : 0.8), pz = z + az * side * 0.9 + sz * (side === 0 ? 2 : 0.8);
      h.still = 'carry';
      h.at({ x: px, y: Math.max(SEA_Y, ground(px, pz)), z: pz }, w.yaw + Math.PI);
    } else if (t >= REPAIR.afloat && h.arrived && !(h as { home?: boolean }).home) {
      // Back up the beach toward the fire, and in.
      (h as { home?: boolean }).home = true;
      h.still = 'stand';
      const to = { x: w.x + sx * 7 + ax * (i - 1) * 1.5, z: w.z + sz * 7 + az * (i - 1) * 1.5 };
      h.walk(overland(st.shape, h, to));
    } else if (t < REPAIR.push) h.still = 'stand';
    h.update(dt);
  }
  // He who steps aboard: the middle one, at the stern, once she floats.
  if (t >= REPAIR.aboard && st.hands.length) st.hands[1]!.hide();
  if (t > REPAIR.aboard + 6) {
    for (const h of st.hands) h.release();
    st.hands = [];
    st.repair = null;
    return false;
  }
  return t < REPAIR.aboard;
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
  if (st.hands.length === 0 && m && t < REPAIR.mast) {
    m.spots.slice(0, 3).forEach((at, i) => {
      const h = new Walker(st.stage, 0xbea7 + i * 31, i + 11);
      h.at({ ...m.from }, Math.atan2(at.x - m.from.x, at.z - m.from.z));
      h.pace = 1.8;
      h.walk([at]);
      st.hands.push(h);
    });
  }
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
  const settle = t > REPAIR.afloat ? Math.sin((t - REPAIR.afloat) * 9) * 0.03 * Math.max(0, 1 - (t - REPAIR.afloat) * 2) : 0;
  st.hull!.setMatrix(fly(x, y + settle, z, w.yaw, w.pitch * (1 - right), w.roll * (1 - right), 1, st.m));
  st.furl!.setMatrix(mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, 0, 1, 1, 1, st.m2)));
  st.sail!.setMatrix(HIDDEN);
  if (t - dt <= REPAIR.afloat && t > REPAIR.afloat) wakeRing(st.stage, x, z, 0.6, 4, 2.4);
  for (const h of st.hands) {
    if (t >= REPAIR.afloat && m && !(h as { home?: boolean }).home) {
      // Back along the pier to the shore.
      (h as { home?: boolean }).home = true;
      h.still = 'stand';
      h.walk([m.from]);
    } else if (t < REPAIR.afloat) h.still = 'stand';
    h.update(dt);
  }
  if (t > REPAIR.aboard + 3) {
    for (const h of st.hands) h.release();
    st.hands = [];
    st.repair = null;
    return false;
  }
  return t < REPAIR.aboard;
}

// ─────────────────────────────────────────────────────── the relighting ──

function stepErrand(st: State, dt: number, seconds: number): void {
  const show = st.show!;
  const v = show.voyage;
  const now = v.relighting;
  if (now && (!st.errand || st.errand.r.id !== now.id)) st.errand = { r: { ...now }, back: null, inside: false };
  const e = st.errand;
  st.torch = null;
  if (!e) return;
  if (now) e.r = { ...now };
  else if (e.back === null) e.back = 0;
  st.dinghy ??= st.stage.spawnMesh(dinghyMesh(), HIDDEN);
  if (!st.rower) {
    st.rower = new Walker(st.stage, 0x1a3b, 5);
    st.rower.still = 'sit';
    st.rower.load = 'lantern';
  }
  const r = e.r;
  const rower = st.rower;
  const d = Math.max(0.6, Math.hypot(r.shore.x - r.from.x, r.shore.z - r.from.z));
  const shore = { x: r.shore.x - ((r.shore.x - r.from.x) * 0.6) / d, z: r.shore.z - ((r.shore.z - r.from.z) * 0.6) / d };
  const yawTo = Math.atan2(shore.x - r.from.x, shore.z - r.from.z);
  const swell = swellAt(seconds, 0.3, 1.1, 0.6);
  const lamp = { x: r.lamp.x, z: r.lamp.z };
  // (Lighthouses 05b) Carrying up, he bears a cask (or a hod of blocks) from the shore to the stage at the tower's
  // foot and sets it down there: no lantern, no door. Rowing, it rides before him (../lighthouses/price.show.ts).
  const carry = r.carry ?? null;
  const stageAt = carry ? setDownAt(st.stage, r.id) : null;
  rower.load = !carry ? 'lantern' : e.back === null && r.phase !== 'row' ? (carry.oil > 0 ? 'barrel' : 'hod') : null;
  const door = stageAt ?? { x: lamp.x - ((lamp.x - r.shore.x) * 0.9) / Math.max(0.9, Math.hypot(lamp.x - r.shore.x, lamp.z - r.shore.z)), z: lamp.z - ((lamp.z - r.shore.z) * 0.9) / Math.max(0.9, Math.hypot(lamp.x - r.shore.x, lamp.z - r.shore.z)) };
  const rowAt = (u: number, back: boolean): void => {
    const k = ease(clamp01(u));
    const x = back ? shore.x + (r.from.x - shore.x) * k : r.from.x + (shore.x - r.from.x) * k;
    const z = back ? shore.z + (r.from.z - shore.z) * k : r.from.z + (shore.z - r.from.z) * k;
    const yaw = back ? yawTo + Math.PI : yawTo;
    st.dinghy!.setMatrix(fly(x, SEA_Y - 0.02 + swell.heave, z, yaw, swell.pitch, swell.roll, 1, st.m3));
    rower.still = 'sit';
    rower.at({ x, y: SEA_Y + 0.08 + swell.heave, z }, yaw + Math.PI);
  };
  const beached = (): void => {
    st.dinghy!.setMatrix(fly(shore.x, SEA_Y - 0.01, shore.z, yawTo, -0.05, 0, 1, st.m3));
  };
  if (e.back === null) {
    if (r.phase === 'row') {
      if (r.t < LOWER) {
        // Lowered from her side: down from her rail to the water, the rower in it.
        const k = ease(r.t / LOWER);
        st.dinghy.setMatrix(fly(r.from.x, SEA_Y + 0.5 * (1 - k), r.from.z, yawTo, 0, 0, 1, st.m3));
        rower.at({ x: r.from.x, y: SEA_Y + 0.08 + 0.5 * (1 - k), z: r.from.z }, yawTo + Math.PI);
      } else rowAt((r.t - LOWER) / (ROW - LOWER), false);
    } else {
      beached();
      if (r.phase === 'climb' && rower.still === 'sit') {
        rower.still = 'stand';
        rower.pace = 1.2;
        rower.at({ x: shore.x, y: groundY(st.shape, r.shore.x, r.shore.z) + 0.02, z: shore.z }, yawTo);
        rower.walk(overland(st.shape, r.shore, door));
      }
      // At the tower's foot he goes in (the lamp is lit from inside).
      if (!carry && r.phase === 'climb' && rower.arrived && r.t > CLIMB * 0.5) e.inside = true;
      if (!carry && r.phase === 'catch') e.inside = true;
    }
  } else {
    e.back += dt;
    if (e.back < BACK_WALK) {
      beached();
      if (e.inside) {
        e.inside = false;
        rower.still = 'stand';
        rower.at({ x: door.x, y: groundY(st.shape, door.x, door.z) + 0.02, z: door.z }, yawTo + Math.PI);
        rower.walk(overland(st.shape, door, shore));
      } else if (carry && !e.turned && rower.still !== 'sit') {
        // Set down: he turns and walks back down from where he stands.
        e.turned = true;
        rower.walk(overland(st.shape, { x: rower.x, z: rower.z }, shore));
      }
    } else if (e.back < BACK_WALK + BACK_ROW) rowAt((e.back - BACK_WALK) / BACK_ROW, true);
    else {
      st.dinghy?.release();
      st.dinghy = null;
      rower.release();
      st.rower = null;
      st.errand = null;
      return;
    }
  }
  if (e.inside) rower.hide();
  else {
    rower.update(dt);
    st.torch = { x: rower.x, y: rower.y + 0.75, z: rower.z };
  }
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
        s.h.setMatrix(place(s.x, SEA_Y + 0.02 + 0.04 * bell, s.z, s.yaw, wide * (0.25 + 0.75 * full), 1, s.len * (0.55 + 0.45 * Math.min(1, u * 2.5)), st.m2));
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
    if (rand(n, 'glint-sun') >= Math.max(sunny, r < 3.5 ? 0.12 : 0)) continue;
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
  if (!v.repaired) {
    st.drawn = null;
    st.pose = null;
    return;
  }
  ensure(st);
  // (Fighting 12) The first boat sunk and not laid again: nothing of her is drawn.
  if (rigOf(st.stage).gone && v.craft.kind === 'first') {
    for (const h of [st.hull, st.sail, st.furl, st.pennant, st.lantern, st.lanternDark]) h?.setMatrix(HIDDEN);
    st.helmsman!.hide();
    st.drawn = null;
    st.pose = null;
    return;
  }
  if (st.was === false && st.repair === null && show.wreck) st.repair = 0;
  st.was = true;
  if (drawRepair(st, dt)) {
    st.pennant!.setMatrix(HIDDEN);
    st.lantern!.setMatrix(HIDDEN);
    st.lanternDark!.setMatrix(HIDDEN);
    st.helmsman!.hide();
    st.drawn = null;
    st.pose = null;
    return;
  }
  // Her way and how fast she is turning (degrees a second, + to port), smoothed.
  const dh = ((((b.heading - st.lastHeading) % 360) + 540) % 360) - 180;
  st.lastHeading = b.heading;
  st.turnRate += ((dt > 0 ? dh / dt : 0) - st.turnRate) * Math.min(1, dt * 3);
  const way = Math.min(1, b.speed / HELM.top);
  const accel = dt > 0 ? (b.speed - st.speedWas) / dt : 0;
  st.speedWas = b.speed;
  const yaw = (b.heading * Math.PI) / 180 + Math.PI;
  const swell = swellAt(seconds, 0.61, 3.2, w.strength * (1 + way));
  // Heel: to leeward with the wind across her sail, out of a turn; the bow lifts with her way.
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  const across = (w.dirX * sz - w.dirZ * sx) * Math.min(1.2, w.strength);
  const heel = across * 0.07 * st.set + Math.max(-0.08, Math.min(0.08, st.turnRate * way * 0.0035));
  const lift = -(way * 0.035 + Math.max(-0.02, Math.min(0.03, accel * 0.04)));
  // (Sea, order 03) A heavy sea: long swells lift and drop her, she pitches and rolls (6 degrees at most, two
  // uneven beats each, so no two are alike); as she takes water she rides lower, to a quarter of her freeboard.
  st.heavy += ((v.helm ? v.heavy : 0) - st.heavy) * Math.min(1, dt * 0.7);
  st.low += ((v.helm ? v.taking : 0) - st.low) * Math.min(1, dt * 0.8);
  const hv = st.heavy;
  const toss = (k: number): number => Math.max(-TOSS, Math.min(TOSS, k));
  // (Heavy with water she pitches less.)
  const hPitch = hv * (1 - 0.65 * st.low) * (Math.sin(seconds * 1.13) * 0.078 + Math.sin(seconds * 0.61 + 1.1) * 0.03);
  const hRoll = hv * (Math.sin(seconds * 0.83 + 0.7) * 0.07 + Math.sin(seconds * 1.71 + 2) * 0.026);
  const hHeave = hv * (Math.sin(seconds * 1.13 - 1.3) * 0.1 + Math.sin(seconds * 0.61) * 0.05);
  // (Fighting 12) Going down: she heels hard over, settles by the stern, and is under in the duel's three seconds.
  const sink = rigOf(st.stage).sink ?? 0, under = sink * sink;
  const x = b.x, y = SEA_Y - 0.03 + swell.heave * (1 - way * 0.4) + hHeave - st.low * RIG.free * 0.75 - under * (RIG.headY + 1), z = b.z;
  st.hull!.setMatrix(fly(x, y, z, yaw, toss(swell.pitch + lift + hPitch) - 0.3 * Math.min(1, sink * 1.6), toss(swell.roll + heel + hRoll) + 0.55 * Math.min(1, sink * 2), 1, st.m));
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
  // (Sea 17) Hove to while her salvage boat is away: the sail comes down at once, seen within the second.
  const hove = heavingTo();
  // (Sea 11) Her rig as a fight tells it: torn, the sail drawn has a rent at each hit she has taken; lowered, it
  // comes down on the yard.
  const rig = rigOf(st.stage);
  const struck = hove || rig.lowered;
  const cloth = st.sails[Math.max(0, Math.min(SAIL_RENTS, rig.torn))] ?? st.sail!;
  if (cloth !== st.sail) {
    st.sail!.setMatrix(HIDDEN);
    st.sail = cloth;
  }
  const want = struck ? 0 : v.launching ? (b.speed > 0.1 ? 0.55 : 0) : Math.max(asked, Math.min(1, b.speed / (HELM.top * 0.6)));
  st.set += (want - st.set) * Math.min(1, dt * (struck ? 4.5 : 2.2));
  if (show.brailed) {
    st.sail!.setMatrix(HIDDEN);
    st.furl!.setMatrix(HIDDEN);
  } else {
    if (st.set > 0.06) {
      const belly = 0.6 + 0.6 * Math.min(1.2, w.strength) * (0.4 + way * 0.6);
      mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, st.brace, 1, st.set, belly, st.m2));
      st.sail!.setMatrix(st.m3);
    } else st.sail!.setMatrix(HIDDEN);
    if (st.set < 0.3) st.furl!.setMatrix(mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, st.brace, 1, 1, 1, st.m2)));
    else st.furl!.setMatrix(HIDDEN);
  }
  // The lantern at the masthead; the pennant above it, streaming downwind (with a flutter).
  const head = mulInto(st.m3, st.m, place(0, RIG.headY, RIG.mastZ, 0, 1, 1, 1, st.m2));
  const hx = head[12]!, hy = head[13]!, hz = head[14]!;
  // (Lit once the lamp oil is aboard: a boat without a kit to speak of, as every older save's, is lit.)
  const oil = show.kit?.oil ?? true;
  (oil ? st.lantern : st.lanternDark)!.setMatrix(place(hx, hy + 0.02, hz, yaw, 1, 1, 1, st.m2));
  (oil ? st.lanternDark : st.lantern)!.setMatrix(HIDDEN);
  const windYaw = Math.atan2(w.dirX, w.dirZ) + Math.sin(seconds * 7.3) * 0.12 * Math.min(1, w.strength) + Math.sin(seconds * 3.1) * 0.05;
  st.pennant!.setMatrix(show.brailed ? HIDDEN : place(hx, hy + 0.12, hz, windYaw, 1, 1, 0.6 + 0.5 * Math.min(1.2, w.strength), st.m2));
  // (The wheel and relight bubbles over her masthead, without the swell: they follow her, never her bob or heel.)
  const still = mulInto(st.m3, fly(x, SEA_Y - 0.03, z, yaw, 0, 0, 1, STEADY), place(0, RIG.headY, RIG.mastZ, 0, 1, 1, 1, st.m2));
  st.drawn = { x: still[12]!, y: still[13]! + 0.5, z: still[14]! };
  // The helmsman at the tiller while she is sailed, comes in, is launched or waits for a rower.
  const aboard = v.helm || v.launching || v.mooring !== null || v.relighting !== null || st.errand !== null;
  if (aboard && st.helmsman) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    st.helmsman.at({ x: x + s * RIG.seat.z, y: y + RIG.seat.y + swell.heave * 0.2, z: z + c * RIG.seat.z }, yaw);
    st.helmsman.update(dt);
  } else if (st.helmsman) st.helmsman.hide();
  // Two of the crew bail as she takes water: bent over the bilge either side of the mast, turn about.
  if (st.low > 0.12 && aboard) {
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
  if (b.speed > 0.3) {
    st.wake += moved;
    st.trail += moved;
    if (st.wake >= WAKE) {
      st.wake = 0;
      const out = 0.25 + way * 0.25;
      for (const side of [1, -1]) {
        // Off the bow, angled back and out, moving out a little.
        const ox = x + sx * (RIG.bow - 0.3) + sz * side * 0.35, oz = z + sz * (RIG.bow - 0.3) - sx * side * 0.35;
        const ay = yaw + Math.PI + side * 0.6;
        stroke(st, { life: 2, x: ox, z: oz, yaw: ay, len: 0.5 + way * 0.5, vx: sz * side * out, vz: -sx * side * out, wind: false });
      }
    }
    if (st.trail >= WAKE * 1.4) {
      st.trail = 0;
      stroke(st, { life: 2, x: x + sx * RIG.stern, z: z + sz * RIG.stern, yaw: yaw + Math.PI, len: 0.6 + way * 0.6, vx: 0, vz: 0, wind: false });
    }
  }
  // (Lighthouses 08b) A ship of hers at the helm (her galleon, a cog): the Ships owner draws that ship where she is
  // (the fleet's drawing gives her pose); the first boat is not drawn over her. Her pose stays (tags, the gun, wake).
  if (v.craft.ship !== null) {
    for (const h of [st.hull, st.sail, ...st.sails, st.furl, st.pennant, st.lantern, st.lanternDark, st.dinghy]) h?.setMatrix(HIDDEN);
    for (const w of [st.helmsman, ...st.hands, ...st.bailers]) w?.hide();
  }
  wind(st, x, z, w, dt);
}

export default defineSystem<State>({
  id: 'lights.sea.boat',
  order: 41,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, show: null, hull: null, sail: null, sails: [], furl: null, pennant: null, lantern: null, lanternDark: null, pose: null, wreck: null, dinghy: null, helmsman: null, rower: null, hands: [], bailers: [], heavy: 0, low: 0, glintSeq: 1, capSeq: 1, plunged: false,
      set: 0, brace: 0, was: null, repair: null, wake: 0, trail: 0, strokes: [], streakSeq: 1, lastX: 0, lastZ: 0, lastHeading: 0, turnRate: 0, speedWas: 0, errand: null, drawn: null, torch: null,
      m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0),
    };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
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
    if (show.voyage.repaired) stepErrand(st, dt, signals.time.seconds);
  },
  dispose(st) {
    release(st);
    states.delete(st.stage);
  },
});
