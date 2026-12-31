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
import { lifeFocus } from '@/life/focus';
import type { Ship } from '@/life/ships/visit';
import { craftSea } from '@/empire/voyage/solid';
import type { ShapePlan } from '@/resolve/plan';
import { portPoint, yardOf, type Port, type PortPlan } from '@/rules/roles/port-shape';
import { empireOf } from '../../empire';
import { shipsOf, type ShipsShow } from '../../ships/show';
import { SeaRoute } from '../../towns/trader';
import { greatWorks, type GreatWork } from '../great/great.show';
import { drawnOf, lead, type Led } from './led';
import { alongAt, alongside, TRIP } from './trip';
import { backed, dense, waysFrom, type Lying, type Pt, type Water } from './way';
import { hullOf } from '@/empire/voyage/sailing';
import { GREAT } from '@/empire/lights/home/tuning';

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
  visit: Visit | null;
}
/** A way there and back, and whether she leaves the quay, or comes to it, backward. */
interface Round {
  way: SeaRoute;
  backOut: boolean;
  backIn: boolean;
}
interface Sailing {
  port: CellKey;
  /** This trip's way, laid as she casts off. */
  round: Round;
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
  return { work: w, plan, yaw, bodies, cranes, yard, visit: null };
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

/** Open water that nothing is built over: a pier, the dry dock and the port's own quay are none. */
const seaOf = (st: State, show: ShipsShow): ((x: number, z: number) => boolean) => craftSea(show.open, st.shape!.world) ?? show.open;
/** The ships of hers lying still, but this one. */
function lyingBut(st: State, e: Pick<Empire, 'ships'>, but: number): Lying[] {
  return e.ships().flatMap((s): Lying[] => {
    const d = s.state === 'idle' && s.id !== but ? drawnOf(st.stage, s.id) : null, [long, beam] = hullOf(s.kind);
    return d ? [{ x: d.x, z: d.z, yaw: d.yaw, half: long / 2, beam: beam / 2 }] : [];
  });
}
/**
 * The way there and back: off ahead, out to open sea, about, and in from astern. Where one of the two is shut in (a pier close by her
 * bow) she keeps to the other for both, and backs out or in on it.
 */
function wayOf(show: ShipsShow, sea: Water['open'], p: HerPort, lying: readonly Lying[]): Round {
  const { port } = p.plan, at = (a: number, b: number): Pt => {
    const [x, z] = portPoint(port, 3.5 + a, -b);
    return { x, z };
  };
  const water: Water = { open: sea, size: show.size, lying }, wet = (q: Pt): boolean => sea(Math.floor(q.x), Math.floor(q.z));
  const side = (s: 1 | -1): Pt => [at(s * 8, OFF + 1.6), at(s * 6, OFF + 1.4), at(s * 4, OFF + 1.2)].find(wet) ?? at(s * 2, OFF + 1);
  const ahead = side(1), astern = side(-1), berth = at(0, OFF);
  for (let r = FAR.out as number; r >= FAR.least; r -= 10) {
    const turn = [0, 0.35, -0.35, 0.7, -0.7].find((a) => [0, 5, -5].every((k) => wet(at(Math.sin(a) * r + k, 5 + Math.cos(a) * r))));
    if (turn === undefined) continue;
    const f = (k: number, more = 0): Pt => at(Math.sin(turn) * (r + more) + k, 5 + Math.cos(turn) * (r + more));
    const go = waysFrom(water, f(5), [ahead, astern]), home = waysFrom(water, f(-5), [ahead, astern]);
    // (Shut in: half as dear again as the other side, both ways.)
    const a = go.cost(ahead) + home.cost(ahead), b = go.cost(astern) + home.cost(astern);
    if (!Number.isFinite(Math.min(a, b))) continue;
    const out = a > b * 1.5 ? astern : ahead, back = b > a * 1.5 ? ahead : astern;
    // (Home by water of its own, so that the port's two ships pass each other clear.)
    const gone = go.path(out), come = waysFrom({ ...water, lane: gone.filter((q) => Math.hypot(q.x - berth.x, q.z - berth.z) > 12) }, f(-5), [ahead, astern]);
    const way = new SeaRoute(dense([berth, ...gone, f(3, 3), f(-3, 3), ...come.path(back).reverse(), berth]));
    if (way.length <= FAR.longest || r - 10 < FAR.least) return { way, backOut: out === astern, backIn: back === ahead };
  }
  return { way: new SeaRoute(dense([berth, ahead, at(5, 18), at(0, 21), at(-5, 18), astern, berth])), backOut: false, backIn: false };
}
/** On a way, a long ship's middle and the way she heads: the chord under her, so she swings slowly. */
function onWay(way: SeaRoute, s: number): { x: number; z: number; yaw: number } {
  const L = way.length, r = Math.min(3.6, s, L - s), a = way.at(s - r), b = way.at(s + r), m = way.at(s);
  if (r < 0.3) return m;
  return { x: (a.x + b.x + 2 * m.x) / 4, z: (a.z + b.z + 2 * m.z) / 4, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
function onTrip(p: HerPort, { way, backOut, backIn }: Round, k: number): Led {
  const s = alongAt(k, way.length);
  if (alongside(k)) {
    const [x, z] = portPoint(p.plan.port, 3.5, -OFF), [ax, az] = DIR4[p.plan.port.along]!;
    return { x, z, yaw: Math.atan2(ax, az), speed: 0 };
  }
  const at = onWay(way, s), rest = way.length - s;
  return { x: at.x, z: at.z, yaw: at.yaw + (backOut && s < rest ? backed(s) : backIn && rest < s ? backed(rest) : 0), speed: 0 };
}

const turned = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** One ship at work: where she is this frame, and her load. */
function sail(st: State, show: ShipsShow, e: Pick<Empire, 'realm' | 'ships'>, id: number, port: HerPort, dt: number): void {
  const trip = e.realm.trip(id);
  if (trip === null) return;
  let s = st.ships.get(id);
  const her = drawnOf(st.stage, id);
  if (!s || s.port !== port.work.first) {
    // (New out of the dock: the fleet has her first, then she sails.)
    if (!her && st.fresh.has(id)) return;
    st.ships.set(id, (s = { port: port.work.first, round: wayOf(show, seaOf(st, show), port, lyingBut(st, e, id)), k: trip, trips: s?.trips ?? 0, loaded: false, old: !st.fresh.has(id), join: null }));
    if (her) s.join = joinFrom(show, seaOf(st, show), port, s.round, her, trip, lyingBut(st, e, id));
    st.fresh.delete(id);
  }
  // Eased to the rules' own count (told by the tick, a few times a second or every frame).
  const wasK = s.k;
  let ahead = trip - s.k;
  if (ahead < -0.5) {
    s.k -= 1;
    s.trips++;
    s.round = wayOf(show, seaOf(st, show), port, lyingBut(st, e, id));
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
  const at = onTrip(port, s.round, s.k);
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
/** Her way from where she lies to where her trip has her by the time she is there: on ahead first, and round in a curve if that is behind her. */
function joinFrom(show: ShipsShow, sea: Water['open'], port: HerPort, round: Round, her: { x: number; z: number; yaw: number }, trip: number, lying: readonly Lying[]): Sailing['join'] {
  const water: Water = { open: (x, z) => show.open(x, z), size: show.size, lying }, fx = Math.sin(her.yaw), fz = Math.cos(her.yaw);
  const on = (a: number, b: number): Pt => ({ x: her.x + fx * a + fz * b, z: her.z + fz * a - fx * b }), wet = (q: Pt): boolean => show.open(Math.floor(q.x), Math.floor(q.z));
  let of: number = JOIN.least, way: SeaRoute | null = null;
  for (let i = 0; i < 3; i++) {
    const to = onTrip(port, round, trip + of / GREAT.greatmarket.trip);
    if (Math.hypot(to.x - her.x, to.z - her.z) < 1.5 && i === 0) return null;
    const ahead = (to.x - her.x) * fx + (to.z - her.z) * fz, s = (to.x - her.x) * fz - (to.z - her.z) * fx >= 0 ? 1 : -1;
    const first = (ahead > 4 ? [on(4, 0)] : [on(6, 0), on(10, s * 3), on(10, s * 7)]).filter(wet), last = first[first.length - 1] ?? her;
    const path = waysFrom(water, to, [last]).path(last);
    way = new SeaRoute(dense([{ x: her.x, z: her.z }, ...first, ...path, { x: to.x, z: to.z }]));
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
        for (const id of q.ships) {
          at.add(id);
          sail(st, show, e as Pick<Empire, 'realm' | 'ships'>, id, p, dt);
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
