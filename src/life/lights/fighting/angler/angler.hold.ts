// (Fighting 50) How the Angler holds itself through each part of the fight: one place, so its rules (./angler.rules.ts), its
// drawing and the film of its turn move it alike. Pure: a state eased along, no clock of its own, no page.
//
// Lengths in columns (one world unit each); `up` is its hinge over the sea; angles in radians, yaw 0 toward +Z.

import { clamp01, smooth, toward, wrap } from '../../sea/met/kit/beast';

export type AnglerPhase =
  | 'out' // its lamp has gone out; silence
  | 'loom' // the dark spreads under her, two eyes, the rock lifts
  | 'prowl' // under the sea, its lamp going round above it
  | 'hunt' // its dark comes in under her
  | 'bite' // the ring is set: its teeth rise
  | 'snap' // the jaws shut
  | 'spit' // a ship was in them: chewed and thrown out
  | 'up' // at the surface, spent: hurt it now
  | 'dark' // it has put out the light: lamps on the water, one of them its own
  | 'rear' // it comes up at a distance, facing her
  | 'suck' // its jaws open and the sea runs in
  | 'gag' // it has swallowed something that went off
  | 'aim' // its lamp drawn back over its shoulder
  | 'flail' // and swept round
  | 'rage' // half its health gone: all of it comes up
  | 'swim' // at the surface for good, going round her
  | 'aimc' // it turns on her
  | 'charge' // and comes
  | 'sink' // under again
  | 'dying'
  | 'leaving';

export interface Lure {
  /** Where its rock's foot is, `y` over the sea, and how it leans. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  tilt: number;
  roll: number;
  lit: number;
}

export interface Hold {
  phase: AnglerPhase;
  /** Seconds in the phase, and in all. */
  pt: number;
  t: number;
  x: number;
  z: number;
  yaw: number;
  up: number;
  pitch: number;
  jaw: number;
  /** The lids (1 wide open), and whether its eyes burn. */
  lids: number;
  angry: boolean;
  lure: Lure;
  /** Seconds the sign standing now lasts. */
  signs: number;
  /** All of it is out for good. */
  late: boolean;
  /** The lamp's sweep now, from its forehead (radians round it), while it is swept. */
  sweep: number | null;
  /** Spent, it goes under and comes up where she can see it: seconds of that. */
  dive: number;
  /** The light gone down (0 to 1). */
  gloom: number;
}

export const HOLD = {
  /** Seconds. */
  out: 1.5,
  loom: 7.4,
  /** In it: its eyes open; they have seen her; the rock is lifted, its landing snaps; the head. */
  looks: 1.3,
  sees: 2.4,
  lifts: 2.7,
  snaps: 4.1,
  head: 5.1,
  hunt: 1.9,
  snap: 0.5,
  spit: 1.1,
  up: 5.2,
  upHit: 3,
  gag: 7,
  rear: 2.4,
  suck: 7.5,
  aim: 2.7,
  flail: 0.95,
  rage: 4,
  aimc: 2.6,
  sink: 1.7,
  dying: 6.2,
  leaving: 3,
  /** Under the sea, and how high its hinge stands when its teeth are through the water, when it has shut. */
  deep: -42,
  shade: -27,
  teeth: -9,
  shut: -5,
  /** The mouth turned straight up: shut, and as wide as it goes. */
  nose: 1.47,
  wide: 0.75,
  /** How far before its hinge its lamp hangs, and how high, at rest. */
  ahead: 15,
  high: 15,
} as const;

/** Set to a phase. */
export function go(k: Hold, phase: AnglerPhase): void {
  k.phase = phase;
  k.pt = 0;
}

/** Where its lamp hangs with its head as it is: before its brow, swinging a little. */
function hang(k: Hold, dt: number, rate: number, lit: number, high: number = HOLD.high, ahead: number = HOLD.ahead): void {
  const l = k.lure, swing = 0.14 * Math.sin(k.t * 1.7), a = k.yaw + swing;
  l.x = toward(l.x, k.x + Math.sin(a) * ahead, rate, dt);
  l.z = toward(l.z, k.z + Math.cos(a) * ahead, rate, dt);
  l.y = toward(l.y, Math.max(-0.4, k.up + high + 0.7 * Math.sin(k.t * 1.3)), rate, dt);
  l.yaw += wrap(k.yaw - l.yaw) * (1 - Math.exp(-3 * dt));
  l.tilt = toward(l.tilt, 0.12 * Math.sin(k.t * 1.1), 3, dt);
  l.roll = toward(l.roll, 0.16 * Math.sin(k.t * 1.7 + 0.6), 3, dt);
  l.lit = toward(l.lit, lit, 6, dt);
}

/** One step of how it is held. Where it goes and what it strikes is its rules'. */
export function holdStep(k: Hold, dt: number): void {
  k.t += dt;
  k.pt += dt;
  const p = k.pt, l = k.lure;
  let up: number = HOLD.deep, pitch = 0, jaw = 0, lids = 0.8, rate = 2, turn = 3, gape = 3, angry = true, gloom = k.late ? 0.35 : 0.22;
  switch (k.phase) {
    case 'out':
      l.lit = Math.max(0, l.lit - dt * (p < 0.25 ? 1.5 : 14));
      gloom = 0;
      lids = 0;
      break;
    case 'loom': {
      // Its dark first, in silence; its eyes, mild for a second, then not; the rock lifted off the sea, slowly, for it is a great
      // weight; and only then the head it hangs from.
      const e = smooth((p - HOLD.lifts) / (HOLD.loom - HOLD.lifts - 0.6)), shake = Math.exp(-Math.max(0, p - HOLD.snaps) * 2.2) * (p > HOLD.snaps ? 1 : 0);
      up = p > HOLD.head ? -3.5 : HOLD.shade;
      rate = 1.25;
      pitch = p > HOLD.head ? 0.34 : 0.7;
      jaw = p > HOLD.head + 0.8 ? 0.5 : 0;
      gape = 1.6;
      lids = p > HOLD.looks ? (p > HOLD.sees ? 0.72 : 1) : 0;
      gloom = 0.75 * clamp01(p / HOLD.sees);
      l.y = 17.5 * e * e + 0.25 * shake * Math.sin(p * 31);
      l.tilt = 0.3 * Math.sin(Math.min(1, e * 2.2) * 1.6) * (1 - 0.6 * e) + 0.05 * shake * Math.sin(p * 27);
      l.roll = -0.2 * smooth(e * 2) + 0.12 * Math.sin(p * 1.1) * e;
      l.lit = p > HOLD.sees ? Math.min(1, l.lit + dt * 1.2) : 0;
      break;
    }
    case 'prowl':
      up = -21;
      rate = 1.4;
      hang(k, dt, 2.2, 1, 21 + 1.2, 6);
      break;
    case 'hunt':
      up = HOLD.shade;
      rate = 1.8;
      pitch = HOLD.nose * 0.8;
      hang(k, dt, 2, p > 1 ? 0 : 0.6, 20, 4);
      break;
    case 'bite': {
      // Its teeth come through the water all round, slowly; the last of it quick.
      const e = clamp01(p / k.signs);
      up = HOLD.shade + (HOLD.teeth - 5 - HOLD.shade) * smooth(e / 0.62) + 5 * smooth((e - 0.62) / 0.38);
      rate = 6;
      jaw = 1;
      pitch = HOLD.nose + HOLD.wide;
      turn = 4;
      lids = 1;
      gloom = k.late ? 0.4 : 0.35;
      back(k, dt);
      break;
    }
    case 'snap':
      up = HOLD.shut;
      rate = 13;
      pitch = HOLD.nose;
      turn = 11;
      jaw = 0;
      gape = 15;
      lids = 0.5;
      back(k, dt);
      break;
    case 'spit':
      up = HOLD.shut + 1;
      rate = 5;
      pitch = HOLD.nose - 0.25;
      jaw = p < 0.75 ? 0.4 + 0.12 * Math.sin(p * 21) : 0.95;
      gape = 14;
      lids = p < 0.75 ? 0.35 : 1;
      back(k, dt);
      break;
    case 'up':
      // (It comes down off its nose, blowing; its tongue would hang out if it had one.)
      up = p < k.dive ? -21 : -1.5 + 0.5 * Math.sin(k.t * 1.6);
      rate = p < k.dive ? 3.4 : 2.6;
      pitch = 0.2 + 0.05 * Math.sin(k.t * 1.6);
      jaw = 0.36 + 0.12 * Math.sin(k.t * 3.1);
      lids = 0.55;
      gloom = k.late ? 0.3 : 0.12;
      hang(k, dt, 3, 0.85, 13);
      break;
    case 'gag':
      up = -0.5 + 0.9 * Math.abs(Math.sin(k.t * 5.2)) * Math.max(0, 1 - p / 3);
      rate = 5;
      pitch = 0.55;
      jaw = 0.75 + 0.25 * Math.sin(k.t * 7) * Math.max(0, 1 - p / 5);
      gape = 9;
      lids = p < 1.2 ? 1 : 0.3;
      gloom = 0.1;
      hang(k, dt, 4, p < 0.6 ? 0.2 : 0.7 + 0.3 * Math.sin(k.t * 17), 12);
      break;
    case 'dark':
      up = HOLD.deep;
      gloom = 1;
      lids = 0.2;
      // (Its lamp is one of those on the water: its rules lay it.)
      break;
    case 'rear':
      up = 0;
      rate = 2.6;
      pitch = p > HOLD.rear - 0.9 ? 0.5 : 0.1;
      jaw = p > HOLD.rear - 0.9 ? 0.55 : 0.05;
      lids = 1;
      hang(k, dt, 3, 1);
      break;
    case 'suck': {
      const out = clamp01((HOLD.suck - p) / 0.5);
      // (Thrown back, so that she looks down its throat.)
      up = 2.4;
      pitch = 0.2 + 0.52 * out;
      jaw = out;
      gape = 6;
      lids = 1;
      hang(k, dt, 4, 1, 16, 9);
      break;
    }
    case 'aim': {
      const e = clamp01(p / k.signs);
      up = 0.5;
      pitch = 0.14;
      jaw = 0.12;
      lids = 0.6;
      l.lit = 1;
      if (k.sweep !== null) swung(k, dt, 3 + 5 * e, 15 - 9 * smooth((e - 0.72) / 0.28));
      break;
    }
    case 'flail':
      up = 0.5;
      pitch = -0.05;
      jaw = 0.3;
      lids = 1;
      if (k.sweep !== null) swung(k, dt, 40, 1.6);
      break;
    case 'rage':
      // Up, all of it, out of the sea and down again with its jaws wide.
      up = p < 1.5 ? 9 : 1.6;
      rate = p < 1.5 ? 2.6 : 2.2;
      pitch = p < 1.5 ? 0.62 : 0.05;
      jaw = p > 0.7 && p < 3.4 ? 1 : 0.1;
      lids = 1;
      gloom = 0.6;
      hang(k, dt, 4, 1.15);
      break;
    case 'swim':
      up = 0.8 + 0.5 * Math.sin(k.t * 1.2);
      pitch = 0.05 * Math.sin(k.t * 1.2 + 1);
      jaw = 0.1;
      lids = 0.85;
      hang(k, dt, 3, 1);
      break;
    case 'aimc':
      up = 1.4;
      pitch = 0.16;
      jaw = 0.25 + 0.5 * clamp01(p / k.signs);
      lids = 1;
      hang(k, dt, 4, 1.1, 17, 4);
      break;
    case 'charge':
      up = 0.2;
      pitch = 0.02;
      jaw = 1;
      gape = 6;
      lids = 1;
      hang(k, dt, 8, 1.1, 17, 2);
      break;
    case 'sink':
      up = HOLD.deep;
      rate = 1.5;
      pitch = -0.32;
      hang(k, dt, 4, 0.8);
      break;
    case 'dying': {
      up = p < 1.6 ? 3.5 : HOLD.deep;
      rate = p < 1.6 ? 3 : 0.42 + 0.3 * clamp01((p - 1.6) / 2);
      pitch = p < 1.6 ? 0.5 : 1.05;
      turn = 1.6;
      jaw = p < 1.8 ? 1 : 0.55;
      lids = p < 1.4 ? 1 : 0.15;
      angry = false;
      gloom = 0;
      break;
    }
    case 'leaving':
      rate = 1.2;
      pitch = -0.2;
      gloom = 0;
      hang(k, dt, 4, 0.5);
      break;
  }
  k.up = toward(k.up, up, rate, dt);
  k.pitch = toward(k.pitch, pitch, turn, dt);
  k.jaw = toward(k.jaw, jaw, gape, dt);
  k.lids = toward(k.lids, lids, 9, dt);
  k.angry = k.phase === 'loom' && p < HOLD.sees ? false : angry;
  k.gloom += Math.max(-dt / 2.2, Math.min(dt / 1.1, gloom - k.gloom));
}
/** Its lamp trails up behind its head while its mouth is turned to the sky. */
function back(k: Hold, dt: number): void {
  const l = k.lure;
  l.x = toward(l.x, k.x - Math.sin(k.yaw) * 19, 3, dt);
  l.z = toward(l.z, k.z - Math.cos(k.yaw) * 19, 3, dt);
  l.y = toward(l.y, Math.max(-0.3, k.up + 9), 3, dt);
  l.tilt = toward(l.tilt, -0.35, 3, dt);
  l.roll = toward(l.roll, 0.3 * Math.sin(k.t * 2.1), 3, dt);
  l.lit = toward(l.lit, 0.5, 4, dt);
}
/** How far out from its hinge its lamp goes round when it is swept (its band's middle). */
export const SWEPT = 20.5;
function swung(k: Hold, dt: number, rate: number, y: number): void {
  const l = k.lure, a = k.sweep!;
  l.x = toward(l.x, k.x + Math.sin(a) * SWEPT, rate, dt);
  l.z = toward(l.z, k.z + Math.cos(a) * SWEPT, rate, dt);
  l.y = toward(l.y, y, Math.min(rate, 9), dt);
  l.yaw = a;
  l.tilt = toward(l.tilt, 0.5, 4, dt);
  l.roll = toward(l.roll, 0, 4, dt);
}

/** One as it lies in wait under a light at (x, z), `back` behind it: its lamp is the light on the rock. */
export function lying(x: number, z: number, yaw: number, back = 0): Hold {
  return { phase: 'out', pt: 0, t: 0, x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, yaw, up: HOLD.deep, pitch: 0.6, jaw: 0, lids: 0, angry: false, lure: { x, y: 0, z, yaw: 0, tilt: 0, roll: 0, lit: 1 }, signs: 0, late: false, sweep: null, dive: 0, gloom: 0 };
}
