// How the glider flies (Fighting 41). Pure. Owner: Fighting.
//
// It has no engine: height and speed are one purse. Nose down, height becomes speed; nose up, speed becomes height, and
// too slow the nose falls by itself. The air takes a little all the time, the quicker the more, so from her deck it stays
// up about a minute; warm air (./lift.ts) gives it back. The hands are the missile's (../missile/flight.ts `Hands`).

import { SEA_Y } from '@/core/grid';
import { touches, type Air, type Hands, type Touched } from '../missile/flight';

export const GLIDE = {
  /** Columns a second off the catapult, and its nose then (degrees); the pace it settles at; the most a dive gives. */
  shot: 21,
  rise: 40,
  easy: 11,
  most: 27,
  /** Height for speed (units a second a second, straight down). */
  pull: 11,
  /** What the air takes at its easy pace (columns a second a second), and it always sinks this much (units a second). */
  drag: 0.16,
  sink: 0.12,
  /** Under this it stalls: the nose falls this fast (degrees a second). */
  stall: 6.8,
  falls: 46,
  /** The nose: degrees a second at full stick, how soon it answers, and how it eases back to `trim` with no hand on it. */
  turn: 82,
  lift: 62,
  answer: 0.16,
  trim: -1.5,
  ease: 0.7,
  mouse: 0.09,
  mouseMost: 110,
  up: 52,
  down: 62,
  bank: 0.95,
  /** The highest it goes; the world's edge turns it back from this many columns in. */
  high: 40,
  edge: 34,
} as const;

export interface Glide {
  x: number;
  y: number;
  z: number;
  /** Degrees: 0 north, 90 west; nose up; radians of lean, right wing down positive. */
  heading: number;
  pitch: number;
  bank: number;
  speed: number;
  turning: number;
  lifting: number;
  age: number;
  /** The warm air it is in (units a second). */
  warm: number;
  /** Too slow: its nose is falling. */
  stalls: boolean;
}

const DEG = Math.PI / 180;
const held = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
const turnTo = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

export const lofted = (x: number, y: number, z: number, heading: number): Glide => ({ x, y, z, heading, pitch: GLIDE.rise, bank: 0, speed: GLIDE.shot, turning: 0, lifting: 0, age: 0, warm: 0, stalls: false });

/** Flies it on by `dt` seconds, in place, in air rising `warm` units a second. What it touched, or null. */
export function glideOn(g: Glide, hands: Hands, air: Air, warm: number, dt: number): Touched | null {
  if (!(dt > 0)) return null;
  g.age += dt;
  g.warm += (warm - g.warm) * Math.min(1, dt * 3);
  // (Slow, it answers less.)
  const grip = Math.min(1, 0.35 + (0.65 * g.speed) / GLIDE.easy), mouse = GLIDE.mouse / dt;
  let turning = (-hands.x * GLIDE.turn - held(hands.dx * mouse, GLIDE.mouseMost)) * grip;
  let lifting = (hands.y * GLIDE.lift - held(hands.dy * mouse, GLIDE.mouseMost)) * grip;
  if (Math.abs(hands.y) < 0.08 && Math.abs(hands.dy) < 0.5) lifting += (GLIDE.trim - g.pitch) * GLIDE.ease * Math.min(1, g.age / 1.2);
  g.stalls = g.speed < GLIDE.stall && g.pitch > -30;
  if (g.stalls) lifting = Math.min(lifting, 0) - GLIDE.falls * Math.min(1, (GLIDE.stall - g.speed) / 1.2 + 0.25);
  // The edge of the world: a gentle turn back to the middle.
  const in_ = Math.min(g.x, g.z, air.size - g.x, air.size - g.z), edge = Math.max(0, Math.min(1, 1 - in_ / GLIDE.edge));
  if (edge > 0) {
    const off = turnTo(g.heading, Math.atan2(-(air.size / 2 - g.x), -(air.size / 2 - g.z)) / DEG);
    if (Math.abs(off) > 50) turning = turning * (1 - edge) + Math.sign(off) * GLIDE.turn * Math.min(1, edge * 2);
  }
  const k = 1 - Math.exp(-dt / GLIDE.answer);
  g.turning += (turning - g.turning) * k;
  g.lifting += (lifting - g.lifting) * k;
  g.heading = (((g.heading + g.turning * dt) % 360) + 360) % 360;
  g.pitch = Math.max(-GLIDE.down, Math.min(GLIDE.up, g.pitch + g.lifting * dt));
  g.bank += (held(-g.turning / GLIDE.turn, 1.15) * GLIDE.bank - g.bank) * (1 - Math.exp(-dt / 0.18));
  const p = g.pitch * DEG, h = g.heading * DEG;
  g.speed += (-GLIDE.pull * Math.sin(p) - GLIDE.drag * (g.speed / GLIDE.easy) ** 2 * (1 + 0.5 * Math.abs(g.turning) / GLIDE.turn)) * dt;
  g.speed = Math.max(3.5, Math.min(GLIDE.most, g.speed));
  let climb = g.warm - GLIDE.sink;
  if (g.y > GLIDE.high * 0.85) climb = Math.min(climb, 0) - (g.y - GLIDE.high * 0.85) * 0.4;
  const way = g.speed * dt, n = Math.max(1, Math.ceil(way / 0.3));
  for (let i = 0; i < n; i++) {
    g.x += (-Math.sin(h) * Math.cos(p) * way) / n;
    g.y += (Math.sin(p) * way + climb * dt) / n;
    g.z += (-Math.cos(h) * Math.cos(p) * way) / n;
    if (g.age < 0.6) continue;
    const what = touches(air, g.x, g.y, g.z);
    if (what) return what;
  }
  return null;
}

/** A bomb is thrown on ahead, at so much of the glider's way (and at least so fast): it bursts before her eyes, not under her. */
export const BOMB = { falls: 26, keeps: 1.9, least: 20 } as const;
export interface Bomb {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}
export function letGo(g: Glide): Bomb {
  const p = g.pitch * DEG, h = g.heading * DEG, v = Math.max(BOMB.least, g.speed * BOMB.keeps);
  return { x: g.x, y: g.y - 0.5, z: g.z, vx: -Math.sin(h) * Math.cos(p) * v, vy: Math.min(0, Math.sin(p) * v * 0.7), vz: -Math.cos(h) * Math.cos(p) * v };
}
/** On by `dt`. What it came down on, or null. */
export function bombOn(b: Bomb, air: Air, dt: number): Touched | null {
  b.vy -= BOMB.falls * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  return b.y < SEA_Y ? 'sea' : touches(air, b.x, b.y, b.z);
}
/** Where one let go now would come down. */
export function wouldLand(g: Glide, air: Air): { x: number; y: number; z: number } {
  const b = letGo(g);
  for (let i = 0; i < 160; i++) if (bombOn(b, air, 0.025)) break;
  return { x: b.x, y: Math.max(SEA_Y, b.y), z: b.z };
}
