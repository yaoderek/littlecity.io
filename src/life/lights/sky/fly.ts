// How her planes fly (Fighting 48). Pure. Owner: Fighting.
//
// The hands are the missile's (../sea/missile/flight.ts `Hands`): W and S lift and drop the nose, A and D turn her, the mouse
// aims it too. She keeps her own pace, quicker down and slower up. Her time runs out: the engine stops, her nose sinks and she
// glides down, still hers to steer, so there is nearly always somewhere to set her down.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import { touches, type Air, type Hands, type Touched } from '../sea/missile/flight';

export interface PlaneTune {
  /** Columns a second: her pace, pushed (Shift), straight down, climbing hard; seconds to change. */
  pace: number;
  push: number;
  dive: number;
  slow: number;
  gather: number;
  /** Degrees a second at full stick, and the seconds she takes to answer. */
  turn: number;
  lift: number;
  answer: number;
  /** The steepest up and down (degrees), and her lean at a full turn (radians). */
  up: number;
  down: number;
  bank: number;
  /** Seconds in the air; bombs; hits before she comes down. */
  time: number;
  bombs: number;
  hits: number;
  /** She has guns ahead. */
  guns: boolean;
  /** Run-up: seconds, the row her wheels leave at, and the nose then (degrees). */
  run: number;
  off: number;
  rise: number;
  /** Seconds in which she clears whatever stands at the strip's end by herself. */
  clears: number;
  /** The highest she goes (world units). */
  high: number;
  /** Seconds of her time the first cloud of a flight gives back; each after it half as much (2026-12-28: "near infinite with the cloud boost"). */
  cloud: number;
}

export const FLYING: Readonly<Record<PlaneKind, PlaneTune>> = {
  glider: { pace: 10, push: 10, dive: 18, slow: 6.4, gather: 0.75, turn: 80, lift: 60, answer: 0.13, up: 48, down: 62, bank: 0.95, time: 30, bombs: 3, hits: 2, guns: false, run: 1.15, off: 10, rise: 24, clears: 1.9, high: 40, cloud: 6 },
  biplane: { pace: 15, push: 22, dive: 26, slow: 10, gather: 0.5, turn: 74, lift: 58, answer: 0.11, up: 58, down: 70, bank: 1.05, time: 45, bombs: 4, hits: 3, guns: true, run: 1.25, off: 10.4, rise: 22, clears: 1.9, high: 46, cloud: 8 },
  blimp: { pace: 5.5, push: 5.5, dive: 6.8, slow: 4.4, gather: 1.6, turn: 30, lift: 21, answer: 0.5, up: 30, down: 30, bank: 0.2, time: 90, bombs: 12, hits: 4, guns: false, run: 1.8, off: 7.6, rise: 26, clears: 2.2, high: 34, cloud: 15 },
};
/** With no time left: her pace, and the nose she settles at (degrees), and the least she can hold it at. */
export const DRY = { pace: 0.78, nose: -11, least: -4 } as const;
/** With clouds she may have this much of her time at most: one met early gives all it has. */
const MOST = 1.5;
/** A cloud's gift: seconds it carries her, how fast up (world units a second), and how much faster on. */
export const CARRY = { for: 1.3, up: 6.5, on: 1.45 } as const;
const EDGE = 34, SKIM = 0.9, SHALLOW = 22;

export interface Plane {
  kind: PlaneKind;
  how: PlaneTune;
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
  /** Seconds left in the air, and flown. */
  left: number;
  age: number;
  pushing: boolean;
  /** Seconds a cloud still carries her; clouds that gave her time on this flight. */
  carried: number;
  helped: number;
}
export const planeAt = (kind: PlaneKind, x: number, y: number, z: number, heading: number): Plane => ({ kind, how: FLYING[kind], x, y, z, heading, pitch: 0, bank: 0, speed: 0, turning: 0, lifting: 0, left: FLYING[kind].time, age: 0, pushing: false, carried: 0, helped: 0 });

const DEG = Math.PI / 180;
const held = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
export const turnTo = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;
const MOUSE = 0.1, MOUSE_MOST = 120;

/** She has flown into a cloud that lifts: it throws her up and on, and gives her time (her engine starts again with it). The seconds given. */
export function lifted(p: Plane): number {
  const was = p.left;
  p.left = Math.min(p.how.time * MOST, p.left + Math.round(p.how.cloud * 0.5 ** p.helped++));
  p.carried = CARRY.for;
  return p.left - was;
}

/** Flies her on by `dt` seconds, in place. What she touched, or null. In her first `clears` seconds she clears whatever stands at the strip's end. */
export function flyPlane(p: Plane, hands: Hands, air: Air, dt: number): Touched | null {
  if (!(dt > 0)) return null;
  const how = p.how, free = how.clears, h0 = p.heading * DEG;
  p.age += dt;
  p.left = Math.max(0, p.left - dt);
  const dry = p.left <= 0, climbing = p.age < free, k = 1 - Math.exp(-dt / how.answer), mouse = MOUSE / dt, own = climbing ? p.age / free : 1;
  p.pushing = hands.boost && how.push > how.pace && !dry;
  const s = Math.sin(p.pitch * DEG), pace = (p.pushing ? how.push : how.pace) * (dry ? DRY.pace : 1);
  const want = pace + Math.max(0, -s) * (how.dive - how.pace) * 1.3 - Math.max(0, s) * (how.pace - how.slow);
  const carry = p.carried > 0 ? Math.sin(Math.PI * Math.min(1, p.carried / CARRY.for)) : 0;
  p.carried = Math.max(0, p.carried - dt);
  if (carry > 0) {
    p.speed = Math.max(p.speed, pace * (1 + (CARRY.on - 1) * carry));
    // (Up to where the air is thin, and never through what hangs over her.)
    if (p.y < how.high && !air.solid(p.x, p.y + 0.8, p.z)) p.y += CARRY.up * carry * dt;
  }
  p.speed += (want - p.speed) * Math.min(1, dt / how.gather);
  let turning = (-hands.x * how.turn - held(hands.dx * mouse, MOUSE_MOST) * (how.turn / 86)) * own;
  let lifting = (hands.y * how.lift - held(hands.dy * mouse, MOUSE_MOST) * (how.lift / 64)) * own;
  const idle = Math.abs(hands.y) < 0.08 && Math.abs(hands.dy) < 0.5;
  // (No hand on her, she levels out by herself.)
  if (idle && !climbing && !dry) lifting -= p.pitch * 0.9;
  if (climbing) {
    // Over whatever stands ahead of the strip.
    const fx = -Math.sin(h0), fz = -Math.cos(h0);
    let tall = 0;
    for (const d of [2, 4, 6, 9]) for (const up of [0.4, 1.4]) if (air.solid(p.x + fx * d, p.y + up, p.z + fz * d) || air.ground(Math.floor(p.x + fx * d), Math.floor(p.z + fz * d)) * CELL_H > p.y + up - 0.6) tall = Math.max(tall, 1);
    lifting += ((tall ? 46 : how.rise) - p.pitch) * 5 * (1 - own * 0.6);
  }
  if (dry) lifting = (DRY.nose - p.pitch) * 1.4 + Math.max(-0.4, hands.y) * how.lift * 0.35;
  if (p.y > how.high * 0.82) lifting -= Math.max(0, p.pitch) * 3 * Math.min(1, (p.y - how.high * 0.82) / (how.high * 0.18));
  // The edge of the world: a gentle turn back to the middle.
  const in_ = Math.min(p.x, p.z, air.size - p.x, air.size - p.z), edge = Math.max(0, Math.min(1, 1 - in_ / EDGE));
  if (edge > 0) {
    const off = turnTo(p.heading, Math.atan2(-(air.size / 2 - p.x), -(air.size / 2 - p.z)) / DEG);
    if (Math.abs(off) > 50) turning = turning * (1 - edge) + Math.sign(off) * Math.max(60, how.turn) * Math.min(1, edge * 2);
  }
  p.turning += (turning - p.turning) * k;
  p.lifting += (lifting - p.lifting) * k;
  p.heading = (((p.heading + p.turning * dt) % 360) + 360) % 360;
  p.pitch = Math.max(-how.down, Math.min(dry ? DRY.least : climbing ? 50 : how.up, p.pitch + p.lifting * dt));
  p.bank += (held(-p.turning / how.turn, 1.15) * how.bank - p.bank) * (1 - Math.exp(-dt / (how.answer * 1.5)));
  // A shallow dive to the sea levels out over it.
  if (!dry && !climbing && p.pitch < 0 && p.pitch > -SHALLOW && air.ground(Math.floor(p.x), Math.floor(p.z)) === 0) {
    const over = p.y - SEA_Y - SKIM, least = -Math.max(0, over) * 8;
    if (p.pitch < least) p.pitch += (least - p.pitch) * (1 - Math.exp(-dt / 0.06));
    if (over < 0) p.y += -over * Math.min(1, dt * 10);
  }
  const a = p.pitch * DEG, h = p.heading * DEG, way = p.speed * dt, n = Math.max(1, Math.ceil(way / 0.3));
  for (let i = 0; i < n; i++) {
    p.x += (-Math.sin(h) * Math.cos(a) * way) / n;
    p.y += (Math.sin(a) * way) / n;
    p.z += (-Math.cos(h) * Math.cos(a) * way) / n;
    if (climbing) continue;
    const what = touches(air, p.x, p.y, p.z);
    if (what) return what;
  }
  return null;
}

/** Whether what she touched is a landing (she comes down on it) and not a blow: down on open ground or water, not steep. */
export const setsDown = (p: Plane, met: Touched, ground: number): boolean => p.pitch > -30 && (met === 'sea' || (met === 'land' && p.y > ground * CELL_H - 0.35));

/** A bomb is thrown on ahead: it bursts before her eyes, not under her. */
export const BOMB = { falls: 26, keeps: 1.35, least: 17 } as const;
export interface Bomb {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}
export function letGo(p: Plane): Bomb {
  const a = p.pitch * DEG, h = p.heading * DEG, v = Math.max(BOMB.least, p.speed * BOMB.keeps);
  return { x: p.x, y: p.y - 0.5, z: p.z, vx: -Math.sin(h) * Math.cos(a) * v, vy: Math.min(0, Math.sin(a) * v * 0.7), vz: -Math.cos(h) * Math.cos(a) * v };
}
/** On by `dt`. What it came down on, or null. */
export function bombOn(b: Bomb, air: Air, dt: number): Touched | null {
  b.vy -= BOMB.falls * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  return b.y < SEA_Y ? 'sea' : touches(air, b.x, b.y, b.z);
}
/**
 * (2026-12-29; Derek: "it's hard to hit shit") A bomb that would come down within `near` columns of an enemy's gun or ship finds it:
 * the ring lies on it, and as it falls it leans that way, a ship sailing on or not, `most` columns a second at the hardest.
 */
export const FINDS = { near: 6.5, most: 30 } as const;
export function toward(b: Bomb, to: { x: number; y: number; z: number }): void {
  const left = (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * BOMB.falls * Math.max(0, b.y - to.y)))) / BOMB.falls;
  if (left < 0.06) return;
  const vx = (to.x - b.x) / left, vz = (to.z - b.z) / left, k = Math.min(1, FINDS.most / Math.max(1e-6, Math.hypot(vx, vz)));
  b.vx = vx * k;
  b.vz = vz * k;
}
/** What a bomb coming down at `at` would find, or null. */
export function found<T extends { x: number; z: number }>(at: { x: number; z: number }, all: readonly T[]): T | null {
  let best: T | null = null, bd: number = FINDS.near;
  for (const q of all) {
    const d = Math.hypot(q.x - at.x, q.z - at.z);
    if (d < bd) [best, bd] = [q, d];
  }
  return best;
}
/** Where one let go now would come down. */
export function wouldLand(p: Plane, air: Air): { x: number; y: number; z: number } {
  const b = letGo(p);
  for (let i = 0; i < 160; i++) if (bombOn(b, air, 0.025)) break;
  return { x: b.x, y: Math.max(SEA_Y, b.y), z: b.z };
}
