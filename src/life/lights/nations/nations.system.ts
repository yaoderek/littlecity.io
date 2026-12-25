// The Red Sails as they are seen (design 11.2; CONTRACTS Stage 5a). Owner: Nations.
//
//   the fort      the palisade round the yard with its fighting walk, the gate (shut; open once the fort is
//                 taken), the old empire's great beacon at its heart, dark (relit when the fort is taken: a
//                 spark, a flare, then a steady fire, its beam turning at night), a watchfire in the yard
//   banners       theirs on the watchtower, at the gate, at the harbour and on every outpost, turned downwind;
//                 taken: hauled down, and the player's run up on the watchtower
//   the harbour   their longships at their berths, as many as the rules' strength (less those out on an
//                 assault or the Battle owner's sea fight), riding the swell; while weakened one or two hauled
//                 out on their cradles; a ship that comes home rows in from the harbour's mouth, one that goes
//                 rows out to it
//   people        lookouts walking the palisade's walk (by the garrison), two guards at the gate, crews at
//                 work in the harbour (one hammering at a hull, one carrying along the pier); taken, they put
//                 their weapons down, and once out of sight the harbour's people are fisherfolk
//   watchfires    on the outposts and in the yard: the game's flames, steady by day, bright at night
//   noticed       once: their watchfires flare (a warm bloom over the cloud too, so it reads from afar) and the
//                 harbour's sails are shaken half out and taken in again
//   assaults      their longships cast off one after another, row out of the harbour, set their sails and go,
//                 drawn all the way to the hand-over (./plan.ts Voyage), each let go as the raid takes her
//
// Asleep until near: nothing is made until the fort first comes within the waking reach (src/life/focus.ts), and
// nothing is stepped while it is beyond it (what is drawn keeps its pose). An assault's ships are posed only near.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { NationId } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { asleepAt } from '@/life/focus';
import { standSolid, type Outline } from '@/life/lights/fighting/blast/solid';
import { firelightMesh, flameMesh } from '@/life/mischief/meshes';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { Figure } from '@/life/raid/figure';
import { Vessel } from '@/life/raid/vessel';
import { Turn } from '@/life/turns';
import { BEACON, BEACON_WIDTH, beaconBeamMesh, beaconMesh, lampMesh } from '@/parts/lights/finds';
import { flagBannerMesh } from '@/parts/lights/flag';
import { BANNER_HOIST, cradleMesh, FIRE_Y, gateLeafMesh, gatePostsMesh, hutMesh, jettyMesh, longhouseMesh, PALISADE_H, palisadeMesh, POLE_H, rackMesh, rsBannerMesh, rsPoleMesh, TOWER_DECK, WALK_Y, watchfireMesh, watchtowerMesh } from '@/parts/lights/nations';
import type { Barbarian } from '@/parts/people/barbarian';
import { FLAG } from '@/style/flag';
import type { ShapePlan } from '@/resolve/plan';
import type { WorldNation } from '@/world/big/nations';
import { appView, capFor, rough } from '../view';
import { Walker } from '../walker';
import { harbourShow, Way, type HarbourShow } from './plan';
import { nationsOf, type NationsShow } from './show';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The great beacon is drawn a little bigger than a dead beacon of the wilds. */
const GREAT = 1.15;
/** The beacon catching: the spark, its peak, settled (seconds since the fort was taken). */
const CATCH = { spark: 0.2, peak: 1.3, settled: 2.8, flare: 1.7 } as const;
/** Seconds a ship takes to row between her berth and the harbour's mouth (each way). */
const ROW = 0.9;
/** The noticed moment: how long it plays (seconds). */
export const MOMENT = 7;
/** Their banners are drawn at this size (the pole's own height is POLE_H). */
const BANNER_K = 1;
/** The player's banner on a taken fort's pole: the home Flag's banner, a little smaller (the pole is shorter). */
const OURS_K = 0.78;

interface Fire {
  x: number;
  y: number;
  z: number;
  flames: InstanceHandle[];
  glow: InstanceHandle | null;
  /** A warm bloom over the cloud while the noticed moment plays (outposts only). */
  bloom: InstanceHandle | null;
  outpost: boolean;
}
interface Pole {
  x: number;
  y: number;
  z: number;
  pole: InstanceHandle;
  /** Their banner (flying or being hauled down), the player's (being run up or flying). */
  theirs: { h: InstanceHandle; t: number; down: boolean } | null;
  ours: { h: InstanceHandle; t: number } | null;
  main: boolean;
  yaw: number;
}
interface Slot {
  v: Vessel | null;
  /** Lying, coming in from the mouth, or going out to it; `d` along her exit way. */
  state: 'lying' | 'coming' | 'going' | 'empty';
  d: number;
  exit: Way;
}
interface Hand {
  f: Figure | null;
  w: Walker | null;
  /** What this one does: walk the palisade, stand guard, hammer, carry along the pier. */
  job: 'lookout' | 'guard' | 'hammer' | 'carry' | 'fish';
  /** A lookout's stretch of the walk (angles), where he is on it and which way he goes; a carrier's along the pier. */
  a0: number;
  a1: number;
  s: number;
  dir: 1 | -1;
  pause: number;
  /** Where a still one stands, and facing. */
  x: number;
  y: number;
  z: number;
  heading: number;
}
interface Drawn {
  n: WorldNation;
  /** The yard's ground (world units). */
  y: number;
  cx: number;
  cz: number;
  gateA: number;
  statics: InstanceHandle[];
  leaves: [InstanceHandle, InstanceHandle];
  open: number;
  beacon: { tower: InstanceHandle; warm: boolean; lamp: InstanceHandle | null; flames: InstanceHandle[]; beam: InstanceHandle | null; pool: InstanceHandle | null };
  fires: Fire[];
  poles: Pole[];
  slots: Slot[];
  hauled: { v: Vessel; cradle: InstanceHandle }[];
  hands: Hand[];
  shown: HarbourShow | null;
  /** Every ship that lay there at the first look has been put at her berth. */
  laid: boolean;
  /** Ships in harbour when it was beaten (they lie on as the fisherfolk's). */
  kept: number;
  /** The harbour's people are fisherfolk now. */
  folk: boolean;
  seconds: number;
}
interface FleetShip {
  v: Vessel;
  sail: number;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  show: NationsShow | null;
  drawn: Map<NationId, Drawn>;
  /** (Platform 33) Places come near and still being made, a few pieces a frame (src/life/turns.ts). */
  making: Map<NationId, { step: Generator<void, Drawn>; made: InstanceHandle[] }>;
  turn: Turn;
  fleets: Map<number, FleetShip[]>;
  m: Mat4;
  m2: Mat4;
}

const states = new WeakMap<LifeStage, State>();

/** What the nations' life is drawing (tests and the pictures). */
export function nationsLife(stage: LifeStage): {
  made: boolean;
  ships: number;
  hauled: number;
  lookouts: number;
  guards: number;
  crews: number;
  fires: number;
  flying: number;
  ours: number;
  beaconLit: boolean;
  gateOpen: number;
  fleetShips: number;
  folk: boolean;
} | null {
  const st = states.get(stage);
  if (!st) return null;
  const d = [...st.drawn.values()][0];
  let fleetShips = 0;
  for (const f of st.fleets.values()) fleetShips += f.length;
  if (!d) return { made: false, ships: 0, hauled: 0, lookouts: 0, guards: 0, crews: 0, fires: 0, flying: 0, ours: 0, beaconLit: false, gateOpen: 0, fleetShips, folk: false };
  const shown = (job: Hand['job']): number => d.hands.filter((h) => h.job === job && (h.f?.visible || h.w?.shown)).length;
  return {
    made: true,
    ships: d.slots.filter((s) => s.state !== 'empty').length,
    hauled: d.hauled.length,
    lookouts: shown('lookout'),
    guards: shown('guard'),
    crews: shown('hammer') + shown('carry'),
    fires: d.fires.length,
    flying: d.poles.filter((p) => p.theirs && !p.theirs.down).length,
    ours: d.poles.filter((p) => p.ours).length,
    beaconLit: d.beacon.warm,
    gateOpen: d.open,
    fleetShips,
    folk: d.folk,
  };
}

/** Where a nation's longship lies at a berth (for the Battle owner: their ships come out from here). */
export function berthPose(n: WorldNation, i: number): { x: number; y: number; z: number; yaw: number } | null {
  const b = n.berths[i];
  return b ? { x: b.x, y: SEA_Y, z: b.z, yaw: b.yaw } : null;
}

// ─────────────────────────────────────────────────────────────── making ──

function exitWay(n: WorldNation, i: number): Way {
  const b = n.berths[i]!;
  const sx = Math.sin(b.yaw), cz = Math.cos(b.yaw);
  const m = { x: n.mouth.x + 0.5, z: n.mouth.z + 0.5 };
  const pts = [{ x: b.x, z: b.z }, { x: b.x + sx * 4, z: b.z + cz * 4 }];
  if (Math.hypot(m.x - pts[1]!.x, m.z - pts[1]!.z) > 2) pts.push(m);
  return new Way(pts);
}

/** Makes a nation's place, a piece a step (`made`: what of it stands so far, to be let go if it is never finished). */
function* make(st: State, n: WorldNation, show: NationsShow, made: InstanceHandle[]): Generator<void, Drawn> {
  const stage = st.stage;
  const M = st.m;
  const y = n.level * CELL_H;
  const cx = n.x + 0.5, cz = n.z + 0.5;
  const gateA = Math.atan2(n.gate.z - cz, n.gate.x - cx);
  const statics: InstanceHandle[] = [];
  const add = (h: InstanceHandle): InstanceHandle => (statics.push(h), made.push(h), h);
  const keep = (h: InstanceHandle): InstanceHandle => (made.push(h), h);
  add(stage.spawnMesh(palisadeMesh(n.radius, gateA), place(cx, y, cz, 0, 1, 1, 1, M)));
  yield;
  const gy = Math.atan2(n.gate.dx, n.gate.dz);
  add(stage.spawnMesh(gatePostsMesh(), place(n.gate.x, y, n.gate.z, gy, 1, 1, 1, M)));
  const leaves: [InstanceHandle, InstanceHandle] = [keep(stage.spawnMesh(gateLeafMesh(), HIDDEN)), keep(stage.spawnMesh(gateLeafMesh(), HIDDEN))];
  yield;
  for (const r of n.racks) {
    add(stage.spawnMesh(rackMesh(), place(r.x, groundAt(st, r.x, r.z), r.z, r.yaw, 1, 1, 1, M)));
    yield;
  }
  // Their buildings: the longhouse, the huts, the watchtower; their piers.
  add(stage.spawnMesh(longhouseMesh(), place(n.longhouse.x, y, n.longhouse.z, n.longhouse.yaw, 1, 1, 1, M)));
  yield;
  for (const h of n.huts) {
    add(stage.spawnMesh(hutMesh(), place(h.x, groundAt(st, h.x, h.z), h.z, h.yaw, 1, 1, 1, M)));
    yield;
  }
  add(stage.spawnMesh(watchtowerMesh(), place(n.tower.x, y, n.tower.z, n.tower.yaw, 1, 1, 1, M)));
  yield;
  for (const p of n.piers) {
    add(stage.spawnMesh(jettyMesh(p.n), place(p.x + 0.5 - p.dx * 0.8, 0, p.z + 0.5 - p.dz * 0.8, Math.atan2(p.dx, p.dz), 1, 1, 1, M)));
    yield;
  }
  const beaten = show.state(n.id)?.beaten ?? false;
  const tower = keep(stage.spawnMesh(beaconMesh(beaten), place(cx, y, cz, gateA, BEACON_WIDTH * GREAT, GREAT, BEACON_WIDTH * GREAT, M)));
  yield;
  // Watchfires: one on each outpost, one in the yard (across the gate from the watchtower).
  const fires: Fire[] = [];
  const ux = Math.cos(gateA), uz = Math.sin(gateA), vx = -uz, vz = ux;
  const yard = { x: cx + ux * (n.radius - 1.7) - vx * 2.1, z: cz + uz * (n.radius - 1.7) - vz * 2.1 };
  for (const p of [...n.outposts.map((o) => ({ x: o.x + 0.5, z: o.z + 0.5, outpost: true })), { ...yard, outpost: false }]) {
    const fy = groundAt(st, p.x, p.z);
    add(stage.spawnMesh(watchfireMesh(), place(p.x, fy, p.z, (p.x * 7.3 + p.z) % 6.28, 1, 1, 1, M)));
    fires.push({ x: p.x, y: fy, z: p.z, flames: [], glow: null, bloom: null, outpost: p.outpost });
    yield;
  }
  // Their banners: on the watchtower (the main one), outside the gate, at the harbour, on the outposts.
  const poles: Pole[] = [];
  const pole = (x: number, py: number, z: number, main = false): void => {
    poles.push({ x, y: py, z, pole: add(stage.spawnMesh(rsPoleMesh(), place(x, py, z, 0, 1, 1, 1, M))), theirs: null, ours: null, main, yaw: 0 });
  };
  // (The main one stands through the peak of the watchtower's roof, stepped on its platform.)
  pole(n.tower.x, y + TOWER_DECK + 0.04, n.tower.z, true);
  pole(n.gate.x + n.gate.dx * 0.6 + Math.cos(gy) * 1.15, y, n.gate.z + n.gate.dz * 0.6 - Math.sin(gy) * 1.15);
  const p0 = n.piers[0];
  if (p0) {
    const lx = p0.x - p0.dx + 0.5 - p0.dz * 0.9, lz = p0.z - p0.dz + 0.5 + p0.dx * 0.9;
    pole(lx, groundAt(st, lx, lz), lz);
  }
  for (const f of fires) if (f.outpost) pole(f.x + 0.8, f.y, f.z + 0.3);
  const slots: Slot[] = n.berths.map((_, i) => ({ v: null, state: 'empty', d: 0, exit: exitWay(n, i) }));
  return { n, y, cx, cz, gateA, statics, leaves, open: beaten ? 1 : 0, beacon: { tower, warm: beaten, lamp: null, flames: [], beam: null, pool: null }, fires, poles, slots, hauled: [], hands: [], shown: null, laid: false, kept: 2, folk: false, seconds: 0 };
}

function groundAt(st: State, x: number, z: number): number {
  const sh = st.shape;
  if (!sh) return CELL_H;
  const cx = Math.floor(x), cz = Math.floor(z);
  const size = Math.round(Math.sqrt(sh.terrain.height.length));
  if (cx < 0 || cz < 0 || cx >= size || cz >= size) return CELL_H;
  return (sh.terrain.height[cx + cz * size] ?? 1) * CELL_H;
}

// ─────────────────────────────────────────────────────────────── the fort ──

function drawGate(st: State, d: Drawn, dt: number, open: boolean): void {
  d.open = clamp01(d.open + (open ? dt : -dt) / 2);
  const gy = Math.atan2(d.n.gate.dx, d.n.gate.dz);
  const a = 1.35 * easeInOut(d.open);
  const hx = Math.cos(gy) * 0.65, hz = -Math.sin(gy) * 0.65;
  d.leaves[0].setMatrix(place(d.n.gate.x - hx, d.y, d.n.gate.z - hz, gy + a, 1, 1, 1, st.m));
  d.leaves[1].setMatrix(place(d.n.gate.x + hx, d.y, d.n.gate.z + hz, gy + Math.PI - a, 1, 1, 1, st.m));
}

function drawBeacon(st: State, d: Drawn, signals: Signals, beatenFor: number | null): void {
  const b = d.beacon;
  const stage = st.stage;
  const M = st.m;
  if (beatenFor === null) {
    if (b.warm) {
      b.warm = false;
      b.tower.release();
      b.tower = stage.spawnMesh(beaconMesh(false), place(d.cx, d.y, d.cz, d.gateA, BEACON_WIDTH * GREAT, GREAT, BEACON_WIDTH * GREAT, M));
    }
    for (const h of [b.lamp, b.beam, b.pool, ...b.flames]) h?.setMatrix(HIDDEN);
    return;
  }
  const t = beatenFor;
  if (t >= CATCH.peak && !b.warm) {
    b.warm = true;
    b.tower.release();
    b.tower = stage.spawnMesh(beaconMesh(true), place(d.cx, d.y, d.cz, d.gateA, BEACON_WIDTH * GREAT, GREAT, BEACON_WIDTH * GREAT, M));
  }
  // The fire: a flare to its peak, then settling to steady.
  const fire = t < CATCH.spark ? 0 : t < CATCH.peak ? CATCH.flare * easeInOut((t - CATCH.spark) / (CATCH.peak - CATCH.spark)) ** 1.6 : t < CATCH.settled ? CATCH.flare + (1 - CATCH.flare) * easeOut((t - CATCH.peak) / (CATCH.settled - CATCH.peak)) : 1;
  const bowl = d.y + BEACON.bowl * GREAT;
  const seconds = signals.time.seconds;
  const cam = appView()?.getCamera?.();
  const eye = cam ? (cam.yaw * Math.PI) / 180 : Math.PI / 4;
  b.lamp ??= stage.spawnMesh(lampMesh(), HIDDEN);
  if (fire < 0.02) b.lamp.setMatrix(HIDDEN);
  else {
    b.lamp.setMatrix(place(d.cx, bowl - 0.02, d.cz, seconds * 0.2, 0.85 * fire, 0.8 * fire, 0.85 * fire, M));
    b.lamp.setParams(1);
  }
  while (b.flames.length < 3) b.flames.push(stage.spawnMesh(flameMesh(b.flames.length), HIDDEN));
  const drawing = rough() ? 0 : Math.floor(onTwos(seconds) * 8);
  for (let k = 0; k < 3; k++) {
    const h = b.flames[k]!;
    if (fire < 0.05 || drawing % 3 !== k) {
      h.setMatrix(HIDDEN);
      continue;
    }
    const tall = 1.9 * fire * (0.92 + 0.16 * (((drawing * 37) % 10) / 10));
    h.setMatrix(place(d.cx, bowl - 0.03, d.cz, eye, 0.8 * fire, tall, 0.8 * fire, M));
    h.setParams(1);
  }
  // At night a warm pool round its foot and a slow beam over the sea.
  const night = clamp01(1 - signals.time.light) * Math.min(1, fire);
  if (night > 0.02) {
    b.beam ??= stage.spawnMesh(beaconBeamMesh(), HIDDEN);
    b.beam.setMatrix(place(d.cx, bowl + 0.3, d.cz, seconds * 0.2, 1.2, 1.2, 1.2, M));
    b.beam.setParams(0.3 * night);
    if (!rough()) {
      b.pool ??= stage.spawnMesh(firelightMesh(), HIDDEN);
      b.pool.setMatrix(place(d.cx, d.y - 0.1, d.cz, 0, 4, 1.4, 4, M));
      b.pool.setParams(0.1 * night);
    }
  } else {
    b.beam?.setMatrix(HIDDEN);
    b.pool?.setMatrix(HIDDEN);
  }
}

/** A bump over the noticed moment: up quickly, down slowly (0 before and after). */
function momentBump(t: number | undefined): number {
  if (t === undefined || t < 0 || t > MOMENT) return 0;
  return t < 0.8 ? easeOut(t / 0.8) : 1 - easeInOut((t - 0.8) / (MOMENT - 0.8));
}

function drawFires(st: State, d: Drawn, signals: Signals, flare: number): void {
  const stage = st.stage, M = st.m;
  const seconds = signals.time.seconds;
  const dark = clamp01(1 - signals.time.light);
  const cam = appView()?.getCamera?.();
  const eye = cam ? (cam.yaw * Math.PI) / 180 : Math.PI / 4;
  const drawing = Math.floor(onTwos(seconds) * 6);
  const planes = rough() ? 1 : 2;
  d.fires.forEach((f, i) => {
    while (f.flames.length < planes * 3) f.flames.push(stage.spawnMesh(flameMesh((f.flames.length + i) % 3), HIDDEN));
    const lv = (0.6 + 0.4 * dark) * (1 + 0.9 * flare);
    for (let p = 0; p < planes; p++) for (let k = 0; k < 3; k++) {
      const h = f.flames[p * 3 + k]!;
      if ((drawing + i) % 3 !== k) {
        h.setMatrix(HIDDEN);
        continue;
      }
      const tall = 0.62 * lv * (0.9 + 0.2 * (((drawing * 13 + i * 7 + p) % 10) / 10));
      h.setMatrix(place(f.x, f.y + FIRE_Y, f.z, eye + p * (Math.PI / 2), 0.42 * (0.7 + 0.3 * lv), tall, 0.42, M));
      h.setParams(1);
    }
    if (!rough()) {
      f.glow ??= stage.spawnMesh(firelightMesh(), HIDDEN);
      const r = 1.3 * (1 + 0.5 * flare);
      f.glow.setMatrix(place(f.x, f.y + FIRE_Y * 0.7, f.z, 0, r, r * 0.8, r, M));
      f.glow.setParams((0.02 + 0.16 * dark * dark) * (1 + 1.5 * flare));
    }
    // Noticed: a warm bloom over the cloud where each outpost's fire flares (param c −1: told of over the mist).
    if (f.outpost && flare > 0.01) {
      f.bloom ??= stage.spawnMesh(firelightMesh(), HIDDEN);
      const r = 2.2 + 1.6 * flare;
      f.bloom.setMatrix(place(f.x, f.y + 2.2, f.z, 0, r, r * 0.85, r, M));
      f.bloom.setParams(0.22 * flare, 0, -1);
    } else f.bloom?.setMatrix(HIDDEN);
  });
}

function drawBanners(st: State, d: Drawn, dt: number, signals: Signals, flying: boolean, colour: number): void {
  const stage = st.stage, M = st.m;
  for (const p of d.poles) {
    const w = signals.wind(p.x, p.z);
    const want = -Math.atan2(w.dirZ, w.dirX);
    let dd = want - p.yaw;
    dd = Math.atan2(Math.sin(dd), Math.cos(dd));
    p.yaw += dd * Math.min(1, dt * 0.6);
    const top = p.y + POLE_H - 0.06;
    if (flying && !p.theirs) p.theirs = { h: stage.spawnMesh(rsBannerMesh(), HIDDEN), t: 2, down: false };
    if (!flying && p.theirs && !p.theirs.down) {
      p.theirs.down = true;
      p.theirs.t = 0;
    }
    if (p.theirs) {
      p.theirs.t += dt;
      if (p.theirs.down) {
        // Hauled down the pole and gone in at its foot.
        const k = clamp01(p.theirs.t / 1.4);
        if (k >= 1) {
          p.theirs.h.release();
          p.theirs = null;
        } else {
          const s = (k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2) * BANNER_K;
          p.theirs.h.setMatrix(place(p.x, top - (POLE_H - BANNER_HOIST - 0.3) * easeInOut(k), p.z, p.yaw, s, s, s, M));
        }
      } else p.theirs.h.setMatrix(place(p.x, top, p.z, p.yaw, BANNER_K, BANNER_K, BANNER_K, M));
    }
    // Taken: the player's banner run up the watchtower's pole once theirs is down.
    if (!flying && p.main) {
      p.ours ??= { h: stage.spawnMesh(flagBannerMesh(colour, 0.5), HIDDEN), t: 0 };
      p.ours.t += dt;
      const k = clamp01((p.ours.t - (p.theirs ? 1.2 : 0)) / 1.8);
      const hoist = FLAG.hoist * OURS_K;
      const s = (k < 0.12 ? k / 0.12 : 1) * OURS_K;
      p.ours.h.setMatrix(k <= 0 ? HIDDEN : place(p.x, top - hoist - (POLE_H - hoist - 0.4) * (1 - easeOut(k)), p.z, p.yaw, s, s, s, M));
    }
  }
}

// ───────────────────────────────────────────────────────────── the harbour ──

function vessel(st: State, d: Drawn, i: number): Vessel {
  const v = new Vessel(st.stage, 'ship', 1, (d.n.x * 3 + i) % 4, (i * 0.37) % 1);
  return v;
}

/**
 * Which berths have a ship lying at them now: of the berths no assault has taken, the first `ships`; of those the
 * first the sea fight has taken out are the Battle owner's to draw.
 */
export function lyingAt(berths: number, ships: number, fleetBerths: ReadonlySet<number>, battleOut: number): boolean[] {
  const want = new Array<boolean>(berths).fill(false);
  const free: number[] = [];
  for (let i = 0; i < berths; i++) if (!fleetBerths.has(i)) free.push(i);
  free.slice(0, Math.max(0, ships)).slice(Math.max(0, battleOut)).forEach((i) => (want[i] = true));
  return want;
}

function wanted(show: NationsShow, d: Drawn, ships: number): boolean[] {
  const fleetBerths = new Set<number>();
  for (const f of show.fleets) if (f.nation === d.n.id) for (const b of f.from) fleetBerths.add(b);
  return lyingAt(d.slots.length, ships, fleetBerths, show.battleOut.get(d.n.id) ?? 0);
}

function drawHarbour(st: State, d: Drawn, show: NationsShow, dt: number, signals: Signals, stir: number): void {
  const h = d.shown!;
  const first = !d.laid;
  let waits = false;
  const want = wanted(show, d, h.ships);
  const seconds = signals.time.seconds;
  d.slots.forEach((s, i) => {
    const fleet = show.fleets.some((f) => f.nation === d.n.id && f.from.includes(i));
    if (want[i] && (s.state === 'empty' || s.state === 'going')) {
      // Comes home from the mouth (at once on the first look, or when the sea fight gives her back where she lay;
      // at once too where a fleet of theirs has just rowed her home: it drew her to the berth).
      if (first && !s.v && !st.turn.room()) {
        waits = true;
        return;
      }
      const home = show.landed?.delete(`${d.n.id}:${i}`) ?? false;
      if (!s.v) {
        s.v = vessel(st, d, i);
        s.v.shipped = first ? 1 : 0;
      }
      s.state = first || home ? 'lying' : 'coming';
      if (s.state === 'coming' && s.d <= 0) s.d = s.exit.length;
      if (s.state === 'lying') s.d = 0;
    } else if (!want[i] && (s.state === 'lying' || s.state === 'coming')) {
      // Taken by an assault (it draws her from here) or the sea fight: let go at once where she lies; else she rows out.
      if (fleet || show.battleOut.has(d.n.id) || !s.v) {
        s.v?.release();
        s.v = null;
        s.state = 'empty';
        s.d = 0;
      } else s.state = 'going';
    }
    const v = s.v;
    if (!v) return;
    if (s.state === 'coming') {
      s.d = Math.max(0, s.d - ROW * dt);
      if (s.d <= 0) s.state = 'lying';
    } else if (s.state === 'going') {
      s.d += ROW * dt;
      if (s.d >= s.exit.length) {
        v.release();
        s.v = null;
        s.state = 'empty';
        s.d = 0;
        return;
      }
    }
    const p = s.exit.at(s.d);
    const b = d.n.berths[i]!;
    const moving = s.state === 'coming' || s.state === 'going';
    v.x = p.x;
    v.z = p.z;
    v.yaw = moving ? (s.state === 'going' ? Math.atan2(p.dx, p.dz) : Math.atan2(-p.dx, -p.dz)) : b.yaw;
    // Lying: sail furled; shaken half out and taken in again when they notice the player.
    v.sail = moving ? 0 : 0.55 * stir;
    v.fill = 0.45 + 0.2 * Math.sin(seconds * 2.1 + i);
    v.rowing = moving ? 1 : 0;
    // Lying, her oars shipped upright; out as she rows.
    v.shipped = Math.max(0, Math.min(1, v.shipped + (moving ? -dt : dt) * 0.8));
    v.stroke = (seconds * 0.7 + i * 0.3) % 1;
    v.fx = moving ? st.stage : null;
    const w = signals.wind(v.x, v.z);
    v.draw(seconds, Math.min(1, w.strength) * 0.6);
  });
  if (!waits) d.laid = true;
  // Hauled out for repair while weakened: on their cradles on the shore.
  while (d.hauled.length < h.hauled && d.hauled.length < d.n.hauls.length && st.turn.room()) {
    const i = d.hauled.length;
    const hp = d.n.hauls[i]!;
    const v = new Vessel(st.stage, 'ship', 1, (i + 2) % 4, 0.5);
    v.x = hp.x;
    v.z = hp.z;
    v.yaw = hp.yaw;
    v.list = 0.07;
    v.shipped = 1;
    v.aground = { ground: groundAt(st, hp.x + Math.sin(hp.yaw) * 1.2, hp.z + Math.cos(hp.yaw) * 1.2) + 0.12 };
    const cradle = st.stage.spawnMesh(cradleMesh(), place(hp.x, v.aground.ground - 0.12, hp.z, hp.yaw, 1, 1, 1, st.m));
    d.hauled.push({ v, cradle });
  }
  while (d.hauled.length > h.hauled) {
    const x = d.hauled.pop()!;
    x.v.release();
    x.cradle.release();
  }
  for (const x of d.hauled) x.v.draw(seconds, 0);
}

// ─────────────────────────────────────────────────────────────── people ──

const COSTUMES: readonly Barbarian[] = ['raider-1', 'raider-2', 'raider-4', 'raider-5', 'raider-0', 'raider-7', 'raider-3', 'raider-6'];

function hand(st: State, d: Drawn, job: Hand['job'], k: number): Hand {
  const f = job === 'fish' ? null : new Figure(st.stage, (d.n.x * 31 + k * 17) % 997, COSTUMES[k % COSTUMES.length]!, `rs-${job}-${k}`);
  const w = job === 'fish' ? new Walker(st.stage, 0x5a11 + d.n.x, k + 40) : null;
  return { f, w, job, a0: 0, a1: 0, s: 0, dir: 1, pause: 0, x: 0, y: 0, z: 0, heading: 0 };
}

function layHands(st: State, d: Drawn, h: HarbourShow): void {
  const n = d.n;
  const want: Hand['job'][] = [];
  if (d.folk) {
    for (let i = 0; i < Math.min(3, capFor(3, 2, 1)); i++) want.push('fish');
  } else {
    for (let i = 0; i < Math.min(h.lookouts, capFor(4, 3, 2)); i++) want.push('lookout');
    for (let i = 0; i < h.guards; i++) want.push('guard');
    const crews = Math.min(h.crews, capFor(3, 2, 1));
    for (let i = 0; i < crews; i++) want.push(i === 1 ? 'carry' : 'hammer');
  }
  // (Platform 33) Those already there stay while the rest come, a few a frame.
  if (d.hands.length > want.length || !d.hands.every((x, i) => x.job === want[i])) {
    for (const x of d.hands) {
      x.f?.release();
      x.w?.release();
    }
    d.hands = [];
  }
  const have = d.hands.length;
  if (have === want.length) return;
  const gap = (1.3 / n.radius) / 2 + 0.2;
  const lookouts = want.filter((j) => j === 'lookout').length;
  const gy = Math.atan2(n.gate.dx, n.gate.dz);
  let lk = 0, gk = 0, ck = 0;
  for (let k = 0; k < want.length; k++) {
    const job = want[k]!;
    if (k < have) {
      if (job === 'lookout') lk++;
      else if (job === 'guard') gk++;
      else ck++;
      continue;
    }
    if (!st.turn.room()) return;
    const x = hand(st, d, job, k);
    if (job === 'lookout') {
      // Each walks his own stretch of the walk, the gate left out.
      const span = (Math.PI * 2 - 2 * gap) / Math.max(1, lookouts);
      x.a0 = d.gateA + gap + span * lk + 0.1;
      x.a1 = d.gateA + gap + span * (lk + 1) - 0.1;
      x.s = 0.3 + 0.4 * ((k * 0.37) % 1);
      x.dir = lk % 2 ? -1 : 1;
      lk++;
    } else if (job === 'guard') {
      const side = gk++ ? -1 : 1;
      x.x = n.gate.x + n.gate.dx * 0.55 + Math.cos(gy) * 0.95 * side;
      x.z = n.gate.z + n.gate.dz * 0.55 - Math.sin(gy) * 0.95 * side;
      x.y = d.y;
      x.heading = gy;
    } else {
      // In the harbour: on the first pier beside a ship, or by one hauled out.
      const p = n.piers[ck % n.piers.length]!;
      const hp = n.hauls[0];
      if (job === 'hammer' && ck === 2 && hp && h.hauled > 0) {
        x.x = hp.x + Math.cos(hp.yaw) * 1.0;
        x.z = hp.z - Math.sin(hp.yaw) * 1.0;
        x.y = groundAt(st, x.x, x.z);
        x.heading = hp.yaw - Math.PI / 2;
      } else {
        const i = job === 'carry' ? 0 : 2 + (ck % 2);
        x.x = p.x + p.dx * Math.min(p.n - 1, i) + 0.5 + p.dz * 0.3;
        x.z = p.z + p.dz * Math.min(p.n - 1, i) + 0.5 - p.dx * 0.3;
        x.y = CELL_H;
        x.heading = Math.atan2(-p.dz, p.dx);
        x.a0 = 0;
        x.a1 = p.n - 1;
        x.s = 0;
      }
      if (job === 'fish') {
        const pf = n.piers[k % n.piers.length]!;
        x.x = pf.x + pf.dx * (pf.n - 1) + 0.5 + (k % 2 ? 0.3 : -0.3) * pf.dz;
        x.z = pf.z + pf.dz * (pf.n - 1) + 0.5 - (k % 2 ? 0.3 : -0.3) * pf.dx;
        x.y = CELL_H;
        x.heading = Math.atan2(pf.dx, pf.dz);
        x.w!.still = 'fish';
        x.w!.at({ x: x.x, y: x.y, z: x.z }, x.heading);
      }
      ck++;
    }
    d.hands.push(x);
  }
}

function drawHands(st: State, d: Drawn, dt: number, signals: Signals, beaten: boolean): void {
  const seconds = signals.time.seconds;
  const r = d.n.radius - 0.31;
  for (const x of d.hands) {
    if (x.w) {
      x.w.update(dt);
      continue;
    }
    const f = x.f!;
    if (x.job === 'lookout') {
      // Along his stretch at a stroll, a look out over the sea at each end.
      if (x.pause > 0) {
        x.pause -= dt;
        const a = x.a0 + (x.a1 - x.a0) * x.s;
        f.pose(d.cx + Math.cos(a) * r, d.y + WALK_Y, d.cz + Math.sin(a) * r, Math.atan2(Math.cos(a), Math.sin(a)), beaten ? 'stand' : 'look', seconds, { grow: false, rigid: true, gear: !beaten });
        continue;
      }
      const len = Math.abs(x.a1 - x.a0) * r;
      x.s += (x.dir * 0.42 * dt) / Math.max(0.5, len);
      if (x.s >= 1 || x.s <= 0) {
        x.s = clamp01(x.s);
        x.dir = x.dir > 0 ? -1 : 1;
        x.pause = 2.5 + ((x.a0 * 10) % 2);
      }
      const a = x.a0 + (x.a1 - x.a0) * x.s;
      const tx = -Math.sin(a) * x.dir * Math.sign(x.a1 - x.a0), tz = Math.cos(a) * x.dir * Math.sign(x.a1 - x.a0);
      f.pose(d.cx + Math.cos(a) * r, d.y + WALK_Y, d.cz + Math.sin(a) * r, Math.atan2(tx, tz), 'walk', (x.s * len) / 0.55, { grow: false, rigid: true, gear: !beaten });
    } else if (x.job === 'guard') {
      f.pose(x.x, x.y, x.z, x.heading, 'stand', seconds + x.x, { grow: false, rigid: true, gear: !beaten });
    } else if (x.job === 'hammer') {
      f.pose(x.x, x.y, x.z, x.heading, beaten ? 'stand' : 'hammer', seconds * 0.9 + x.z, { grow: false, rigid: true, gear: false });
    } else if (x.job === 'carry') {
      // Up and down the pier with a barrel, set down at each end a moment.
      const p = d.n.piers[0]!;
      if (x.pause > 0) {
        x.pause -= dt;
      } else {
        x.s += (x.dir * 0.4 * dt) / Math.max(1, x.a1 - x.a0);
        if (x.s >= 1 || x.s <= 0) {
          x.s = clamp01(x.s);
          x.dir = x.dir > 0 ? -1 : 1;
          x.pause = 1.6;
        }
      }
      const i = x.a0 + (x.a1 - x.a0) * x.s;
      const px = p.x + p.dx * i + 0.5 + p.dz * 0.25, pz = p.z + p.dz * i + 0.5 - p.dx * 0.25;
      const heading = Math.atan2(p.dx * x.dir, p.dz * x.dir);
      f.pose(px, CELL_H, pz, heading, x.pause > 0 ? 'stand' : 'walk', x.pause > 0 ? seconds : (x.s * (x.a1 - x.a0)) / 0.55, { grow: false, rigid: true, gear: false, load: beaten || x.dir < 0 ? null : 'barrel' });
    }
  }
}

// ──────────────────────────────────────────────────────────────── fleets ──

/** Her watcher's sail as she lies to (a share of full). */
const WATCH_SAIL = 0.6;

function drawFleets(st: State, show: NationsShow, dt: number, signals: Signals): void {
  const seconds = signals.time.seconds;
  const live = new Set<number>();
  for (const f of show.fleets) {
    live.add(f.id);
    let ships = st.fleets.get(f.id);
    if (!ships) {
      ships = [];
      st.fleets.set(f.id, ships);
    }
    for (let k = 0; k < f.voyage.ships; k++) {
      const p = f.voyage.ship(k);
      if (!ships[k]) {
        ships[k] = { v: new Vessel(st.stage, 'ship', 1, (k + 1) % 4, (k * 0.29) % 1), sail: 0 };
        ships[k]!.v.shipped = 1;
      }
      const s = ships[k]!;
      const gone = f.handed.has(k);
      if (gone || asleepAt(p.x, p.z)) {
        s.v.hideAll();
        continue;
      }
      // (Neighbours 06) Her watcher, at her way's end: lying to off the player's light, her sail half set, oars in.
      const lying = !!f.watch && f.voyage.arrived;
      const want = lying ? WATCH_SAIL : p.under ? 1 : 0;
      s.sail += Math.sign(want - s.sail) * Math.min(Math.abs(want - s.sail), dt * 0.6);
      const v = s.v;
      v.x = p.x;
      v.z = p.z;
      v.yaw = p.yaw;
      v.sail = s.sail;
      v.fill = lying ? 0.45 + 0.15 * Math.sin(seconds * 0.9 + k) : 0.85;
      v.rowing = lying ? 0 : p.rowing ? 1 : 0.15;
      v.shipped = Math.max(0, Math.min(1, v.shipped + (!lying && (p.rowing || p.under) ? -dt : dt) * 0.8));
      v.stroke = (seconds * 0.8 + k * 0.21) % 1;
      v.fx = st.stage;
      v.draw(seconds, Math.min(1, signals.wind(p.x, p.z).strength));
    }
  }
  for (const [id, ships] of st.fleets) {
    if (live.has(id)) continue;
    for (const s of ships) s.v.release();
    st.fleets.delete(id);
  }
}

// ─────────────────────────────────────────────────────── what stops a ball ──

/**
 * (Lighthouses 11) The drawn shapes a ball bursts on: the great beacon, the watchtower, the longhouse (three rounds along it),
 * the huts and the palisade's ring. `up` false: they stand no more.
 */
function solids(d: Drawn, up: boolean): void {
  const n = d.n, id = `fort:${n.id}`, w = BEACON_WIDTH * GREAT, house = 0.66;
  const stand = (part: string, x: number, z: number, outline: Outline, hollow?: number): void =>
    standSolid(`${id}:${part}`, up ? { x, z, foot: d.y, outline, ...(hollow ? { hollow } : {}) } : null);
  stand('beacon', d.cx, d.cz, [[0.72 * w, 0], [BEACON.r * w, 0.32 * GREAT], [0.44 * w, 3.5 * GREAT], [0.7 * w, 3.62 * GREAT], [0.42 * w, 4.42 * GREAT], [0.05, 4.76 * GREAT]]);
  stand('tower', n.tower.x, n.tower.z, [[0.6, 0], [0.5, TOWER_DECK], [0.55, TOWER_DECK + 0.62], [0.05, TOWER_DECK + 1.1]]);
  for (const k of [-1, 0, 1]) stand(`longhouse${k}`, n.longhouse.x + Math.cos(n.longhouse.yaw) * k * 0.9, n.longhouse.z - Math.sin(n.longhouse.yaw) * k * 0.9, [[house, 0], [house, 0.6], [0.1, 1.22]]);
  n.huts.forEach((h, i) => stand(`hut${i}`, h.x, h.z, [[0.5, 0], [0.5, 0.48], [0.1, 0.93]]));
  stand('palisade', d.cx, d.cz, [[n.radius + 0.2, 0], [n.radius + 0.2, PALISADE_H]], n.radius - 0.2);
}

// ──────────────────────────────────────────────────────────────── system ──

function releaseDrawn(d: Drawn): void {
  solids(d, false);
  for (const h of d.statics) h.release();
  for (const h of d.leaves) h.release();
  const b = d.beacon;
  for (const h of [b.tower, b.lamp, b.beam, b.pool, ...b.flames]) h?.release();
  for (const f of d.fires) for (const h of [...f.flames, f.glow, f.bloom]) h?.release();
  for (const p of d.poles) for (const h of [p.theirs?.h, p.ours?.h]) h?.release();
  for (const s of d.slots) s.v?.release();
  for (const x of d.hauled) {
    x.v.release();
    x.cradle.release();
  }
  for (const x of d.hands) {
    x.f?.release();
    x.w?.release();
  }
}

function release(st: State): void {
  for (const d of st.drawn.values()) releaseDrawn(d);
  st.drawn.clear();
  for (const x of st.making.values()) for (const h of x.made) h.release();
  st.making.clear();
  for (const ships of st.fleets.values()) for (const s of ships) s.v.release();
  st.fleets.clear();
}

export default defineSystem<State>({
  id: 'lights.nations',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, show: null, drawn: new Map(), making: new Map(), turn: new Turn(3), fleets: new Map(), m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0) };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan }) {
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    const show = nationsOf(ctx.stage);
    if (show !== st.show) {
      release(st);
      st.show = show;
    }
    if (!show) return;
    st.turn.begin();
    for (const n of show.nations) {
      const asleep = asleepAt(n.x, n.z);
      let d = st.drawn.get(n.id);
      if (!d) {
        if (asleep) continue;
        let x = st.making.get(n.id);
        if (!x) {
          const made: InstanceHandle[] = [];
          st.making.set(n.id, (x = { step: make(st, n, show, made), made }));
        }
        while (!d && st.turn.room()) {
          const r = x.step.next();
          if (r.done) d = r.value;
        }
        if (!d) continue;
        st.making.delete(n.id);
        st.drawn.set(n.id, d);
        solids(d, true);
      }
      if (asleep) {
        // Out of sight: the harbour's people become fisherfolk once it has been taken.
        if (show.state(n.id)?.beaten && !d.folk) {
          d.folk = true;
          for (const x of d.hands) {
            x.f?.release();
            x.w?.release();
          }
          d.hands = [];
        }
        continue;
      }
      const s = show.state(n.id);
      if (s?.beaten && d.shown === null) d.folk = true;
      if (s?.beaten && d.shown && d.shown.flying) d.kept = d.slots.filter((x) => x.state !== 'empty').length;
      const out = show.fleets.filter((f) => f.nation === n.id).reduce((a, f) => a + f.from.length, 0);
      d.shown = harbourShow(s, n.berths.length, n.hauls.length, out, d.kept);
      const beatenFor = s?.beaten ? (show.beatenAt.get(n.id) ?? Infinity) : null;
      const stir = momentBump(show.moment.get(n.id));
      drawGate(st, d, dt, !!s?.beaten);
      drawBeacon(st, d, signals, beatenFor);
      drawFires(st, d, signals, stir);
      drawBanners(st, d, dt, signals, d.shown.flying, show.colour());
      drawHarbour(st, d, show, dt, signals, stir);
      layHands(st, d, d.shown);
      drawHands(st, d, dt, signals, !!s?.beaten);
      d.seconds += dt;
    }
    drawFleets(st, show, dt, signals);
  },
  dispose(st) {
    release(st);
    states.delete(st.stage);
  },
});
