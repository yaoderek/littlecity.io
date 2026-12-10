// The fights drawn (design 11.4; CONTRACTS Stage 5a). Owner: Battle. From what the shell gives (./show.ts):
//
//   their ships   longships (the raid's own drawing, the Red Sails' red-and-white sail) rowing, their chief at
//                 the prow and two at the oars; hurt, the sail torn; afire, small flames on deck; struck, the
//                 sail down, a white flag at the masthead, the crew standing; sinking, she settles by the stern
//                 and lists, the crew over the side and swimming
//   ours          (the ships themselves are the Ships owner's drawing, posed by the battle: ./afloat.ts) a cog's
//                 swivel gun on her rail turned to the side that fires, her two gunners by it (stooping to load,
//                 then standing ready), the squads aboard (three soldiers each, one with the banner), flames
//                 when afire, a white flag when taken
//   the guns      the flash, powder smoke rolled out from her side and drifting off downwind, the ball's arc, a
//                 splash (a column and a crown, a ring on the water), timber flying and a puff off a hit, dust on
//                 land
//   swimmers      the crew of a ship that founders swim for the nearest ship of their own (or the shore)
//   ashore        the squads' boats, the soldiers in ranks under their banner, the garrison on the palisade,
//                 brawls in a dust cloud (the base game's scuffle cloud), the beaten sitting with stars round
//                 their heads, the climb to the beacon; the stand-in fort's stakes, gate and beacon
//   the aim       a thin ring on the water where the guns will throw
//
// Every effect is pooled (a handful of instances a kind, reused), every figure made once. Caps: three crew a
// longship, two gunners a cog, three soldiers a squad, twelve swimmers, sixteen soldiers a side ashore.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Mat4, Mat4Like } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { hullRing, wakeRing } from '@/life/boats/afloat';
import { cannonBallMesh, muzzleFlashMesh } from '@/life/cannon/art';
import { sound as gunSound } from '@/life/cannon/guns';
import { lifeFocus } from '@/life/focus';
import { fly, mulInto, place } from '@/life/motion/pose';
import { Figure, rowing } from '@/life/raid/figure';
import { BARBARIANS, type Barbarian } from '@/parts/people/barbarian';
import { Vessel } from '@/life/raid/vessel';
import type { MeshData } from '@/gen/mesh';
import { aimMesh, dustPuffMesh, flameMesh, gateLeafMesh, powderSmokeMesh, splashMesh, stakeMesh, swivelGunMesh, timberMesh, whiteFlagMesh } from '@/parts/lights/battle';
import { BEACON, beaconMesh, lampMesh } from '@/parts/lights/finds';
import { LONGSHIP, raidBoatMesh } from '@/parts/raid/longship';
import { cloudMesh, dazeStarMesh } from '@/parts/people/scuffle-art';
import { lookOf, soldierLook } from '@/parts/people/person';
import { MeshBuilder } from '@/gen/mesh';
import { drawnHull } from '../ships/fleet.system';
import { rough } from '../view';
import type { FightEvent, Hull, SeaFight } from './fight';
import { Trooper } from './figure';
import type { Fighter, LandFight } from './landing';
import { battleOf, type BattleShow } from './show';
import { LAND, SWIM } from './tuning';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Their longships are drawn at this size (about four columns long, as the fight's hull is). */
export const LONG_SIZE = 0.72;
/** Live effects at most (beyond, the least is left out: never a pop of what is shown). */
const MAX_FX = 140;
const MAX_SWIMMERS = 12;

interface Effect {
  key: string;
  h: InstanceHandle;
  age: number;
  life: number;
  pose: (t: number, m: Mat4) => void;
  shown: boolean;
}
interface TheirShip {
  v: Vessel;
  crew: Figure[];
  flag: InstanceHandle | null;
  flames: InstanceHandle[];
  stroke: number;
  smokeIn: number;
}
interface OurShip {
  gun: InstanceHandle | null;
  gunYaw: number;
  gunners: Trooper[];
  soldiers: Trooper[];
  flag: InstanceHandle | null;
  flames: InstanceHandle[];
  smokeIn: number;
}
interface Swimmer {
  fig: Trooper | Figure;
  side: 'ours' | 'theirs';
  x: number;
  z: number;
  heading: number;
  t: number;
  done: boolean;
}
interface Ashore {
  land: LandFight;
  figs: Map<Fighter, Trooper | Figure>;
  boats: InstanceHandle[];
  clouds: Map<number, InstanceHandle>;
  stars: InstanceHandle[];
}
interface FortDrawn {
  key: string;
  stakes: InstanceHandle | null;
  gate: InstanceHandle[];
  beacon: InstanceHandle | null;
  lamp: InstanceHandle | null;
  lit: boolean;
  open: number;
}

interface State {
  stage: LifeStage;
  show: BattleShow | null;
  seas: Set<SeaFight>;
  theirs: Map<number, TheirShip>;
  ours: Map<number, OurShip>;
  fx: Effect[];
  idle: Map<string, InstanceHandle[]>;
  balls: InstanceHandle[];
  swimmers: Swimmer[];
  ashore: Ashore | null;
  fort: FortDrawn | null;
  aim: { h: InstanceHandle; ok: boolean } | null;
  time: number;
  n: number;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
  p: [number, number, number];
}

/** A raider's costume (the eight looks). */
const raider = (i: number): Barbarian => BARBARIANS[i % 8]!;

const meshes = new Map<string, MeshData>();
function mesh(key: string, make: () => MeshData): MeshData {
  let m = meshes.get(key);
  if (!m) meshes.set(key, (m = make()));
  return m;
}

// ── the effects' pool ─────────────────────────────────────────────────────────────────────────────────

function play(st: State, key: string, make: () => MeshData, life: number, pose: (t: number, m: Mat4) => void, delay = 0): void {
  if (st.fx.length >= MAX_FX) return;
  const h = st.idle.get(key)?.pop() ?? st.stage.spawnMesh(mesh(key, make), HIDDEN);
  h.setVisible(false);
  st.fx.push({ key, h, age: -delay, life, pose, shown: false });
}
function stepFx(st: State, dt: number): void {
  let kept = 0;
  for (const e of st.fx) {
    e.age += dt;
    if (e.age >= e.life) {
      e.h.setVisible(false);
      let pool = st.idle.get(e.key);
      if (!pool) st.idle.set(e.key, (pool = []));
      if (pool.length < 24) pool.push(e.h);
      else e.h.release();
      continue;
    }
    st.fx[kept++] = e;
    if (e.age < 0) continue;
    e.pose(e.age / e.life, st.m);
    e.h.setMatrix(st.m);
    if (!e.shown) {
      e.shown = true;
      e.h.setVisible(true);
    }
  }
  st.fx.length = kept;
}

/** A shot: the flash, the smoke rolled out from her side and drifting off downwind. */
function shot(st: State, e: Extract<FightEvent, { type: 'fire' }>, signals: Signals): void {
  const w = signals.wind(e.x, e.z);
  const yaw = Math.atan2(e.dx, e.dz);
  play(st, 'flash', muzzleFlashMesh, 0.12, (_t, m) => void place(e.x + e.dx * 0.25, e.y, e.z + e.dz * 0.25, yaw, 1.3, 1.3, 1.3, m));
  const guns = Math.min(e.guns, 6);
  const puffs = (rough() ? 1 : e.byPlayer ? 4 : 3) * (guns > 1 ? 1 : 1);
  for (let g = 0; g < guns; g++) {
    const along = guns > 1 ? (g / (guns - 1) - 0.5) * 2.6 : 0;
    // Along her side (perpendicular to the way the gun points).
    const ax = -e.dz * along, az = e.dx * along;
    for (let i = 0; i < (guns > 1 ? Math.max(1, puffs - 2) : puffs); i++) {
      const k = (st.n++ % 97) / 97;
      const out = 0.9 + k * 1.6, rise = 0.25 + ((k * 7) % 1) * 0.5, side = (((k * 13) % 1) - 0.5) * 0.9;
      const size = (e.byPlayer ? 0.55 : 0.45) + ((k * 5) % 1) * 0.3;
      const look = st.n % 4;
      const x0 = e.x + ax, z0 = e.z + az;
      play(
        st,
        `smoke${look}`,
        () => powderSmokeMesh(look),
        2.6 + k * 1.2,
        (t, m) => {
          const roll = 1 - (1 - Math.min(1, t * 1.6)) ** 3;
          const drift = t * t * 2.2 * w.strength;
          const s = size * (0.35 + 1.5 * roll) * (1 - Math.max(0, t - 0.75) * 2.2);
          place(x0 + e.dx * out * roll - e.dz * side * roll + w.dirX * drift, e.y - 0.15 + rise * roll + t * 0.7, z0 + e.dz * out * roll + e.dx * side * roll + w.dirZ * drift, k * 6, Math.max(0.01, s), Math.max(0.01, s * 0.8), Math.max(0.01, s), m);
        },
        g * 0.09 + i * 0.03,
      );
    }
  }
}

/** A ball into the sea: the column and its crown, a ring on the water. */
function splash(st: State, x: number, z: number, big: boolean): void {
  const s = big ? 0.9 : 0.7;
  play(st, 'splash', splashMesh, 1.3, (t, m) => {
    const up = Math.sin(Math.min(1, t * 1.25) * Math.PI);
    place(x, SEA_Y - 0.05 - t * t * 0.4, z, 0, s * (0.6 + t * 0.6), Math.max(0.01, 1.6 * s * up), s * (0.6 + t * 0.6), m);
  });
  wakeRing(st.stage, x, z, 0.35, 2.6, 1.6);
}

/** A ball on a hull: timber flying (tumbling and falling into the sea), a puff of dust and smoke. */
function hit(st: State, x: number, z: number, y = SEA_Y + 0.6): void {
  for (let i = 0; i < 5; i++) {
    const a = ((st.n++ * 2.39996) % (Math.PI * 2)), sp = 1.2 + (i % 3) * 0.6, up = 2.4 + (i % 2) * 1.2;
    const look = i % 3;
    play(st, `timber${look}`, () => timberMesh(look), 1.1, (t, m) => {
      const s = t * 1.1;
      const yy = y + up * s - 4.9 * s * s;
      fly(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.3, yy), z + Math.sin(a) * sp * s, a + s * 9, s * 11, s * 7, 1, m);
    });
  }
  for (let i = 0; i < 2; i++) play(st, 'dust', dustPuffMesh, 1.2, (t, m) => {
    const s = 0.6 + t * 1.4;
    place(x + i * 0.3, y - 0.1 + t * 0.8, z - i * 0.2, i, s * (1 - t * 0.5), s * (1 - t * 0.5), s * (1 - t * 0.5), m);
  }, i * 0.05);
}

/** Smoke rising off a ship afire (now and then). */
function fireSmoke(st: State, x: number, y: number, z: number, signals: Signals): void {
  const w = signals.wind(x, z);
  const look = st.n++ % 4;
  play(st, `smoke${look}`, () => powderSmokeMesh(look), 2.4, (t, m) => {
    const s = 0.25 + t * 0.6;
    place(x + w.dirX * t * 1.4, y + t * 1.8, z + w.dirZ * t * 1.4, look, s, s, s, m);
  });
}

// ── their ships ───────────────────────────────────────────────────────────────────────────────────────

function theirShip(st: State, h: Hull): TheirShip {
  let s = st.theirs.get(h.id);
  if (s) return s;
  const v = new Vessel(st.stage, 'ship', LONG_SIZE, Math.abs(h.id) % 4, (Math.abs(h.id) * 0.37) % 1);
  v.fx = st.stage;
  const crew = [0, 1, 2].map((i) => new Figure(st.stage, 40 + Math.abs(h.id) * 7 + i, i === 0 ? 'chief' : raider((Math.abs(h.id) + i) % 8), `battle-${h.id}-${i}`));
  s = { v, crew, flag: null, flames: [], stroke: 0, smokeIn: 0 };
  st.theirs.set(h.id, s);
  return s;
}

function poseTheirs(st: State, sea: SeaFight, h: Hull, dt: number, signals: Signals): void {
  const s = theirShip(st, h);
  const v = s.v;
  const b = h.boat;
  v.x = b.x;
  v.z = b.z;
  v.yaw = (b.heading * Math.PI) / 180 + Math.PI;
  const sinking = h.state === 'sinking' || h.state === 'sunk';
  const struck = h.state === 'struck' || h.state === 'prize';
  v.sink = h.sink;
  v.hurt = sinking ? 3 : h.afire > 0 ? 2 : h.hits >= 1 ? 1 : 0;
  v.sail = struck || sinking ? Math.max(0, v.sail - dt) : Math.min(1, v.sail + dt * 0.5);
  v.fill = 0.75;
  const way = Math.abs(b.speed);
  v.rowing = struck || sinking || h.grapple ? Math.max(0, v.rowing - dt * 2) : Math.min(1, way / 1.2);
  s.stroke = (s.stroke + dt * (0.35 + way * 0.25)) % 1;
  v.stroke = s.stroke;
  v.draw(signals.time.seconds, signals.wind(b.x, b.z).strength);
  // The crew: the chief at the prow, two at the oars; standing once she has struck; over the side as she sinks.
  s.crew.forEach((f, i) => {
    if (sinking) {
      f.setVisible(false);
      return;
    }
    const seat = v.seatAt(i === 0 ? 0 : i === 1 ? 3 : 4);
    if (struck || i === 0) f.pose(seat.x, seat.y, seat.z, seat.heading + (i === 0 ? 0 : Math.PI), i === 0 && !struck ? 'stand' : struck ? 'stand' : 'stand', st.time, { rigid: true, grow: false, gear: i === 0 && !struck });
    else f.pose(seat.x, seat.y, seat.z, seat.heading, 'sit', st.time, { seat: 0.12, rigid: true, grow: false, tweak: rowing(s.stroke), gear: false });
  });
  // The white flag at the masthead once she has struck.
  if (struck && !sinking) {
    s.flag ??= st.stage.spawnMesh(mesh('white-flag', whiteFlagMesh), HIDDEN);
    s.flag.setMatrix(mulInto(st.m3, v.m, place(0, LONGSHIP.yardY * LONG_SIZE + 0.05, LONGSHIP.mastZ * LONG_SIZE, Math.PI / 2, 0.9, 0.9, 0.9, st.m2)));
    s.flag.setVisible(true);
  } else s.flag?.setVisible(false);
  // Flames on deck while she burns, smoke going up now and then.
  flames(st, s.flames, h.afire > 0 && !sinking ? 2 : 0, v.m, [[0.15, 0.1, 0.6], [-0.2, 0.1, -0.8]]);
  if (h.afire > 0 && !sinking) {
    s.smokeIn -= dt;
    if (s.smokeIn <= 0) {
      s.smokeIn = 0.7;
      fireSmoke(st, b.x, SEA_Y + 0.6, b.z, signals);
    }
  }
  void sea;
}

/** Up to `n` small flames on a hull's frame `m` at the given points. */
function flames(st: State, list: InstanceHandle[], n: number, m: Mat4Like, at: readonly (readonly [number, number, number])[]): void {
  while (list.length < n) list.push(st.stage.spawnMesh(mesh('flame', flameMesh), HIDDEN));
  list.forEach((h, i) => {
    if (i >= n) return h.setVisible(false);
    const p = at[i % at.length]!;
    // A slow sway of each flame, never a flicker.
    const s = 0.9 + 0.1 * Math.sin(st.time * 2.1 + i * 2);
    h.setMatrix(mulInto(st.m3, m, place(p[0], p[1], p[2], st.time * 0.3 + i, s, s * (0.95 + 0.08 * Math.sin(st.time * 1.7 + i)), s, st.m2)));
    h.setVisible(true);
  });
}

// ── ours ──────────────────────────────────────────────────────────────────────────────────────────────

function ourShip(st: State, h: Hull, colour: string): OurShip {
  let s = st.ours.get(h.id);
  if (s) return s;
  const sailor = (i: number): Trooper => {
    const look = lookOf(900 + h.id * 5 + i, false);
    return new Trooper(st.stage, { ...look, top: i % 2 ? '#e9e1cf' : '#c9d6e6' }, `battle-sailor-${h.id}-${i}`);
  };
  s = {
    gun: h.kind === 'cog' ? st.stage.spawnMesh(mesh('swivel', swivelGunMesh), HIDDEN) : null,
    gunYaw: 0,
    gunners: h.kind === 'cog' ? [sailor(0), sailor(1)] : [],
    soldiers: Array.from({ length: Math.min(6, h.squads * 3) }, (_, i) => new Trooper(st.stage, soldierLook(700 + h.id * 11 + i, colour), `battle-soldier-${h.id}-${i}`)),
    flag: null,
    flames: [],
    smokeIn: 0,
  };
  st.ours.set(h.id, s);
  return s;
}

/** A point of her deck at station t (0 stern, 1 bow) and across x, in the world (and her heading). */
function onDeck(d: { m: Mat4; rig: { hull: { deck(t: number): number; z(t: number, y: number): number } } }, t: number, x: number, out: [number, number, number]): number {
  const y = d.rig.hull.deck(t), z = d.rig.hull.z(t, y);
  const m = d.m;
  out[0] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
  out[1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
  out[2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
  return Math.atan2(m[8]!, m[10]!);
}

function poseOurs(st: State, h: Hull, colour: string, dt: number, signals: Signals): void {
  const s = ourShip(st, h, colour);
  const d = drawnHull(st.stage, h.id);
  const gone = h.state === 'sinking' || h.state === 'sunk' || !d;
  const all = [...s.gunners, ...s.soldiers];
  if (gone || h.sink > 0.15) {
    for (const f of all) f.setVisible(false);
    s.gun?.setVisible(false);
    s.flag?.setVisible(false);
    flames(st, s.flames, 0, HIDDEN, []);
    return;
  }
  for (const f of all) f.setVisible(true);
  const p = st.p;
  // The gun amidships, turned to the side that fired last (or the side her target lies on).
  if (s.gun) {
    const yawH = onDeck(d, 0.52, 0, p);
    const side = h.fired.port < h.fired.starboard ? -1 : h.fired.starboard < 99 ? 1 : 1;
    const want = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    s.gunYaw += (want - s.gunYaw) * Math.min(1, dt * 3);
    s.gun.setMatrix(place(p[0], p[1], p[2], yawH + s.gunYaw, 1, 1, 1, st.m));
    s.gun.setVisible(true);
    // The gunners: stooping to sponge and load while she reloads, standing by when she is ready.
    const loading = h.reload.port > 0;
    s.gunners.forEach((f, i) => {
      const hh = onDeck(d, 0.52 + (i ? -0.12 : 0.1), i ? 0.15 : -0.15, p);
      f.draw({ x: p[0], y: p[1], z: p[2], heading: hh + s.gunYaw + (i ? 0.6 : -0.6), pose: loading ? (i ? 'hammer' : 'tend') : 'stand', phase: st.time }, { tool: null });
    });
  }
  // The squads aboard: forward, pikes up, one with the banner.
  s.soldiers.forEach((f, i) => {
    const hh = onDeck(d, 0.72 + (i % 3) * 0.06, ((i % 3) - 1) * 0.28 + (i >= 3 ? 0.1 : 0), p);
    f.draw({ x: p[0], y: p[1], z: p[2], heading: hh + (h.target !== null ? 0.4 : 0), pose: 'stand', phase: st.time + i }, i === 0 ? { tool: null, banner: colour } : { tool: 'pike' });
  });
  // Taken by them: a white flag at her masthead.
  if (h.state === 'taken') {
    s.flag ??= st.stage.spawnMesh(mesh('white-flag', whiteFlagMesh), HIDDEN);
    const mast = d.rig.masts[0];
    s.flag.setMatrix(mulInto(st.m3, d.m, place(0, (mast?.head ?? 3) + 0.05, mast?.z ?? 0, Math.PI / 2, 1, 1, 1, st.m2)));
    s.flag.setVisible(true);
  } else s.flag?.setVisible(false);
  flames(st, s.flames, h.afire > 0 ? 2 : 0, d.m, [[0.2, d.rig.hull.deck(0.4), d.rig.hull.z(0.4, 0.5)], [-0.25, d.rig.hull.deck(0.7), d.rig.hull.z(0.7, 0.5)]]);
  if (h.afire > 0) {
    s.smokeIn -= dt;
    if (s.smokeIn <= 0) {
      s.smokeIn = 0.7;
      fireSmoke(st, h.boat.x, SEA_Y + 1, h.boat.z, signals);
    }
  }
}

// ── swimmers ──────────────────────────────────────────────────────────────────────────────────────────

function swimmersFrom(st: State, e: Extract<FightEvent, { type: 'sinking' }>, side: 'ours' | 'theirs', colour: string): void {
  const n = Math.min(4, e.crew, MAX_SWIMMERS - st.swimmers.filter((s) => !s.done).length);
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + e.hull;
    const fig = side === 'theirs' ? new Figure(st.stage, 60 + i + Math.abs(e.hull) * 3, raider(i), `battle-swim-${st.n++}`) : new Trooper(st.stage, i % 2 ? soldierLook(800 + i, colour) : lookOf(820 + i, false), `battle-swim-${st.n++}`);
    st.swimmers.push({ fig, side, x: e.x + Math.cos(a) * 1.1, z: e.z + Math.sin(a) * 1.1, heading: a, t: 0, done: false });
  }
}

function stepSwimmers(st: State, seas: readonly SeaFight[], dt: number, shore: { x: number; z: number } | null): void {
  for (const s of st.swimmers) {
    if (s.done) continue;
    s.t += dt;
    // The nearest ship of their own still afloat, else the shore.
    let to: { x: number; z: number } | null = shore;
    let bd = Infinity;
    for (const sea of seas)
      for (const h of sea.hulls) {
        if (h.side !== s.side || (h.state !== 'fighting' && h.state !== 'struck' && h.state !== 'prize')) continue;
        const d = Math.hypot(h.boat.x - s.x, h.boat.z - s.z);
        if (d < bd) [bd, to] = [d, h.boat];
      }
    if (to) {
      const dx = to.x - s.x, dz = to.z - s.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.3 || s.t > SWIM.longest) {
        // Hauled aboard (or out of the story): taken out of the water.
        s.done = true;
        s.fig.setVisible(false);
        continue;
      }
      s.heading = Math.atan2(dx, dz);
      s.x += (dx / d) * SWIM.pace * dt;
      s.z += (dz / d) * SWIM.pace * dt;
    }
    const stroke = (s.t * 0.8) % 1;
    const tweak = (p: { armL: number; armR: number }): void => {
      p.armL = 2.4 + Math.sin(stroke * Math.PI * 2) * 0.7;
      p.armR = 2.4 - Math.sin(stroke * Math.PI * 2) * 0.7;
    };
    if (s.fig instanceof Figure) s.fig.pose(s.x, SEA_Y - 0.2, s.z, s.heading, 'walk', stroke, { tilt: 1.3, tweak: tweak as never, gear: false, grow: false });
    else s.fig.draw({ x: s.x, y: SEA_Y - 0.2, z: s.z, heading: s.heading, pose: 'walk', phase: stroke, tilt: 1.3, tweak: tweak as never }, { tool: null });
    if (Math.floor(s.t * 1.2) !== Math.floor((s.t - dt) * 1.2) && !rough()) wakeRing(st.stage, s.x, s.z, 0.12, 1.8, 0.9);
  }
  // Let go of those done a while (none is drawn).
  if (st.swimmers.length > 24) {
    for (const s of st.swimmers) if (s.done) s.fig.release();
    st.swimmers = st.swimmers.filter((s) => !s.done);
  }
}

// ── ashore ────────────────────────────────────────────────────────────────────────────────────────────

function drawAshore(st: State, show: BattleShow, land: LandFight, dt: number): void {
  let a = st.ashore;
  if (!a || a.land !== land) {
    releaseAshore(st);
    a = st.ashore = { land, figs: new Map(), boats: [], clouds: new Map(), stars: [] };
  }
  const colour = show.colour;
  // The boats.
  const boats = land.boats();
  while (a.boats.length < boats.length) a.boats.push(st.stage.spawnMesh(mesh('boat', () => raidBoatMesh(1)), HIDDEN));
  boats.forEach((b, i) => {
    const y = SEA_Y + Math.sin(st.time * 1.3 + i) * 0.03 + b.k * 0.02;
    a.boats[i]!.setMatrix(fly(b.x, y, b.z, (b.heading * Math.PI) / 180 + Math.PI, 0, Math.sin(st.time * 0.9 + i) * 0.03, 1.2, st.m));
    a.boats[i]!.setVisible(land.phase !== 'lit' || land.t < 2);
  });
  // The fighters.
  let stars = 0;
  const cloudsNow = new Set<number>();
  for (const f of land.fighters) {
    let fig = a.figs.get(f);
    if (!fig) {
      const i = a.figs.size;
      fig = f.side === 'ours' ? new Trooper(st.stage, soldierLook(500 + i, colour), `battle-land-${i}`) : new Figure(st.stage, 120 + i, i % 5 === 0 ? 'chief' : raider(i), `battle-garrison-${i}`);
      a.figs.set(f, fig);
    }
    const y = f.doing === 'boat' ? SEA_Y + 0.08 : show.groundY(f.x, f.z);
    const h = f.heading * (Math.PI / 180);
    // (The fighters' heading is the boat's degrees: turned to the figure's.)
    const heading = h + Math.PI;
    if (f.doing === 'brawl') {
      fig.setVisible(false);
      cloudsNow.add(f.brawl);
      if (f.side === 'ours') {
        let c = a.clouds.get(f.brawl);
        if (!c) a.clouds.set(f.brawl, (c = st.stage.spawnMesh(mesh(`cloud${f.brawl % 3}`, () => cloudMesh(f.brawl % 3, 0.42, 0.6)), HIDDEN)));
        const wob = 1 + 0.08 * Math.sin(st.time * 9 + f.brawl);
        c.setMatrix(place(f.x, y, f.z, st.time * 2 + f.brawl, wob, 1 / wob, wob, st.m));
        c.setVisible(true);
      }
      continue;
    }
    fig.setVisible(f.doing !== 'in');
    const up = f.doing !== 'climb' ? 0 : land.phase === 'climb' ? Math.min(1, land.t / LAND.climb) : land.phase === 'relight' || land.phase === 'lit' ? 1 : 0;
    const pose = f.doing === 'boat' || f.doing === 'down' ? 'sit' : f.doing === 'march' || f.doing === 'back' ? 'walk' : f.doing === 'climb' ? (up < 1 ? 'walk' : land.phase === 'lit' ? 'cheer' : 'stand') : f.side === 'ours' && land.phase === 'gate' && f === land.fighters[1] ? 'hammer' : land.phase === 'relight' || land.phase === 'lit' ? 'cheer' : 'stand';
    let yy = y;
    if (f.doing === 'climb') yy = y + up * (BEACON.bowl - 0.4);
    if (fig instanceof Trooper) fig.draw({ x: f.x, y: yy, z: f.z, heading, pose, phase: f.t * 1.4 }, f.banner && f.doing !== 'down' ? { tool: null, banner: colour } : { tool: f.doing === 'down' ? null : 'pike', tilt: land.phase === 'storm' && f.doing === 'march' ? 1.2 : 0 });
    else fig.pose(f.x, yy, f.z, heading, pose, f.t * 1.4, { gear: f.doing !== 'down', grow: false });
    // The beaten: a few stars round the head for a while.
    if (f.doing === 'down' && f.t < 4 && stars < 12) {
      for (let k = 0; k < 2; k++) {
        if (!a.stars[stars]) a.stars.push(st.stage.spawnMesh(mesh('star', dazeStarMesh), HIDDEN));
        const s = a.stars[stars++]!;
        const ang = st.time * 3 + k * Math.PI;
        s.setMatrix(place(f.x + Math.cos(ang) * 0.14, yy + 0.42, f.z + Math.sin(ang) * 0.14, ang, 1, 1, 1, st.m));
        s.setVisible(true);
      }
    }
  }
  for (let i = stars; i < a.stars.length; i++) a.stars[i]!.setVisible(false);
  for (const [id, c] of a.clouds) {
    if (cloudsNow.has(id)) continue;
    c.setVisible(false);
    c.release();
    a.clouds.delete(id);
  }
  void dt;
}

function releaseAshore(st: State): void {
  const a = st.ashore;
  if (!a) return;
  for (const f of a.figs.values()) f.release();
  for (const h of [...a.boats, ...a.clouds.values(), ...a.stars]) h.release();
  st.ashore = null;
}

// ── the stand-in fort ─────────────────────────────────────────────────────────────────────────────────

function drawFort(st: State, show: BattleShow, dt: number): void {
  const f = show.fort;
  if (!f || f.real) {
    releaseFort(st);
    return;
  }
  const key = `${f.beacon.x},${f.beacon.z}`;
  let d = st.fort;
  if (!d || d.key !== key) {
    releaseFort(st);
    // The stakes: one drawing of the whole palisade, made once.
    const b = new MeshBuilder({ ink: 'battle-palisade' });
    f.palisade.forEach((p, i) => b.add(stakeMesh((i * 7) % 4), place(p.x, show.groundY(p.x, p.z) - 0.05, p.z, i * 1.3, 1, 1, 1, new Array<number>(16))));
    const stakes = st.stage.spawnMesh(b.build(), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    d = st.fort = { key, stakes, gate: [0, 1].map(() => st.stage.spawnMesh(mesh('gate', gateLeafMesh), HIDDEN)), beacon: null, lamp: null, lit: !show.lit, open: 0 };
  }
  // The gate: two leaves swinging open inward once it is thrown open (or the fort is ours).
  const open = (show.x?.land?.gateOpen ?? false) || show.lit;
  d.open += ((open ? 1 : 0) - d.open) * Math.min(1, dt * 2);
  const g = f.gate;
  const gy = show.groundY(g.x, g.z);
  const out = (g.heading * Math.PI) / 180;
  // Across the gateway: the leaves hinge at either post and swing inward.
  const ax = Math.cos(out), az = -Math.sin(out);
  [-1, 1].forEach((s, i) => {
    const hx = g.x + ax * s * 0.78, hz = g.z + az * s * 0.78;
    const leafYaw = Math.atan2(-ax * s, -az * s) - Math.PI / 2 + s * d!.open * 1.6;
    d!.gate[i]!.setMatrix(place(hx, gy, hz, leafYaw, 1, 1, 1, st.m));
    d!.gate[i]!.setVisible(true);
  });
  if (d.lit !== show.lit || !d.beacon) {
    d.beacon?.release();
    d.lamp?.release();
    d.lit = show.lit;
    const by = show.groundY(f.beacon.x, f.beacon.z);
    d.beacon = st.stage.spawnMesh(beaconMesh(show.lit), place(f.beacon.x, by, f.beacon.z, 0, 0.72, 1, 0.72, st.m));
    d.lamp = show.lit ? st.stage.spawnMesh(lampMesh(), place(f.beacon.x, by + BEACON.bowl, f.beacon.z, 0, 1, 1, 1, st.m)) : null;
  }
}

function releaseFort(st: State): void {
  const d = st.fort;
  if (!d) return;
  for (const h of [d.stakes, d.beacon, d.lamp, ...d.gate]) h?.release();
  st.fort = null;
}

// ── the system ────────────────────────────────────────────────────────────────────────────────────────

function releaseSea(st: State): void {
  for (const s of st.theirs.values()) {
    s.v.release();
    for (const f of s.crew) f.release();
    s.flag?.release();
    for (const h of s.flames) h.release();
  }
  st.theirs.clear();
  for (const s of st.ours.values()) {
    s.gun?.release();
    for (const f of [...s.gunners, ...s.soldiers]) f.release();
    s.flag?.release();
    for (const h of s.flames) h.release();
  }
  st.ours.clear();
  for (const s of st.swimmers) s.fig.release();
  st.swimmers = [];
  for (const b of st.balls) b.setVisible(false);
}

function releaseAll(st: State): void {
  releaseSea(st);
  releaseAshore(st);
  releaseFort(st);
  for (const e of st.fx) e.h.release();
  st.fx = [];
  for (const pool of st.idle.values()) for (const h of pool) h.release();
  st.idle.clear();
  for (const b of st.balls) b.release();
  st.balls = [];
  st.aim?.h.release();
  st.aim = null;
}

/** What happened at sea, shown and heard. */
function heard(st: State, show: BattleShow, sea: SeaFight, e: FightEvent, signals: Signals): void {
  switch (e.type) {
    case 'fire':
      shot(st, e, signals);
      gunSound(st.stage, { type: 'fire', x: e.x, y: e.y, z: e.z });
      break;
    case 'splash':
      splash(st, e.x, e.z, e.byPlayer);
      gunSound(st.stage, { type: 'splash', x: e.x, y: SEA_Y, z: e.z });
      break;
    case 'thud':
      play(st, 'dust', dustPuffMesh, 1, (t, m) => void place(e.x, show.groundY(e.x, e.z) + t * 0.4, e.z, 0, 0.6 + t, 0.6 + t, 0.6 + t, m));
      gunSound(st.stage, { type: 'thud', x: e.x, y: show.groundY(e.x, e.z), z: e.z });
      break;
    case 'hit':
      hit(st, e.x, e.z);
      gunSound(st.stage, { type: 'hit', x: e.x, y: SEA_Y + 0.5, z: e.z });
      break;
    case 'sinking': {
      const h = sea.get(e.hull);
      swimmersFrom(st, e, h?.side ?? 'theirs', show.colour);
      if (h) hullRing(st.stage, e.x, e.z, (h.boat.heading * Math.PI) / 180, 1.4, 4, 1.8, 3);
      break;
    }
    default:
      break;
  }
  show.heard?.(e, sea);
}

export default defineSystem<State>({
  id: 'lights.battle',
  order: 44,
  create(ctx) {
    return { stage: ctx.stage, show: null, seas: new Set(), theirs: new Map(), ours: new Map(), fx: [], idle: new Map(), balls: [], swimmers: [], ashore: null, fort: null, aim: null, time: 0, n: 0, m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0), p: [0, 0, 0] };
  },
  update(st, dt, signals, ctx) {
    const show = battleOf(ctx.stage);
    if (show !== st.show) {
      releaseAll(st);
      st.show = show;
    }
    if (!show) return;
    st.time += dt;
    drawFort(st, show, dt);
    const seas: SeaFight[] = [];
    if (show.x) seas.push(show.x.sea);
    if (show.home) seas.push(show.home);
    // A fight gone (a new expedition, or home again): its drawing let go.
    for (const s of st.seas) if (!seas.includes(s)) {
      releaseSea(st);
      st.seas.clear();
      break;
    }
    for (const s of seas) st.seas.add(s);
    let ball = 0;
    for (const sea of seas) {
      const events = sea.events;
      sea.events = [];
      for (const e of events) heard(st, show, sea, e, signals);
      for (const h of sea.hulls) {
        if (h.side === 'theirs') {
          if (h.state === 'sunk' && h.sink >= 1) {
            const s = st.theirs.get(h.id);
            if (s) {
              s.v.release();
              for (const f of s.crew) f.release();
              s.flag?.release();
              for (const fl of s.flames) fl.release();
              st.theirs.delete(h.id);
            }
            continue;
          }
          if (h.puppet) continue;
          poseTheirs(st, sea, h, dt, signals);
        } else poseOurs(st, h, show.colour, dt, signals);
      }
      for (const b of sea.balls) {
        if (b.wait > 0) continue;
        let hb = st.balls[ball];
        if (!hb) st.balls.push((hb = st.stage.spawnMesh(cannonBallMesh(), HIDDEN)));
        sea.ballAt(b, st.p);
        hb.setMatrix(place(st.p[0], st.p[1], st.p[2], 0, 1.3, 1.3, 1.3, st.m));
        hb.setVisible(true);
        ball++;
      }
    }
    for (let i = ball; i < st.balls.length; i++) st.balls[i]!.setVisible(false);
    stepSwimmers(st, seas, dt, show.fort ? show.fort.beach : null);
    const land = show.x?.land ?? null;
    if (land) drawAshore(st, show, land, dt);
    else releaseAshore(st);
    // The aim ring.
    if (show.aim) {
      if (!st.aim || st.aim.ok !== show.aim.ok) {
        st.aim?.h.release();
        st.aim = { h: st.stage.spawnMesh(mesh(`aim${show.aim.ok}`, () => aimMesh(show.aim!.ok)), HIDDEN), ok: show.aim.ok };
      }
      const y = Math.max(SEA_Y + 0.02, show.groundY(show.aim.x, show.aim.z) + 0.02);
      const s = 1 + 0.05 * Math.sin(st.time * 3);
      st.aim.h.setMatrix(place(show.aim.x, y, show.aim.z, 0, s, 1, s, st.m));
      st.aim.h.setVisible(true);
    } else st.aim?.h.setVisible(false);
    stepFx(st, dt);
    void lifeFocus;
    void CELL_H;
  },
  dispose(st) {
    releaseAll(st);
  },
});
