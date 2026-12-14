// The fire circle as it is seen (Home 08): its rules are fire-circle.rules.ts.
//
// Round the fire lies a ring of logs and crates to sit on (one seat for each person who may come, up to
// CIRCLE.most; placed by the save's seed, so they stay where they are from day to day). As dusk begins, with
// the deck's leave (`moments.system.ts`: one moment at the fire at a time), people come out of their doors one
// after another and walk to the fire: which homes they come from, which seat each takes and who brings the
// fiddle differ every day. They sit facing the flames; one stands and plays a fiddle, its bow going; a child
// runs about after the sparks that rise from the fire and stops to look up at them. As the night deepens they
// get up one at a time and go in at their own doors. The landing's own people (landfall.system.ts) are in the
// circle too: they keep their own ring by the fire, a log at each of its seats, and play the fiddle when the
// circle has no fiddler of its own. It pays nothing and answers no tap.

import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import { homeDoors } from '@/life/lights/doorlight.system';
import { empireOf } from '@/life/lights/empire';
import { firstNightSeats, landfallOn } from '@/life/lights/landfall.system';
import { groundY, isLand } from '@/life/lights/paths';
import { capFor, MeshPool } from '@/life/lights/view';
import { Walker } from '@/life/lights/walker';
import { pathsOf, syncPaths } from '@/life/lights/work/paths';
import { sparkMesh } from '@/life/mischief/meshes';
import { place } from '@/life/motion/pose';
import { partPhases } from '@/life/signals';
import { mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { restingMesh } from '@/parts/people/loads';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import { setOccupied } from '@/life/dusk/occupancy';
import { PALETTE } from '@/style/palette';
import { momentsOf } from '../moments.system';
import fireCircle, { CIRCLE } from './fire-circle.rules';

const M = new Array<number>(16).fill(0);
const TAU = Math.PI * 2;

/** A log to sit on, about 0.5 long along x, lying on the ground (its middle at the origin). */
function logSeat(): MeshData {
  return cached('fire-circle-log', () => {
    const b = new MeshBuilder({ ink: 'fire-circle-log' });
    b.with({ color: mixColor(PALETTE.wood, '#6b4a33', 0.45), pattern: PATTERN.bark, ink: 'log' }, () => {
      tube(b, [[-0.26, 0.07, 0], [0.26, 0.065, 0.01]], [0.07, 0.065], { seg: 8, capStart: true, capEnd: true });
    });
    return b.build();
  });
}

/** A fiddle held under the chin with its bow: the fiddle along +z (scroll forward), about 0.13 long. */
function fiddleMesh(): MeshData {
  return cached('fire-circle-fiddle', () => {
    const b = new MeshBuilder({ ink: 'fire-circle-fiddle' });
    b.with({ color: '#9a5530', pattern: PATTERN.none, ink: 'fiddle' }, () => {
      b.box([-0.03, -0.012, -0.06], [0.03, 0.012, 0.03]);
      b.box([-0.008, -0.006, 0.03], [0.008, 0.008, 0.085]);
    });
    return b.build();
  });
}
/** The bow: a thin stick about 0.14 long along x. */
function bowMesh(): MeshData {
  return cached('fire-circle-bow', () => {
    const b = new MeshBuilder({ ink: 'fire-circle-bow' });
    b.with({ color: '#3d2a1e', pattern: PATTERN.none, ink: 'bow' }, () => b.box([-0.07, -0.004, -0.004], [0.07, 0.004, 0.004]));
    return b.build();
  });
}
interface Seat {
  x: number;
  y: number;
  z: number;
  yaw: number;
  kind: 'log' | 'crate';
}
type Role = 'sit' | 'fiddle' | 'child';
interface Sitter {
  w: Walker;
  seat: Seat;
  door: { x: number; y: number; z: number };
  /** Her home (its windows dark while she is out: occupancy.ts). */
  house: StructureId;
  role: Role;
  /** Seconds (life time) when she comes out of her door. */
  out: number;
  /** How far through the night she goes in. */
  inAt: number;
  phase: 'waiting' | 'coming' | 'sat' | 'going' | 'in';
  /** The child: seconds until the next run after a spark. */
  next: number;
}
interface Spark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  t: number;
  life: number;
}
interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  /** This evening's circle, or null. */
  sitters: Sitter[] | null;
  /** The evening's circle has been held (not again until the next day). */
  held: boolean;
  seats: Seat[];
  seatsFor: string;
  /** Seat meshes, sparks, the fiddle: drawn fresh each frame. */
  pool: MeshPool;
  /** (Home 08e.) Homes with somebody out at the circle, and how many: their windows are dark until the last is in. */
  out: Map<StructureId, number>;
  sparks: Spark[];
  sparkIn: number;
  time: number;
}

const states = new WeakMap<LifeStage, State>();

/** What the circle is now (tests, the pictures). */
export function fireCircleOn(stage: LifeStage): { on: boolean; seats: number; people: { x: number; z: number; role: Role; phase: Sitter['phase'] }[]; sparks: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    on: !!st.sitters,
    seats: st.seats.length,
    people: (st.sitters ?? []).map((s) => ({ x: s.w.x, z: s.w.z, role: s.role, phase: s.phase })),
    sparks: st.sparks.length,
  };
}

function draw(st: State, key: string, mesh: () => MeshData, m: number[], param?: number): void {
  const h = st.pool.draw(key, mesh, m);
  if (param !== undefined) h.setParams(param);
}

/** How far through the night (0 before it, 1 after). */
function nightK(s: Signals): number {
  const part = s.time.part;
  if (part === 'night') {
    const p = partPhases().night;
    return Math.max(0, Math.min(1, (s.time.phase - p.start) / (p.end - p.start)));
  }
  return part === 'dusk' ? 0 : 1;
}

/** The ring of seats round the fire (pure but for the shape): one for each of `n`, on its own level of land. */
export function seatsRound(shape: ShapePlan, seed: number, fire: { x: number; y: number; z: number }, n: number): Seat[] {
  const out: Seat[] = [];
  const level = groundY(shape, fire.x, fire.z);
  const free = (x: number, z: number): boolean =>
    isLand(shape, x, z) && Math.abs(groundY(shape, x, z) - level) < 0.01 && out.every((s) => Math.hypot(s.x - x, s.z - z) > 0.62);
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const a = rand(seed, 'fire-circle', 'seat', i, 'a') * TAU;
    const r = CIRCLE.near + rand(seed, 'fire-circle', 'seat', i, 'r') * (CIRCLE.far - CIRCLE.near);
    const x = fire.x + Math.sin(a) * r, z = fire.z + Math.cos(a) * r;
    if (!free(x, z)) continue;
    out.push({ x, y: groundY(shape, x, z), z, yaw: a + Math.PI / 2, kind: rand(seed, 'fire-circle', 'seat', i, 'k') < 0.3 ? 'crate' : 'log' });
  }
  return out;
}

/** The fire's place on the ground, as the landing draws it. */
const fireOf = (stage: LifeStage): { x: number; y: number; z: number } | null => landfallOn(stage)?.beach?.fire ?? null;

/** The landing's own people at the fire now (the first night's two, the fisher by night). */
function landingAtFire(stage: LifeStage, fire: { x: number; z: number }): { x: number; z: number; pose: string }[] {
  return (landfallOn(stage)?.settlers ?? []).filter((s) => s.shown && !s.home && Math.hypot(s.x - fire.x, s.z - fire.z) < 1.4);
}

function begin(st: State, signals: Signals, day: number, people: number, fire: { x: number; y: number; z: number }, landing: number): Sitter[] {
  const shape = st.shape!;
  const n = Math.max(0, Math.min(capFor(CIRCLE.most, 6, 3), people) - landing);
  // Only the homes of the fire's own town (the world's other towns have doors too): the nearest, within reach.
  const doors = (st.dressing ? homeDoors(shape, st.dressing) : [])
    .map((d) => ({ d, k: Math.hypot(d.x - fire.x, d.z - fire.z) }))
    .filter((o) => o.k <= CIRCLE.reach)
    .sort((a, b) => a.k - b.k)
    .slice(0, CIRCLE.most)
    .map((o) => o.d);
  if (n === 0 || doors.length === 0) return [];
  // Who comes (from which homes), and which seat each takes: by the day.
  const order = doors.map((d, i) => ({ d, k: rand(st.seed, 'fire-circle', day, 'door', i) })).sort((a, b) => a.k - b.k).map((o) => o.d);
  const seats = st.seats.map((s, i) => ({ s, k: rand(st.seed, 'fire-circle', day, 'seat', i) })).sort((a, b) => a.k - b.k).map((o) => o.s);
  const fiddler = people >= CIRCLE.fiddle ? Math.floor(rand(st.seed, 'fire-circle', day, 'fiddle') * n) : -1;
  const child = people >= CIRCLE.child && n >= 3 ? (fiddler === n - 1 ? n - 2 : n - 1) : -1;
  const goIn = Array.from({ length: n }, (_, i) => ({ i, k: rand(st.seed, 'fire-circle', day, 'in', i) })).sort((a, b) => a.k - b.k);
  const now = signals.time.seconds;
  const atNight = signals.time.part === 'night';
  const out: Sitter[] = [];
  for (let i = 0; i < n && i < seats.length; i++) {
    const role: Role = i === fiddler ? 'fiddle' : i === child ? 'child' : 'sit';
    const w = new Walker(st.stage, st.seed, 200 + ((day * 17 + i * 5) % 97), role === 'child');
    const door = order[i % order.length]!;
    const rank = goIn.findIndex((g) => g.i === i);
    const s: Sitter = {
      w,
      seat: seats[i]!,
      door: { x: door.x, y: door.y, z: door.z },
      house: door.house,
      role,
      out: now + (atNight ? 0 : (i / Math.max(1, n)) * CIRCLE.comeOver + rand(st.seed, 'fire-circle', day, 'out', i) * 2),
      inAt: CIRCLE.inFrom + ((CIRCLE.inBy - CIRCLE.inFrom) * (rank + 1)) / n,
      phase: 'waiting',
      next: 1 + i,
    };
    // Opened at night: those still out are in their seats already.
    if (atNight) {
      if (nightK(signals) >= s.inAt) s.phase = 'in';
      else {
        w.at(seatSpot(s), 0);
        w.face(fire.x, fire.z);
        w.still = poseOf(role);
        s.phase = 'sat';
        goOut(st, s);
      }
    }
    out.push(s);
  }
  return out;
}

const poseOf = (role: Role): 'sit' | 'fish' | 'look' => (role === 'fiddle' ? 'fish' : role === 'child' ? 'look' : 'sit');
/** Where she sits or stands: on her seat (the fiddler beside it, standing). */
const seatSpot = (s: Sitter): { x: number; y: number; z: number } => (s.role === 'fiddle' ? { x: s.seat.x + Math.cos(s.seat.yaw) * 0.35, y: s.seat.y, z: s.seat.z - Math.sin(s.seat.yaw) * 0.35 } : { x: s.seat.x, y: s.seat.y, z: s.seat.z });

function step(st: State, s: Sitter, dt: number, signals: Signals, fire: { x: number; y: number; z: number }, k: number): void {
  const paths = pathsOf(st.stage);
  const now = signals.time.seconds;
  if (s.phase === 'waiting' && now >= s.out) {
    s.w.at(s.door, 0);
    s.w.walk(paths.way(s.door, seatSpot(s)));
    s.phase = 'coming';
    goOut(st, s);
  } else if (s.phase === 'coming' && s.w.arrived) {
    s.w.face(fire.x, fire.z);
    s.w.still = poseOf(s.role);
    s.phase = 'sat';
  } else if (s.phase === 'sat') {
    if (k >= s.inAt) {
      s.w.pace = 0.8;
      s.w.walk(paths.way({ x: s.w.x, z: s.w.z }, s.door));
      s.phase = 'going';
    } else if (s.role === 'child' && st.sparks.length && s.w.arrived) {
      // After a spark: a short run to under it, then a look up.
      s.next -= dt;
      if (s.next <= 0) {
        const sp = st.sparks[Math.floor(rand(st.seed, 'fire-circle', 'chase', Math.floor(now)) * st.sparks.length)]!;
        const a = Math.atan2(sp.x - fire.x, sp.z - fire.z), r = 0.95 + rand(st.seed, 'fire-circle', 'chase-r', Math.floor(now)) * 0.4;
        const to = { x: fire.x + Math.sin(a) * r, z: fire.z + Math.cos(a) * r };
        if (st.shape && isLand(st.shape, to.x, to.z)) {
          s.w.pace = 1.3;
          s.w.walk([{ x: to.x, y: groundY(st.shape, to.x, to.z), z: to.z }]);
        }
        s.w.still = 'look';
        s.next = 2.2 + rand(st.seed, 'fire-circle', 'chase-t', Math.floor(now)) * 2;
      } else if (s.w.arrived) s.w.face(fire.x, fire.z);
    }
  } else if (s.phase === 'going' && s.w.arrived) {
    s.w.hide();
    s.phase = 'in';
    comeIn(st, s.house);
  }
  if (s.phase !== 'waiting' && s.phase !== 'in') s.w.update(dt);
}

/** (Home 08e.) She steps out of her door: her home's windows go dark (the town's empty homes, while it sits at the fire). */
function goOut(st: State, s: Sitter): void {
  st.out.set(s.house, (st.out.get(s.house) ?? 0) + 1);
  setOccupied(st.stage, s.house, false);
}
/** One of a home's people is in again: the last of them lights its windows. */
function comeIn(st: State, house: StructureId): void {
  const n = (st.out.get(house) ?? 0) - 1;
  if (n > 0) {
    st.out.set(house, n);
    return;
  }
  st.out.delete(house);
  setOccupied(st.stage, house, true);
}
/** Every home somebody is out of counts as lived in again (the circle ended, or the town closed). */
function allIn(st: State): void {
  for (const h of st.out.keys()) setOccupied(st.stage, h, true);
  st.out.clear();
}

function end(st: State): void {
  allIn(st);
  for (const s of st.sitters ?? []) s.w.release();
  st.sitters = null;
  momentsOf(st.stage).release('fire-circle');
}

export default defineSystem<State>({
  id: 'lights.fire-circle',
  order: 41,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, shape: null, dressing: null, sitters: null, held: false, seats: [], seatsFor: '', pool: new MeshPool(ctx.stage), out: new Map(), sparks: [], sparkIn: 0, time: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.dressing = next.dressing ?? st.dressing;
    syncPaths(st.stage, next.shape, next.dressing ?? null);
    st.seatsFor = '';
  },
  update(st, dt, signals) {
    st.pool.begin();
    st.time += dt;
    const e = empireOf(st.stage);
    const m = e ? contentOf(e, fireCircle) : null;
    const fire = fireOf(st.stage);
    const part = signals.time.part;
    if (!m || !fire || !st.shape) {
      if (st.sitters) end(st);
      return st.pool.end();
    }
    const people = m.people();
    const ready = m.ready();
    // The seats: one for each who may come, by the seed (they stay where they are).
    // (The landing's own sit in their own ring by the fire, landfall.system.ts: their logs are below.)
    const own = landfallOn(st.stage)?.settlers.length ?? 0;
    const want = ready ? Math.max(0, Math.min(CIRCLE.most, people) - own) : 0;
    const key = `${want}|${fire.x},${fire.z}`;
    if (st.seatsFor !== key) {
      st.seats = want ? seatsRound(st.shape, st.seed, fire, want) : [];
      st.seatsFor = key;
    }
    const k = nightK(signals);
    if (part === 'day' || part === 'dawn') st.held = false;
    const landing = landingAtFire(st.stage, fire);
    // As dusk begins (or opened in the evening), with the deck's leave: the circle gathers.
    if (!st.sitters && !st.held && ready && st.dressing && (part === 'dusk' || (part === 'night' && k < CIRCLE.inBy)) && momentsOf(st.stage).claim('fire-circle', 'fire')) {
      st.held = true;
      st.sitters = begin(st, signals, m.day(), people, fire, landing.length);
    }
    const evening = part === 'dusk' || part === 'night';
    if (st.sitters) {
      for (const s of st.sitters) step(st, s, dt, signals, fire, k);
      if (st.sitters.every((s) => s.phase === 'in') && (part !== 'dusk' || st.sitters.length === 0) && k >= CIRCLE.inBy) end(st);
    }
    // Seats.
    for (const s of st.seats) {
      if (s.kind === 'log') draw(st, 'log', logSeat, place(s.x, s.y, s.z, s.yaw, 1, 1, 1, M));
      else draw(st, 'crate', () => restingMesh('crate'), place(s.x, s.y, s.z, s.yaw, 1, 1, 1, M));
    }
    // A log at each place in the landing's own ring where one of them sits (landfall.system.ts `fireSpot`: every
    // other one, 0.85 out), there as long as the circle may be (not following anyone, so nothing pops).
    // (Home 08e: the first night's two sit side by side, each on a log of her own: landfall.system.ts `firstNightSeats`.)
    const pair = firstNightSeats(st.stage);
    if (ready) for (const p of pair) draw(st, 'log', logSeat, place(p.log.x, groundY(st.shape, p.log.x, p.log.z), p.log.z, p.log.yaw, 1, 1, 1, M));
    if (ready && !pair.length)
      for (let i = 0; i < own; i += 2) {
        const a = (i / own) * TAU + 0.4;
        const x = fire.x + Math.cos(a) * (CIRCLE.ring + 0.1), z = fire.z + Math.sin(a) * (CIRCLE.ring + 0.1);
        if (isLand(st.shape, x, z)) draw(st, 'log', logSeat, place(x, groundY(st.shape, x, z), z, Math.atan2(x - fire.x, z - fire.z) + Math.PI / 2, 1, 1, 1, M));
      }
    if (!evening) return st.pool.end();
    // (No long shadows: a flat dark shape on the sand reads as a thing lying there, not a shadow, under the
    // night's tint. The shadows wait for a ground-shadow piece: an Ask in Home 08's Result.)
    // Sparks rising off the fire, drifting a little.
    if (st.sitters?.some((s) => s.phase === 'sat') || landing.length) {
      st.sparkIn -= dt;
      if (st.sparkIn <= 0 && st.sparks.length < CIRCLE.sparks) {
        const n = Math.floor(st.time * 10);
        const a = rand(st.seed, 'spark', n) * TAU;
        st.sparks.push({ x: fire.x, y: fire.y + 0.35, z: fire.z, vx: Math.sin(a) * 0.18, vz: Math.cos(a) * 0.18, t: 0, life: 2.2 + rand(st.seed, 'spark-l', n) * 1.4 });
        st.sparkIn = 0.45 + rand(st.seed, 'spark-in', n) * 0.6;
      }
    }
    for (let i = st.sparks.length - 1; i >= 0; i--) {
      const sp = st.sparks[i]!;
      sp.t += dt;
      if (sp.t >= sp.life) {
        st.sparks.splice(i, 1);
        continue;
      }
      const u = sp.t / sp.life;
      const sw = Math.sin(sp.t * 3 + i) * 0.05;
      draw(st, 'spark', sparkMesh, place(sp.x + sp.vx * sp.t + sw, sp.y + sp.t * 0.55, sp.z + sp.vz * sp.t, sp.t * 2, 0.05 * (1 - u), 0.05 * (1 - u), 0.05 * (1 - u), M));
    }
    // The fiddle under the fiddler's chin, its bow going: the circle's own fiddler standing, or (the first
    // night's two, the landing's) the first of the landing's who sits by the fire, playing where she sits.
    const fiddler = st.sitters?.find((s) => s.role === 'fiddle' && s.phase === 'sat');
    if (fiddler) fiddle(st, fiddler.w.x, fiddler.w.y + 0.26 * fiddler.w.look.scale, fiddler.w.z, fiddler.w.heading, fiddler.w.look.scale);
    else {
      const l = landing.find((p) => p.pose === 'sit');
      if (l) fiddle(st, l.x, groundY(st.shape, l.x, l.z) + CIRCLE.chin, l.z, Math.atan2(fire.x - l.x, fire.z - l.z), 1);
    }
    st.pool.end();
  },
  dispose(st) {
    allIn(st);
    for (const s of st.sitters ?? []) s.w.release();
    st.pool.release();
    momentsOf(st.stage).release('fire-circle');
    states.delete(st.stage);
  },
});

/** A fiddle at a chin (world), facing `h`, its bow sawing. */
function fiddle(st: State, x: number, y: number, z: number, h: number, sc: number): void {
  const fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
  draw(st, 'fiddle', fiddleMesh, place(x + fx * 0.06 * sc - lx * 0.04 * sc, y, z + fz * 0.06 * sc - lz * 0.04 * sc, h - 0.5, sc, sc, sc, M));
  const saw = Math.sin(st.time * 5.5) * 0.035 * sc;
  draw(st, 'bow', bowMesh, place(x + fx * 0.09 * sc + lx * saw, y + 0.01, z + fz * 0.09 * sc + lz * saw, h + 0.3, sc, sc, sc, M));
}
