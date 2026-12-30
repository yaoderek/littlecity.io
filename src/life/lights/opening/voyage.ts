// Her last voyage (Home 14): the storm's sea through the film, and her boat on it. Pure: a function of her course,
// the land and the film's clock. Owner: Home.
//
// The sea is one function of a place and the clock (src/render/sea-storm.ts `stormLift`, the very sums the sea is
// drawn with: src/render/shaders/storm.ts), and she floats on it: her heave, pitch and roll are a hull on springs
// following the water under her bow, her middle, her stern and her two sides, and her way along her course is her
// sail's pull, the water's drag and the slope of the water under her. So she climbs a swell's back bow up and slower,
// goes over its crest and runs down its face; and when the great wave comes up astern it lifts her stern, she runs
// down its face and is carried in with it, at its speed, because it is steep: nothing here says "now faster".
//
//   0 to about 5 s   she labours in; the swells overtake her
//   about 5 s        the great wave, risen astern, reaches her and takes her
//   7 s              it reaches the water's edge with her on it (OPENING.strike) and breaks; its white water runs up
//                    the strand; she is carried over the edge, grounds as the water drains from under her and heels
//   9 to 10 s        the next wash comes up the sand, floats her a moment and pushes her further up, to where the
//                    wreck lies; it draws back and she is left there
//
// Worked out once for a course (a few thousand small steps) and read from a table after, so a held moment
// (`&openingAt=`) is the same picture every time and the film can be hurried without the sea changing.

import { CELL_H, SEA_Y } from '@/core/grid';
import { stormLift, type SeaStorm } from '@/render/sea-storm';
import { ease, OPENING } from './beats';
import { BOW_REACH, stormCourse, type Course } from './course';

/** The great wave: how tall (columns), how fast it comes (columns a second), when it rises and when it has broken (seconds from the strike). */
export const GREAT = { height: 1.2, speed: 4.5, rises: -4.4, risen: -2.6, breaks: -0.8, broken: -0.1, gone: 0.95 } as const;
/** The washes up the strand, seconds from the strike: the great wave's own, and the next one's. */
export const WASH = { one: { from: -0.3, top: 0.7, back: 1.9 }, two: { from: 1.9, top: 2.75, back: 4.4 }, dry: 6.3 } as const;
/** She lies where the wreck lies from this long after the strike (the hull she was is the wreck from then). */
export const AT_REST = 3.8;
/** Her pace under sail in the open (columns a second). */
const PACE = 1.7;
/** How the water's slope under her drives her (columns a second squared for a slope of one), and how the great wave's body carries her. */
const SLOPE_PULL = 6.5, CARRY = 3.2;
/** Her hull as the water sees it: half her beam, how deep her middle floats, and how high over the sand she lies. */
const HALF_BEAM = 0.42, DRAUGHT = 0.03;
const STEP = 1 / 120;

export interface VoyageWorld {
  /** True where a column is land (or outside the world). */
  land(cx: number, cz: number): boolean;
}

/** Her pose at a moment. */
export interface Afloat {
  /** Columns along her course. */
  s: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Bow up +, and her heel (radians). */
  pitch: number;
  roll: number;
  /** Her speed along her course (columns a second). */
  speed: number;
  /** How much the ground has her, 0 afloat to 1 aground. */
  aground: number;
}

export interface Voyage {
  /** The storm's sea at `t` (for the shader, and the same sums for her). `swell`: the storm's swell then, 0 to 1. */
  sea(t: number, swell: number, out?: SeaStorm): SeaStorm;
  /** Her pose at `t`. */
  at(t: number, out?: Afloat): Afloat;
  /** The way the swells run (unit), and the landing (the water's edge on her course). */
  readonly dir: { x: number; z: number };
  readonly landing: { x: number; z: number };
  /** Columns from the landing, along the swells' way, to where the wreck lies. */
  readonly up: number;
  /** When the ground first has her (seconds). */
  readonly grounds: number;
}

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** The shorter way round from one heading to another (radians). */
const turn = (from: number, to: number): number => ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

/** How far a point of the water is from the shore (columns, about: the sea's own sheet says it exactly; 4 in the open). */
export function shoreAway(w: VoyageWorld, x: number, z: number): number {
  const bx = Math.floor(x), bz = Math.floor(z);
  let best = 4;
  for (let cz = bz - 3; cz <= bz + 3; cz++) for (let cx = bx - 3; cx <= bx + 3; cx++) {
    if (!w.land(cx, cz)) continue;
    const ax = Math.abs(x - cx - 0.5) - 0.5, az = Math.abs(z - cz - 0.5) - 0.5;
    const d = Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(Math.max(ax, az), 0);
    if (d < best) best = d;
  }
  // (A bank runs about a third of a column out under the water.)
  return Math.max(0, best - 0.3);
}

/** The white water on the strand `u` seconds after the strike: its front (0 to 1 of its reach) and how much of it (0 to 1). */
function washAt(u: number, w: { from: number; top: number; back: number }): { front: number; k: number } {
  if (u <= w.from || u >= w.back) return { front: 0, k: 0 };
  // Up fast and slowing (thrown up the sand), a moment's stand, then back down, slower.
  const up = clamp((u - w.from) / (w.top - w.from)), down = clamp((u - w.top) / (w.back - w.top));
  const front = (1 - (1 - up) * (1 - up)) * (1 - 0.8 * ease(down));
  return { front, k: Math.min(1, up * 5) * (1 - ease(down)) };
}

/**
 * The side of her wake the eye stands on: the side it will come round to (toward where the builder's view stands, `yaw` degrees), so
 * its move up to the beach carries on the way it already leans. 1: the drawn film is seen in a mirror (./trailer/landing.ts `other`).
 */
export function wakeSide(dir: { x: number; z: number }, yaw: number): 1 | -1 {
  const hy = (yaw * Math.PI) / 180;
  return dir.z * Math.sin(hy) - dir.x * Math.cos(hy) >= 0 ? 1 : -1;
}

/**
 * The film would be seen in a mirror on this beach (the beast's eye on the right). It was composed, and approved, the other way, so
 * a new Empire is given a beach where it plays so (src/app/lights.ts `seedAt`): 25 worlds of the first 40 mirrored it.
 */
export function mirrors(land: VoyageWorld['land'], wreck: Parameters<typeof voyageOf>[2], yaw: number): boolean {
  return wakeSide(voyageOf(stormCourse(land, wreck), { land }, wreck).dir, yaw) === 1;
}

export function voyageOf(c: Course, w: VoyageWorld, wreck: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number }): Voyage {
  const S = OPENING.strike;
  // The swells run the way her last stretch of water runs: in to the landing.
  const edge = c.at(c.afloat), out = c.at(Math.max(0, c.afloat - 9));
  let dx = edge.x - out.x, dz = edge.z - out.z;
  const dl = Math.hypot(dx, dz) || 1;
  dx /= dl;
  dz /= dl;
  if (dl < 0.5) {
    dx = Math.sin(wreck.yaw);
    dz = Math.cos(wreck.yaw);
  }
  const o = c.at(0);
  const along = (x: number, z: number): number => (x - o.x) * dx + (z - o.z) * dz;
  const edgeU = along(edge.x, edge.z);
  // How far up the sand she ends (her middle), and the washes' reach: the great wave's own well past her (it breaks
  // round her), the next one's to a little past where the wreck lies.
  const up = Math.max(0.4, (wreck.x - edge.x) * dx + (wreck.z - edge.z) * dz);
  const reach1 = up + BOW_REACH + 0.9, reach2 = up + 1.3;

  const sea = (t: number, swell: number, s: SeaStorm = {} as SeaStorm): SeaStorm => {
    const u = t - S;
    s.dirX = dx;
    s.dirZ = dz;
    s.t = t;
    s.ox = o.x;
    s.oz = o.z;
    s.landX = edge.x;
    s.landZ = edge.z;
    s.landR = 9;
    // The great wave: risen astern, at the water's edge at the strike, breaking as it comes into the shallows and
    // gone into white water a moment after (it runs on a little way under the sand's own level, spent).
    s.greatAt = edgeU + GREAT.speed * Math.min(u, GREAT.gone) * (u > 0 ? 0.6 : 1);
    s.broken = ease((u - GREAT.breaks) / (GREAT.broken - GREAT.breaks));
    s.great = GREAT.height * ease((u - GREAT.rises) / (GREAT.risen - GREAT.rises)) * (1 - ease((u - GREAT.broken) / (GREAT.gone - GREAT.broken)));
    // The swell eases as the great wave draws the sea into itself and breaks, and is the dawn's calm after.
    s.swell = swell * (1 - 0.35 * ease((u + 1.2) / 1.2));
    const a = washAt(u, WASH.one), b = washAt(u, WASH.two);
    s.wash = Math.max(a.front * reach1, b.front * reach2);
    s.washK = Math.max(a.k, b.k);
    // The sand stays wet where they ran, drying as the morning comes.
    s.wet = u < WASH.two.from ? reach1 * Math.min(1, washAt(Math.min(u, WASH.one.top), WASH.one).front) : Math.max(reach1, reach2 * washAt(Math.min(u, WASH.two.top), WASH.two).front);
    s.wetK = u <= 0 ? 0 : 1 - ease((u - WASH.two.back) / (WASH.dry - WASH.two.back));
    s.hullX = s.hullZ = s.hullYaw = s.hullK = 0;
    return s;
  };

  // Where the ground would hold her hull, along her course: deep water, the bank under the water's edge, the strand.
  const restY = (s: number): number => lerp(SEA_Y - 0.6, wreck.y, ease((s - (c.afloat - 1.5)) / 1.8));
  const breakS = Math.max(0, c.afloat - BOW_REACH);

  // ── her voyage, stepped ──
  const n = Math.ceil((S + AT_REST) / STEP) + 1;
  const T = { s: new Float32Array(n), y: new Float32Array(n), yaw: new Float32Array(n), pitch: new Float32Array(n), roll: new Float32Array(n), v: new Float32Array(n), g: new Float32Array(n) };
  // She starts where her own pace and the great wave's carry bring her to the edge at the strike.
  const takes = S - 1.9;
  let s = Math.max(0, breakS - GREAT.speed * 1.45 - PACE * takes);
  let v = PACE;
  const p0 = c.at(s);
  const st: SeaStorm = sea(0, 1);
  let y = SEA_Y - DRAUGHT + stormLift(st, p0.x, p0.z, shoreAway(w, p0.x, p0.z)), vy = 0;
  let pitch = 0, vp = 0, roll = 0, vr = 0, yaw = p0.yaw, grounds = Infinity;
  const wYaw = (from: number): number => from + turn(from, wreck.yaw);
  for (let i = 0; i < n; i++) {
    const t = i * STEP, u = t - S;
    // (The swell as the film has it: whole until she strikes, then going with the storm.)
    sea(t, 1 - ease((u - 0.3) / 2.2), st);
    const p = c.at(s);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const lift = (ax: number, az: number): number => stormLift(st, ax, az, shoreAway(w, ax, az));
    const R = BOW_REACH * 0.8;
    const hm = lift(p.x, p.z), hb = lift(p.x + fx * R, p.z + fz * R), ha = lift(p.x - fx * R, p.z - fz * R);
    const hl = lift(p.x - rx * HALF_BEAM, p.z - rz * HALF_BEAM), hr = lift(p.x + rx * HALF_BEAM, p.z + rz * HALF_BEAM);
    // Her hull is held up at her bow, her middle and her stern, each by the water there or the ground there,
    // whichever is higher: so with her forefoot on the sand and the wave still under her stern, her stern is lifted.
    const wb = SEA_Y - DRAUGHT + hb, wm = SEA_Y - DRAUGHT + hm, wa = SEA_Y - DRAUGHT + ha;
    const gb = restY(s + R), gm = restY(s), ga = restY(s - R);
    // (The washes on the strand lift her a little: thin water, but she is light.)
    const wash = st.washK * clamp((st.wash - ((p.x - edge.x) * dx + (p.z - edge.z) * dz) + BOW_REACH) / 1.2);
    const held = (g: number, wtr: number): number => ease((g - wtr + 0.02) / 0.14);
    const aground = ((held(gb, wb) + 2 * held(gm, wm) + held(ga, wa)) / 4) * (1 - 0.55 * wash * (u > WASH.two.from ? 1 : 0.4));
    if (aground > 0.5 && grounds === Infinity) grounds = t;
    const sb = Math.max(wb, gb), sm = Math.max(wm, gm), sa = Math.max(wa, ga);
    const wantY = (sb + 2 * sm + sa) / 4 + 0.05 * wash * (1 - aground);
    const slope = (hb - ha) / (2 * R);
    // (Lying on the sand she lies as the wreck lies: its own trim, and heeled over as the water leaves her.)
    // (She is a boat still, not thrown end over end: the water's slope tells on her less the steeper it is.)
    const soft = (v: number, most: number): number => most * Math.tanh(v / most);
    const wantPitch = soft(Math.atan((sb - sa) / (2 * R)) * 0.9, 0.34) + wreck.pitch * held(gm, wm) * held(ga, wa);
    // (Her heel once the sand has her forefoot is toward how she will lie: she never comes upright on her keel there.)
    const lies = Math.max(ease((gm - wm - 0.02) / 0.2) * held(ga, wa), 0.45 * held(gb, wb)) * (1 - 0.5 * wash);
    const wantRoll = lerp(soft(Math.atan((hl - hr) / (2 * HALF_BEAM)), 0.2), wreck.roll, lies);
    // Her hull on its springs: quick in heave, a little slower in pitch, slow and loose in roll.
    const ky = lerp(120, 140, aground), cy = lerp(14, 20, aground);
    vy += (ky * (wantY - y) - cy * vy) * STEP;
    y += vy * STEP;
    vp += (42 * (wantPitch - pitch) - 6.4 * vp) * STEP;
    pitch += vp * STEP;
    vr += (26 * (wantRoll - roll) - lerp(3.6, 7, aground) * vr) * STEP;
    roll += vr * STEP;
    // Her way: the sail pulls her to her pace, the water drags, and the water's slope under her drives her (down a
    // face, back on a swell's back); the body of the great wave carries what it holds at its own speed.
    const body = st.great > 0 ? clamp(1 - Math.abs(along(p.x, p.z) - st.greatAt - 0.4) / 2.6) * (st.great / GREAT.height) : 0;
    let a = (PACE - v) * 0.9 * (1 - aground) - SLOPE_PULL * slope * (1 - aground);
    a += CARRY * body * (GREAT.speed - v) * (1 - aground * 0.6);
    // Aground the sand holds her; a wash under her eases its hold and pushes her on up, toward where she will lie.
    a -= v * lerp(0, 7, aground);
    if (u > WASH.two.from) a += wash * (16 * (c.length - s) - 5 * v);
    else a += wash * aground * 2.2 * clamp((c.length - 0.9 - s) / 0.6) - v * 7 * clamp((s - (c.length - 1.1)) / 0.35);
    v = Math.max(0, v + a * STEP);
    s = Math.min(c.length, s + v * STEP);
    // Her head follows her course; taken by the wave she slews, to lie as the wreck lies.
    // (From a way off the edge: the wave has her quarter and she begins to broach.)
    const slew = ease((s - (breakS - 2.5)) / Math.max(0.5, c.length - breakS + 2.5));
    const wantYaw = p.yaw + turn(p.yaw, wYaw(p.yaw)) * slew;
    yaw += turn(yaw, wantYaw) * Math.min(1, STEP * 7);
    T.s[i] = s;
    T.y[i] = y;
    T.yaw[i] = yaw;
    T.pitch[i] = pitch;
    T.roll[i] = roll;
    T.v[i] = v;
    T.g[i] = aground;
  }
  // The last of it settles exactly into how the wreck lies (the springs leave a hair), over the last second.
  const endS = T.s[n - 1]!, endY = T.y[n - 1]!, endYaw = T.yaw[n - 1]!, endP = T.pitch[n - 1]!, endR = T.roll[n - 1]!;
  for (let i = 0; i < n; i++) {
    const k = ease((i * STEP - (S + AT_REST - 1.1)) / 1.0);
    if (k <= 0) continue;
    T.s[i] = T.s[i]! + (c.length - endS) * k;
    T.y[i] = T.y[i]! + (wreck.y - endY) * k;
    T.yaw[i] = T.yaw[i]! + turn(endYaw, wreck.yaw) * k;
    T.pitch[i] = T.pitch[i]! + (wreck.pitch - endP) * k;
    T.roll[i] = T.roll[i]! + (wreck.roll - endR) * k;
  }

  return {
    sea,
    dir: { x: dx, z: dz },
    landing: { x: edge.x, z: edge.z },
    up,
    grounds,
    at(t, a = {} as Afloat) {
      const f = clamp(t / STEP, 0, n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
      const rd = (arr: Float32Array): number => arr[i]! + (arr[i + 1]! - arr[i]!) * k;
      a.s = rd(T.s);
      const p = c.at(a.s);
      a.x = p.x;
      a.z = p.z;
      a.y = rd(T.y);
      a.yaw = T.yaw[i]! + turn(T.yaw[i]!, T.yaw[i + 1]!) * k;
      a.pitch = rd(T.pitch);
      a.roll = rd(T.roll);
      a.speed = rd(T.v);
      a.aground = rd(T.g);
      return a;
    },
  };
}

/** The terrace her wreck lies on stands this high (the strand: the lowest land). */
export const STRAND_Y = CELL_H;
