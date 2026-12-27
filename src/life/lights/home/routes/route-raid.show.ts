// A raider on her trade routes, seen (Home 18, part 2): the wreckers' black sloop (../../fighting/foes/sloop), under full
// sail at the trader, grapnels over while it lies alongside, her crates on its own deck as it makes off. An escort's balls fly
// at it and burst; it turns tail with their holes in it. Its rules: ./route-raid.rules.ts, stepped here with the ships as they
// are drawn, so only while the sea is looked at. Owner: Home.

import { SEA_Y } from '@/core/grid';
import { type Mat4Like } from '@/core/mat4';
import { ROUTE_RAID } from '@/empire/lights/home/tuning';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { cannonBallMesh } from '@/life/cannon/art';
import { fly, mulInto, place } from '@/life/motion/pose';
import { crateMesh, plankMesh } from '@/parts/lights/towns';
import { empireOf } from '../../empire';
import { arcAt } from '../../fighting/blast/arc';
import { hitAt, joltOf } from '../../fighting/blast/hit';
import { poseSloopSails, sloopMesh, SLOOP_RIG } from '../../fighting/foes/sloop/sloop.show';
import { SLOOP_DRAWN, SLOOP_MIDDLE } from '../../fighting/foes/sloop/sloop.rules';
import { Fx, smoke } from '../../sea/acts/gun.show';
import { canvasShape, newCanvas, trimCanvas, type Canvas } from '../../sea/canvas';
import { fleetOf } from '../../ships/fleet.system';
import { Walker } from '../../walker';
import routeRaid, { type Trader } from './route-raid.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const HOLES = ROUTE_RAID.hits;
const SWELL = { heave: 0, roll: 0, pitch: 0 };
const SHAPE = { belly: 1, swing: 0 };
/** Seconds a ball is in the air. */
const FLIGHT = 0.7;
/** A ball as every gun of hers draws it (../../sea/acts/gun.show.ts). */
const BALL = 0.8;

interface Boat {
  hulls: InstanceHandle[];
  mains: InstanceHandle[];
  jibs: InstanceHandle[];
  crates: InstanceHandle[];
  ropes: InstanceHandle[];
  crew: Walker[];
  canvas: Canvas;
  way: number;
  wake: number;
  was: { x: number; z: number } | null;
  /** Fading in from the haze, and out into it: 0 below the water … 1. */
  up: number;
}
interface State {
  stage: LifeStage;
  boat: Boat | null;
  fx: Fx;
  n: number;
  balls: { from: { x: number; y: number; z: number }; t: number; h: InstanceHandle; last: boolean }[];
  m: number[];
  m2: number[];
  m3: number[];
  time: number;
}

/** Her route ships as they are drawn now, each with its escort (a big one is her own). */
export function tradersOf(stage: LifeStage, e: Pick<Empire, 'realm' | 'ships'>): Trader[] {
  const fleet = fleetOf(stage);
  return e.realm.routes().flatMap((r) => {
    const s = fleet.find((f) => f.id === r.ship), kind = e.ships().find((x) => x.id === r.ship)?.kind;
    const g = r.escort !== null ? fleet.find((f) => f.id === r.escort) : kind && SHIP_WAR.guns[kind] >= ROUTE_RAID.armed ? s : undefined;
    return s && s.line ? [{ ship: s.id, x: s.x, z: s.z, yaw: s.yaw, sailing: s.doing === 'plying', guard: g ? { id: g.id, x: g.x, z: g.z } : null }] : [];
  });
}

function release(b: Boat): void {
  for (const h of [...b.hulls, ...b.mains, ...b.jibs, ...b.crates, ...b.ropes]) h.release();
  for (const w of b.crew) w.release();
}

export default defineSystem<State>({
  id: 'lights.home.route-raid',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, boat: null, fx: new Fx(ctx.stage), n: 0, balls: [], m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0), time: 0 }),
  update(st, dt, signals) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
    const rules = e?.realm ? contentOf(e, routeRaid) : null;
    if (!e?.realm || !rules) return;
    st.time += dt;
    const live = rules.raider !== null || e.ships!().some((s) => s.state === 'route');
    const traders = live ? tradersOf(st.stage, e as Pick<Empire, 'realm' | 'ships'>) : [];
    const did = live ? rules.step(Math.min(dt, 0.1), traders) : {};
    const r = rules.raider;
    if (did.shot && r) {
      const from = { x: did.shot.x, y: SEA_Y + 0.9, z: did.shot.z }, d = Math.hypot(r.x - from.x, r.z - from.z) || 1;
      smoke(st, from, (r.x - from.x) / d, (r.z - from.z) / d, signals);
      st.balls.push({ from, t: 0, h: st.stage.spawnMesh(cannonBallMesh(), HIDDEN), last: did.shot.last });
    }
    for (let i = st.balls.length - 1; i >= 0; i--) {
      const b = st.balls[i]!;
      b.t += dt / FLIGHT;
      if (b.t >= 1 || !r) {
        if (r) hitAt(st.fx, st.stage, r.x, SEA_Y + 0.6, r.z);
        b.h.release();
        st.balls.splice(i, 1);
        continue;
      }
      const p = arcAt({ from: b.from, to: { x: r.x, y: SEA_Y + 0.6, z: r.z } }, b.t);
      b.h.setMatrix(place(p.x, p.y, p.z, 0, BALL, BALL, BALL, st.m3));
    }
    st.fx.step(dt);
    if (!r) {
      if (st.boat) release(st.boat);
      st.boat = null;
      return;
    }
    let b = st.boat;
    if (!b) {
      const make = (part: 'hull' | 'main' | 'jib'): InstanceHandle[] => Array.from({ length: HOLES }, (_v, k) => st.stage.spawnMesh(sloopMesh(k, false, part), HIDDEN));
      b = st.boat = {
        hulls: make('hull'), mains: make('main'), jibs: make('jib'),
        crates: Array.from({ length: 3 }, () => st.stage.spawnMesh(crateMesh(), HIDDEN)),
        ropes: Array.from({ length: 2 }, () => st.stage.spawnMesh(plankMesh(), HIDDEN)),
        crew: [new Walker(st.stage, 0x5180, 31), new Walker(st.stage, 0x5180, 32)],
        canvas: newCanvas(9), way: 0, wake: 0, was: null, up: r.t > 1 ? 1 : 0,
      };
    }
    const moved = b.was && dt > 0 ? Math.hypot(r.x - b.was.x, r.z - b.was.z) / dt : 0;
    b.was = { x: r.x, z: r.z };
    b.way += (Math.min(1, moved / ROUTE_RAID.speed) - b.way) * Math.min(1, dt * 2.5);
    b.up += ((r.phase === 'flees' && r.t > 14 ? 0 : 1) - b.up) * Math.min(1, dt * 1.6);
    const t = st.time, sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
    [SWELL.heave, SWELL.roll, SWELL.pitch] = [0, 0, 0];
    const jolt = joltOf(st.stage, r.x, r.z, signals.time.seconds, SWELL);
    const y = SEA_Y - 0.03 + 0.03 * Math.sin(t * 1.05) + jolt.heave;
    const size = SLOOP_DRAWN * Math.max(0.02, b.up);
    const m = fly(r.x - sin * SLOOP_MIDDLE, y, r.z - cos * SLOOP_MIDDLE, r.yaw, 0.02 * Math.sin(t * 0.8) + 0.025 * b.way + jolt.pitch, 0.03 * Math.sin(t * 0.9) - 0.05 * b.way + jolt.roll, size, st.m);
    const which = Math.min(HOLES - 1, Math.max(0, r.taken - st.balls.length));
    const w = signals.wind(r.x, r.z);
    trimCanvas(b.canvas, dt, w.dirX * sin + w.dirZ * cos, w.strength, b.way);
    const belly = canvasShape(b.canvas, signals.time.seconds, SHAPE).belly;
    for (let k = 0; k < HOLES; k++) {
      b.hulls[k]!.setMatrix(k === which ? m : HIDDEN);
      if (k === which) poseSloopSails(b.mains[k]!, b.jibs[k]!, m, belly, st.m2, st.m3);
      else {
        b.mains[k]!.setMatrix(HIDDEN);
        b.jibs[k]!.setMatrix(HIDDEN);
      }
    }
    b.wake -= moved * dt;
    if (b.wake <= 0 && b.way > 0.25) {
      b.wake = 1.15;
      wakeRing(st.stage, r.x + sin * SLOOP_RIG.stern * 0.9, r.z + cos * SLOOP_RIG.stern * 0.9, 0.3, 2.3, 1.5);
    }
    // Her crates, come over one by one as it lies alongside, on its deck from then on.
    const got = r.laden ? 3 : r.phase === 'alongside' ? Math.floor((r.t / ROUTE_RAID.alongside) * 3.99) : 0;
    b.crates.forEach((h, i) => {
      if (i >= got) return h.setMatrix(HIDDEN);
      h.setMatrix(mulInto(st.m2, m, place((i - 1) * 0.34, SLOOP_RIG.deckY + 0.04, 0.1 + (i % 2) * 0.3, 0.2 * i, 1.05, 1.05, 1.05, st.m3)));
    });
    // Two planks across to her rail while it holds her.
    const her = traders.find((o) => o.ship === r.ship);
    b.ropes.forEach((h, i) => {
      if (r.phase !== 'alongside' || !her || r.t < 0.6) return h.setMatrix(HIDDEN);
      const along = i ? 0.9 : -0.7, k = Math.min(1, (r.t - 0.6 - i * 0.3) / 0.5);
      if (k <= 0) return h.setMatrix(HIDDEN);
      const ax = r.x + sin * along, az = r.z + cos * along, dx = her.x - r.x, dz = her.z - r.z, n = Math.hypot(dx, dz) || 1;
      const x0 = ax + (dx / n) * 0.4, z0 = az + (dz / n) * 0.4, len = Math.max(0.3, n - 0.8) * k;
      h.setMatrix(place(x0 + (dx / n) * len * 0.5, SEA_Y + 0.62, z0 + (dz / n) * len * 0.5, Math.atan2(dx, dz), 0.8, 1, len, st.m2));
    });
    b.crew.forEach((c, i) => {
      const along = i === 0 ? SLOOP_RIG.stern + 1 : SLOOP_RIG.mastZ + 0.55, off = i === 0 ? 0.12 : -0.3;
      c.still = 'stand';
      c.at({ x: r.x + sin * along + cos * off, y: y + SLOOP_RIG.deckY + 0.02 - (1 - b!.up) * 3, z: r.z + cos * along - sin * off }, i === 0 || !her ? r.yaw : Math.atan2(her.x - r.x, her.z - r.z));
      c.update(dt);
    });
  },
  dispose(st) {
    if (st.boat) release(st.boat);
    for (const b of st.balls) b.h.release();
    st.fx.release();
  },
});
