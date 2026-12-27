// The missile's flight (Fighting 36): a nose that is aimed, a speed that never stops, and the thing it touches. Pure.
// Owner: Sea.
//
// Derek, 2026-12-24: "You have constant velocity, and you use WASD to aim the nose of your missile". W and S lift and drop
// the nose, A and D turn it, the mouse aims it too, Shift or Space burns harder. It answers in a tenth of a second
// (FLIGHT.answer) and leans into a turn. A shallow dive to the sea skims the waves instead of ending in them.

import { CELL_H, SEA_Y } from '@/core/grid';

const DEG = Math.PI / 180;

export const FLIGHT = {
  /** Columns a second: cruising, and burning harder; seconds to change between them. */
  speed: 46,
  boost: 76,
  gather: 0.35,
  /** (Derek, 2026-12-25: "even MORE explosive") Out of the climb it is hurled past its top speed until this age, then eases to cruising; a boost's own gather. */
  kick: { speed: 94, until: 1.15, gather: 0.15 },
  surge: 0.2,
  /** A sonic boom as its speed passes `at`; the next only once it has dropped under `again`. */
  boom: { at: 69, again: 55 },
  /** Degrees a second the nose turns and lifts at full stick, and the seconds it takes to answer. */
  turn: 98,
  lift: 78,
  answer: 0.085,
  /** Degrees a pixel of the mouse's movement, and the most it turns a second. */
  mouse: 0.11,
  mouseMost: 150,
  /** The steepest the nose goes (degrees), and how far it leans at a full turn (radians). */
  steepest: 80,
  bank: 1.05,
  /** Seconds of fuel (boost burns it faster), then the nose drops this many degrees a second. */
  fuel: 14,
  thirst: 1.5,
  drop: 46,
  /** Skimming: a dive shallower than this (degrees) levels out this high over the water (world units). */
  shallow: 24,
  skim: 0.42,
  /** The climb out of the water: seconds, and the nose's slope as it breaks the surface. */
  climb: 0.62,
  rise: 70,
  /** The world's edge turns it back from this many columns in. */
  edge: 34,
  high: 60,
  /** Half its thickness (columns): what it touches. */
  thick: 0.16,
  /** (Fighting 41) How far it throws its own nose about (degrees a second): the missile flies true. */
  wobble: 0,
} as const;

type Loose<T> = { readonly [K in keyof T]: T[K] extends number ? number : Loose<T[K]> };
/** How a thing flies: the missile's numbers above, or a smaller thing's own (Fighting 41: ../firework/tune.ts). */
export type Tune = Loose<typeof FLIGHT>;

export interface Hull {
  x: number;
  z: number;
  /** Degrees, the boat's convention. */
  heading: number;
  long: number;
  beam: number;
  /** How high it stands solid (world units over the sea): masts and sails above are flown between. */
  tall: number;
}

/** What it flies through. */
export interface Air {
  size: number;
  /** The land's height at a column (levels; 0 the sea). */
  ground(x: number, z: number): number;
  /** Something stands at this point (world columns and units). */
  solid(x: number, y: number, z: number): boolean;
  hulls: readonly Hull[];
}

export interface Hands {
  /** −1 to 1: right, and nose up. */
  x: number;
  y: number;
  /** The mouse's movement this frame (pixels: right, down). */
  dx: number;
  dy: number;
  boost: boolean;
}

export interface Flight {
  how: Tune;
  x: number;
  y: number;
  z: number;
  /** Degrees: 0 north, 90 west (the eye's); nose up; radians of lean, right wing down positive. */
  heading: number;
  pitch: number;
  bank: number;
  /** How fast the nose moves now (degrees a second). */
  turning: number;
  lifting: number;
  speed: number;
  fuel: number;
  age: number;
  boosting: boolean;
  /** Columns flown; its sonic booms, and its age at the last; whether the next may come. */
  way: number;
  booms: number;
  boomAt: number;
  under: boolean;
  /** Skimming the water now, and how hard the edge turns it (0 to 1). */
  skims: boolean;
  edge: number;
}

export function launched(x: number, z: number, heading: number, how: Tune = FLIGHT, y = SEA_Y - 0.4): Flight {
  return { how, x, y, z, heading, pitch: how.rise, bank: 0, turning: 0, lifting: 0, speed: 9, fuel: how.fuel, age: 0, boosting: false, way: 0, booms: 0, boomAt: -9, under: true, skims: false, edge: 0 };
}

/** The way it points. */
export function noseOf(f: Pick<Flight, 'heading' | 'pitch'>): [number, number, number] {
  const h = f.heading * DEG, p = f.pitch * DEG;
  return [-Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p)];
}

const turnTo = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;
const held = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

export type Touched = 'sea' | 'land' | 'block' | 'hull';

/** What a point touches, or null: open air. */
export function touches(air: Air, x: number, y: number, z: number): Touched | null {
  const cx = Math.floor(x), cz = Math.floor(z), t = FLIGHT.thick;
  const land = air.ground(cx, cz);
  if (y - t < land * CELL_H && land > 0) return 'land';
  if (air.solid(x, y, z)) return 'block';
  if (y < SEA_Y + 0.05) return 'sea';
  for (const h of air.hulls) {
    if (y > SEA_Y + h.tall) continue;
    const dx = x - h.x, dz = z - h.z;
    if (Math.abs(dx) + Math.abs(dz) > h.long + h.beam) continue;
    const a = h.heading * DEG, fx = -Math.sin(a), fz = -Math.cos(a);
    if (Math.abs(dx * fx + dz * fz) <= h.long / 2 + t && Math.abs(dz * fx - dx * fz) <= h.beam / 2 + t) return 'hull';
  }
  return null;
}

/** Seconds until it touches something, flying straight on; Infinity within `reach` seconds: nothing. */
export function until(f: Flight, air: Air, reach: number): number {
  const [nx, ny, nz] = noseOf(f), far = f.speed * reach;
  for (let d = 0.4; d <= far; d += 0.4) {
    const what = touches(air, f.x + nx * d, f.y + ny * d, f.z + nz * d);
    if (what && !(what === 'sea' && f.fuel > 0 && f.pitch > -f.how.shallow)) return d / Math.max(1, f.speed);
  }
  return Infinity;
}

/** Flies it on by `dt` seconds, in place. What it touched, and it stands there; null: it flies on. */
export function flyOn(f: Flight, hands: Hands, air: Air, dt: number): Touched | null {
  if (!(dt > 0)) return null;
  const how = f.how;
  f.age += dt;
  const climbing = f.age < how.climb;
  f.boosting = hands.boost && f.fuel > 0 && !climbing;
  f.fuel = Math.max(0, f.fuel - dt * (f.boosting ? how.thirst : 1));
  const dry = f.fuel <= 0;
  const kicked = !climbing && !dry && f.age < how.kick.until;
  const want = kicked ? how.kick.speed : f.boosting ? how.boost : how.speed;
  f.speed += (want - f.speed) * Math.min(1, dt / (kicked ? how.kick.gather : f.boosting ? how.surge : how.gather));
  if (f.under && f.speed > how.boom.at) {
    f.under = false;
    f.booms++;
    f.boomAt = f.age;
  } else if (f.speed < how.boom.again) f.under = true;
  // The nose: it answers the hand within a tenth of a second, and no quicker, so it has a little weight.
  const k = 1 - Math.exp(-dt / how.answer);
  const byMouse = 1 / dt * how.mouse;
  let turning = -hands.x * how.turn - held(hands.dx * byMouse, how.mouseMost);
  let lifting = hands.y * how.lift - held(hands.dy * byMouse, how.mouseMost);
  if (how.wobble && !climbing) {
    turning += how.wobble * (Math.sin(f.age * 9.1) + 0.6 * Math.sin(f.age * 15.7 + 1));
    lifting += how.wobble * 0.7 * Math.sin(f.age * 11.3 + 2);
  }
  if (climbing) {
    // Out of the water it noses over by itself; the hands come in as it does.
    const own = f.age / how.climb;
    turning *= own;
    lifting = lifting * own - (how.rise - 2) / how.climb;
  }
  if (dry) lifting = Math.min(lifting, 0) * 0.4 - how.drop;
  // The edge of the world: a gentle turn back to the middle, stronger the nearer.
  const in_ = Math.min(f.x, f.z, air.size - f.x, air.size - f.z);
  f.edge = Math.max(0, Math.min(1, 1 - in_ / how.edge));
  if (f.edge > 0) {
    const home = (Math.atan2(-(air.size / 2 - f.x), -(air.size / 2 - f.z)) * 180) / Math.PI;
    const off = turnTo(f.heading, home);
    if (Math.abs(off) > 50) turning = turning * (1 - f.edge) + Math.sign(off) * how.turn * 1.5 * Math.min(1, f.edge * 2);
  }
  if (f.y > how.high * 0.8 && f.pitch > 0) lifting -= (f.pitch * 3 * (f.y - how.high * 0.8)) / (how.high * 0.2);
  f.turning += (turning - f.turning) * k;
  f.lifting += (lifting - f.lifting) * k;
  f.heading = (((f.heading + f.turning * dt) % 360) + 360) % 360;
  f.pitch = held(f.pitch + f.lifting * dt, how.steepest);
  const lean = held(-f.turning / how.turn, 1.25) * how.bank;
  f.bank += (lean - f.bank) * (1 - Math.exp(-dt / 0.12));
  // A shallow dive to the sea levels out over it: she skims.
  f.skims = false;
  if (!dry && !climbing && f.pitch > -how.shallow && air.ground(Math.floor(f.x), Math.floor(f.z)) === 0) {
    const over = f.y - SEA_Y - how.skim;
    if (f.pitch < 0) {
      const least = -Math.max(0, over) * 9;
      if (f.pitch < least) {
        f.pitch += (least - f.pitch) * (1 - Math.exp(-dt / 0.05));
        f.lifting = Math.max(0, f.lifting);
      }
    }
    if (over < 0) f.y += -over * Math.min(1, dt * 14);
    f.skims = over < 0.55;
  }
  // On, in steps smaller than anything it could pass through.
  const [nx, ny, nz] = noseOf(f), way = f.speed * dt, n = Math.max(1, Math.ceil(way / 0.3));
  f.way += way;
  for (let i = 0; i < n; i++) {
    f.x += (nx * way) / n;
    f.y += (ny * way) / n;
    f.z += (nz * way) / n;
    if (f.skims && f.y < SEA_Y + 0.2) f.y = SEA_Y + 0.2;
    if (climbing && f.age < 0.35) continue;
    const what = touches(air, f.x, f.y, f.z);
    if (what) return what;
  }
  return null;
}

/** How near something stands to its sides or over it (0: nothing near, 1: right beside it): what makes the whoosh. */
export function passing(f: Flight, air: Air): number {
  const h = f.heading * DEG, rx = Math.cos(h), rz = -Math.sin(h);
  const at = (x: number, y: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (air.ground(cx, cz) * CELL_H > y && air.ground(cx, cz) > 0) return true;
    if (air.solid(x, y, z)) return true;
    return false;
  };
  for (const d of [1, 1.8, 2.6]) for (const [s, u] of [[1, 0], [-1, 0], [0, 1]] as const) if (at(f.x + rx * d * s, f.y + d * u, f.z + rz * d * s)) return 1.25 - d * 0.3;
  for (const o of air.hulls) if (f.y < SEA_Y + 6 && Math.hypot(o.x - f.x, o.z - f.z) < o.long / 2 + 1.6) return 0.8;
  return 0;
}
