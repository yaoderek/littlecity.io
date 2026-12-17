// The sea alive (Life 01): life by the chart's waters (./waters.ts), drawn near her only, from the seed and the clock.
// Derek: "maybe if you have a shallow water reef, in the shallower waters there are dolphins that swim alongside your
// ship. They jump out of the water; it's just kind of nice."
//
//   dolphins       on warm and mild shelves and shoals, while she is under way: a pod of three to five comes in from
//                  her side under the water, takes station at her bow and rides its wave, each surfacing in its own
//                  rhythm in low leaps (now and then one high), and after half a minute or so peels off and is gone.
//                  The first pod ever: a said line and a Missions row while they are with her (a delight, no task).
//   whale          in the deep, now and then, well off her side: the blow first, then the long back rolling up and
//                  over, then the flukes raised as it sounds. Sometimes, instead, a breach: it rises clear and falls
//                  back on its side in a great ring. The first whale is named.
//   flying fish    in the deep and on shelves of mild and warm water while she is under way: a handful burst from the
//                  water ahead of her bow and glide off low, each touching down in a little ring.
//   the settled    turtles, reef fish, seals, puffins, floes, gulls, terns, crabs, goats, sheep (./settled.ts).
//
// Cheap: one small mesh each, a fixed pool of instances near her, nothing made a frame; nothing far away exists.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { capFor, rough } from '@/life/lights/view';
import { arc, clamp01, easeIn, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { compose, rotationX, translation } from '@/core/mat4';
import { rand } from '@/core/rand';
import lines from './sealife.lines';
import { dolphinMesh, flukesMesh, flyingFishMesh, spoutMesh, underMesh, whaleMesh } from './sealife.meshes';
import sealife from './sealife.rules';
import { dropSettled, drawSettled, HIDDEN, hideSettled, makeSettled, settledCounts, type Settled } from './settled';
import { watersOf, type Waters } from './waters';

const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);
/** Where the flukes join the body in the whale's own frame, lying flat behind it (a breach draws them with it). */
const TAIL = compose(translation(0, -0.17, -2.35), rotationX(-Math.PI / 2));

/** The pod: how it comes, stays and goes (seconds, columns). */
export const POD = {
  /** Under way at least this (columns a second) for them to come, and to stay. */
  way: 0.9,
  /** In good water and under way this long before the first pod ever comes; after a pod, this long (×0.6 in warm water). */
  first: 4,
  again: [50, 100],
  /** Seconds coming in, riding (a range), going. */
  come: 4.5,
  ride: [30, 50],
  go: 5,
  /** Becalmed this long, they go. */
  idle: 6,
  /** Columns off her side they come from. */
  from: 13,
} as const;

/** The whale: how often in the deep, how far off. */
export const WHALE = { first: 3, again: [45, 90], near: 8, far: 13, show: 9.5, breach: 0.35, size: 1.6 } as const;
/** Flying fish: how often under way, how many. */
export const FLYERS = { first: 6, again: [14, 32], n: [4, 6], way: 1.2 } as const;

// ── the pod ──

interface Dolphin {
  body: InstanceHandle;
  under: InstanceHandle;
  /** Its station at her bow: columns ahead of her middle past her bow, across (+ starboard). */
  ahead: number;
  lat: number;
  /** Its breath: seconds a cycle, and where in it. */
  period: number;
  phase: number;
  x: number;
  z: number;
  yaw: number;
  /** In the air last frame (a ring as it leaves and as it comes down). */
  air: boolean;
  cycle: number;
}

interface Pod {
  t: number;
  n: number;
  /** +1 from starboard, -1 from port. */
  side: number;
  ride: number;
  /** Seconds from when it began to go (null: not yet). */
  going: number | null;
  idle: number;
  /** The first pod ever: greeted, and a Missions row while it stays. */
  greet: boolean;
  /** Brought by a prepared scene: it stays with her lying still a while too. */
  forced: boolean;
}

/** How quickly a dolphin closes on its place (a second's share, as a rate). */
const FOLLOW = 3.2;

const STATIONS: readonly [ahead: number, lat: number][] = [
  [0.9, -0.85],
  [0.6, 0.95],
  [2.0, 0.1],
  [-0.3, -1.6],
  [-0.1, 1.7],
];

// ── the whale ──

interface Whale {
  t: number;
  x: number;
  z: number;
  yaw: number;
  breach: boolean;
  rings: number;
  /** The way from her to it: its flukes are raised broadside to her as it sounds. */
  away: number;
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
}

interface State {
  stage: LifeStage;
  seed: number;
  waters: Waters | null;
  /** The terrain the waters were read from (a new shape: read again). */
  from: object | null;
  dolphins: Dolphin[];
  pod: Pod | null;
  /** Seconds in good water under way since the last pod (it comes when this passes `podDue`). */
  podWait: number;
  podDue: number;
  pods: number;
  whale: Whale | null;
  whaleH: { body: InstanceHandle; flukes: InstanceHandle; spout: InstanceHandle } | null;
  whaleWait: number;
  whaleDue: number;
  whales: number;
  flyers: Flyer[];
  flyWait: number;
  flyDue: number;
  flights: number;
  settled: Settled;
  untodo: (() => void) | null;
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

/** Asked for by a prepared scene: the next pod, whale or flight comes at once where the water suits it. */
const soon = new Set<'pod' | 'whale' | 'breach' | 'flyers'>();

/** (Prepared scenes) The next pod, whale or flight comes at once, if the water suits it (a pod even with her lying still). */
export function sealifeSoon(what: 'pod' | 'whale' | 'breach' | 'flyers'): void {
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

function podWater(w: Waters, x: number, z: number): boolean {
  return w.water(x, z) && w.climate(x, z) !== 'cold' && w.band(x, z) !== 'deep';
}

function drawPod(st: State, w: Waters, b: { x: number; z: number; yaw: number; speed: number; bow: number; beam: number }, t: number, dt: number): void {
  const pod = st.pod;
  if (!pod) {
    for (const d of st.dolphins) {
      d.body.setMatrix(HIDDEN);
      d.under.setMatrix(HIDDEN);
    }
    return;
  }
  pod.t += dt;
  const [fx, fz] = forward(b.yaw);
  const rx = fz, rz = -fx;
  if (pod.going === null) {
    const slow = Math.abs(b.speed) < POD.way * 0.6;
    pod.idle = slow ? pod.idle + dt : 0;
    if (pod.t > POD.come + pod.ride || pod.idle > (pod.forced ? POD.idle * 5 : POD.idle) || !podWater(w, b.x, b.z)) pod.going = 0;
  } else pod.going += dt;
  if (pod.going !== null && pod.going > POD.go) {
    st.pod = null;
    st.podWait = 0;
    st.podDue = between(st.seed, POD.again, 'again', st.pods) * (w.climate(b.x, b.z) === 'warm' ? 0.6 : 1);
    drawPod(st, w, b, t, 0);
    return;
  }
  const come = easeInOut(clamp01(pod.t / POD.come));
  const go = pod.going === null ? 0 : easeIn(clamp01(pod.going / POD.go));
  for (let i = 0; i < st.dolphins.length; i++) {
    const d = st.dolphins[i]!;
    if (i >= pod.n) {
      d.body.setMatrix(HIDDEN);
      d.under.setMatrix(HIDDEN);
      continue;
    }
    // Its station, wandering a little; coming in from her side and astern; going off the same way.
    const ahead0 = b.bow + d.ahead + Math.sin(t * 0.45 + i * 1.7) * 0.35;
    // (Alongside her, clear of her side however broad she is.)
    const clear = d.ahead < 0.1 ? b.beam / 2 + 0.5 : 0;
    let lat0 = Math.sign(d.lat) * Math.max(Math.abs(d.lat), clear) + Math.sin(t * 0.6 + i * 2.3) * 0.22;
    const sx0 = b.x + fx * ahead0 + rx * lat0, sz0 = b.z + fz * ahead0 + rz * lat0;
    if (!w.water(sx0, sz0)) lat0 *= 0.3;
    const fromA = -4 - i * 1.2, fromL = pod.side * (POD.from + i * 1.5);
    const awayA = -6 - i * 2, awayL = pod.side * (POD.from + 2 + i);
    const k = pod.going === null ? come : 1;
    let ah = fromA + (ahead0 - fromA) * k, la = fromL + (lat0 - fromL) * k;
    ah += (awayA - ah) * go;
    la += (awayL - la) * go;
    // (Led by her way: it follows its place a moment behind, so the place is set that much ahead.)
    const lead = Math.max(0, b.speed) / FOLLOW;
    const tx = b.x + fx * (ah + lead) + rx * la, tz = b.z + fz * (ah + lead) + rz * la;
    if (pod.t <= dt + 1e-6) {
      d.x = tx;
      d.z = tz;
      d.yaw = b.yaw;
    }
    // It follows its place (the lag reads as swimming), turned the way it goes.
    const px = d.x, pz = d.z;
    const f = 1 - Math.exp(-dt * FOLLOW);
    d.x += (tx - d.x) * f;
    d.z += (tz - d.z) * f;
    const vx = (d.x - px) / Math.max(dt, 1e-3), vz = (d.z - pz) / Math.max(dt, 1e-3);
    if (vx * vx + vz * vz > 0.04) {
      const want = Math.atan2(vx, vz);
      let dy = want - d.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      d.yaw += dy * Math.min(1, dt * 4);
    }
    // Its breath: under, then up in a low arc (every fourth one high, with a roll), and under again. Not while
    // coming in or going: then they are shapes under the water.
    const u = (t + d.phase) / d.period;
    const cycle = Math.floor(u);
    const high = (cycle + i) % 4 === 0;
    const L = high ? 0.42 : 0.3;
    const into = u - cycle;
    const leaping = into < L && come > 0.85 && go < 0.15 && !rough();
    if (leaping) {
      const kk = into / L;
      const H = high ? 1.05 : 0.5;
      const y = SEA_Y - 0.22 + arc(kk) * H;
      const pitch = (0.5 - kk) * (high ? 2.0 : 1.5);
      const roll = high ? Math.sin(kk * Math.PI) * 0.6 * (i % 2 ? 1 : -1) : 0;
      d.body.setMatrix(fly(d.x, y, d.z, d.yaw, pitch, roll, 1, M));
      if (!d.air || d.cycle !== cycle) wakeRing(st.stage, d.x, d.z, 0.18, 1.8, 0.9);
      d.air = true;
      d.cycle = cycle;
      d.under.setMatrix(HIDDEN);
    } else {
      if (d.air) wakeRing(st.stage, d.x, d.z, 0.22, 2.1, 1.0);
      d.air = false;
      // Just under, riding: its fin cutting the water and the top of its back now and then breaking it.
      const ride = come > 0.85 && go < 0.15;
      d.body.setMatrix(fly(d.x, SEA_Y - (ride ? 0.17 : 0.3) + 0.04 * Math.max(0, Math.sin(into * Math.PI * 2 + i)), d.z, d.yaw, 0, 0, 1, M));
      d.under.setMatrix(place(d.x, SEA_Y + 0.03, d.z, d.yaw, 1, 1, 1.05, M));
      d.under.setParams(0.38 * (1 - go));
    }
  }
}

function startPod(st: State, b: { x: number; z: number }, forced = false): void {
  const n = Math.min(st.dolphins.length, 3 + Math.floor(rand(st.seed, 'sealife', 'pod-n', st.pods) * 3));
  const side = rand(st.seed, 'sealife', 'pod-side', st.pods) < 0.5 ? -1 : 1;
  st.pod = { t: 0, n, side, ride: between(st.seed, POD.ride, 'ride', st.pods), going: null, idle: 0, greet: false, forced };
  st.pods++;
  const empire = empireOf(st.stage);
  const rules = empire ? contentOf(empire, sealife) : null;
  if (rules?.meet('dolphins')) {
    st.pod.greet = true;
    st.unsay?.();
    st.unsay = sayAtSea({ ui: 'sealife-dolphins', text: lines.line('sealife.dolphins'), x: b.x, y: SEA_Y, z: b.z, life: 6 }, st.stage);
  }
}

// ── the whale ──

function startWhale(st: State, w: Waters, b: { x: number; z: number; yaw: number; speed: number }, breach = false): boolean {
  const [fx, fz] = forward(b.yaw);
  for (let i = 0; i < 12; i++) {
    const side = rand(st.seed, 'sealife', 'whale-side', st.whales, i) < 0.5 ? -1 : 1;
    const ang = side * (0.2 + rand(st.seed, 'sealife', 'whale-a', st.whales, i) * 0.45);
    const dist = WHALE.near + rand(st.seed, 'sealife', 'whale-d', st.whales, i) * (WHALE.far - WHALE.near);
    const c = Math.cos(ang), s = Math.sin(ang);
    const dx = fx * c + fz * s, dz = -fx * s + fz * c;
    const x = b.x + dx * dist, z = b.z + dz * dist;
    if (!w.water(x, z) || w.band(x, z) !== 'deep' || !w.open(x, z, 4)) continue;
    // It swims across her sight, so she sees it side on (its long back, a breach's whole length), the way that takes
    // it further from where she will be: never under her.
    const away = Math.atan2(x - b.x, z - b.z);
    const ahead = { x: b.x + fx * Math.max(0, b.speed) * 6, z: b.z + fz * Math.max(0, b.speed) * 6 };
    const end = (y: number): number => Math.hypot(x + Math.sin(y) * 7 - ahead.x, z + Math.cos(y) * 7 - ahead.z);
    const yaw = end(away + Math.PI / 2) >= end(away - Math.PI / 2) ? away + Math.PI / 2 : away - Math.PI / 2;
    st.whale = { t: 0, x, z, yaw, breach: breach || (st.whales > 0 && rand(st.seed, 'sealife', 'breach', st.whales) < WHALE.breach), rings: 0, away };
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

function drawWhale(st: State, dt: number): void {
  const wh = st.whale;
  const h = st.whaleH;
  if (!h) return;
  if (!wh) {
    h.body.setMatrix(HIDDEN);
    h.flukes.setMatrix(HIDDEN);
    h.spout.setMatrix(HIDDEN);
    return;
  }
  wh.t += dt;
  const t = wh.t;
  const [fx, fz] = forward(wh.yaw);
  const ring = (n: number, x: number, z: number, r: number, grow: number, life: number): void => {
    if (wh.rings >= n) return;
    wh.rings = n;
    wakeRing(st.stage, x, z, r, grow, life);
  };
  if (wh.breach) {
    // Up out of the deep nearly upright, turning; over onto its side; down in a great ring.
    const k = clamp01(t / 3.4);
    const x = wh.x + fx * k * 1.5, z = wh.z + fz * k * 1.5;
    const rise = k < 0.45 ? easeOut(k / 0.45) : 1 - easeIn((k - 0.45) / 0.55);
    const pitch = 1.25 - 1.25 * easeInOut(clamp01((k - 0.25) / 0.7));
    const roll = easeInOut(clamp01((k - 0.3) / 0.6)) * 1.4;
    const y = SEA_Y - 2.6 * WHALE.size + rise * 3.6 * WHALE.size;
    if (k > 0.02) ring(1, wh.x, wh.z, 0.9, 2.2, 1.6);
    if (k > 0.97) ring(2, x + fx * 1.2, z + fz * 1.2, 1.6, 2.6, 2.2);
    const body = fly(x, y, z, wh.yaw, pitch, roll, WHALE.size, M);
    h.body.setMatrix(k < 1 ? body : HIDDEN);
    h.flukes.setMatrix(k < 1 ? mulInto(M2, body, TAIL) : HIDDEN);
    const sp = clamp01((t - 3.2) / 1.4);
    h.spout.setMatrix(sp > 0 && sp < 1 ? place(x + fx * 1.2, SEA_Y, z + fz * 1.2, 0, 1.6 + sp * 1.4, 0.7 + sp * 0.5, 1.6 + sp * 1.4, M) : HIDDEN);
    h.spout.setParams(0.55 * (1 - sp));
    if (t > 5) st.whale = null;
    return;
  }
  // The blow (twice: as it comes up, and again on its roll), then the back rolling up and over as it swims on,
  // then the flukes raised as it sounds.
  const S = WHALE.size;
  const blow = t < 3 ? t / 1.7 : (t - 3) / 1.7;
  const sp = clamp01(blow);
  const head = { x: wh.x + fx * (t * 0.7 + 1.3 * S), z: wh.z + fz * (t * 0.7 + 1.3 * S) };
  h.spout.setMatrix(sp > 0 && sp < 1 ? place(head.x, SEA_Y, head.z, 0, (0.7 + sp * 1.1) * S, (0.5 + easeOut(sp) * 0.8) * S, (0.7 + sp * 1.1) * S, M) : HIDDEN);
  h.spout.setParams(0.95 * (1 - easeIn(sp)));
  const x = wh.x + fx * t * 0.7, z = wh.z + fz * t * 0.7;
  const roll = clamp01((t - 0.3) / 5.2);
  const sink = clamp01((t - 5.5) / 1.5);
  const y = SEA_Y - 0.62 * S + 0.62 * S * Math.sin(Math.PI * Math.min(1, roll * 1.1)) - sink * 1.5 * S;
  const pitch = 0.18 - 0.42 * roll;
  if (t > 0.2) ring(1, x, z, 0.5, 1.6, 1.6);
  h.body.setMatrix(t < 7.2 ? fly(x, y, z, wh.yaw, pitch, 0, S, M) : HIDDEN);
  // Flukes: up from the water behind it, high a moment, and down into a ring.
  const fk = clamp01((t - 5.6) / 3.2);
  const tail = { x: x - fx * 1.6 * S, z: z - fz * 1.6 * S };
  if (fk > 0 && fk < 1) {
    const up = fk < 0.4 ? easeOut(fk / 0.4) : fk < 0.65 ? 1 : 1 - easeIn((fk - 0.65) / 0.35);
    const lean = -0.5 + 0.8 * fk;
    h.flukes.setMatrix(fly(tail.x + fx * fk * 0.8, SEA_Y - 1.25 * S + up * 1.35 * S, tail.z + fz * fk * 0.8, wh.away, lean, 0, S, M));
    if (fk > 0.95) ring(2, tail.x + fx * 0.8, tail.z + fz * 0.8, 0.45, 1.7, 1.4);
  } else h.flukes.setMatrix(HIDDEN);
  if (t > WHALE.show) st.whale = null;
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
    Object.assign(f, { x, z, vx: (fx * c + fz * s) * speed, vz: (-fx * s + fz * c) * speed, t: 0, life: 1.3 + r('life') * 0.8, high: 0.3 + r('h') * 0.25, delay: i * 0.12 + r('d') * 0.2 });
  }
  st.flights++;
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
      if (f.delay <= 0) wakeRing(st.stage, f.x, f.z, 0.08, 1.6, 0.6);
      continue;
    }
    f.t += dt;
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    const k = f.t / f.life;
    if (k >= 1 || !w.water(f.x, f.z)) {
      f.t = f.life;
      wakeRing(st.stage, f.x, f.z, 0.08, 1.8, 0.7);
      f.h.setMatrix(HIDDEN);
      continue;
    }
    // Up out of the water quickly, a long low glide, down.
    const y = SEA_Y + 0.05 + f.high * Math.min(1, k * 5, (1 - k) * 3);
    const yaw = Math.atan2(f.vx, f.vz);
    f.h.setMatrix(fly(f.x, y, f.z, yaw, k < 0.2 ? 0.35 : k > 0.75 ? -0.25 : 0, Math.sin(f.t * 9) * 0.08, 1.7, M));
  }
}

function hideAll(st: State): void {
  for (const d of st.dolphins) {
    d.body.setMatrix(HIDDEN);
    d.under.setMatrix(HIDDEN);
  }
  if (st.whaleH) for (const h of [st.whaleH.body, st.whaleH.flukes, st.whaleH.spout]) h.setMatrix(HIDDEN);
  for (const f of st.flyers) f.h.setMatrix(HIDDEN);
  hideSettled(st.settled);
}

export default defineSystem<State>({
  id: 'lights.sealife',
  create: (ctx) => {
    const st: State = {
      stage: ctx.stage,
      seed: ctx.seed,
      waters: null,
      from: null,
      dolphins: [],
      pod: null,
      podWait: 0,
      podDue: POD.first,
      pods: 0,
      whale: null,
      whaleH: null,
      whaleWait: 0,
      whaleDue: WHALE.first,
      whales: 0,
      flyers: [],
      flyWait: 0,
      flyDue: FLYERS.first,
      flights: 0,
      settled: makeSettled(ctx.seed),
      untodo: null,
      unsay: null,
    };
    states.set(ctx.stage, st);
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
    const t = signals.time.seconds;
    const boat = v.boat;
    const yaw = (boat.heading * Math.PI) / 180 + Math.PI;
    const [bow, beam] = hullSize(v.craft.kind);
    const b = { x: boat.x, z: boat.z, yaw, speed: boat.speed, bow, beam };
    // Instances, made once.
    if (!st.dolphins.length) {
      for (let i = 0; i < capFor(5, 4, 3); i++) {
        const [ahead, lat] = STATIONS[i]!;
        st.dolphins.push({ body: st.stage.spawnMesh(dolphinMesh(), HIDDEN), under: st.stage.spawnMesh(underMesh(), HIDDEN), ahead, lat, period: 2.3 + rand(st.seed, 'sealife', 'breath', i) * 1.1, phase: rand(st.seed, 'sealife', 'phase', i) * 5, x: 0, z: 0, yaw: 0, air: false, cycle: -1 });
      }
      st.whaleH = { body: st.stage.spawnMesh(whaleMesh(), HIDDEN), flukes: st.stage.spawnMesh(flukesMesh(), HIDDEN), spout: st.stage.spawnMesh(spoutMesh(), HIDDEN) };
      for (let i = 0; i < capFor(FLYERS.n[1], 4, 0); i++) st.flyers.push({ h: st.stage.spawnMesh(flyingFishMesh(), HIDDEN), x: 0, z: 0, vx: 0, vz: 0, t: 0, life: 0, high: 0, delay: 0 });
      st.untodo = addTodos(st.stage, () => (st.pod?.greet && st.pod.going === null ? [{ id: 'sealife-dolphins', text: lines.line('sealife.dolphins-row'), picture: 'heart', hint: lines.line('sealife.dolphins-hint') }] : []));
    }
    const under = boat.speed >= POD.way;
    // The pod.
    if (!st.pod) {
      if (under && podWater(w, b.x, b.z)) st.podWait += dt;
      if (soon.has('pod') && podWater(w, b.x, b.z)) {
        soon.delete('pod');
        startPod(st, b, true);
      } else if (st.podWait >= st.podDue && under) startPod(st, b);
    }
    drawPod(st, w, b, t, dt);
    // The whale.
    if (!st.whale) {
      if (w.band(b.x, b.z) === 'deep') st.whaleWait += dt;
      if (soon.has('whale') || soon.has('breach')) st.whaleWait = st.whaleDue = 1;
      if (st.whaleWait >= st.whaleDue) {
        st.whaleWait = 0;
        const breach = soon.delete('breach');
        soon.delete('whale');
        st.whaleDue = startWhale(st, w, b, breach) ? between(st.seed, WHALE.again, 'whale', st.whales) : 4;
      }
    }
    drawWhale(st, dt);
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
    drawSettled(st.stage, st.settled, w, b, t, dt, show?.seen);
  },
  dispose(st) {
    for (const d of st.dolphins) {
      d.body.release();
      d.under.release();
    }
    if (st.whaleH) for (const h of [st.whaleH.body, st.whaleH.flukes, st.whaleH.spout]) h.release();
    for (const f of st.flyers) f.h.release();
    dropSettled(st.settled);
    st.untodo?.();
    st.unsay?.();
    states.delete(st.stage);
  },
});
