// The sea alive (Life 01): life by the chart's waters (./waters.ts), drawn near her only, from the seed and the clock.
// Derek: "maybe if you have a shallow water reef, in the shallower waters there are dolphins that swim alongside your
// ship. They jump out of the water; it's just kind of nice."
//
//   dolphins       on warm and mild water, while she is under way: a pod of two or three (Sea 31; it was three to five)
//                  comes in from her side under the water, shoots ahead and rides at her bow, each surfacing in its own
//                  rhythm in low leaps (now and then one high). (Sea 36) While it does she sails quicker; when it comes,
//                  how long it stays and what it does to her are its rules' (../met/dolphins), drawn here. Then it races
//                  off ahead and is gone. The first pod ever: a said line and a Missions row while it is with her.
//   whale          in the deep, now and then, well off her side: the blow first, then the long back rolling up and
//                  over, then the flukes raised as it sounds. Sometimes, instead, a breach: it rises clear and falls
//                  back on its side in a great ring. The first whale is named.
//   flying fish    in the deep and on shelves of mild and warm water while she is under way: two or three burst from the
//                  water ahead of her bow and glide off low, each touching down in a little ring.
//   the settled    turtles, reef fish, floes, gulls, terns, sheep (./settled.ts).
//
// (Sea 31, Derek 2026-12-16: "a little too many … decrease their frequency by one half") Pods, whales and flights come
// half as often as Life 01 had them, a pod and a flight are half as many, and the settled are half as many (./settled.ts).
//
// Cheap: one small mesh each, a fixed pool of instances near her, nothing made a frame; nothing far away exists.

import { SEA_Y } from '@/core/grid';
import type { Mat4, Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import births from '@/life/lights/births/births.rules';
import deck from '@/life/lights/sea/met/deck/deck.rules';
import hunts from '@/life/lights/sea/hunts/hunts.rules';
import dolphinRules, { DOLPHINS, type PodNow } from '@/life/lights/sea/met/dolphins/dolphins.rules';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { capFor, rough } from '@/life/lights/view';
import { angleDelta, clamp01, easeIn, easeInOut, easeOut, glide, lerp } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import lines from './sealife.lines';
import { DOLPHIN_HINGE, dolphinMesh, dolphinTailMesh, flyingFishMesh, underMesh, WHALE_HINGE, whaleMesh, whaleTailMesh, whaleUnderMesh } from './sealife.meshes';
import sealife from './sealife.rules';
import { dropSettled, drawSettled, HIDDEN, hideSettled, makeSettled, settledCounts, settledWhere, type Settled } from './settled';
import { blow, splash } from './splash';
import { soundAt } from '@/life/lights/sound/hooks';
import { watersOf, type Waters } from './waters';
import { TINY_SIZE, tinyAt } from '@/life/tiny';

const M: Mat4 = new Array<number>(16).fill(0);
const M2: Mat4 = new Array<number>(16).fill(0);
const TAU = Math.PI * 2;

/** A piece hinged on a body at `h` (the body's frame), turned up about the hinge by `a` radians: body × T(h) × Rx(a), into `out`. */
export function hinged(out: Mat4, body: Mat4Like, h: readonly [number, number, number], a: number): Mat4 {
  const c = Math.cos(a), s = Math.sin(a);
  for (let r = 0; r < 3; r++) {
    const X = body[r]!, Y = body[4 + r]!, Z = body[8 + r]!;
    out[r] = X;
    out[4 + r] = c * Y + s * Z;
    out[8 + r] = -s * Y + c * Z;
    out[12 + r] = body[12 + r]! + h[0] * X + h[1] * Y + h[2] * Z;
  }
  out[3] = out[7] = out[11] = 0;
  out[15] = 1;
  return out;
}

/**
 * The pod: how it comes, stays and goes (seconds, columns). (Sea 31, Derek 2026-12-16: "decrease their frequency by one
 * half") The waits between pods, whales and flying fish are twice Life 01's, and a pod or a flight is half as many.
 */
export const POD = {
  /** Under way at least this (columns a second) for them to come, and to stay. */
  way: 0.9,
  /** (Sea 36: how often, how long: the rules'.) Seconds from one pod to the next; coming in; going. */
  again: DOLPHINS.again,
  come: DOLPHINS.come,
  go: DOLPHINS.go,
  /** Columns off her side they come from. */
  from: 13,
  /** How deep a dolphin swims between breaths (its middle under the water: the tip of its fin just cuts the surface). */
  deep: 0.2,
  /** (Sea 36) Drawn this much bigger than the mesh: she follows them, so they read from her helm. */
  size: 2.1,
  /** (Sea 36) Carrying her along, they leap this many columns out from her side. */
  out: 2.5,
  /** Round a ship lying still they swim a ring this wide (and each a little wider), at this pace (columns a second). */
  ring: 2.7,
  pace: 2.3,
} as const;

/** A dolphin's ways out of the water: seconds in it, how high its middle rises over the water, how far it surges ahead of its place. */
const ARCS = {
  /** A breath: the back and the fin roll over. */
  roll: { time: 0.8, high: -0.035, surge: 0.35 },
  /** A leap: all of it clear, in a long low arc. */
  leap: { time: 0.95, high: 0.5, surge: 1.15 },
  /** Now and then a high one, with a twist. */
  high: { time: 1.15, high: 0.9, surge: 1.35 },
} as const;
type ArcKind = keyof typeof ARCS;

/**
 * The whale: how often in the deep, how far off, its size (the drawing is 4.4 long). A sight, not company: the first
 * after a good minute of deep water each time the town is opened (it was 3 s), and `clear` columns or more off the line
 * she is sailing, so she never runs over it. (Home 44) `hunted`: she hunts whales: it comes within `wait` seconds of deep water and
 * stays up, blowing, till she is `near` columns off or it has blown `blows` times.
 */
export const WHALE = { first: [50, 110], again: [200, 380], near: 11, far: 16, clear: 6, show: 10.5, breach: 0.35, size: 1.6, pace: 0.9, hunted: { wait: 45, blows: 9, near: 7 } } as const;
/** Flying fish: how often under way, how many. */
export const FLYERS = { first: 6, again: [28, 64], n: [2, 3], way: 1.2 } as const;
/** (Sea 31) A pod is this many dolphins (Life 01: three to five), its pool of drawings the most of them. */
export const POD_N = DOLPHINS.n;

// ── the pod ──

interface Dolphin {
  body: InstanceHandle;
  tail: InstanceHandle;
  under: InstanceHandle;
  /** Its station at her bow: columns ahead of her middle past her bow, across (+ starboard). */
  ahead: number;
  lat: number;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Its middle's height over the water now. */
  y: number;
  /** In the water between breaths (seconds left), or in an arc (seconds into it). */
  arc: ArcKind | null;
  t: number;
  wait: number;
  /** Counts its breaths, so each gets its own seeded chance. */
  n: number;
  /** How far ahead of its place its last arc has carried it (it falls back to its place under the water). */
  surge: number;
  /** Its place on the ring round a ship lying still (radians). */
  round: number;
  /** Which of the twelve drawings a second is its own; its tail as last drawn. */
  phase: number;
  drawn: number;
  wag: number;
  out: boolean;
}

interface Pod {
  t: number;
  n: number;
  /** +1 from starboard, -1 from port. */
  side: number;
  /** The rules' count of it. */
  met: number;
  /** Where it comes from: columns ahead of her and to starboard. */
  from: { a: number; l: number };
  /** Seconds from when it began to go (null: not yet). */
  going: number | null;
  /** 0 riding her bow to 1 ringing a ship that lies still. */
  still: number;
}

/** How quickly a dolphin closes on its place (a second's share, as a rate). */
const FOLLOW = 3.2;

const STATIONS: readonly [ahead: number, lat: number][] = [
  [0.9, -0.95],
  [0.6, 1.05],
  [2.1, 0.15],
  [-0.3, -1.7],
  [-0.1, 1.8],
];

// ── the whale ──

interface Whale {
  t: number;
  x: number;
  z: number;
  yaw: number;
  /** Its middle's height over the water (world units), its pitch, its roll. */
  y: number;
  pitch: number;
  roll: number;
  breach: boolean;
  /** What it has done so far (a blow, a ring, a splash: each once). */
  did: number;
  /** The way from her to it: it turns away from her as it sounds, so its flukes rise square to her. */
  away: number;
  yaw0: number;
  /** (Home 44) Times it has blown again for her. */
  blows?: number;
}

// ── flying fish ──

interface Flyer {
  h: InstanceHandle;
  x: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  life: number;
  high: number;
  delay: number;
  y: number;
  ph: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  fx: Fx;
  waters: Waters | null;
  /** The terrain the waters were read from (a new shape: read again). */
  from: object | null;
  dolphins: Dolphin[];
  pod: Pod | null;
  whale: Whale | null;
  whaleH: { body: InstanceHandle; tail: InstanceHandle; under: InstanceHandle } | null;
  whaleWait: number;
  whaleDue: number;
  whales: number;
  flyers: Flyer[];
  flyWait: number;
  flyDue: number;
  flights: number;
  settled: Settled;
  unsay: (() => void) | null;
}

const states = new WeakMap<LifeStage, State>();

/** (Tests, pictures) What is alive near her now. */
export function sealifeNow(stage: LifeStage): { pod: number; riding: boolean; whale: boolean; flyers: number; settled: Record<string, number> } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    pod: st.pod ? st.pod.n : 0,
    riding: !!st.pod && st.pod.t > POD.come && st.pod.going === null,
    whale: !!st.whale,
    flyers: st.flyers.filter((f) => f.t < f.life).length,
    settled: settledCounts(st.settled),
  };
}

/** (Home 44) Columns from her to the whale at the top of the water, and to the nearest seals ashore (null: none about). */
export function sealifeBy(stage: LifeStage, x: number, z: number): { whale: number | null; seals: number | null } {
  const st = states.get(stage), wh = st?.whale, off = (p: { x: number; z: number }): number => Math.hypot(p.x - x, p.z - z);
  const near = st ? settledWhere(st.settled).filter((q) => q.kind === 'seals').map(off) : [];
  return { whale: wh && wh.t > 1 && wh.t < SOUND + 1.5 ? off(wh) : null, seals: near.length ? Math.min(...near) : null };
}

/** Asked for by a prepared scene: the next pod, whale or flight comes at once where the water suits it. */
const soon = new Set<'whale' | 'breach' | 'flyers'>();

/** (Prepared scenes) The next whale or flight comes at once, if the water suits it (a pod: the deck's `prepare`). */
export function sealifeSoon(what: 'whale' | 'breach' | 'flyers'): void {
  soon.add(what);
}

const between = (seed: number, r: readonly [number, number], ...parts: (string | number)[]): number => r[0] + (r[1] - r[0]) * rand(seed, 'sealife', ...parts);

function forward(yaw: number): [number, number] {
  return [Math.sin(yaw), Math.cos(yaw)];
}

/** Her bow's distance ahead of her middle (columns). */
function hullSize(kind: string): [bow: number, beam: number] {
  try {
    const [length, beam] = drawnHullOf(kind as Parameters<typeof drawnHullOf>[0]);
    return [length * 0.5, beam];
  } catch {
    return [1.2, 0.9];
  }
}

function hideDolphin(d: Dolphin): void {
  d.body.setMatrix(HIDDEN);
  d.tail.setMatrix(HIDDEN);
  d.under.setMatrix(HIDDEN);
}

function drawPod(st: State, w: Waters, b: { x: number; z: number; yaw: number; speed: number; bow: number; beam: number }, t: number, dt: number, rush: number): void {
  const pod = st.pod;
  if (!pod) {
    for (const d of st.dolphins) hideDolphin(d);
    return;
  }
  const [fx, fz] = forward(b.yaw);
  const rx = fz, rz = -fx;
  // Under way they ride her bow; round a ship lying still they swim a ring (never hanging in the water beside her).
  pod.still += ((Math.abs(b.speed) < POD.way * 0.6 ? 1 : 0) - pod.still) * glide(0.9, dt);
  const come = easeInOut(clamp01(pod.t / POD.come));
  const go = pod.going === null ? 0 : easeIn(clamp01(pod.going / POD.go));
  const with_ = come > 0.85 && go < 0.15;
  const calm = !rough();
  // (Sea 36) Carrying her along, one of them is always out of the water: as the last one up comes down, the next leaps.
  let due = -1;
  if (with_ && calm && rush > 0.5) {
    let up = false, least = Infinity;
    for (let i = 0; i < Math.min(pod.n, st.dolphins.length); i++) {
      const d = st.dolphins[i]!;
      if (d.arc) up ||= d.arc !== 'roll' && d.t < ARCS[d.arc].time * 0.72;
      else if (d.wait < least) [least, due] = [d.wait, i];
    }
    if (up) due = -1;
  }
  for (let i = 0; i < st.dolphins.length; i++) {
    const d = st.dolphins[i]!;
    if (i >= pod.n) {
      hideDolphin(d);
      continue;
    }
    // ── its breath: under a while, then up in an arc (a roll of the back, a leap, now and then a high one) ──
    let high = -POD.deep, rise = 0, kk = 0;
    if (d.arc) {
      const A = ARCS[d.arc];
      d.t += dt;
      kk = d.t / A.time;
      if (kk >= 1) {
        d.arc = null;
        d.wait = (with_ ? 0.5 - 0.3 * rush : 1.1) + 1.1 * rand(st.seed, 'sealife', 'gap', i, d.n);
        kk = 0;
      } else {
        // A thrown thing's path: up and over, as fast down as it went up.
        high = -POD.deep + (A.high + POD.deep) * 4 * kk * (1 - kk);
        rise = ((A.high + POD.deep) * 4 * (1 - 2 * kk)) / A.time;
        // It surges ahead of its place while it is out, and falls back to it under the water.
        d.surge = A.surge * easeInOut(kk);
      }
    }
    if (!d.arc) {
      d.wait -= dt;
      d.surge += (0 - d.surge) * glide(1.3, dt);
      if (d.wait <= 0 || i === due) {
        const r = rand(st.seed, 'sealife', 'arc', i, d.n++);
        d.arc = !with_ || !calm ? 'roll' : i === due ? (d.n % 4 === 2 ? 'high' : 'leap') : d.n % 5 === 2 ? 'high' : r < 0.5 + 0.3 * rush ? 'leap' : 'roll';
        d.t = 0;
      }
    }
    // ── its place: at her bow, wandering a little; or on its ring round her; coming in from her side, going off astern ──
    // (Carrying her along, they run on ahead and weave across her bow: she follows them.)
    const ahead0 = b.bow + d.ahead + rush * (1.4 + i * 0.6) + Math.sin(t * 0.45 + i * 1.7) * 0.35 + d.surge;
    // (Alongside her, clear of her side however broad she is.)
    const clear = d.ahead < 0.1 ? b.beam / 2 + 0.5 : 0;
    let lat0 = Math.sign(d.lat) * Math.max(Math.abs(d.lat), clear) + Math.sin(t * 0.6 + i * 2.3) * 0.22;
    // (Out to either side of her by turns, clear of her sail as seen from her helm.)
    const wide = (i % 2 ? 1 : -1) * (b.beam / 2 + POD.out + (i >> 1) * 0.9 + 0.4 * Math.sin(t * 0.6 + i * 2.3));
    lat0 += (wide - lat0) * rush;
    if (!w.water(b.x + fx * ahead0 + rx * lat0, b.z + fz * ahead0 + rz * lat0)) lat0 *= 0.3;
    // (The ring: each a little wider than the last and spread round it, quicker while it is out of the water.)
    const R = POD.ring + b.beam / 2 + i * 0.55;
    d.round += ((pod.side * POD.pace * (d.arc && d.arc !== 'roll' ? 1.35 : 1)) / R) * dt * pod.still;
    const ringA = Math.cos(d.round) * R, ringL = Math.sin(d.round) * R;
    const fromA = pod.from.a - i * 1.2, fromL = pod.from.l + pod.side * i * 1.5;
    // (Going, they race off ahead of her and away to one side.)
    const awayA = 15 + i * 2, awayL = -pod.side * (5 + i * 1.5);
    const k = pod.going === null ? come : 1;
    let ah = lerp(ahead0, ringA, pod.still), la = lerp(lat0, ringL, pod.still);
    ah = fromA + (ah - fromA) * k;
    la = fromL + (la - fromL) * k;
    ah += (awayA - ah) * go;
    la += (awayL - la) * go;
    // (Led by her way: it follows its place a moment behind, so the place is set that much ahead.)
    const lead = Math.max(0, b.speed) / FOLLOW;
    const tx = b.x + fx * (ah + lead) + rx * la, tz = b.z + fz * (ah + lead) + rz * la;
    if (pod.t <= dt + 1e-6) {
      d.x = tx;
      d.z = tz;
      d.yaw = b.yaw;
      d.pitch = 0;
    }
    // It follows its place (the lag reads as swimming), turned the way it goes.
    const px = d.x, pz = d.z;
    const f = 1 - Math.exp(-dt * FOLLOW);
    d.x += (tx - d.x) * f;
    d.z += (tz - d.z) * f;
    const vx = (d.x - px) / Math.max(dt, 1e-3), vz = (d.z - pz) / Math.max(dt, 1e-3);
    const way = Math.hypot(vx, vz);
    if (way > 0.2) d.yaw += angleDelta(d.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 5);
    // Its nose along its path: up as it leaves the water, level over the top, down as it goes back in.
    const want = d.arc ? Math.atan2(rise, Math.max(way, 1.6)) : 0;
    d.pitch += (Math.max(-1.1, Math.min(1.1, want)) - d.pitch) * glide(d.arc ? 14 : 5, dt);
    d.y = high;
    const twist = d.arc === 'high' ? Math.sin(kk * Math.PI) * 1.1 * (i % 2 ? 1 : -1) : 0;
    // ── drawn: the body and its tail (beating, on twos); under the water its shape on the surface ──
    const q = onTwos(t, d.phase);
    if (q !== d.drawn) {
      d.drawn = q;
      // Under the water the tail drives it; in the air it trails, curled down as it comes over the top.
      d.wag = d.arc && d.arc !== 'roll' ? -0.3 * Math.sin(kk * Math.PI) + 0.12 * Math.sin(q * 19 + i) : 0.24 * Math.sin(q * 13 + i * 2.1);
    }
    const body = fly(d.x, SEA_Y + d.y * POD.size, d.z, d.yaw, d.pitch, twist, POD.size, M);
    d.body.setMatrix(body);
    d.tail.setMatrix(hinged(M2, body, DOLPHIN_HINGE, d.wag));
    // (Its shape on the water: strong while it is under, faint as a shadow while it is in the air.)
    const under = clamp01((0.02 - d.y) / 0.14);
    d.under.setMatrix(place(d.x, SEA_Y + 0.03, d.z, d.yaw, POD.size, 1, POD.size, M));
    d.under.setParams((0.12 + 0.3 * under) * (1 - go) * Math.min(1, pod.t / 1.2));
    // ── the water: a ring as its back rolls over; white water thrown up as it leaps out, more as it comes down ──
    const out = d.y > -0.02;
    if (out !== d.out) {
      d.out = out;
      const nx = d.x + Math.sin(d.yaw) * 0.35, nz = d.z + Math.cos(d.yaw) * 0.35;
      if (d.arc === 'roll' || !d.arc) wakeRing(st.stage, nx, nz, 0.3, 1.9, 0.9);
      else if (out) splash(st.fx, st.stage, d.x, d.z, d.arc === 'high' ? 0.62 : 0.5, 0, d.yaw);
      else {
        splash(st.fx, st.stage, nx, nz, d.arc === 'high' ? 0.9 : 0.72, 0, d.yaw);
        soundAt(st.stage, 'splash', { x: nx, z: nz }, { gain: 0.35, rate: 1.25 });
        if (d.arc === 'high') soundAt(st.stage, 'dolphin', { x: nx, z: nz }, { wait: 0.3 });
        wakeRing(st.stage, nx, nz, 0.28, 2.4, 1.3);
      }
    }
  }
}

function startPod(st: State, p: Readonly<PodNow>, b: { x: number; z: number; yaw: number }): void {
  const n = Math.min(st.dolphins.length, p.count);
  // (Sea 52) In from her side, from as near as her eye does not reach: beside her, or further astern.
  const [fx, fz] = forward(b.yaw), eyes = contentOf(empireOf(st.stage)!, births);
  let from = { a: -30, l: p.side * POD.from };
  for (const a of [-4, -10, -16, -23]) {
    const l = [p.side, -p.side].map((s) => s * POD.from).find((q) => !eyes?.inSight(b.x + fx * a + fz * q, b.z + fz * a - fx * q, 0.8, 2));
    if (l === undefined) continue;
    from = { a, l };
    break;
  }
  st.pod = { from, t: 0, n, side: p.side, met: p.n, going: null, still: 0 };
  for (let i = 0; i < st.dolphins.length; i++) {
    const d = st.dolphins[i]!;
    d.arc = null;
    d.wait = 0.6 + i * 0.5;
    d.surge = 0;
    d.round = (i / Math.max(1, n)) * TAU;
    d.out = false;
  }
  const empire = empireOf(st.stage);
  const rules = empire ? contentOf(empire, sealife) : null;
  if (rules?.meet('dolphins')) {
    st.unsay?.();
    st.unsay = sayAtSea({ ui: 'sealife-dolphins', text: lines.line('sealife.dolphins'), x: b.x, y: SEA_Y, z: b.z, life: 6 }, st.stage);
  }
}

// ── the whale ──

function startWhale(st: State, w: Waters, b: { x: number; z: number; yaw: number; speed: number }, breach = false, hunted = false): boolean {
  const [fx, fz] = forward(b.yaw);
  for (let i = 0; i < 12; i++) {
    const side = rand(st.seed, 'sealife', 'whale-side', st.whales, i) < 0.5 ? -1 : 1;
    const ang = side * (0.2 + rand(st.seed, 'sealife', 'whale-a', st.whales, i) * 0.6);
    const dist = WHALE.near + rand(st.seed, 'sealife', 'whale-d', st.whales, i) * (WHALE.far - WHALE.near);
    const c = Math.cos(ang), s = Math.sin(ang);
    const dx = fx * c + fz * s, dz = -fx * s + fz * c;
    const x = b.x + dx * dist, z = b.z + dz * dist;
    if (dist * Math.abs(Math.sin(ang)) < WHALE.clear) continue; // too near the line she is sailing
    if (!w.water(x, z) || w.band(x, z) !== 'deep' || !w.open(x, z, 4)) continue;
    // It swims across her sight, so she sees it side on (its long back, a breach's whole length), the way that takes
    // it further from where she will be: never under her.
    const away = Math.atan2(x - b.x, z - b.z);
    const ahead = { x: b.x + fx * Math.max(0, b.speed) * 6, z: b.z + fz * Math.max(0, b.speed) * 6 };
    const end = (y: number): number => Math.hypot(x + Math.sin(y) * 7 - ahead.x, z + Math.cos(y) * 7 - ahead.z);
    const yaw = end(away + Math.PI / 2) >= end(away - Math.PI / 2) ? away + Math.PI / 2 : away - Math.PI / 2;
    st.whale = { t: 0, x, z, yaw, yaw0: yaw, y: -2 * WHALE.size, pitch: 0, roll: 0, breach: breach || (!hunted && st.whales > 0 && rand(st.seed, 'sealife', 'breach', st.whales) < WHALE.breach), did: 0, away };
    st.whales++;
    const empire = empireOf(st.stage);
    const rules = empire ? contentOf(empire, sealife) : null;
    if (rules?.meet('whale')) {
      st.unsay?.();
      st.unsay = sayAtSea({ ui: 'sealife-whale', text: lines.line('sealife.whale'), x, y: SEA_Y, z, life: 5 }, st.stage);
    }
    return true;
  }
  return false;
}

/** A value through keys [t, v] (rising t), eased between each pair. */
function through(keys: readonly (readonly [number, number])[], t: number): number {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 0; i + 1 < keys.length; i++) {
    const [t0, v0] = keys[i]!, [t1, v1] = keys[i + 1]!;
    if (t <= t1) return v0 + (v1 - v0) * easeInOut((t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1]![1];
}

/** The whale at the surface (its middle's height in its own lengths-across, its pitch) until it sounds at `SOUND` seconds. */
const SOUND = 5.2;
const SURFACE_Y: readonly (readonly [number, number])[] = [[0, -1.0], [1.5, -0.2], [3.0, -0.36], [4.4, -0.2], [SOUND, -0.2]];
const SURFACE_PITCH: readonly (readonly [number, number])[] = [[0, 0.24], [1.5, 0.08], [3.0, -0.04], [4.4, 0.07], [SOUND, 0]];
const DIVE_PITCH: readonly (readonly [number, number])[] = [[SOUND, 0], [7.3, -0.85], [9.2, -1.3]];
/** Its tail on its stock as it sounds: lifted, the flukes carried high, then following the body down. */
const DIVE_TAIL: readonly (readonly [number, number])[] = [[SOUND + 0.3, 0], [7.2, 0.6], [9.2, 0.1]];

function drawWhale(st: State, signals: Signals, dt: number): void {
  const wh = st.whale;
  const h = st.whaleH;
  if (!h) return;
  if (!wh) {
    h.body.setMatrix(HIDDEN);
    h.tail.setMatrix(HIDDEN);
    h.under.setMatrix(HIDDEN);
    return;
  }
  wh.t += dt;
  const t = wh.t;
  const S = WHALE.size;
  const once = (n: number): boolean => {
    if (wh.did >= n) return false;
    wh.did = n;
    return true;
  };
  let tail: number, shade: number;
  if (wh.breach) {
    // Up out of the deep along its own length, two thirds of it clear, turning onto its back; it hangs, topples, and
    // comes down flat in a great burst of white water.
    const UP = 1.05;
    const [fx, fz] = forward(wh.yaw);
    const launch = clamp01((t - 0.6) / 1.15), fall = clamp01((t - 1.75) / 0.95), sink = clamp01((t - 2.62) / 0.9);
    const along = (-2.4 + 3.35 * easeOut(launch)) * S;
    wh.pitch = UP - (UP - 0.08) * easeIn(fall);
    wh.roll = 1.75 * easeInOut(clamp01((t - 0.9) / 1.7));
    const fwd = along * Math.cos(UP) + 1.1 * S * easeInOut(fall);
    wh.y = along * Math.sin(UP) - (0.95 * S * Math.sin(UP) + 0.25 * S) * easeIn(fall) - 2.4 * S * easeInOut(sink);
    const x = wh.x + fx * fwd, z = wh.z + fz * fwd;
    tail = -0.25 * Math.sin(launch * Math.PI) + 0.3 * easeInOut(fall) * (1 - sink);
    shade = Math.min(1, t / 0.6) * (1 - clamp01((t - 0.6) / 0.5)) + 0.8 * sink * (1 - sink) * 4 * 0.5;
    if (t > 0.15 && once(1)) wakeRing(st.stage, wh.x - fx * 1.5 * S * Math.cos(UP), wh.z - fz * 1.5 * S * Math.cos(UP), 0.9, 2.4, 1.6);
    if (t > 0.62 && once(2)) splash(st.fx, st.stage, wh.x + fx * (-0.6 * S), wh.z + fz * (-0.6 * S), 1.5);
    if (fall > 0.82 && once(3)) {
      soundAt(st.stage, 'splash-big', { x, z }, { gain: 1.3, rate: 0.7 });
      splash(st.fx, st.stage, x, z, 2.7);
      splash(st.fx, st.stage, x + fx * 1.5 * S, z + fz * 1.5 * S, 1.9, 0.06);
      splash(st.fx, st.stage, x - fx * 1.4 * S, z - fz * 1.4 * S, 1.6, 0.12);
      wakeRing(st.stage, x, z, 1.8, 2.8, 2.6);
    }
    if (sink > 0.5 && once(4)) wakeRing(st.stage, x, z, 1.2, 3.2, 2.8);
    const body = fly(x, SEA_Y + wh.y, z, wh.yaw, wh.pitch, wh.roll, S, M);
    h.body.setMatrix(body);
    h.tail.setMatrix(hinged(M2, body, WHALE_HINGE, tail));
    h.under.setMatrix(place(x, SEA_Y + 0.03, z, wh.yaw, S, 1, S, M));
    h.under.setParams(0.5 * clamp01(shade));
    if (t > 4.4) st.whale = null;
    return;
  }
  // It comes up and blows; swims on, its back awash, and blows again; then arches its back, lifts its flukes clear
  // and slides down after its own nose, turning away from her as it goes.
  const sounding = t > SOUND;
  wh.yaw = wh.yaw0 + angleDelta(wh.yaw0, wh.away) * 0.75 * easeInOut(clamp01((t - 4.4) / 2.8));
  const [fx, fz] = forward(wh.yaw);
  const pace = WHALE.pace * (0.6 + 0.4 * clamp01(t / 2));
  if (!sounding) {
    wh.y = through(SURFACE_Y, t) * S;
    wh.pitch = through(SURFACE_PITCH, t);
    wh.x += fx * pace * dt;
    wh.z += fz * pace * dt;
    tail = 0.1 * Math.sin(t * 2.1);
  } else {
    wh.pitch = through(DIVE_PITCH, t);
    const v = pace * (1 + 0.5 * clamp01((t - 7) / 1.5));
    wh.x += fx * v * Math.cos(wh.pitch) * dt;
    wh.z += fz * v * Math.cos(wh.pitch) * dt;
    wh.y += v * Math.sin(wh.pitch) * dt;
    tail = through(DIVE_TAIL, t);
  }
  const body = fly(wh.x, SEA_Y + wh.y, wh.z, wh.yaw, wh.pitch, 0, S, M);
  h.body.setMatrix(body);
  h.tail.setMatrix(hinged(M2, body, WHALE_HINGE, tail));
  // Its bulk under the water: seen as it rises, along its sides while it swims, gone as it sounds.
  shade = Math.min(1, t / 1.2) * (1 - clamp01((t - SOUND - 0.6) / 1.6));
  h.under.setMatrix(place(wh.x, SEA_Y + 0.03, wh.z, wh.yaw, S, 1, S, M));
  h.under.setParams(0.42 * shade);
  // The blow, from the crown of its head, as its head clears the water; the wash round it as it swims.
  const head = { x: wh.x + fx * 1.36 * S, z: wh.z + fz * 1.36 * S };
  const wind = signals.wind(wh.x, wh.z);
  const puff = (): void => blow(st.stage, head.x, SEA_Y + wh.y + 0.32 * S, head.z, wh.yaw, 2.1, wind.dirX * 0.25 * wind.strength, wind.dirZ * 0.25 * wind.strength);
  if (t > 1.25 && once(1)) {
    puff();
    soundAt(st.stage, 'spout', head);
    soundAt(st.stage, 'whale', head, { wait: 1.6 });
    wakeRing(st.stage, wh.x + fx * 0.6 * S, wh.z + fz * 0.6 * S, 1.3, 2.0, 2.2);
  }
  if (t > 2.7 && once(2)) wakeRing(st.stage, head.x, head.z, 0.9, 2.2, 2.0);
  if (t > 4.2 && once(3)) {
    puff();
    soundAt(st.stage, 'spout', head);
    wakeRing(st.stage, wh.x, wh.z, 1.2, 2.0, 2.2);
  }
  if (t > 6.2 && once(4)) wakeRing(st.stage, wh.x + fx * 0.4 * S, wh.z + fz * 0.4 * S, 1.0, 2.4, 2.2);
  // The flukes going under: the last of it, a little white water and a wide ring.
  const flukes = wh.y - (1.3 * Math.sin(wh.pitch) + 1.2 * Math.sin(wh.pitch + tail)) * S;
  if (t > 7.4 && flukes < 0.1 && once(5)) {
    const bx = wh.x - fx * 1.6 * S * Math.cos(wh.pitch), bz = wh.z - fz * 1.6 * S * Math.cos(wh.pitch);
    splash(st.fx, st.stage, bx, bz, 0.7);
    wakeRing(st.stage, bx, bz, 0.8, 3.0, 2.6);
  }
  if (t > WHALE.show) st.whale = null;
}

/** (Home 44) She hunts for it and is not near yet: it swims on at the top (its height and its lie are the same at both blows). */
function whaleStays(st: State, w: Waters, b: { x: number; z: number }): void {
  const wh = st.whale;
  if (!wh || wh.breach || wh.t < 4.4 || wh.t >= SOUND || (wh.blows ?? 0) >= WHALE.hunted.blows) return;
  const [fx, fz] = forward(wh.yaw0);
  if (Math.hypot(wh.x - b.x, wh.z - b.z) <= WHALE.hunted.near || !w.open(wh.x + fx * 4, wh.z + fz * 4, 3)) return;
  wh.blows = (wh.blows ?? 0) + 1;
  wh.t -= 2.9;
  wh.did = 1;
}

// ── flying fish ──

function startFlight(st: State, w: Waters, b: { x: number; z: number; yaw: number; bow: number; speed: number }): void {
  const [fx, fz] = forward(b.yaw);
  const n = Math.min(st.flyers.length, FLYERS.n[0] + Math.floor(rand(st.seed, 'sealife', 'fly-n', st.flights) * (FLYERS.n[1] - FLYERS.n[0] + 1)));
  const side = rand(st.seed, 'sealife', 'fly-side', st.flights) < 0.5 ? -1 : 1;
  for (let i = 0; i < st.flyers.length; i++) {
    const f = st.flyers[i]!;
    if (i >= n) {
      f.t = f.life = 0;
      continue;
    }
    const r = (k: string): number => rand(st.seed, 'sealife', 'fly', st.flights, i, k);
    const ahead = b.bow + 1.6 + r('a') * 2.5, lat = side * (0.4 + r('l') * 1.8);
    const x = b.x + fx * ahead + fz * lat, z = b.z + fz * ahead - fx * lat;
    if (!w.water(x, z)) {
      f.t = f.life = 0;
      continue;
    }
    // Off ahead and away to her side, faster than she sails.
    const turn = side * (0.25 + r('t') * 0.5);
    const c = Math.cos(turn), s = Math.sin(turn);
    const speed = Math.max(0, b.speed) + 3.2 + r('v') * 1.6;
    Object.assign(f, { x, z, vx: (fx * c + fz * s) * speed, vz: (-fx * s + fz * c) * speed, t: 0, life: 1.5 + r('life') * 0.9, high: 0.34 + r('h') * 0.26, delay: i * 0.14 + r('d') * 0.22, y: 0, ph: r('ph') * TAU });
  }
  st.flights++;
}

/** A flying fish's height through its flight (0 to 1): out of the water fast, a long glide sinking slowly, a quick drop. */
function glidePath(k: number): number {
  if (k < 0.16) return easeOut(k / 0.16);
  if (k < 0.8) return 1 - 0.45 * easeInOut((k - 0.16) / 0.64);
  return 0.55 * (1 - easeIn((k - 0.8) / 0.2));
}

function drawFlyers(st: State, w: Waters, dt: number): void {
  for (const f of st.flyers) {
    if (f.t >= f.life) {
      f.h.setMatrix(HIDDEN);
      continue;
    }
    if (f.delay > 0) {
      f.delay -= dt;
      f.h.setMatrix(HIDDEN);
      if (f.delay <= 0) wakeRing(st.stage, f.x, f.z, 0.08, 1.8, 0.7);
      continue;
    }
    f.t += dt;
    // (Quickest as it bursts out, easing as it glides.)
    const k = f.t / f.life;
    const pace = 1.25 - 0.5 * k;
    f.x += f.vx * pace * dt;
    f.z += f.vz * pace * dt;
    if (k >= 1 || !w.water(f.x, f.z)) {
      f.t = f.life;
      wakeRing(st.stage, f.x, f.z, 0.09, 2.0, 0.8);
      f.h.setMatrix(HIDDEN);
      continue;
    }
    const y = f.high * glidePath(k);
    // Its nose along its path; a slow rock on its wings as it glides.
    const pitch = Math.max(-0.7, Math.min(0.8, Math.atan2((y - f.y) / Math.max(dt, 1e-3), Math.hypot(f.vx, f.vz) * pace)));
    f.y = y;
    f.h.setMatrix(fly(f.x, SEA_Y + 0.03 + y, f.z, Math.atan2(f.vx, f.vz), pitch, Math.sin(f.t * 4.2 + f.ph) * 0.14, 1.7, M));
  }
}

function hideAll(st: State): void {
  for (const d of st.dolphins) hideDolphin(d);
  if (st.whaleH) for (const h of [st.whaleH.body, st.whaleH.tail, st.whaleH.under]) h.setMatrix(HIDDEN);
  for (const f of st.flyers) f.h.setMatrix(HIDDEN);
  hideSettled(st.settled);
}

export default defineSystem<State>({
  id: 'lights.sealife',
  create: (ctx) => {
    const st: State = {
      stage: ctx.stage,
      seed: ctx.seed,
      fx: new Fx(ctx.stage),
      waters: null,
      from: null,
      dolphins: [],
      pod: null,
      whale: null,
      whaleH: null,
      whaleWait: 0,
      whaleDue: -1,
      whales: 0,
      flyers: [],
      flyWait: 0,
      flyDue: FLYERS.first,
      flights: 0,
      settled: makeSettled(ctx.seed),
      unsay: null,
    };
    states.set(ctx.stage, st);
    // The debug handle for pictures (like window.__lcSilhouettes): what is drawn near her, and where.
    (globalThis as { __lcSealife?: () => unknown }).__lcSealife = () => ({ ...sealifeNow(ctx.stage), where: settledWhere(st.settled), whale: st.whale && { x: st.whale.x, z: st.whale.z }, boat: seaOf(ctx.stage)?.voyage?.boat });
    return st;
  },
  sync(st, next) {
    const terrain = next.shape.terrain;
    // Only the Empire's chart has waters: its shelf.
    if (terrain === st.from) return;
    st.from = terrain;
    st.waters = terrain.shelf ? watersOf(terrain) : null;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const show = seaOf(st.stage);
    const v = show?.voyage;
    const w = st.waters;
    if (!empire || !v || !w || !v.repaired) return hideAll(st);
    // (Platform 31) Too small to be seen round her at this zoom (src/life/tiny.ts): none drawn or moved.
    if (tinyAt(st.stage, TINY_SIZE.fish!, v.boat.x, 0.4, v.boat.z)) return hideAll(st);
    const t = signals.time.seconds;
    const boat = v.boat;
    const yaw = (boat.heading * Math.PI) / 180 + Math.PI;
    const [bow, beam] = hullSize(v.craft.kind);
    const b = { x: boat.x, z: boat.z, yaw, speed: boat.speed, bow, beam };
    // Instances, made once.
    if (!st.dolphins.length) {
      for (let i = 0; i < capFor(POD_N[1], POD_N[1], 2); i++) {
        const [ahead, lat] = STATIONS[i]!;
        st.dolphins.push({
          body: st.stage.spawnMesh(dolphinMesh(), HIDDEN), tail: st.stage.spawnMesh(dolphinTailMesh(), HIDDEN), under: st.stage.spawnMesh(underMesh(), HIDDEN),
          ahead, lat, x: 0, z: 0, yaw: 0, pitch: 0, y: -POD.deep, arc: null, t: 0, wait: 1, n: Math.floor(rand(st.seed, 'sealife', 'breath', i) * 5), surge: 0, round: 0,
          phase: rand(st.seed, 'sealife', 'phase', i), drawn: NaN, wag: 0, out: false,
        });
      }
      st.whaleH = { body: st.stage.spawnMesh(whaleMesh(), HIDDEN), tail: st.stage.spawnMesh(whaleTailMesh(), HIDDEN), under: st.stage.spawnMesh(whaleUnderMesh(), HIDDEN) };
      for (let i = 0; i < capFor(FLYERS.n[1], 4, 0); i++) st.flyers.push({ h: st.stage.spawnMesh(flyingFishMesh(), HIDDEN), x: 0, z: 0, vx: 0, vz: 0, t: 0, life: 0, high: 0, delay: 0, y: 0, ph: 0 });
    }
    // (Nothing comes up to play beside a kraken, the sea serpent or any fight the deck dealt.)
    // (Nor beside a great beast that is a sight of its own.)
    const cards = contentOf(empire, deck), quiet = !cards?.fighting && cards?.now !== 'old-turtle' && cards?.now !== 'manta';
    // The pod: its rules', followed as it comes, rides and goes.
    const pods = contentOf(empire, dolphinRules), p = pods?.now ?? null;
    if (!p) st.pod = null;
    else {
      if (st.pod?.met !== p.n) startPod(st, p, b);
      st.pod!.t = p.t;
      st.pod!.going = p.going;
    }
    drawPod(st, w, b, t, dt, pods?.rush ?? 0);
    // The whale.
    const hunted = contentOf(empire, hunts)?.wants('whale') === true;
    if (hunted) whaleStays(st, w, b);
    if (!st.whale) {
      if (st.whaleDue < 0) st.whaleDue = between(st.seed, WHALE.first, 'whale-first', 0);
      if (hunted) st.whaleDue = Math.min(st.whaleDue, WHALE.hunted.wait);
      if (w.band(b.x, b.z) === 'deep') st.whaleWait += dt;
      if (soon.has('whale') || soon.has('breach')) st.whaleWait = st.whaleDue = 1;
      else if (!quiet || seaOf(st.stage)?.fighting) st.whaleWait = Math.min(st.whaleWait, st.whaleDue - 10); // none comes up in a fight, nor the moment it ends
      if (st.whaleWait >= st.whaleDue) {
        st.whaleWait = 0;
        const breach = soon.delete('breach');
        soon.delete('whale');
        st.whaleDue = startWhale(st, w, b, breach, hunted) ? between(st.seed, WHALE.again, 'whale', st.whales) : 4;
      }
    }
    drawWhale(st, signals, dt);
    // Flying fish.
    if (st.flyers.length) {
      const good = w.water(b.x, b.z) && w.climate(b.x, b.z) !== 'cold' && boat.speed >= FLYERS.way;
      if (good) st.flyWait += dt;
      if (soon.delete('flyers')) st.flyWait = st.flyDue = 1;
      if (good && st.flyWait >= st.flyDue) {
        st.flyWait = 0;
        st.flyDue = between(st.seed, FLYERS.again, 'flyers', st.flights);
        startFlight(st, w, b);
      }
      drawFlyers(st, w, dt);
    }
    drawSettled(st.stage, st.settled, st.fx, w, b, t, dt, show?.seen);
    st.fx.step(dt);
  },
  dispose(st) {
    for (const d of st.dolphins) for (const h of [d.body, d.tail, d.under]) h.release();
    if (st.whaleH) for (const h of [st.whaleH.body, st.whaleH.tail, st.whaleH.under]) h.release();
    st.fx.release();
    for (const f of st.flyers) f.h.release();
    dropSettled(st.settled);
    st.unsay?.();
    states.delete(st.stage);
  },
});
