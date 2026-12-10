// The boat of chapter 3 at sea, as it is seen (design 4, 8; CONTRACTS Stage 2). Owner: Voyage.
//
//   launched   the moment the Rules say she is repaired, the mended hull takes the wreck's place on the
//              beach (the town's wreck is put away in the same frame) and slides upright down into the
//              water to her berth off the landing, a ring of water spreading as she floats
//   afloat     she rides the swell (src/life/boats/afloat.ts), her sail set as the helm sets it, raised and
//              lowered from the yard over a second; furled, a bundle on the yard
//   under way  her bow lifts with her way, she heels to leeward with the wind on her sail and leans out of a
//              turn; rings of wake spread behind her stern and off her bow
//   helmsman   a settler sits at the tiller while she is sailed, comes in or lies off a beacon
//   relighting a settler rows ashore in the dinghy, walks up to the lamp, and the flame catches there (a
//              tall flare that settles: the Finds owner's relit beacon burns on); then walks back and rows
//              back aboard
//
// Caps: one boat; wake rings one every WAKE columns (twice as far apart on a phone, none at the rough levels).

import { SEA_Y } from '@/core/grid';
import { hash } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { swellAt, wakeRing } from '@/life/boats/afloat';
import { flameMesh } from '@/life/mischief/meshes';
import { mulInto, fly, place } from '@/life/motion/pose';
import type { ShapePlan } from '@/resolve/plan';
import { HELM } from '@/empire/voyage/sailing';
import type { Relighting } from '@/empire/voyage/voyage';
import { groundY } from '../paths';
import { capFor, rough } from '../view';
import { Walker, type Pt } from '../walker';
import { boatMesh, dinghyMesh, furlMesh, RIG, sailMesh } from './meshes';
import { seaOf, type SeaShow } from './show';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Columns of way between two rings of wake. */
const WAKE = 0.9;
/** Seconds from the wreck on the beach to her berth. */
const LAUNCH = 4;
/** The rower's way back aboard, seconds: walking down, rowing. */
const BACK_WALK = 3;
const BACK_ROW = 3.5;

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  show: SeaShow | null;
  hull: InstanceHandle | null;
  sail: InstanceHandle | null;
  furl: InstanceHandle | null;
  dinghy: InstanceHandle | null;
  flame: InstanceHandle[];
  helmsman: Walker | null;
  rower: Walker | null;
  /** The sail as drawn: 0 furled … 1 full. */
  set: number;
  /** She was repaired when last looked at (null: not looked yet). */
  was: boolean | null;
  launch: number | null;
  wake: number;
  bowWake: number;
  lastX: number;
  lastZ: number;
  lastHeading: number;
  turnRate: number;
  speedWas: number;
  /** The rower's errand: the relight going on, then the way back. */
  errand: { r: Relighting; back: number | null; flare: number } | null;
  /** Where she is drawn (for the bubbles over her). */
  drawn: { x: number; y: number; z: number } | null;
  m: number[];
  m2: number[];
  m3: number[];
}

const states = new WeakMap<LifeStage, State>();

/** Where the boat is drawn now (world units, the top of her mast), or null: the bubbles over her use it. */
export function drawnBoat(stage: LifeStage): { x: number; y: number; z: number } | null {
  return states.get(stage)?.drawn ?? null;
}

function ensure(st: State): void {
  if (st.hull) return;
  st.hull = st.stage.spawnMesh(boatMesh(), HIDDEN);
  st.sail = st.stage.spawnMesh(sailMesh(), HIDDEN);
  st.furl = st.stage.spawnMesh(furlMesh(), HIDDEN);
  st.helmsman = new Walker(st.stage, 0x5eaf00d, 3);
  st.helmsman.still = 'sit';
  st.helmsman.hide();
}

function release(st: State): void {
  for (const h of [st.hull, st.sail, st.furl, st.dinghy]) h?.release();
  for (const f of st.flame) f.release();
  st.helmsman?.release();
  st.rower?.release();
  st.hull = st.sail = st.furl = st.dinghy = null;
  st.flame = [];
  st.helmsman = st.rower = null;
  st.errand = null;
  st.drawn = null;
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const wrapPi = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** A walk over the ground from a to b in a few steps (the walker's y follows the land). */
function overland(shape: ShapePlan | null, a: { x: number; z: number }, b: { x: number; z: number }): Pt[] {
  const out: Pt[] = [];
  for (let k = 1; k <= 4; k++) {
    const x = a.x + ((b.x - a.x) * k) / 4, z = a.z + ((b.z - a.z) * k) / 4;
    out.push({ x, y: groundY(shape, x, z) + 0.02, z });
  }
  return out;
}

function stepErrand(st: State, dt: number, seconds: number): void {
  const show = st.show!;
  const v = show.voyage;
  const now = v.relighting;
  if (now && (!st.errand || st.errand.r.id !== now.id)) st.errand = { r: { ...now }, back: null, flare: 0 };
  const e = st.errand;
  if (!e) return;
  if (now) e.r = { ...now };
  else if (e.back === null) e.back = 0;
  st.dinghy ??= st.stage.spawnMesh(dinghyMesh(), HIDDEN);
  if (!st.rower) {
    st.rower = new Walker(st.stage, 0x1a3b, 5);
    st.rower.still = 'sit';
  }
  const r = e.r;
  const rower = st.rower;
  const shore = { x: r.shore.x - (r.shore.x - r.from.x) * (0.6 / Math.max(0.6, Math.hypot(r.shore.x - r.from.x, r.shore.z - r.from.z))), z: r.shore.z - (r.shore.z - r.from.z) * (0.6 / Math.max(0.6, Math.hypot(r.shore.x - r.from.x, r.shore.z - r.from.z))) };
  const yawTo = Math.atan2(shore.x - r.from.x, shore.z - r.from.z);
  const swell = swellAt(seconds, 0.3, 1.1, 0.6);
  const rowAt = (u: number, back: boolean): void => {
    const k = ease(Math.max(0, Math.min(1, u)));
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
    if (r.phase === 'row') rowAt(r.t / 3.5, false);
    else {
      beached();
      if (r.phase === 'climb' && rower.still === 'sit') {
        rower.still = 'stand';
        rower.pace = 1.1;
        rower.at({ x: shore.x, y: groundY(st.shape, r.shore.x, r.shore.z) + 0.02, z: shore.z }, yawTo);
        rower.walk(overland(st.shape, r.shore, { x: r.lamp.x - (r.lamp.x - r.shore.x) * 0.12, z: r.lamp.z - (r.lamp.z - r.shore.z) * 0.12 }));
      }
      if (r.phase === 'catch') {
        rower.still = 'stand';
        rower.face(r.lamp.x, r.lamp.z);
        e.flare = Math.min(1, r.t / 1.6);
      }
      rower.update(dt);
    }
  } else {
    e.back += dt;
    e.flare = Math.max(0, 1 - e.back / 2.5) * 0.6 + 0.4 * Math.max(0, 1 - e.back / 6);
    if (e.back < BACK_WALK) {
      beached();
      if (e.back - dt <= 0) {
        rower.still = 'stand';
        rower.walk(overland(st.shape, rower, shore));
      }
    } else if (e.back < BACK_WALK + BACK_ROW) rowAt((e.back - BACK_WALK) / BACK_ROW, true);
    else {
      st.dinghy?.release();
      st.dinghy = null;
      rower.release();
      st.rower = null;
      for (const f of st.flame) f.release();
      st.flame = [];
      st.errand = null;
      return;
    }
    rower.update(dt);
  }
  // The flame at the lamp: a tall flare as it catches, settling (the beacon's own drawing burns on).
  if (e.flare > 0.01) {
    while (st.flame.length < 3) st.flame.push(st.stage.spawnMesh(flameMesh(st.flame.length), HIDDEN));
    const gy = groundY(st.shape, r.lamp.x, r.lamp.z);
    const draw = Math.floor(seconds * 6);
    st.flame.forEach((f, k) => {
      const tall = (0.5 + 1.1 * e.flare) * (0.85 + 0.3 * ((hash(draw, k) >>> 0) / 4294967296));
      f.setMatrix(place(r.lamp.x, gy + 1.9, r.lamp.z, (k * Math.PI) / 3 + draw * 0.4, 0.6 * (0.6 + e.flare * 0.6), tall, 0.6 * (0.6 + e.flare * 0.6), st.m2));
    });
  } else for (const f of st.flame) f.setMatrix(HIDDEN);
}

function draw(st: State, dt: number, seconds: number, wind: { dirX: number; dirZ: number; strength: number }): void {
  const show = st.show!;
  const v = show.voyage;
  const b = v.boat;
  if (!v.repaired) {
    st.drawn = null;
    return;
  }
  ensure(st);
  if (st.was === false && st.launch === null) st.launch = 0;
  st.was = true;
  // Her way and how fast she is turning (degrees a second, + to port), smoothed.
  const dh = ((((b.heading - st.lastHeading) % 360) + 540) % 360) - 180;
  st.lastHeading = b.heading;
  st.turnRate += ((dt > 0 ? dh / dt : 0) - st.turnRate) * Math.min(1, dt * 3);
  const way = Math.min(1, b.speed / HELM.top);
  const accel = dt > 0 ? (b.speed - st.speedWas) / dt : 0;
  st.speedWas = b.speed;
  const yaw = (b.heading * Math.PI) / 180 + Math.PI;
  const swell = swellAt(seconds, 0.61, 3.2, wind.strength * (1 + way));
  // Heel: to leeward with the wind across her sail, out of a turn; the bow lifts with her way.
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  const across = (wind.dirX * sz - wind.dirZ * sx) * Math.min(1.2, wind.strength);
  const heel = across * 0.07 * st.set + Math.max(-0.08, Math.min(0.08, st.turnRate * way * 0.0035));
  const lift = -(way * 0.035 + Math.max(-0.02, Math.min(0.03, accel * 0.04)));
  let x = b.x, y = SEA_Y - 0.03 + swell.heave * (1 - way * 0.4), z = b.z, ry = yaw, pitch = swell.pitch + lift, roll = swell.roll + heel;
  if (st.launch !== null) {
    st.launch += dt;
    const w = show.wreck;
    const u = Math.min(1, st.launch / LAUNCH);
    if (w) {
      // A beat on the sand, then down the beach and afloat.
      const k = ease(Math.max(0, (u - 0.15) / 0.85));
      x = w.x + (x - w.x) * k;
      z = w.z + (z - w.z) * k;
      y = w.y + (y - w.y) * k;
      ry = w.yaw + wrapPi(yaw - w.yaw) * k;
      pitch = w.pitch + (pitch - w.pitch) * k;
      roll = w.roll * (1 - ease(Math.min(1, u * 2))) + roll * k;
      if (u > 0.55 && (st.launch - dt) / LAUNCH <= 0.55) wakeRing(st.stage, x, z, 0.5, 4, 2.4);
    }
    if (u >= 1) st.launch = null;
  }
  st.hull!.setMatrix(fly(x, y, z, ry, pitch, roll, 1, st.m));
  // The sail: furled, half, full; brailed up under the helm's own eyes; furled while she is launched.
  const want = st.launch !== null ? 0 : v.launching ? (b.speed > 0.1 ? 0.55 : 0) : (show.brailed ? 0.18 : 1) * [0, 0.55, 1][b.sail]!;
  st.set += (want - st.set) * Math.min(1, dt * 2.2);
  const yard = place(0, RIG.yardY, RIG.mastZ, 0, 1, 1, 1, st.m2);
  if (st.set > 0.06) {
    const belly = 0.6 + 0.6 * Math.min(1.2, wind.strength) * (0.4 + way * 0.6);
    mulInto(st.m3, st.m, place(0, RIG.yardY, RIG.mastZ, 0, 1, st.set, belly, st.m2));
    st.sail!.setMatrix(st.m3);
  } else st.sail!.setMatrix(HIDDEN);
  if (st.set < 0.3) st.furl!.setMatrix(mulInto(st.m3, st.m, yard));
  else st.furl!.setMatrix(HIDDEN);
  const top = mulInto(st.m3, st.m, place(0, RIG.yardY + 0.5, RIG.mastZ, 0, 1, 1, 1, st.m2));
  st.drawn = { x: top[12]!, y: top[13]!, z: top[14]! };
  // The helmsman at the tiller while she is sailed, comes in or waits for a rower.
  const aboard = v.helm || v.launching || v.mooring !== null || v.relighting !== null || st.errand !== null;
  if (aboard && st.helmsman) {
    const c = Math.cos(ry), s = Math.sin(ry);
    st.helmsman.at({ x: x + s * RIG.seat.z, y: y + RIG.seat.y + swell.heave * 0.2, z: z + c * RIG.seat.z }, ry);
    st.helmsman.update(dt);
  } else if (st.helmsman) st.helmsman.hide();
  // Wake: rings behind her stern as she makes way, and off her bow when she makes good way.
  const moved = Math.hypot(b.x - st.lastX, b.z - st.lastZ);
  st.lastX = b.x;
  st.lastZ = b.z;
  if (!rough() && b.speed > 0.25 && st.launch === null) {
    const every = WAKE * (capFor(1, 2, 2));
    st.wake += moved;
    if (st.wake >= every) {
      st.wake = 0;
      wakeRing(st.stage, b.x - sx * 1.5, b.z - sz * 1.5, 0.3 + way * 0.25, 2.4 + way * 1.2, 2.2);
    }
    st.bowWake += moved;
    if (way > 0.45 && st.bowWake >= every * 1.7) {
      st.bowWake = 0;
      for (const side of [1, -1]) wakeRing(st.stage, b.x + sx * 1.3 + sz * 0.5 * side, b.z + sz * 1.3 - sx * 0.5 * side, 0.18, 2.2, 1.4);
    }
  }
}

export default defineSystem<State>({
  id: 'lights.sea.boat',
  order: 41,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, show: null, hull: null, sail: null, furl: null, dinghy: null, flame: [], helmsman: null, rower: null,
      set: 0, was: null, launch: null, wake: 0, bowWake: 0, lastX: 0, lastZ: 0, lastHeading: 0, turnRate: 0, speedWas: 0, errand: null, drawn: null,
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
        st.set = [0, 0.55, 1][show.voyage.boat.sail]!;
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
