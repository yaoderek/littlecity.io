// The fleet as it is seen (Fighting, order 11), on the fleet's rules (./fleet.rules.ts). Nothing is clicked here:
// her ships follow her when she casts off and fire by themselves.
//
//   her ships      drawn where the rules have them (Ships draws them: ./afloat.ts `useFleetPoses`); a
//                  ship lying at her berth casts off from where she is drawn (`drawn`).
//   what she aims  each ball she fires is told to the rules (`mark`): the foe it was fired at, or the foe nearest
//                  where her aimed ball falls. Her ships fire at that one first.
//   her shots      each ship firing by herself: smoke at her rail, the ball's arc, and where it falls the one hit or
//                  the big splash (Fighting 19, ../blast/hit.ts). A foe's ball on one of hers is the duel's to draw.
//   the one line   the first time her ships follow her: what they do, said over her ship, once in a game.
//   raids held     from a fleet ball's first shot until no ball has flown for FIGHT_OVER seconds ('fleet').
//
// Caps: eight balls in the air.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { useFleetPoses, type FleetPose as BattlePose } from './afloat';
import { empireOf } from '@/life/lights/empire';
import gun, { type Ball } from '@/life/lights/sea/acts/gun.rules';
import { hullSide, smoke } from '@/life/lights/sea/acts/gun.show';
import { hitAt, splashAt as bigSplashAt, stopAt, thudAt, warmHits } from '../blast/hit';
import { fleshAt } from '../kraken/flesh';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { fleetOf } from '@/life/lights/ships/fleet.system';
import { arc } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { dustPuffMesh, powderSmokeMesh, splashMesh, timberMesh } from '@/parts/lights/battle';
import type { ShapePlan } from '@/resolve/plan';
import duel from '../duel/duel.rules';
import { FIGHT_OVER } from '../duel/duel.show';
import lines from './fleet.lines';
import { ARC } from '../blast/arc';
import { PierHelms } from './pier-helm';
import { nameOf } from './home-acts';
import homeLines from './homeward.lines';
import { passLine } from '../../tag/passing';
import homewardRules, { type Homeward } from './homeward.rules';
import fleet, { type Fleet, type FleetBall, type FleetFall, type FleetShip, type FleetShipView } from './fleet.rules';
import { readScale, ZoomedFx } from './readable';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The ball's arc and size (the duel's). */
const BALL = 0.8;
/** Her aimed ball is about the foe nearest where it falls, within so many columns past its circle and the foe's hull. */
const AIMED = 3;
/** Seconds the one line stands; seconds a hit's flash lasts. */
const SAY = 7;

interface Flight {
  ball: FleetBall;
  age: number;
  from: { x: number; y: number; z: number };
  h: InstanceHandle;
}


interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** (06c) Shots and falls grown to read at the camera's zoom (./readable.ts). */
  fx: ZoomedFx;
  n: number;
  time: number;
  /** The rules' ships as last read, and each one's pose as given to Ships (with her way, from the last frame). */
  ships: FleetShipView[];
  poses: Map<number, BattlePose>;
  flights: Flight[];
  spare: InstanceHandle[];
  seenBalls: WeakSet<FleetBall>;
  seenFalls: WeakSet<FleetFall>;
  seenAims: WeakSet<Ball>;
  /** (Lighthouses 08c) "Take the helm" over each ship of hers at her pier. */
  pierHelms: PierHelms;
  holds: { fight: boolean; quiet: number };
  raids: Pick<Empire, 'holdRaids'> | null;
  moored: string;
  /** The rules the drawn berths were last handed to (a scene's fresh empire is a new one). */
  hooked: Fleet | null;
  berths: Homeward | null;
  warmed: boolean;
  /** (Sea 48) How many of the ships met by a foe on their way home have been told of. */
  met: number;
  off: (() => void)[];
  m: number[];
}

/** The empire as the stage holds it. */
type Town = NonNullable<ReturnType<typeof empireOf>>;

const fleetOfStage = (stage: LifeStage): Fleet | null => {
  const e = empireOf(stage);
  return e ? contentOf(e, fleet) : null;
};

/** A ship of hers drawn by Ships: a shipyard ship (the first boat is the sea's own). */
const yardShip = (s: FleetShipView): s is FleetShipView & { ship: number } => s.ship !== 'first';

/**
 * (Sea 22b) Her ships not out with the fleet where the Ships owner draws them (at their berths and moorings, apart):
 * the rules' own mooring is a spot round the home pier, not where she lies, so a tag stood there was over no ship.
 */
function asDrawn(stage: LifeStage, ships: FleetShipView[]): FleetShipView[] {
  const drawn = new Map(fleetOf(stage).map((d) => [d.id, d]));
  return ships.map((s) => {
    const d = typeof s.ship === 'number' && !s.out && !s.helm ? drawn.get(s.ship) : undefined;
    // (Heading: the helm's degrees, 0 toward −z, of her drawn yaw, bow +Z.)
    return d ? { ...s, x: d.x, z: d.z, heading: ((((d.yaw * 180) / Math.PI + 180) % 360) + 360) % 360 } : s;
  });
}

/** (Sea 48) Her ships out on trade routes, as they are drawn. */
function tradersOut(stage: LifeStage, e: Pick<Empire, 'ships'>): FleetShipView[] {
  const drawn = new Map(fleetOf(stage).map((d) => [d.id, d]));
  return e.ships().flatMap((s) => {
    const d = s.state === 'route' ? drawn.get(s.id) : undefined;
    return d ? [{ ship: s.id, key: `${s.kind}-${s.id}`, kind: s.kind, x: d.x, z: d.z, heading: headingOfYaw(d.yaw), out: false, order: null, following: false, lies: 'sea', helm: false, guns: 0 } as FleetShipView] : [];
  });
}

/** Her heading in degrees from a drawn yaw (Ships' yaw is the heading turned half round). */
const headingOfYaw = (yaw: number): number => ((((yaw - Math.PI) * 180) / Math.PI) % 360 + 360) % 360;


/** Warms what a ship's shot draws (a drawing's first use costs a long frame: spent as her ships first sail). */
function warm(st: State): void {
  if (st.warmed) return;
  st.warmed = true;
  for (let i = 0; i < 3; i++) st.spare.push(st.stage.spawnMesh(cannonBallMesh(), HIDDEN));
  for (let look = 0; look < 4; look++) st.fx.warm(`smoke${look}`, () => powderSmokeMesh(look));
  for (let look = 0; look < 3; look++) st.fx.warm(`timber${look}`, () => timberMesh(look));
  st.fx.warm('splash', splashMesh);
  st.fx.warm('dust', dustPuffMesh);
  warmHits(st.fx);
}

/** (Fighting 19) A foe afloat now by its id (a struck one: its hits taken), or undefined: gone. */
function foeNow(st: State, id: string): { x: number; z: number; beam?: number; r: number; taken: number; hits: number } | undefined {
  const e = empireOf(st.stage);
  return e ? contentOf(e, gun)?.foes().find((f) => f.id === id) : undefined;
}

function drawShots(st: State, f: Fleet, signals: Signals, dt: number): boolean {
  let shot = false;
  for (const b of f.balls) {
    if (st.seenBalls.has(b)) continue;
    st.seenBalls.add(b);
    shot = true;
    // (Fighting 44) A rocket is ../../sea/firecracker/firecracker.show.ts's to draw.
    if (b.rocket !== undefined) continue;
    warm(st);
    // From her rail on the side toward the foe.
    const dx = b.x - b.fromX, dz = b.z - b.fromZ, far = Math.hypot(dx, dz) || 1;
    const from = { x: b.fromX + (dx / far) * 0.8, y: SEA_Y + 0.75, z: b.fromZ + (dz / far) * 0.8 };
    st.flights.push({ ball: b, age: 0, from, h: st.spare.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN) });
    st.fx.grown(from.x, from.y, from.z, () => smoke(st, from, dx / far, dz / far, signals));
  }
  for (let i = st.flights.length - 1; i >= 0; i--) {
    const fl = st.flights[i]!;
    fl.age += dt;
    const b = fl.ball;
    const u = fl.age / Math.max(0.1, b.lands - b.fired);
    if (u >= 1) {
      fl.h.setMatrix(HIDDEN);
      st.spare.push(fl.h);
      st.flights.splice(i, 1);
      continue;
    }
    const dx = b.x - fl.from.x, dz = b.z - fl.from.z, dy = (b.stop?.y ?? b.y ?? SEA_Y + 0.35) - fl.from.y;
    const high = ARC.base + Math.hypot(dx, dz) * ARC.by + (b.lob ?? 0);
    const ball = BALL * readScale();
    fl.h.setMatrix(place(fl.from.x + dx * u, fl.from.y + dy * u + arc(u) * high, fl.from.z + dz * u, 0, ball, ball, ball, st.m));
  }
  for (const fall of f.falls) {
    if (st.seenFalls.has(fall) || fall.rocket) continue;
    st.seenFalls.add(fall);
    warm(st);
    st.fx.grown(fall.x, SEA_Y + (fall.hit ? 0.6 : 0), fall.z, () => {
      // (Fighting 19) A hit is the one hit (../blast/hit.ts: no splinters off the kraken's flesh), the ball that sinks
      // it a kill; a miss the big splash, on land a thud.
      if (fall.hit) {
        const foe = foeNow(st, fall.foe);
        const at = foe ? hullSide(fall, foe) : fall;
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.6, at.z, { kill: !foe || foe.taken >= foe.hits, flesh: fleshAt(st.stage, fall.x, fall.z) });
      } else if (fall.stop) stopAt(st.fx, st.stage, fall.x, fall.z, fall.stop);
      else if (seaOf(st.stage)?.voyage.solid(fall.x, fall.z)) thudAt(st.fx, fall.x, SEA_Y + 0.3, fall.z);
      else bigSplashAt(st.fx, st.stage, fall.x, fall.z);
    });
  }
  return shot || st.flights.length > 0;
}

/** Each ball she fired is told to the rules: the foe it was fired at, or the foe nearest where it falls. */
function markHers(st: State, empire: Town, f: Fleet): void {
  const g = contentOf(empire, gun);
  if (!g) return;
  let foes: ReturnType<typeof g.foes> | null = null;
  for (const b of g.balls) {
    if (st.seenAims.has(b)) continue;
    st.seenAims.add(b);
    if (b.foe) {
      f.mark(b.foe);
      continue;
    }
    const c = b.circle ?? { x: b.x, z: b.z, r: 0 };
    foes ??= g.foes();
    let best: string | null = null, d = Infinity;
    for (const foe of foes) {
      if (!foe.afloat) continue;
      const e = Math.hypot(foe.x - c.x, foe.z - c.z) - c.r - (foe.long ?? 3) / 2;
      if (e <= AIMED && e < d) [d, best] = [e, foe.id];
    }
    if (best) f.mark(best);
  }
}

/** Columns off the helm an enemy is in sight for that line: about what the view shows round her. */
const IN_SIGHT = 30;

/** The one line, the first time her ships follow her with an enemy in sight, said over her ship. */
function sayOnce(st: State, f: Fleet): void {
  // (Said at the helm, which is a job with its own eye and the interface put away: the sea's lines are said there.)
  // (Home 30) Only once an enemy is in sight: at the first helm, with none near, it told of a fight there was not.
  if (f.said || !f.leading() || !f.enemyWithin(IN_SIGHT)) return;
  const helm = st.ships.find((s) => s.helm && Number.isFinite(s.x));
  if (!helm || !st.ships.some((s) => s.following)) return;
  const at = (): { x: number; y: number; z: number } | null => {
    const h = fleetOfStage(st.stage)?.ships().find((s) => s.helm && Number.isFinite(s.x));
    return h ? { x: h.x, y: SEA_Y + 3.4, z: h.z } : null;
  };
  sayAtSea({ ui: 'fleet-follow', text: lines.line('fleet.follow'), x: helm.x, y: SEA_Y + 3.4, z: helm.z, life: SAY, follow: at }, st.stage);
  f.say();
}

export default defineSystem<State>({
  id: 'lights.fighting.fleet',
  order: 46,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, fx: new ZoomedFx(ctx.stage), n: 0, time: 0, ships: [], poses: new Map(),
      flights: [], spare: [], seenBalls: new WeakSet(), seenFalls: new WeakSet(), seenAims: new WeakSet(), pierHelms: new PierHelms(),
      holds: { fight: false, quiet: 0 }, raids: null, moored: '', hooked: null, berths: null, warmed: false, met: 0, off: [], m: new Array<number>(16).fill(0),
    };
    useFleetPoses(ctx.stage, (id) => st.poses.get(id) ?? null);
    st.off.push(() => useFleetPoses(ctx.stage, null));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    st.time += dt;
    st.fx.step(dt);
    const empire = empireOf(st.stage);
    const f = fleetOfStage(st.stage);
    const show = seaOf(st.stage);
    if (!empire || !f || !show) {
      hideAll(st);
      return;
    }
    // The home pier, told once it is known: the first boat's berth.
    const berth = show.voyage.berth;
    const mk = `${berth.x},${berth.z}`;
    if (mk !== st.moored || st.hooked !== f) {
      st.moored = mk;
      f.moor(berth.x, berth.z);
    }
    // Where each ship lies drawn at her berth: she casts off from there.
    if (st.hooked !== f) {
      st.hooked = f;
      f.drawn((ship: FleetShip) => {
        // (Sea 37: the first boat too, at her berth: she cast off from a spot round the pier, a jump.)
        if (ship === 'first') {
          const v = seaOf(st.stage)?.voyage;
          return v?.repaired ? { x: v.first.x, z: v.first.z, heading: v.first.heading } : null;
        }
        const d = fleetOf(st.stage).find((x) => x.id === ship);
        return d ? { x: d.x, z: d.z, heading: headingOfYaw(d.yaw) } : null;
      });
    }
    // (Home 32) And where her berth is, for a ship sent home.
    const homeward = contentOf(empire, homewardRules);
    if (homeward && st.berths !== homeward) {
      st.berths = homeward;
      st.met = homeward.met.length;
      homeward.berths((ship) => {
        if (ship === 'first') return seaOf(st.stage)?.voyage.berth ?? null;
        const m = fleetOf(st.stage).find((x) => x.id === ship)?.moor;
        return m ? { x: m.x, z: m.z, heading: headingOfYaw(m.yaw) } : null;
      }, (ship) => {
        const d = fleetOf(st.stage).find((x) => x.id === ship);
        return d ? { x: d.x, z: d.z, heading: headingOfYaw(d.yaw) } : null;
      });
    }
    st.ships = f.ships();
    // ── her ships out: where Ships draws them ──
    const seen = new Set<number>();
    const going = contentOf(empire, duel);
    for (const s of st.ships) {
      // (Lighthouses 08b) The ship she has at the helm is where her voyage has her (the first boat is not drawn).
      if (yardShip(s) && show.voyage.helm && show.voyage.craft.ship === s.ship) {
        const helm = show.voyage.boat;
        seen.add(s.ship);
        // (Fighting 48) Sunk under her hand she goes down as any ship of hers does: she lay afloat while the view went dark.
        const down = (going?.sinking?.ship === s.ship ? going.sunkShare()?.down : going?.goingShare(s.key)) ?? 0;
        st.poses.set(s.ship, { x: helm.x, z: helm.z, heading: helm.heading, speed: helm.speed, throttle: helm.throttle, sink: down * down * (3 - 2 * down), list: s.ship % 2 ? 1 : -1, furl: show.voyage.sailingIn });
        continue;
      }
      // (Sea 37: the rules may think her at the helm half a second more: drawn where they have her, never let go of.)
      if (!yardShip(s) || !s.out || !Number.isFinite(s.x)) continue;
      seen.add(s.ship);
      const was = st.poses.get(s.ship);
      const speed = was && dt > 0 ? Math.hypot(s.x - was.x, s.z - was.z) / dt : 0;
      // (Fighting 17) A ship of hers at her last hit settles by the stern and lists as she goes under.
      const sink = going?.goingShare(s.key) ?? 0;
      st.poses.set(s.ship, { x: s.x, z: s.z, heading: s.heading, speed: was ? was.speed + (speed - was.speed) * Math.min(1, dt * 4) : 0, throttle: speed > 0.05 && !sink ? 1 : 0, sink: sink * sink * (3 - 2 * sink), list: s.ship % 2 ? 1 : -1 });
    }
    for (const id of [...st.poses.keys()]) if (!seen.has(id)) st.poses.delete(id);

    markHers(st, empire, f);
    sayOnce(st, f);

    // ── her shots, and raids held while her fleet fights ──
    const firing = drawShots(st, f, signals, dt);
    const raids = empire as Partial<Pick<Empire, 'holdRaids'>>;
    st.raids = typeof raids.holdRaids === 'function' ? (raids as Pick<Empire, 'holdRaids'>) : null;
    const h = st.holds;
    h.quiet = firing ? 0 : h.quiet + dt;
    if (firing && !h.fight) st.raids?.holdRaids('fleet', (h.fight = true));
    else if (h.fight && h.quiet >= FIGHT_OVER) st.raids?.holdRaids('fleet', (h.fight = false));

    const sea = seaOf(st.stage);
    st.pierHelms.update(st.stage, sea?.voyage ?? null, asDrawn(st.stage, f.ships()), !sea || !!sea.hidden?.(), tradersOut(st.stage, empire as unknown as Pick<Empire, 'ships'>));
    // (Sea 48) One on her way home that a foe came at: said once a journey.
    if (homeward && st.met < homeward.met.length) {
      const ship = homeward.met[(st.met = homeward.met.length) - 1]!;
      passLine(st.stage, { key: 'homeward-foe', text: homeLines.line('homeward.foe', { name: nameOf(ship) }) });
    }
  },
  dispose(st) {
    st.pierHelms.release();
    for (const off of st.off) off();
    st.hooked?.drawn(null);
    st.berths?.berths(null);
    for (const fl of st.flights) fl.h.release();
    for (const h of st.spare) h.release();
    st.fx.release();
    if (st.holds.fight) st.raids?.holdRaids('fleet', false);
  },
});

function hideAll(st: State): void {
  st.pierHelms.update(st.stage, null, [], true);
  st.poses.clear();
}
