// The Container port at work (Home 46): the Free game's own cranes and containers (src/life/port) on her port's quay, and her
// container ships' ways to the far lands and back. Owner: Home.
//
//   a port     two cranes on its rails, a ship-to-shore one and a slewing one, and its yard of containers. They are here only for a
//              port of hers (kind `greatmarket`): the survivors' old quays stay bare (src/life/port/port.system.ts)
//   a ship     where the rules' trip has her (./trip.ts), on one round way: off the quay ahead, out to sea, about, and in again from
//              astern, so she always lies the same way round. The cranes take containers off her while she lies there; her pay is
//              the rules', at the end of it
//   set to work from wherever she lay (new out of the dry dock, idle at a pier), she sails to where her trip has her by then
import { DIR4, type CellKey, type Dir4 } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import { Crane } from '@/life/port/crane';
import { craneCap } from '@/life/port/port.system';
import { nextJob, type Visit } from '@/life/port/work';
import { APRON, Yard } from '@/life/port/yard';
import { lifeFocus } from '@/life/quality';
import type { Ship } from '@/life/ships/visit';
import type { ShapePlan } from '@/resolve/plan';
import { portPoint, yardOf, type Port, type PortPlan } from '@/rules/roles/port-shape';
import { empireOf } from '../../empire';
import { shipsOf, type ShipsShow } from '../../ships/show';
import { SeaRoute } from '../../towns/trader';
import { greatWorks, type GreatWork } from '../great/great.show';
import { drawnOf, lead, type Led } from './led';
import { alongAt, alongside, TRIP } from './trip';

/** The cranes work this many times as fast as the Free game's: her ships lie half as long. */
const BRISK = 1.7;
/** How far a ship lies off the quay's face, middle to edge. */
const OFF = 1.12;
/** A ship set to work sails to her trip's place at this pace (columns a second), in no less than this (seconds). */
const JOIN = { pace: 2.3, least: 6 } as const;
/** How far out the far lands' way turns about (columns), the nearest it may, and the longest way there and back. */
const FAR = { out: 58, least: 18, longest: 175 } as const;
/** Past this from the view (columns), cranes stand still. */
const SEEN = 110;

/** A ship under the cranes, as the Free game's port knows one (`Ship`: src/life/port/work.ts reads only these of it). */
interface Under {
  id: number;
  visits: number;
  phase: string;
  body: unknown;
  m: readonly number[];
  pose: { yaw: number };
}
interface HerPort {
  work: GreatWork;
  plan: PortPlan;
  yaw: number;
  bodies: InstanceHandle[];
  cranes: Crane[];
  yard: Yard;
  /** The way there and back, and of which it was laid (null: not yet). */
  way: SeaRoute | null;
  visit: Visit | null;
}
interface Sailing {
  port: CellKey;
  /** Her trip as last drawn, eased to the rules'. */
  k: number;
  /** How many trips she has begun, and whether this one's load is aboard. */
  trips: number;
  loaded: boolean;
  /** Found at work as the save opened: her load is aboard already. */
  old: boolean;
  /** On her way to where her trip has her. */
  join: { way: SeaRoute; t: number; of: number; yaw: number } | null;
}
interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  ports: Map<CellKey, HerPort>;
  ships: Map<number, Sailing>;
  /** Ships seen on a slip or in a dock: they come from there, and never appear at sea. */
  fresh: Set<number>;
  opened: boolean;
}

const dirOf = (x: number, z: number): Dir4 => DIR4.findIndex(([a, b]) => a === x && b === z) as Dir4;

/** Her port in the Free game's words: 7 along, 5 out, `along` the way of its own +X. */
export function planOf(w: Pick<GreatWork, 'site'>): PortPlan {
  const s = w.site, seaward = dirOf(s.dx, s.dz), along = dirOf(s.dz, -s.dx);
  const [ax, az] = DIR4[along]!;
  const port: Port = { landward: ((seaward + 2) & 3) as Dir4, seaward, along, x0: Math.floor(s.x + s.dx * 0.5 - ax * 3), z0: Math.floor(s.z + s.dz * 0.5 - az * 3), length: 7, depth: 5 };
  return { port, yard: yardOf(port), cranes: [{ kind: 'large', at: 1.85, lo: 1.1, hi: 2.1 }, { kind: 'medium', at: 5.45, lo: 5.45, hi: 5.45 }] };
}

function raise(st: State, w: GreatWork, arrive: boolean): HerPort {
  const plan = planOf(w), yaw = Math.atan2(w.site.dx, w.site.dz);
  const bodies: InstanceHandle[] = [], cranes: Crane[] = [];
  plan.cranes.forEach((c, i) => {
    // (The crane's frame: its rails' middle half a column out from where it is placed, +X along them: src/parts/port/crane.part.ts.)
    const [x, z] = portPoint(plan.port, c.at, 1.5), base = place(x, APRON, z, yaw), look = i + (w.first % 2);
    const lo = c.lo - c.at, hi = c.hi - c.at;
    const body = st.stage.spawn({ actor: 'port-crane', variant: c.kind, params: { look, off: 0, lo, hi } }, base);
    const crane = new Crane(st.stage, `her-port:${w.first}:${i}`, c.kind, look, body, base, 0, lo, hi, st.seed);
    if (arrive) crane.arrive(0.2 + i * 0.35);
    bodies.push(body);
    cranes.push(crane);
  });
  const yard = new Yard(st.stage, st.seed, `her-port:${w.first}`);
  yard.layout(plan, arrive);
  return { work: w, plan, yaw, bodies, cranes, yard, way: null, visit: null };
}
function raze(p: HerPort, puff: boolean): void {
  for (const c of p.cranes) {
    c.stop();
    c.release();
  }
  for (const b of p.bodies) b.release();
  if (puff) p.yard.remove();
  else p.yard.release();
}

/** The way there and back: off ahead, out to open sea, about, and in from astern. */
function wayOf(show: ShipsShow, p: HerPort): SeaRoute {
  const { port } = p.plan, at = (a: number, b: number): { x: number; z: number } => {
    const [x, z] = portPoint(port, 3.5 + a, -b);
    return { x, z };
  };
  const size = show.size, col = (q: { x: number; z: number }): number => Math.floor(q.x) + Math.floor(q.z) * size, pt = (c: number): { x: number; z: number } => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 });
  const wet = (q: { x: number; z: number }): boolean => show.open(Math.floor(q.x), Math.floor(q.z));
  const side = (s: 1 | -1): { x: number; z: number }[] => {
    for (const [a, b] of [[14, 5], [11, 7], [9, 10], [6, 14]] as const) {
      const legs = [at(s * 5, OFF + 0.15), at(s * (5 + a) * 0.5, (OFF + b) * 0.5), at(s * a, b)];
      if (legs.every(wet)) return legs;
    }
    return [at(s * 3, 4), at(s * 4, 9)];
  };
  const out = side(1), back = side(-1), berth = at(0, OFF), a = out[out.length - 1]!, b = back[back.length - 1]!;
  const lay = (far: { x: number; z: number }[]): SeaRoute => {
    return new SeaRoute(dense([berth, ...out, ...far, ...[...back].reverse(), berth]));
  };
  for (let r = FAR.out as number; r >= FAR.least; r -= 10)
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7]) {
      const f = at(Math.sin(turn) * r, 5 + Math.cos(turn) * r), f1 = at(Math.sin(turn) * r + 4.5, 5 + Math.cos(turn) * r), f2 = at(Math.sin(turn) * r - 4.5, 5 + Math.cos(turn) * r);
      if (![f, f1, f2].every(wet)) continue;
      const go = show.way(col(a), col(f1)), come = go && show.way(col(f2), col(b));
      if (!go || !come || go.length + come.length > FAR.longest) continue;
      return lay([...go.map(pt), { x: f.x + (f.x - berth.x) * 0.04, z: f.z + (f.z - berth.z) * 0.04 }, ...come.map(pt)]);
    }
  return lay([at(5, 18), at(0, 21), at(-5, 18)]);
}
/** Points about one column apart (SeaRoute keeps every third and cuts the corners). */
function dense(pts: readonly { x: number; z: number }[]): { x: number; z: number }[] {
  const out = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)));
    for (let j = 1; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n });
  }
  return out;
}
/** On a way, a long ship's middle and the way she heads: the chord under her, so she swings slowly. */
function onWay(way: SeaRoute, s: number): { x: number; z: number; yaw: number } {
  const L = way.length, r = Math.min(3.6, s, L - s), a = way.at(s - r), b = way.at(s + r), m = way.at(s);
  if (r < 0.3) return m;
  return { x: (a.x + b.x + 2 * m.x) / 4, z: (a.z + b.z + 2 * m.z) / 4, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
function onTrip(p: HerPort, k: number): Led {
  const way = p.way!, s = alongAt(k, way.length);
  if (alongside(k)) {
    const [x, z] = portPoint(p.plan.port, 3.5, -OFF), [ax, az] = DIR4[p.plan.port.along]!;
    return { x, z, yaw: Math.atan2(ax, az), speed: 0 };
  }
  return { ...onWay(way, s), speed: 0 };
}

const turned = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** One ship at work: where she is this frame, and her load. */
function sail(st: State, show: ShipsShow, e: Pick<Empire, 'realm'>, id: number, port: HerPort, dt: number): void {
  const trip = e.realm.trip(id);
  if (trip === null) return;
  let s = st.ships.get(id);
  const her = drawnOf(st.stage, id);
  if (!s || s.port !== port.work.first) {
    // (New out of the dock: the fleet has her first, then she sails.)
    if (!her && st.fresh.has(id)) return;
    st.ships.set(id, (s = { port: port.work.first, k: trip, trips: s?.trips ?? 0, loaded: false, old: !st.fresh.has(id), join: null }));
    if (her) s.join = joinFrom(st, show, port, her, trip);
    st.fresh.delete(id);
  }
  // Eased to the rules' own count (told by the tick, a few times a second or every frame).
  const wasK = s.k;
  let ahead = trip - s.k;
  if (ahead < -0.5) {
    s.k -= 1;
    s.trips++;
    s.loaded = false;
    ahead += 1;
  }
  s.k += ahead * Math.min(1, dt * 6);
  // Her load is taken aboard in the far lands: out of sight of the quay, whatever the cranes left of the last.
  if (her && !s.loaded && (s.old || (s.k > TRIP.reload && s.k < TRIP.in))) {
    for (const c of her.body.cargo) c?.h.release();
    her.body.cargo = [];
    her.body.stow(st.seed + id * 31 + s.trips, 0.95);
    s.loaded = true;
    s.old = false;
  }
  const at = onTrip(port, s.k);
  if (s.join) {
    const j = s.join;
    j.t += dt;
    const u = Math.min(1, j.t / j.of), e1 = u * u * (3 - 2 * u), p = onWay(j.way, e1 * j.way.length);
    if (u >= 1) s.join = null;
    // (From how she lay, round to the way she goes; and at its end round to her trip's.)
    const a = Math.min(1, u * 5), b = Math.max(0, u * 6 - 5);
    let yaw = j.yaw + turned(j.yaw, p.yaw) * a;
    yaw += turned(yaw, at.yaw) * b;
    [at.x, at.z, at.yaw] = [p.x + (at.x - p.x) * b, p.z + (at.z - p.z) * b, yaw];
  }
  at.speed = her && dt > 0 ? Math.min(4, Math.hypot(at.x - her.x, at.z - her.z) / dt) : 0;
  if (alongside(s.k) && Math.abs(s.k - wasK) < 0.1 && !s.join) at.speed = 0;
  lead(st.stage, id, at);
}
/** Her way from where she lies to where her trip has her by the time she is there. */
function joinFrom(st: State, show: ShipsShow, port: HerPort, her: { x: number; z: number; yaw: number }, trip: number): Sailing['join'] {
  const size = show.size, col = (x: number, z: number): number => Math.floor(x) + Math.floor(z) * size, per = 1 / 120;
  let of: number = JOIN.least, way: SeaRoute | null = null;
  for (let i = 0; i < 3; i++) {
    const to = onTrip(port, trip + of * per);
    if (Math.hypot(to.x - her.x, to.z - her.z) < 1.5 && i === 0) return null;
    const cols = show.way(col(her.x, her.z), col(to.x, to.z));
    way = new SeaRoute(dense([{ x: her.x, z: her.z }, ...(cols ?? []).slice(1, -1).map((c) => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 })), { x: to.x, z: to.z }]));
    of = Math.max(JOIN.least, way.length / JOIN.pace);
  }
  return way && { way, t: 0, of, yaw: her.yaw };
}

/** The cranes at a port: at a ship lying there they unload and load; else they stand with their booms up. */
function work(st: State, p: HerPort, ids: readonly number[], dt: number): void {
  const here = ids.map((id) => ({ id, s: st.ships.get(id) })).find((q) => q.s && !q.s.join && alongside(q.s.k)), her = here ? drawnOf(st.stage, here.id) : null;
  const ship = p.visit?.ship as unknown as Under | undefined;
  if (ship && (!her || ship.id !== here!.id)) {
    ship.phase = 'gone';
    if (!p.cranes.some((c) => c.working)) p.visit = null;
  } else if (her && !ship && here!.s!.k >= TRIP.in) {
    const u: Under = { id: here!.id, visits: here!.s!.trips, phase: 'moored', body: her.body, m: her.m, pose: her };
    p.visit = { ship: u as unknown as Ship, unload: 4 + Math.floor(rand(st.seed, 'her-port', u.id, u.visits) * 2), load: 3, busy: new Set(), unpacked: false };
  }
  const v = p.visit, coming = ids.some((id) => (st.ships.get(id)?.k ?? 0) > TRIP.in - 0.07), cap = craneCap();
  p.cranes.forEach((c, i) => {
    if (c.coming || c.harmed) return;
    if ((!coming && !c.working) || i >= cap) return c.park();
    c.ready();
    if (!v || c.working || !here || here.s!.k > TRIP.lastLift || here.s!.k < TRIP.in) return;
    const job = nextJob(st.stage, st.seed, v, p.yard, c);
    if (job) c.start(job);
  });
  const f = lifeFocus();
  if (f && Math.hypot(f.x - p.work.site.x, f.z - p.work.site.z) > SEEN && !v) return;
  for (const c of p.cranes) c.update(dt * BRISK);
  p.yard.update(dt);
}

export default defineSystem<State>({
  id: 'lights.home.port',
  // (Before the fleet, 43: it draws her ships where this has them.)
  order: 42,
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, ports: new Map(), ships: new Map(), fresh: new Set(), opened: false }),
  sync(st, next: { shape: ShapePlan }) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null, show = shipsOf(st.stage);
    if (!e?.realm || !st.shape || !show) return;
    for (const s of show.director.ships) if (s.kind === 'freighter' && show.director.onSlip(s.id)) st.fresh.add(s.id);
    const stands = new Map(greatWorks(st.stage).filter((w) => w.kind === 'greatmarket' && w.done).map((w) => [w.first, w]));
    for (const [c, p] of st.ports) {
      if (stands.get(c) === p.work) continue;
      raze(p, true);
      st.ports.delete(c);
    }
    for (const [c, w] of stands) if (!st.ports.has(c)) st.ports.set(c, raise(st, w, st.opened));
    st.opened ||= stands.size > 0 || greatWorks(st.stage).length === 0;
    const at = new Set<number>();
    if (st.ports.size)
      for (const q of e.realm.ports()) {
        const p = st.ports.get(q.first);
        if (!p) continue;
        if (q.ships.length) p.way ??= wayOf(show, p);
        for (const id of q.ships) {
          at.add(id);
          sail(st, show, e as Pick<Empire, 'realm'>, id, p, dt);
        }
        work(st, p, q.ships, dt);
      }
    for (const id of [...st.ships.keys()]) {
      if (at.has(id)) continue;
      st.ships.delete(id);
      lead(st.stage, id, null);
    }
  },
  dispose(st) {
    for (const p of st.ports.values()) raze(p, false);
    for (const id of st.ships.keys()) lead(st.stage, id, null);
  },
});
