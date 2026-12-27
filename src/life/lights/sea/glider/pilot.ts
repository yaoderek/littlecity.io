// The glider's pilot (Fighting 41): her hands on it, and the eye behind it. As the missile's (../missile/pilot.ts), which
// shares its air; how it flies is ./glide.ts, where the air rises ./lift.ts. Owner: Fighting.
//
//   launch   half a second at her rail: the view swings in behind the wings
//   flight   WASD or the mouse; a click lets a bomb go, the ring shows where it would come down
//   fall     an enemy ball through the canvas, or a wall met: it flutters down
//   down     on the deck of any ship of hers, or on the water (or a meadow), whence her ship picks it up. Never lost
//
// Bombs still in the air when it is down fall on: `tick` runs every frame. What is seen is ./glider.show.ts (`gliderOn`).

import { CELL_H, SEA_Y } from '@/core/grid';
import type { JobInput } from '@/empire/jobs/types';
import type { LifeStage } from '@/life/api';
import { airNow, hangCloud } from '@/render/air';
import type { EyePose } from '@/render/api';
import { noseOf, touches, type Air, type Hull, type Touched } from '../missile/flight';
import { airOver, type Gun, type PilotHost, type Shot } from '../missile/pilot';
import { bombOn, GLIDE, glideOn, letGo, lofted, wouldLand, type Bomb, type Glide } from './glide';
import { GLIDER, type Back } from './glider.rules';
import { risesAt, warmNear, type Warm } from './lift';

export const RIDER = {
  launch: 0.6,
  dip: { back: 4.8, up: 3.1, pitch: -14, side: 2 },
  join: 0.6,
  back: 4.9,
  /** Over it, more the higher it is, and at most: the ring is seen over its wings, not behind them. */
  over: { low: 2.2, per: 0.1, from: 6, most: 3 },
  fov: 66,
  wide: 82,
  /** Seconds between two bombs. */
  drops: 0.3,
  /** Low over a ship of hers (world units over the sea; columns past its side) it lands, once it has been this far off. */
  land: { high: 6.5, near: 2.2, off: 11 },
  /** Down on a deck, or on the water: seen this long. */
  deck: 1.2,
  sea: 1.7,
  /** The deck's height. */
  y: SEA_Y + 1.15,
  /** Warm air is shown within so many columns. */
  sees: 62,
} as const;

/** The enemy's guns at it: how near they open (columns), seconds between one gun's shots and between any two, a shot's speed, how wide they aim, how near is a hit. */
const GUNS = { reach: 30, every: 3.2, between: 0.75, speed: 42, wide: 4, hit: 0.62, life: 1.3, from: 2.2 } as const;

export interface Mine {
  key: string;
  x: number;
  z: number;
  heading: number;
  long: number;
  beam: number;
}
export interface Dropped {
  b: Bomb;
  t: number;
  /** The way it flies (columns). */
  dir: [number, number];
}
export interface Aloft {
  phase: 'launch' | 'flight' | 'fall' | 'down';
  /** Seconds into the phase. */
  t: number;
  from: { x: number; z: number; heading: number };
  g: Glide;
  bombs: number;
  /** Where a bomb let go now would come down; null: none left, or not flying. */
  mark: { x: number; y: number; z: number } | null;
  warm: readonly Warm[];
  shots: Shot[];
  /** An enemy ball went through it. */
  shot: boolean;
  /** Down: how it came back, and the ship it is on. */
  how: Back | null;
  on: string | null;
  /** What it met as it came down. */
  met: Touched | null;
}

const alofts = new WeakMap<LifeStage, { on: Aloft | null; drops: Dropped[] }>();
/** The glider in the air now, or null; and its bombs falling. */
export const gliderOn = (stage: LifeStage): Aloft | null => alofts.get(stage)?.on ?? null;
export const dropsOn = (stage: LifeStage): readonly Dropped[] => alofts.get(stage)?.drops ?? [];

export interface GliderHost extends Pick<PilotHost, 'stage' | 'size' | 'height' | 'world' | 'towns' | 'ahead'> {
  /** Every hull but hers. */
  hulls(): readonly Hull[];
  /** Her ships out of harbour. */
  mine(): readonly Mine[];
  guns(): readonly Gun[];
  fires(): readonly { x: number; z: number }[];
  /** A bomb comes down here. */
  bomb(p: { x: number; y: number; z: number; dir: [number, number]; struck: Touched }): void;
  back(how: Back): void;
  /** The flight is over: the view goes home. `on`: the ship of hers it came down on. */
  home(on: string | null): void;
}
export interface GliderPilot {
  readonly on: Aloft | null;
  launch(from: { x: number; z: number; heading: number }, rail: { x: number; z: number }, way: number): void;
  /** Called home (Escape): her ship picks it up. False: it is not in the air. */
  recall(): boolean;
  step(dt: number, input: JobInput, was: EyePose | null, freed: boolean): EyePose | null;
  /** Every frame, flying or not. */
  tick(dt: number): void;
  stop(): void;
}

const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const turnTo = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;
const DEG = Math.PI / 180;
const NO_HANDS = { x: 0, y: 0, dx: 0, dy: 0, boost: false };

/** Columns from a point to the side of a ship. */
function aside(s: Mine, x: number, z: number): number {
  const a = s.heading * DEG, fx = -Math.sin(a), fz = -Math.cos(a), dx = x - s.x, dz = z - s.z;
  return Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - s.long / 2), Math.max(0, Math.abs(dz * fx - dx * fz) - s.beam / 2));
}

export function createGliderPilot(host: GliderHost): GliderPilot {
  const mine: { on: Aloft | null; drops: Dropped[] } = { on: null, drops: [] };
  alofts.set(host.stage, mine);
  const air: Air = airOver(host);
  let first: EyePose | null = null, last: EyePose | null = null, joinFrom: EyePose | null = null;
  let camYaw = 0, camPitch = 0, fov: number = RIDER.fov, roll = 0, clock = 0, pressed = true, sinceDrop = 9, looked = -9, away = false, lastShot = -9;
  const nextShot = new Map<string, number>();
  const land = (x: number, z: number): boolean => air.ground(Math.floor(x), Math.floor(z)) > 0;

  const stop = (): void => {
    if (!mine.on) return;
    const o = mine.on;
    mine.on = first = last = joinFrom = null;
    host.back(o.how ?? (o.shot ? 'shot' : 'sea'));
    host.home(o.on);
  };
  const to = (o: Aloft, phase: Aloft['phase']): void => void Object.assign(o, { phase, t: 0, mark: null });
  /** The guns that see it lay ahead of it, and miss by a little if it turns; one through its canvas brings it down. */
  const flak = (o: Aloft, dt: number): boolean => {
    const g = o.g, n = noseOf(g);
    let hit = false;
    o.shots = o.shots.filter((s) => {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (Math.hypot(s.x - g.x, s.y - g.y, s.z - g.z) < GUNS.hit) hit = true;
      return s.age < GUNS.life && s.y > SEA_Y;
    });
    if (o.phase !== 'flight' || g.age < GUNS.from) return hit;
    for (const q of host.guns()) {
      const d = Math.hypot(q.x - g.x, q.y - g.y, q.z - g.z);
      if (d > GUNS.reach || d < 3) continue;
      const due = nextShot.get(q.id);
      if (due === undefined || clock - due > 8) {
        nextShot.set(q.id, clock + Math.random() * GUNS.every * 0.7);
        continue;
      }
      if (clock < due || clock - lastShot < GUNS.between) continue;
      lastShot = clock;
      nextShot.set(q.id, clock + GUNS.every * (0.7 + 0.6 * Math.random()));
      const t = d / GUNS.speed, wide = () => (Math.random() + Math.random() - 1) * GUNS.wide;
      const dx = g.x + n[0] * g.speed * t + wide() - q.x, dy = g.y + n[1] * g.speed * t + wide() * 0.8 - q.y, dz = g.z + n[2] * g.speed * t + wide() - q.z, l = Math.hypot(dx, dy, dz) / GUNS.speed;
      o.shots.push({ x: q.x, y: q.y, z: q.z, vx: dx / l, vy: dy / l, vz: dz / l, age: 0 });
    }
    return hit;
  };
  const chase = (o: Aloft, dt: number): EyePose => {
    const g = o.g, k = 1 - Math.exp(-dt / 0.16), calm = airNow()?.calm !== false;
    // (Falling, the eye keeps its own way: it does not spin with it.)
    const spins = o.phase === 'fall' || o.phase === 'down';
    if (!spins) camYaw = (camYaw + turnTo(camYaw, g.heading) * k + 360) % 360;
    camPitch += ((spins ? -14 : g.pitch) - camPitch) * k;
    const fast = Math.max(0, (g.speed - GLIDE.easy) / (GLIDE.most - GLIDE.easy));
    fov += (RIDER.fov + (RIDER.wide - RIDER.fov) * fast - fov) * (1 - Math.exp(-dt / 0.35));
    roll += ((spins || calm ? 0 : (g.bank / DEG) * 0.32) - roll) * (1 - Math.exp(-dt / 0.2));
    const n = noseOf({ heading: camYaw, pitch: camPitch * 0.8 }), back = RIDER.back + 0.8 * fast;
    const x = g.x - n[0] * back, z = g.z - n[2] * back;
    const high = Math.max(0, g.y - SEA_Y), over = RIDER.over;
    let y = g.y - n[1] * back + Math.min(over.most, over.low + over.per * Math.max(0, high - over.from));
    y = Math.max(y, SEA_Y + 0.6, air.ground(Math.floor(x), Math.floor(z)) * CELL_H + 0.7);
    for (let i = 0; i < 24 && air.solid(x, y - 0.3, z); i++) y += 0.4;
    // (High up it looks further down: what she would bomb is in the picture.)
    const down = 8 + 9 * Math.min(1, high / 11);
    const [fx, , fz] = noseOf({ heading: g.heading, pitch: 0 });
    return { eye: [x, y, z], yaw: camYaw, pitch: camPitch * 0.8 - down, fov, roll, stream: [g.x + fx * 26, g.z + fz * 26, 0] };
  };
  const joined = (pose: EyePose, k: number): EyePose => {
    const f = joinFrom;
    if (!f || k >= 1) return pose;
    return {
      ...pose,
      eye: [0, 1, 2].map((i) => f.eye[i]! + (pose.eye[i]! - f.eye[i]!) * k) as [number, number, number],
      yaw: f.yaw + turnTo(f.yaw, pose.yaw) * k,
      pitch: f.pitch + (pose.pitch - f.pitch) * k,
      fov: f.fov + (pose.fov - f.fov) * k,
      roll: (pose.roll ?? 0) * k,
    };
  };
  const down = (o: Aloft, met: Touched | null, ship: Mine | null): void => {
    o.met = met;
    o.on = ship?.key ?? null;
    o.how = ship ? 'ship' : o.shot ? 'shot' : 'sea';
    to(o, 'down');
  };

  return {
    get on() {
      return mine.on;
    },
    launch(from, rail, way) {
      const g = lofted(rail.x, RIDER.y, rail.z, way);
      mine.on = { phase: 'launch', t: 0, from: { ...from }, g, bombs: GLIDER.bombs, mark: null, warm: [], shots: [], shot: false, how: null, on: null, met: null };
      first = last = joinFrom = null;
      camYaw = way;
      camPitch = 12;
      fov = RIDER.fov;
      roll = 0;
      pressed = true;
      away = false;
      sinceDrop = 9;
      looked = lastShot = -9;
      nextShot.clear();
      const [fx, , fz] = noseOf({ heading: way, pitch: 0 }), at = { x: g.x + fx * 30, z: g.z + fz * 30 };
      host.ahead(at.x, at.z, 40);
      // (A cloud a little off its line, close enough to go past: not where less is to move.)
      if (airNow()?.calm === false) hangCloud({ x: g.x + fx * 27 - fz * 15, y: SEA_Y + 17, z: g.z + fz * 27 + fx * 15 });
    },
    recall() {
      if (!mine.on) return false;
      if (mine.on.phase !== 'down') stop();
      return true;
    },
    stop,
    tick(dt) {
      if (!mine.drops.length) return;
      air.hulls = host.hulls();
      mine.drops = mine.drops.filter((d) => {
        d.t += dt;
        const n = Math.max(1, Math.ceil(dt / 0.02));
        for (let i = 0; i < n; i++) {
          const met = bombOn(d.b, air, dt / n);
          if (!met) continue;
          host.bomb({ x: d.b.x, y: Math.max(SEA_Y, d.b.y), z: d.b.z, dir: d.dir, struck: met });
          return false;
        }
        return d.t < 9;
      });
    },
    step(dt, input, was, freed) {
      const o = mine.on;
      if (!o) return null;
      const g = o.g;
      clock += dt;
      o.t += dt;
      sinceDrop += dt;
      if (o.phase === 'launch') {
        first ??= was;
        if (!first) return chase(o, dt);
        const { back, up, pitch, side } = RIDER.dip, [nx, , nz] = noseOf({ heading: g.heading, pitch: 0 }), k = smooth(o.t / RIDER.launch);
        const at = [g.x - nx * back - nz * side, SEA_Y + up, g.z - nz * back + nx * side];
        last = {
          ...first,
          eye: [0, 1, 2].map((i) => first!.eye[i]! + (at[i]! - first!.eye[i]!) * k) as [number, number, number],
          yaw: first.yaw + turnTo(first.yaw, g.heading) * k,
          pitch: first.pitch + (pitch - first.pitch) * k,
          fov: first.fov + (RIDER.fov - first.fov) * k,
        };
        if (o.t >= RIDER.launch) {
          to(o, 'flight');
          joinFrom = last;
        }
        return last;
      }
      if (o.phase === 'flight') {
        air.hulls = host.hulls();
        if (clock - looked > 0.5) {
          looked = clock;
          o.warm = warmNear(g.x, g.z, RIDER.sees, air.ground, host.towns(), host.fires());
          const [fx, , fz] = noseOf({ heading: g.heading, pitch: 0 });
          host.ahead(g.x + fx * 30, g.z + fz * 30, 40);
        }
        const hands = o.t < 0.3 ? NO_HANDS : { x: input.moveX, y: input.moveY, dx: input.dx, dy: input.dy, boost: false };
        const met = glideOn(g, hands, air, risesAt(g.x, g.y, g.z, o.warm, land(g.x, g.z)), dt);
        const shot = flak(o, dt);
        // A click lets one go (one that only took the freed mouse back does not; a finger's tap does).
        const press = !!input.button && !freed, click = (press && !pressed) || !!input.click;
        pressed = !!input.button || freed;
        if (click && o.bombs > 0 && sinceDrop > RIDER.drops && o.t > 0.3 && !met) {
          o.bombs--;
          sinceDrop = 0;
          const [fx, , fz] = noseOf({ heading: g.heading, pitch: 0 });
          mine.drops.push({ b: letGo(g), t: 0, dir: [fx, fz] });
        }
        o.mark = o.bombs > 0 ? wouldLand(g, air) : null;
        last = joined(chase(o, dt), smooth(o.t / RIDER.join));
        const ships = host.mine();
        const near = ships.map((s) => ({ s, d: aside(s, g.x, g.z) })).sort((a, b) => a.d - b.d)[0];
        away ||= !near || near.d > RIDER.land.off || Math.hypot(g.x - o.from.x, g.z - o.from.z) > RIDER.land.off * 2;
        if (away && near && near.d < RIDER.land.near && g.y < SEA_Y + RIDER.land.high) {
          joinFrom = last;
          down(o, null, near.s);
        } else if (shot || met === 'block' || met === 'hull') {
          o.shot = shot;
          o.met = met;
          joinFrom = last;
          to(o, 'fall');
        } else if (met) {
          joinFrom = last;
          down(o, met, null);
        }
        return last;
      }
      if (o.phase === 'fall') {
        // It turns and sways and sinks, its way lost.
        g.speed *= Math.exp(-dt * 1.6);
        g.heading = (g.heading + 210 * dt) % 360;
        g.pitch += (-18 + 16 * Math.sin(o.t * 5.2) - g.pitch) * Math.min(1, dt * 5);
        g.bank += (0.55 * Math.sin(o.t * 4.1) - g.bank) * Math.min(1, dt * 5);
        const drift = noseOf({ heading: camYaw, pitch: 0 }), sink = Math.min(7.5, 1.5 + o.t * 6);
        // (Off a wall it drops back the way it came.)
        const on = o.met ? -1.2 : 2.4;
        if (!air.solid(g.x + drift[0] * on * dt, g.y, g.z + drift[2] * on * dt)) {
          g.x += drift[0] * on * dt;
          g.z += drift[2] * on * dt;
        }
        g.y -= sink * dt;
        flak(o, dt);
        const met = touches({ ...air, hulls: [] }, g.x, g.y, g.z);
        last = joined(chase(o, dt), smooth(o.t / 0.4));
        if ((met && o.t > 0.25) || o.t > 6) {
          joinFrom = null;
          down(o, met ?? 'sea', null);
        }
        return last;
      }
      // Down: carried on by her ship's deck, or rocking on the water.
      const ship = o.on ? host.mine().find((s) => s.key === o.on) : null, k = 1 - Math.exp(-dt / 0.22);
      flak(o, dt);
      if (ship) {
        const a = ship.heading * DEG, aft = ship.long * 0.16;
        g.x += (ship.x + Math.sin(a) * aft - g.x) * k;
        g.z += (ship.z + Math.cos(a) * aft - g.z) * k;
        g.y += (RIDER.y + 0.5 * (1 - smooth(o.t / 0.8)) - g.y) * k;
      } else {
        const [fx, , fz] = noseOf({ heading: g.heading, pitch: 0 }), run = g.speed * dt;
        if (!touches(air, g.x + fx * run, g.y + 0.6, g.z + fz * run)) {
          g.x += fx * run;
          g.z += fz * run;
        }
        const floor = Math.max(SEA_Y, air.ground(Math.floor(g.x), Math.floor(g.z)) * CELL_H);
        if (o.met !== 'block') g.y += (floor + 0.32 + (floor > SEA_Y ? 0 : 0.05 * Math.sin(o.t * 4)) - g.y) * k;
      }
      g.speed *= Math.exp(-dt * 3.2);
      g.pitch += (0 - g.pitch) * k;
      g.bank += ((ship || o.met === 'land' ? 0 : 0.07 * Math.sin(o.t * 3)) - g.bank) * k;
      last = joined(chase(o, dt), 1);
      if (o.t > (ship ? RIDER.deck : RIDER.sea)) {
        const eye = last;
        stop();
        return eye;
      }
      return last;
    },
  };
}
