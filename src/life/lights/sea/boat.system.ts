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
import { boatMesh, dinghyMesh, furlMesh, lanternMesh, pennantMesh, RIG, sailMesh, strokeMesh } from './meshes';
import { seaOf, type SeaShow } from './show';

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
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  show: SeaShow | null;
  hull: InstanceHandle | null;
  sail: InstanceHandle | null;
  furl: InstanceHandle | null;
  pennant: InstanceHandle | null;
  lantern: InstanceHandle | null;
  wreck: InstanceHandle | null;
  dinghy: InstanceHandle | null;
  helmsman: Walker | null;
  rower: Walker | null;
  hands: Walker[];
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
  errand: { r: Relighting; back: number | null; inside: boolean } | null;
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
  st.sail = st.stage.spawnMesh(sailMesh(), HIDDEN);
  st.furl = st.stage.spawnMesh(furlMesh(), HIDDEN);
  st.pennant = st.stage.spawnMesh(pennantMesh(), HIDDEN);
  st.lantern = st.stage.spawnMesh(lanternMesh(), HIDDEN);
  st.lantern.setParams(1);
  st.helmsman = new Walker(st.stage, 0x5eaf00d, 3);
  st.helmsman.still = 'sit';
  st.helmsman.hide();
}

function release(st: State): void {
  for (const h of [st.hull, st.sail, st.furl, st.pennant, st.lantern, st.wreck, st.dinghy]) h?.release();
  for (const s of st.strokes) s.h.release();
  st.helmsman?.release();
  st.rower?.release();
  for (const w of st.hands) w.release();
  st.hull = st.sail = st.furl = st.pennant = st.lantern = st.wreck = st.dinghy = null;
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
  const door = { x: lamp.x - ((lamp.x - r.shore.x) * 0.9) / Math.max(0.9, Math.hypot(lamp.x - r.shore.x, lamp.z - r.shore.z)), z: lamp.z - ((lamp.z - r.shore.z) * 0.9) / Math.max(0.9, Math.hypot(lamp.x - r.shore.x, lamp.z - r.shore.z)) };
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
      if (r.phase === 'climb' && rower.arrived && r.t > CLIMB * 0.5) e.inside = true;
      if (r.phase === 'catch') e.inside = true;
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

function stroke(st: State, s: Omit<Stroke, 'h' | 't'>): void {
  const cap = capFor(24, 12, 0);
  if (cap === 0) return;
  let slot = st.strokes.find((k) => k.t >= k.life);
  if (!slot) {
    if (st.strokes.length >= cap) return;
    slot = { h: st.stage.spawnMesh(strokeMesh(), HIDDEN), t: 0, life: 0, x: 0, z: 0, yaw: 0, len: 0, vx: 0, vz: 0, wind: false };
    st.strokes.push(slot);
  }
  Object.assign(slot, s, { t: 0 });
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

// ─────────────────────────────────────────────────────────────── drawing ──

function draw(st: State, dt: number, seconds: number, w: { dirX: number; dirZ: number; strength: number }): void {
  const show = st.show!;
  const v = show.voyage;
  const b = v.boat;
  stepStrokes(st, dt);
  if (!v.repaired) {
    st.drawn = null;
    return;
  }
  ensure(st);
  if (st.was === false && st.repair === null && show.wreck) st.repair = 0;
  st.was = true;
  if (drawRepair(st, dt)) {
    st.pennant!.setMatrix(HIDDEN);
    st.lantern!.setMatrix(HIDDEN);
    st.helmsman!.hide();
    st.drawn = null;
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
  const x = b.x, y = SEA_Y - 0.03 + swell.heave * (1 - way * 0.4), z = b.z;
  st.hull!.setMatrix(fly(x, y, z, yaw, swell.pitch + lift, swell.roll + heel, 1, st.m));
  // The yard braced to the wind's side; the sail set as the helm sets it (none from the bow's eyes).
  const braceTo = across === 0 ? 0 : -Math.sign(across) * BRACE;
  st.brace += (braceTo - st.brace) * Math.min(1, dt * 1.5);
  // The sail fills with her way and furls as she stops (a look: nothing is set by the player).
  const want = v.launching ? (b.speed > 0.1 ? 0.55 : 0) : Math.max(0, Math.min(1, b.speed / (HELM.top * 0.6)));
  st.set += (want - st.set) * Math.min(1, dt * 2.2);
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
  st.lantern!.setMatrix(place(hx, hy + 0.02, hz, yaw, 1, 1, 1, st.m2));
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
  wind(st, x, z, w, dt);
}

export default defineSystem<State>({
  id: 'lights.sea.boat',
  order: 41,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, show: null, hull: null, sail: null, furl: null, pennant: null, lantern: null, wreck: null, dinghy: null, helmsman: null, rower: null, hands: [],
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
