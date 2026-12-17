// The fleet as it is seen (Fighting, order 11), on the fleet's rules (./fleet.rules.ts). Nothing is clicked here:
// her ships follow her when she casts off and fire by themselves.
//
//   her ships      drawn where the rules have them (Ships draws them: ./afloat.ts `useFleetPoses`); a
//                  ship lying at her berth casts off from where she is drawn (`drawn`).
//   what she aims  each ball she fires is told to the rules (`mark`): the foe it was fired at, or the foe nearest
//                  where her aimed ball falls. Her ships fire at that one first.
//   in reach       a red ring on the water under every foe in reach of one of her ships, a bright one breathing
//                  under the one she last fired at.
//   her shots      each ship firing by herself: smoke at her rail, the ball's arc, a splash or splinters.
//   hit            a flash where a foe's ball strikes one of her ships (the duel's splinters fly from there too).
//   the one line   the first time her ships follow her: what they do, said over her ship, once in a game.
//   raids held     from a fleet ball's first shot until no ball has flown for FIGHT_OVER seconds ('fleet').
//
// Caps: eight rings, eight balls in the air.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { useFleetPoses, type FleetPose as BattlePose } from './afloat';
import { empireOf } from '@/life/lights/empire';
import gun, { type Ball } from '@/life/lights/sea/acts/gun.rules';
import { smoke, splashAt, splintersAt } from '@/life/lights/sea/acts/gun.show';
import { fleshAt } from '../kraken/flesh';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { fleetOf } from '@/life/lights/ships/fleet.system';
import { rough } from '@/life/lights/view';
import { arc } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { dustPuffMesh, powderSmokeMesh, splashMesh, timberMesh } from '@/parts/lights/battle';
import { cached } from '@/parts/lights/art';
import type { ShapePlan } from '@/resolve/plan';
import duel, { type DuelFall } from '../duel/duel.rules';
import { FIGHT_OVER } from '../duel/duel.show';
import lines from './fleet.lines';
import { ARC } from '../blast/arc';
import { PierHelms } from './pier-helm';
import fleet, { type Fleet, type FleetBall, type FleetFall, type FleetShip, type FleetShipView } from './fleet.rules';
import { readScale, ZoomedFx } from './readable';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The ring's red, dim under a foe in reach and bright under hers. */
const UNDER = '#fff1d6', RED = '#c2412f', BRIGHT = '#ff6a3d';
/** The ball's arc and size (the duel's). */
const BALL = 0.8;
const CAP = { rings: 8 } as const;
/** Her aimed ball is about the foe nearest where it falls, within so many columns past its circle and the foe's hull. */
const AIMED = 3;
/** Seconds the one line stands; seconds a hit's flash lasts. */
const SAY = 7, FLASH = 0.32;

/** A thin ring lying on the water, 1 across, y = 0 the water. */
function ringMesh(colour: string, ink: string): MeshData {
  return cached(`fleet-${ink}`, () => {
    const b = new MeshBuilder({ ink: `fleet-${ink}` });
    // The duel's look (its ring over her foe): a pale band under, the colour laid on it, so it reads at night too.
    b.setColor(UNDER).setPattern(airborne(PATTERN.none)).setInk('ring');
    b.lathe([[1, 0], [0.84, 0]], { segments: 40 });
    b.setColor(colour);
    b.lathe([[0.96, 0.012], [0.88, 0.012]], { segments: 40 });
    return b.build();
  });
}

/** A hit's flash: a little ball of light, 1 across. */
function flashMesh(): MeshData {
  return cached('fleet-flash', () => {
    const b = new MeshBuilder({ ink: 'fleet-flash' });
    b.setColor('#fff1b8').setPattern(airborne(PATTERN.none)).setInk('flash');
    b.lathe([[0, -0.5], [0.36, -0.36], [0.5, 0], [0.36, 0.36], [0, 0.5]], { segments: 10 });
    return b.build();
  });
}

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
  rings: InstanceHandle[];
  target: InstanceHandle | null;
  flights: Flight[];
  spare: InstanceHandle[];
  seenBalls: WeakSet<FleetBall>;
  seenFalls: WeakSet<FleetFall>;
  seenAims: WeakSet<Ball>;
  seenHits: WeakSet<DuelFall>;
  /** (Lighthouses 08c) "Take the helm" over each ship of hers at her pier. */
  pierHelms: PierHelms;
  holds: { fight: boolean; quiet: number };
  raids: Pick<Empire, 'holdRaids'> | null;
  moored: string;
  /** The rules the drawn berths were last handed to (a scene's fresh empire is a new one). */
  hooked: Fleet | null;
  warmed: boolean;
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
  st.fx.warm('flash', flashMesh);
}

function drawShots(st: State, f: Fleet, signals: Signals, dt: number): boolean {
  let shot = false;
  for (const b of f.balls) {
    if (st.seenBalls.has(b)) continue;
    st.seenBalls.add(b);
    shot = true;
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
    const dx = b.x - fl.from.x, dz = b.z - fl.from.z, dy = SEA_Y + 0.35 - fl.from.y;
    const high = ARC.base + Math.hypot(dx, dz) * ARC.by;
    const ball = BALL * readScale();
    fl.h.setMatrix(place(fl.from.x + dx * u, fl.from.y + dy * u + arc(u) * high, fl.from.z + dz * u, 0, ball, ball, ball, st.m));
  }
  for (const fall of f.falls) {
    if (st.seenFalls.has(fall)) continue;
    st.seenFalls.add(fall);
    warm(st);
    st.fx.grown(fall.x, SEA_Y + (fall.hit ? 0.6 : 0), fall.z, () => {
      // (Fighting 14: a hit on the kraken is its own to draw: no splinters off flesh.)
      if (fall.hit) {
        if (!fleshAt(st.stage, fall.x, fall.z)) splintersAt(st.fx, fall.x, fall.z, rough() ? 3 : 5, SEA_Y + 0.6);
      }
      else splashAt(st.fx, st.stage, fall.x, fall.z);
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

/** A red ring under every foe in reach of a ship of hers; a bright one, breathing, under hers. */
function drawReach(st: State, empire: Town, f: Fleet): void {
  const near = f.inReach();
  const longOf = new Map((contentOf(empire, gun)?.foes() ?? []).map((x) => [x.id, x.long ?? 3]));
  let ri = 0, hers = false;
  for (const r of near) {
    // (Fighting 18) Not under the kraken's arms and head: it has its own look and its own card.
    if (r.foe.startsWith('kraken-')) continue;
    const half = Math.max(r.r, (longOf.get(r.foe) ?? 3) / 2) + 0.8;
    if (r.hers) {
      hers = true;
      const h = (st.target ??= st.stage.spawnMesh(ringMesh(BRIGHT, 'target'), HIDDEN));
      const s = half * (1.08 + 0.06 * Math.sin(st.time * 4.2));
      h.setMatrix(place(r.x, SEA_Y + 0.06, r.z, 0, s, 1, s, st.m));
      continue;
    }
    if (ri >= CAP.rings) continue;
    const h = (st.rings[ri] ??= st.stage.spawnMesh(ringMesh(RED, 'reach'), HIDDEN));
    ri++;
    h.setMatrix(place(r.x, SEA_Y + 0.05, r.z, 0, half, 1, half, st.m));
  }
  for (let i = ri; i < st.rings.length; i++) st.rings[i]!.setMatrix(HIDDEN);
  if (!hers) st.target?.setMatrix(HIDDEN);
}

/** A flash where a foe's ball strikes one of her ships. */
function drawHits(st: State, empire: Town): void {
  for (const fall of contentOf(empire, duel)?.falls ?? []) {
    if (st.seenHits.has(fall)) continue;
    st.seenHits.add(fall);
    if (!fall.hit) continue;
    warm(st);
    const y = SEA_Y + 0.9;
    st.fx.grown(fall.x, y, fall.z, () =>
      st.fx.play('flash', flashMesh, FLASH, (t, m) => {
        const s = 0.5 + 1.9 * Math.sin(Math.min(1, t) * Math.PI) * (1 - t * 0.4);
        place(fall.x, y + t * 0.3, fall.z, 0, s, s, s, m);
      }),
    );
  }
}

/** The one line, the first time her ships follow her, said over her ship. */
function sayOnce(st: State, f: Fleet): void {
  // (Said at the helm, which is a job with its own eye and the interface put away: the sea's lines are said there.)
  if (f.said || !f.leading()) return;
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
      stage: ctx.stage, shape: null, fx: new ZoomedFx(ctx.stage), n: 0, time: 0, ships: [], poses: new Map(), rings: [], target: null,
      flights: [], spare: [], seenBalls: new WeakSet(), seenFalls: new WeakSet(), seenAims: new WeakSet(), seenHits: new WeakSet(), pierHelms: new PierHelms(),
      holds: { fight: false, quiet: 0 }, raids: null, moored: '', hooked: null, warmed: false, off: [], m: new Array<number>(16).fill(0),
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
        const d = ship === 'first' ? null : fleetOf(st.stage).find((x) => x.id === ship);
        return d ? { x: d.x, z: d.z, heading: headingOfYaw(d.yaw) } : null;
      });
    }
    st.ships = f.ships();
    // ── her ships out: where Ships draws them ──
    const seen = new Set<number>();
    const going = contentOf(empire, duel);
    for (const s of st.ships) {
      // (Lighthouses 08b) The ship she has at the helm is where her voyage has her (the first boat is not drawn).
      if (yardShip(s) && s.helm && show.voyage.helm && show.voyage.craft.ship === s.ship) {
        const helm = show.voyage.boat;
        seen.add(s.ship);
        st.poses.set(s.ship, { x: helm.x, z: helm.z, heading: helm.heading, speed: helm.speed, throttle: helm.throttle, sink: 0, list: 0 });
        continue;
      }
      if (!yardShip(s) || s.helm || !s.out || !Number.isFinite(s.x)) continue;
      seen.add(s.ship);
      const was = st.poses.get(s.ship);
      const speed = was && dt > 0 ? Math.hypot(s.x - was.x, s.z - was.z) / dt : 0;
      // (Fighting 17) A ship of hers at her last hit settles by the stern and lists as she goes under.
      const sink = going?.goingShare(s.key) ?? 0;
      st.poses.set(s.ship, { x: s.x, z: s.z, heading: s.heading, speed: was ? was.speed + (speed - was.speed) * Math.min(1, dt * 4) : 0, throttle: speed > 0.05 && !sink ? 1 : 0, sink: sink * sink * (3 - 2 * sink), list: s.ship % 2 ? 1 : -1 });
    }
    for (const id of [...st.poses.keys()]) if (!seen.has(id)) st.poses.delete(id);

    markHers(st, empire, f);
    drawReach(st, empire, f);
    drawHits(st, empire);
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
    st.pierHelms.update(st.stage, sea?.voyage ?? null, asDrawn(st.stage, f.ships()), !sea || !!sea.hidden?.());
  },
  dispose(st) {
    st.pierHelms.release();
    for (const off of st.off) off();
    st.hooked?.drawn(null);
    for (const r of st.rings) r.release();
    st.target?.release();
    for (const fl of st.flights) fl.h.release();
    for (const h of st.spare) h.release();
    st.fx.release();
    if (st.holds.fight) st.raids?.holdRaids('fleet', false);
  },
});

function hideAll(st: State): void {
  st.pierHelms.update(st.stage, null, [], true);
  for (const r of st.rings) r.setMatrix(HIDDEN);
  st.target?.setMatrix(HIDDEN);
  st.poses.clear();
}
