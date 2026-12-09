// Sailing (design 8.3), pure: a boat on the sea, its helm, its sails, the wind and the land. Owner: Voyage.
//
//   steer      −1 to 1 (A/D, the arrows, a drag, the stick): the boat turns, quicker the faster she goes,
//              never not at all, so a becalmed boat can still be pointed away from a shore
//   sail       three settings, furled, half, full: speed = the ship's speed × setting × (0.55 + 0.45 ×
//              how far downwind she points). No tacking rule, no capsizing.
//   way        she gathers way and loses it over a couple of seconds, not at once
//   land       looked for ahead: she slows as a shore nears and comes to rest a hull's length off it,
//              gently. Nothing is ever hit hard. Turned away, she sails on
//   waters     outside the waters she is fit for she crawls (the crew point home: the voyage's)
//   autopilot  "Sail there": she steers herself toward a point at four times speed, round what is ahead
//
// Positions are sea columns (SeaPos); headings are CameraPose.yaw's (0 north, 90 west).

import type { SeaPos, ShipKind } from '../api';
import { directionOf, SHIP_KINDS } from '../ships';

export type SailSetting = 0 | 1 | 2;
/** How much of her speed each setting gives: furled, half, full. */
export const SAIL_SET: readonly number[] = [0, 0.5, 1];

export const HELM = {
  /** Degrees a second at full way, and the least turn, when barely moving. */
  turn: 46,
  minTurn: 16,
  /** How quickly she gathers or loses way (1/s). */
  accel: 0.7,
  /** Columns from her middle to where her hull would touch: she rests this far off land. */
  hull: 1.4,
  /** How hard she can lose way before a shore (columns/s²): she sees it in time to stop at this. */
  brake: 2,
  /** Outside her waters, this much of her speed. */
  crawl: 0.18,
  /** "Sail there" goes this many times faster. */
  auto: 4,
  /** Columns a second she drops back, stern first, when pinned bow-on with no room to turn. */
  sternway: 0.8,
  /** The longest step (s): a long frame is cut into steps no longer than this. */
  step: 1 / 30,
} as const;

export interface Boat {
  pos: SeaPos;
  heading: number;
  /** Columns a second, now. */
  speed: number;
  sail: SailSetting;
}

/** The wind as the town has it: the way it blows toward, and how hard (0–1.2). */
export interface SeaWind {
  dirX: number;
  dirZ: number;
  strength: number;
}

/** What is solid to a hull at a sea column: land, or anything built at the water's level (a dock). */
export type Solid = (sx: number, sz: number) => boolean;

export interface HelmInput {
  /** −1 hard to port (left) … 1 hard to starboard (right). */
  steer: number;
}

/** 0.55 into the wind … 1 dead before it (design 8.3). */
export function windFactor(heading: number, wind: SeaWind): number {
  const [dx, dz] = directionOf(heading);
  const len = Math.hypot(wind.dirX, wind.dirZ) || 1;
  const downwind = (1 + (dx * wind.dirX + dz * wind.dirZ) / len) / 2;
  return 0.55 + 0.45 * downwind;
}

/** The speed she makes for: her kind's, by sail, wind, waters and the autopilot. */
export function targetSpeed(kind: ShipKind, boat: Boat, wind: SeaWind, fit: boolean, auto: boolean): number {
  return SHIP_KINDS[kind].speed * SAIL_SET[boat.sail]! * windFactor(boat.heading, wind) * (fit ? 1 : HELM.crawl) * (auto ? HELM.auto : 1);
}

/**
 * Columns of open water straight ahead of her middle, up to `max`, looked along her line and either side
 * of it (half a column out). A line that starts in something (her hull grazing a shore) is not counted, so
 * she can always be sailed off.
 */
export function clearAhead(solid: Solid, pos: SeaPos, heading: number, max: number, halfBeam = 0.5): number {
  const [dx, dz] = directionOf(heading);
  const px = -dz * halfBeam, pz = dx * halfBeam;
  const lines = [0, 1, -1].filter((k) => !solid(pos.sx + px * k, pos.sz + pz * k));
  if (!lines.includes(0)) return max;
  for (let d = 0.25; d <= max; d += Math.max(0.25, d / 40)) {
    const x = pos.sx + dx * d, z = pos.sz + dz * d;
    for (const k of lines) if (solid(x + px * k, z + pz * k)) return d;
  }
  return max;
}

/**
 * Her hull's size on the water, columns (length overall, beam): the sea view's own ships (a skiff is the
 * harbour's sailboat, the cog and galleon the harbour's hulls).
 */
export const HULL: Readonly<Record<ShipKind, readonly [length: number, beam: number]>> = {
  skiff: [0.95, 0.35],
  cog: [3.9, 1.5],
  galleon: [5.5, 1.5],
};

/** Points of her hull's footprint at a pose, taken in a little (the rounded bow and stern): what may not be solid. */
export function hullPoints(kind: ShipKind, pos: SeaPos, heading: number): [number, number][] {
  const [L, B] = HULL[kind];
  const [fx, fz] = directionOf(heading);
  const out: [number, number][] = [];
  for (let a = -0.5; a <= 0.5001; a += 0.125) for (const b of [-0.5, 0, 0.5]) out.push([pos.sx + fx * a * L * 0.9 + fz * b * B * 0.85, pos.sz + fz * a * L * 0.9 - fx * b * B * 0.85]);
  return out;
}

/** Her whole hull at a pose touches nothing solid. */
export function hullFits(solid: Solid, kind: ShipKind, pos: SeaPos, heading: number): boolean {
  return hullPoints(kind, pos, heading).every(([x, z]) => !solid(x, z));
}

/** True when the water round `pos` (a disc of radius r) touches nothing solid. */
export function hullClear(solid: Solid, pos: SeaPos, r = HELM.hull * 0.6): boolean {
  if (solid(pos.sx, pos.sz)) return false;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    if (solid(pos.sx + Math.cos(a) * r, pos.sz + Math.sin(a) * r)) return false;
  }
  return true;
}

/**
 * Moves her on by `dt` seconds. Returns how much a shore is holding her back (0 free, 1 at rest against
 * it), for the voyage's hints and the autopilot.
 */
export function stepBoat(boat: Boat, kind: ShipKind, input: HelmInput, wind: SeaWind, solid: Solid, dt: number, opts: StepOptions = { fit: true }): number {
  let held = 0;
  const t = Math.max(0, Math.min(0.25, dt));
  const n = Math.max(1, Math.ceil(t / HELM.step - 1e-9));
  for (let i = 0; i < n; i++) held = tick(boat, kind, input, wind, solid, t / n, opts);
  return held;
}

export interface StepOptions {
  /** She is in waters she is fit for. */
  fit: boolean;
  /** "Sail there": four times speed, and she turns four times as fast (the whole voyage runs quicker). */
  auto?: boolean;
  /** The most she may make just now (the autopilot slows for a turn at a waypoint). */
  cap?: number;
}

function tick(boat: Boat, kind: ShipKind, input: HelmInput, wind: SeaWind, solid: Solid, dt: number, opts: StepOptions): number {
  const top = SHIP_KINDS[kind].speed * (opts.auto ? HELM.auto : 1);
  const way = Math.min(1, Math.abs(boat.speed) / Math.max(0.1, top));
  const rate = (HELM.minTurn + (HELM.turn - HELM.minTurn) * way) * (opts.auto ? HELM.auto : 1);
  const steer = Math.max(-1, Math.min(1, input.steer));
  const turned = (((boat.heading - steer * rate * dt) % 360) + 360) % 360;
  // She turns only where her hull has room to swing (else her bow or stern would sweep through a dock).
  if (hullFits(solid, kind, boat.pos, turned) || !hullFits(solid, kind, boat.pos, boat.heading)) boat.heading = turned;
  else if (steer !== 0 && Math.abs(boat.speed) < 0.3) {
    // Her bow against a shore and no room to swing either way: she drops back a little, stern first, until
    // she has. (Pinned bow-on, she could neither turn nor sail, and "Sail there" sat there for good.)
    const [bx, bz] = directionOf(boat.heading);
    const back = { sx: boat.pos.sx - bx * HELM.sternway * dt, sz: boat.pos.sz - bz * HELM.sternway * dt };
    if (hullFits(solid, kind, back, boat.heading)) boat.pos = back;
  }
  // Land ahead caps her speed at what she can still stop in, at her brake, a hull's length off it.
  // Her bow is half her length ahead of her middle: she stops with it clear.
  const bow = HULL[kind][0] / 2 + 0.25;
  const look = bow + (top * top) / (2 * HELM.brake) + 1;
  const ahead = clearAhead(solid, boat.pos, boat.heading, look, HULL[kind][1] / 2);
  const stop = Math.sqrt(2 * HELM.brake * Math.max(0, ahead - bow));
  const goal = Math.min(targetSpeed(kind, boat, wind, opts.fit, !!opts.auto), opts.cap ?? Infinity);
  const k = 1 - Math.exp(-HELM.accel * (opts.auto ? 2 : 1) * dt);
  boat.speed += (goal - boat.speed) * k;
  // The shore's cap comes on smoothly (she may lose way four times her brake, so she keeps to it).
  if (boat.speed > stop) boat.speed = Math.max(stop, boat.speed - HELM.brake * 4 * dt);
  if (boat.speed < 0.01 && goal === 0) boat.speed = 0;
  const room = Math.min(1, stop / Math.max(0.1, top));
  const [dx, dz] = directionOf(boat.heading);
  const next = { sx: boat.pos.sx + dx * boat.speed * dt, sz: boat.pos.sz + dz * boat.speed * dt };
  if (hullFits(solid, kind, next, boat.heading) || !hullFits(solid, kind, boat.pos, boat.heading)) boat.pos = next;
  else {
    // Her side grazes a shore: she slides along it, her bow swinging off toward the open side, a little
    // way lost; only head on does she stop.
    let slid = false;
    for (const off of [25, -25, 50, -50]) {
      const [sx, sz] = directionOf(boat.heading + off);
      const step = { sx: boat.pos.sx + sx * boat.speed * dt, sz: boat.pos.sz + sz * boat.speed * dt };
      const turned = (((boat.heading + Math.sign(off) * Math.min(Math.abs(off), 60 * dt)) % 360) + 360) % 360;
      if (!hullFits(solid, kind, step, turned)) continue;
      boat.pos = step;
      boat.heading = turned;
      boat.speed *= 1 - Math.min(1, 1.5 * dt);
      slid = true;
      break;
    }
    if (!slid) boat.speed = 0;
  }
  return 1 - room;
}

/**
 * The autopilot's steer toward a point: straight at it when the way is clear, otherwise toward whichever
 * side (within 70 degrees) has the longer clear water, so she works round an island in the way.
 */
export function steerToward(boat: Boat, target: SeaPos, solid: Solid): number {
  const want = (Math.atan2(-(target.sx - boat.pos.sx), -(target.sz - boat.pos.sz)) * 180) / Math.PI;
  // Far enough ahead to stop or turn in at the speed she is making.
  const far = Math.min(HELM.hull + 10 + (boat.speed * boat.speed) / (2 * HELM.brake), Math.hypot(target.sx - boat.pos.sx, target.sz - boat.pos.sz));
  let best = want, bestScore = -Infinity;
  for (const off of [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 130, -130]) {
    const h = want + off;
    const clear = clearAhead(solid, boat.pos, h, far);
    if (clear >= far - 1e-9) return turnBy(boat.heading, h);
    const score = clear - Math.abs(off) * 0.02;
    if (score > bestScore) {
      bestScore = score;
      best = h;
    }
  }
  return turnBy(boat.heading, best);
}

/** A steer (−1 … 1) that turns `from` toward `to`, eased near it. */
function turnBy(from: number, to: number): number {
  const d = ((((to - from) % 360) + 540) % 360) - 180; // + is to port (heading grows to the left)
  return Math.max(-1, Math.min(1, -d / 25));
}
