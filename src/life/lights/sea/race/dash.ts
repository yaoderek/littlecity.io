// How a boat handles in the long race (Sea 44, second time): hers and every rival's by the same step. Out at sea a hull that would touch
// another is held where it is; here nothing is. She has a way of her own that her bow turns out of, so she slides in a hard turn; a rock
// or a cliff pushes her off along itself, and costs what she ran into it with; two boats that touch shove each other apart and sail on.
// Only a wall met head on stops her, and it throws her back. Pure. Owner: Sea.

import type { Shore } from './shore';

export const DASH = {
  /** Columns a second in the race wind, and what a second at the helm adds. */
  top: 6.8, gain: 4,
  /** What is over her pace goes at this rate a second; with no throttle, and with the brake on. */
  ease: 0.9, coast: 0.45, brake: 1.6,
  /** Radians a second at the helm's full, how soon it comes, and more of it with the brake. */
  turn: 1.75, answer: 0.11, tight: 1.35,
  /** How fast a slide dies, and the share of it that goes on as way. */
  grip: 4.2, keep: 0.8,
  /** A gust: seconds, and the share it adds to her pace. */
  gust: 1.7, blow: 0.42,
  /** In a boat's lee: columns behind it, to either side, the share it adds, and how soon it is felt. */
  lee: 11, side: 1.7, draught: 0.2, draw: 1.6,
  /** Against rock: what comes back, what is lost of her way for each column a second she met it with, and the share of head-on past which she stops (never off something round: she slips by). */
  back: 0.25, scrape: 0.055, headOn: 0.86, round: 1.01,
  /** Boat against boat: the least shove apart, columns a second. */
  shove: 1.7,
  /** In the air: how fast she comes down. */
  fall: 9.5,
} as const;

export interface Dash {
  x: number;
  z: number;
  /** Radians; 0 is −z, on toward −x (the helm's heading). */
  h: number;
  /** Through the water, columns a second. */
  vx: number;
  vz: number;
  /** Radians a second she is turning. */
  w: number;
  /** Seconds of a gust yet. */
  gust: number;
  /** 0 to 1: how well another's lee carries her. */
  lee: number;
  /** Over the water, how fast she rises, and whether she is in the air. */
  up: number;
  rise: number;
  air: boolean;
  /** Seconds since she last touched something, and how hard that was (0 to 1). */
  since: number;
  /** Seconds a hit slows her yet. */
  hurt: number;
  readonly half: number;
  readonly r: number;
  /** Her kind's share of the pace, and of the turn. */
  readonly quick: number;
  readonly handy: number;
}
/** A round solid: rubble, the foot of an arch. */
export interface Round {
  x: number;
  z: number;
  r: number;
}
/** What a boat touched this step. */
export interface Touch {
  what: 'rock' | 'boat';
  x: number;
  z: number;
  /** Columns a second it was met with. */
  hard: number;
  /** Met so squarely that she stopped. */
  stopped: boolean;
}

export const newDash = (x: number, z: number, h: number, long: number, beam: number, quick = 1, handy = 1): Dash =>
  ({ x, z, h, vx: 0, vz: 0, w: 0, gust: 0, lee: 0, up: 0, rise: 0, air: false, since: 9, hurt: 0, half: Math.max(0.2, long / 2 - beam / 2), r: beam / 2, quick, handy });

export const paceOf = (b: Dash): number => Math.hypot(b.vx, b.vz);

/** Her own way over one step: helm (−1 to 1, over 0 to starboard), throttle, and the water that carries her. */
export function sail(b: Dash, steer: number, throttle: number, share: number, flow: readonly [number, number], dt: number): void {
  let fx = -Math.sin(b.h), fz = -Math.cos(b.h);
  b.since += dt;
  b.gust = Math.max(0, b.gust - dt);
  b.hurt = Math.max(0, b.hurt - dt);
  if (b.air) {
    // In the air: her way holds, the helm nearly nothing.
    b.rise -= DASH.fall * dt;
    b.up += b.rise * dt;
    b.w *= Math.exp(-dt * 3);
    b.h += b.w * dt;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    return;
  }
  const u0 = b.vx * fx + b.vz * fz, brake = throttle < -0.1;
  const want = -steer * DASH.turn * b.handy * (brake ? DASH.tight : 1) * Math.min(1, 0.35 + Math.abs(u0) / 4);
  b.w += (want - b.w) * (1 - Math.exp(-dt / DASH.answer));
  b.h += b.w * dt;
  fx = -Math.sin(b.h);
  fz = -Math.cos(b.h);
  let u = b.vx * fx + b.vz * fz, s = b.vx * -fz + b.vz * fx;
  const s1 = s * Math.exp(-dt * DASH.grip);
  // (What the slide loses goes on along her new way, most of it.)
  if (u > 0) u = Math.sqrt(u * u + (s * s - s1 * s1) * DASH.keep);
  s = s1;
  const top = DASH.top * b.quick * share * (1 + DASH.blow * Math.min(1, b.gust / 0.7)) * (1 + DASH.draught * b.lee) * (b.hurt > 0 ? 0.62 : 1);
  const to = throttle > 0.1 ? top * Math.min(1, throttle) : brake ? -1.6 : 0;
  if (throttle > 0.1 && u < to) u = Math.min(to, u + DASH.gain * (b.gust > 0 ? 2.2 : 1) * (1.25 - (0.75 * Math.max(0, u)) / top) * dt);
  else u += (to - u) * (1 - Math.exp(-dt * (brake ? DASH.brake : throttle > 0.1 ? DASH.ease : DASH.coast)));
  b.vx = fx * u - fz * s;
  b.vz = fz * u + fx * s;
  b.x += (b.vx + flow[0]) * dt;
  b.z += (b.vz + flow[1]) * dt;
}

const n: [number, number] = [0, 0];
/** Off the point (px, pz) of her, `deep` columns along the unit `n`: she is moved out, what she met it with is turned back, her bow swung along it. */
function off(b: Dash, along: number, deep: number, nx: number, nz: number, headOn: number = DASH.headOn): { hard: number; stopped: boolean } {
  b.x += nx * deep;
  b.z += nz * deep;
  const v = b.vx * nx + b.vz * nz;
  if (v >= 0) return { hard: 0, stopped: false };
  const pace = paceOf(b), square = -v / (pace || 1), fx = -Math.sin(b.h), fz = -Math.cos(b.h);
  b.vx -= nx * v * (1 + DASH.back);
  b.vz -= nz * v * (1 + DASH.back);
  if (square > headOn && along > 0) {
    b.vx = nx * Math.min(1.8, 0.7 - v * 0.2);
    b.vz = nz * Math.min(1.8, 0.7 - v * 0.2);
    // (And her bow falls off to the side it was the more turned to, so she is not held nose to the wall.)
    b.w = (fx * -nz + fz * nx >= 0 ? 1 : -1) * 3.8;
  } else {
    // (A scrape: a little of her way, by how hard; nothing of it while she is only getting away again.)
    const k = pace < 3 ? 1 : 1 - Math.min(0.3, -v * DASH.scrape);
    b.vx *= k;
    b.vz *= k;
  }
  // Her bow round to lie along it, the way she was going.
  if (along >= 0) {
    const tx = -nz, tz = nx, s = fx * tx + fz * tz >= 0 ? 1 : -1, cross = fz * tx * s - fx * tz * s;
    const turn = Math.asin(Math.max(-1, Math.min(1, cross)));
    b.h += Math.sign(turn) * Math.min(Math.abs(turn), 0.035 + square * 0.09);
    if (b.w * turn < 0) b.w *= 0.5;
  }
  return { hard: -v, stopped: square > headOn && along > 0 && pace > 2 };
}

/** Holds her out of the rock and off whatever lies in the water; what she touched, if anything. */
export function hold(b: Dash, shore: Shore, rounds: readonly Round[]): Touch | null {
  let out: Touch | null = null;
  if (b.air && b.up > 0.7) return null;
  const note = (hit: { hard: number; stopped: boolean }, x: number, z: number): void => {
    if (hit.hard > 0.25 && (!out || hit.hard > out.hard)) out = { what: 'rock', x, z, ...hit };
  };
  for (const along of [1, 0, -1]) {
    const px = b.x - Math.sin(b.h) * b.half * along, pz = b.z - Math.cos(b.h) * b.half * along, d = shore.off(px, pz);
    if (d < b.r) {
      shore.away(px, pz, n);
      note(off(b, along, b.r - d, n[0], n[1]), px - n[0] * b.r, pz - n[1] * b.r);
    }
  }
  for (const o of rounds) {
    if (Math.abs(o.x - b.x) > 9 || Math.abs(o.z - b.z) > 9) continue;
    const fx = -Math.sin(b.h), fz = -Math.cos(b.h), t = Math.max(-b.half, Math.min(b.half, (o.x - b.x) * fx + (o.z - b.z) * fz));
    const px = b.x + fx * t, pz = b.z + fz * t, dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz) || 0.01, deep = o.r + b.r - d;
    if (deep > 0) note(off(b, t / b.half > 0.2 ? 1 : t / b.half < -0.2 ? -1 : 0, deep, dx / d, dz / d, DASH.round), o.x + (dx / d) * o.r, o.z + (dz / d) * o.r);
  }
  return out;
}

/** The nearest points of two hulls' keels: how far apart, and the unit from `b` to `a`. */
function apart(a: Dash, b: Dash): { d: number; nx: number; nz: number; x: number; z: number } {
  let best = { d: Infinity, nx: 0, nz: 0, x: 0, z: 0 };
  const ax = -Math.sin(a.h), az = -Math.cos(a.h), bx = -Math.sin(b.h), bz = -Math.cos(b.h);
  const to = (px: number, pz: number, o: Dash, ox: number, oz: number, flip: number): void => {
    const t = Math.max(-o.half, Math.min(o.half, (px - o.x) * ox + (pz - o.z) * oz)), qx = o.x + ox * t, qz = o.z + oz * t, d = Math.hypot(px - qx, pz - qz);
    if (d < best.d) best = { d, nx: d > 0.01 ? ((px - qx) / d) * flip : -az, nz: d > 0.01 ? ((pz - qz) / d) * flip : ax, x: (px + qx) / 2, z: (pz + qz) / 2 };
  };
  for (const s of [-1, 0, 1]) {
    to(a.x + ax * a.half * s, a.z + az * a.half * s, b, bx, bz, 1);
    to(b.x + bx * b.half * s, b.z + bz * b.half * s, a, ax, az, -1);
  }
  return best;
}

/** Two boats that touch are shoved apart, both of them, and neither loses its way. */
export function jostle(a: Dash, b: Dash, heft = 0.5): Touch | null {
  if (Math.abs(a.x - b.x) > 7 || Math.abs(a.z - b.z) > 7 || Math.abs(a.up - b.up) > 1) return null;
  const q = apart(a, b), deep = a.r + b.r - q.d;
  if (deep <= 0) return null;
  const meet = -((a.vx - b.vx) * q.nx + (a.vz - b.vz) * q.nz), pa = paceOf(a), pb = paceOf(b);
  a.x += q.nx * deep * (1 - heft);
  a.z += q.nz * deep * (1 - heft);
  b.x -= q.nx * deep * heft;
  b.z -= q.nz * deep * heft;
  // Across her own way only: a bump from astern pushes the one ahead on, and the one behind is not held by it.
  const push = Math.max(DASH.shove * (meet > -0.4 ? 1 : 0), meet * 1.25);
  for (const [o, s, k] of [[a, 1, 1 - heft], [b, -1, heft]] as const) {
    const fx = -Math.sin(o.h), fz = -Math.cos(o.h), along = (q.nx * fx + q.nz * fz) * s;
    let ix = q.nx * s * push * k, iz = q.nz * s * push * k;
    if (along < 0) {
      ix -= fx * along * push * k * 0.75;
      iz -= fz * along * push * k * 0.75;
    }
    o.vx += ix;
    o.vz += iz;
    // (Her bow pushed off a little, so the two part.)
    o.h += Math.max(-0.05, Math.min(0.05, (fz * q.nx - fx * q.nz) * s * 0.03));
  }
  for (const [o, p] of [[a, pa], [b, pb]] as const) {
    const now = paceOf(o), least = p * 0.95;
    if (now < least && now > 0.1) {
      o.vx *= least / now;
      o.vz *= least / now;
    }
  }
  return { what: 'boat', x: q.x, z: q.z, hard: Math.max(0.4, Math.abs(meet)), stopped: false };
}

/** 0 to 1: how well `b` lies in the lee of `o`. */
export function leeIn(b: Dash, o: Dash): number {
  if (paceOf(o) < 3) return 0;
  const fx = -Math.sin(o.h), fz = -Math.cos(o.h), dx = o.x - b.x, dz = o.z - b.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * -fz + dz * fx);
  if (ahead < 2 || ahead > DASH.lee || side > DASH.side || Math.cos(o.h - b.h) < 0.85) return 0;
  return Math.min(1, (DASH.lee - ahead) / 3) * Math.min(1, (DASH.side - side) / 0.7);
}
