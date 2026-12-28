// (Fighting 50) How the Angler holds itself through each part of the fight: one place, so its rules (./angler.rules.ts), its
// drawing and the film of its turn move it alike. Pure: a state eased along, no clock of its own, no page.
//
// Lengths in columns (one world unit each); `up` is its hinge over the sea; angles in radians, yaw 0 toward +Z.

import { clamp01, smooth, toward, wrap } from '../../sea/met/kit/beast';

export type AnglerPhase =
  | 'out' // its lamp goes out; silence
  | 'loom' // the rock lifts, and behind it all of it comes up out of the sea
  | 'roar' // at its greatest: its mouth opens
  | 'stand' // and it stands there, looking at her
  | 'prowl' // under the sea, a great dark going round her
  | 'hunt' // its dark comes in under her
  | 'bite' // the ring is set: its teeth rise
  | 'snap' // the jaws shut
  | 'spit' // a ship was in them: chewed and thrown out
  | 'up' // at the surface, spent: hurt it now
  | 'dark' // every light is out but its own, and that is coming for her
  | 'rear' // it comes up at a distance, facing her
  | 'suck' // its jaws open and the sea runs in
  | 'gag' // it has swallowed something that went off, or was dragged up by its lamp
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
  /** How fast it is moving now (up, nose, jaw): so great a thing neither starts nor stops at once. */
  v: { up: number; pitch: number; jaw: number };
  /** The light gone down (0 to 1). */
  gloom: number;
}

export const HOLD = {
  /** Seconds. */
  out: 2.5,
  /** In it: its lamp gutters, and is out. */
  gutters: 0.9,
  dark: 1.35,
  loom: 10.4,
  /** In it: the rock stirs; its landing snaps; its head begins to come; its eyes open, up there. */
  lifts: 0.3,
  snaps: 2.6,
  head: 2,
  looks: 7.6,
  roar: 3.4,
  stand: 6.4,
  hunt: 3,
  snap: 1.3,
  spit: 2,
  up: 10.5,
  upHit: 7.5,
  gag: 10,
  rear: 6.8,
  suck: 8,
  rage: 4.4,
  aimc: 3,
  sink: 4.5,
  dying: 9.5,
  leaving: 7,
  /** Its hinge under the sea (nothing of it seen there), and with its teeth through the water; shut; at its greatest. */
  deep: -30,
  shade: -27,
  teeth: -9,
  shut: -5,
  tall: 12.5,
  /** The mouth turned straight up: shut, and as wide as it goes. */
  nose: 1.47,
  wide: 0.75,
  /** How far before its hinge its lamp hangs, and how high, at rest. */
  ahead: 15,
  high: 15,
  /** Coming in the dark: its lamp so far before it, so low over the water; itself so deep. */
  lead: 9,
  low: 0.6,
  swims: -20,
} as const;

/** Set to a phase. */
export function go(k: Hold, phase: AnglerPhase): void {
  k.phase = phase;
  k.pt = 0;
}
/** From its lamp's going out to where it stands: each part after the last, by itself. True: it went on to the next. */
export function introStep(k: Hold): boolean {
  const next = k.phase === 'out' && k.pt >= HOLD.out ? 'loom' : k.phase === 'loom' && k.pt >= HOLD.loom ? 'roar' : k.phase === 'roar' && !k.late && k.pt >= HOLD.roar ? 'stand' : null;
  if (next) go(k, next);
  return !!next;
}
/** It is coming up for the first time: nothing is struck, and nothing may strike it. */
export const inIntro = (k: Readonly<Hold>): boolean => k.phase === 'out' || k.phase === 'loom' || (k.phase === 'roar' && !k.late);

/** Where its lamp hangs with its head as it is: before its brow, on its rod. */
function hang(k: Hold, dt: number, rate: number, lit: number, high: number = HOLD.high, ahead: number = HOLD.ahead): void {
  const l = k.lure;
  l.x = toward(l.x, k.x + Math.sin(k.yaw) * ahead, rate, dt);
  l.z = toward(l.z, k.z + Math.cos(k.yaw) * ahead, rate, dt);
  l.y = toward(l.y, k.up + high, rate, dt);
  l.yaw += wrap(k.yaw - l.yaw) * (1 - Math.exp(-2 * dt));
  l.tilt = toward(l.tilt, 0.05 * Math.sin(k.t * 0.8), 2, dt);
  l.roll = toward(l.roll, 0.06 * Math.sin(k.t * 0.95 + 0.6), 2, dt);
  l.lit = toward(l.lit, lit, 3, dt);
}
/** One number on its way to another as a great weight goes: `most` a second at the fastest, gathering way and losing it at `push`. */
function heave(at: number, v: number, to: number, most: number, push: number, dt: number): [number, number] {
  const gain = Math.min(8, Math.max(0.35, push / most)), want = Math.max(-most, Math.min(most, (to - at) * gain)), n = v + Math.max(-push * dt, Math.min(push * dt, want - v));
  return [at + n * dt, n];
}

/** One step of how it is held. Where it goes and what it strikes is its rules'. */
export function holdStep(k: Hold, dt: number): void {
  k.t += dt;
  k.pt += dt;
  if (!(dt > 0)) return;
  const p = k.pt, l = k.lure;
  // `rise`, `turn`, `gape`: how fast at the most, and how quickly it gathers way.
  let up: number = HOLD.deep, pitch = 0, jaw = 0, lids = 0.8, gloom = k.late ? 0.35 : 0.28;
  let rise: readonly [number, number] = [5, 2.4], turn: readonly [number, number] = [0.42, 0.5], gape: readonly [number, number] = [0.5, 0.9];
  switch (k.phase) {
    case 'out':
      // (It gutters, and is out. Nothing else, for a breath.)
      l.lit = p < HOLD.gutters ? 1 : p < HOLD.dark ? 0.45 + 0.55 * Math.sin(p * 61) : 0;
      gloom = 0;
      lids = 0;
      k.up = HOLD.shade;
      k.pitch = 0.75;
      break;
    case 'loom': {
      // The rock stirs, leans, is lifted off the sea; the stalk under it; and then what holds it, on and on, till it stands over her.
      const h = smooth((p - HOLD.head) / (HOLD.loom - HOLD.head - 0.5)), e = smooth((p - HOLD.lifts) / (HOLD.loom - HOLD.lifts - 0.5)), first = smooth((p - HOLD.lifts) / 2.6), shake = p > HOLD.snaps ? Math.exp((HOLD.snaps - p) * 1.6) : 0;
      const was = [k.up, k.pitch] as const;
      k.up = HOLD.shade + (HOLD.tall - HOLD.shade) * h;
      k.pitch = 0.75 - 0.5 * smooth((p - 4.5) / 5.4);
      [k.v.up, k.v.pitch] = [(k.up - was[0]) / dt, (k.pitch - was[1]) / dt];
      [lids, gloom] = [p < HOLD.looks ? 0 : 1, 0.3 * clamp01(p / 5)];
      l.y = 2.2 * first * (1 - e) + (HOLD.tall + HOLD.high) * e + 0.12 * shake * Math.sin(p * 27);
      l.tilt = 0.2 * first * (1 - e) + 0.04 * shake * Math.sin(p * 23);
      l.roll = -0.17 * first * (1 - e) + 0.05 * Math.sin(p * 0.95) * e;
      l.yaw += wrap(k.yaw - l.yaw) * (1 - Math.exp(-0.5 * dt));
      l.lit = p > HOLD.looks ? Math.min(1, l.lit + dt * 0.7) : 0;
      break;
    }
    case 'roar': {
      const open = clamp01((p - 0.25) / 0.9) * clamp01((HOLD.roar - 0.35 - p) / 0.5);
      up = HOLD.tall + 0.8 * open;
      pitch = 0.25 + 0.16 * open;
      jaw = open > 0.02 ? 0.92 * open + 0.035 * Math.sin(k.t * 34) * open : 0;
      gape = [1.5, 5];
      lids = 1;
      gloom = 0.3;
      hang(k, dt, 3, 1.1);
      break;
    }
    case 'stand':
      up = HOLD.tall + 0.35 * Math.sin(k.t * 0.8);
      pitch = 0.22;
      jaw = 0.12 + 0.04 * Math.sin(k.t * 0.9);
      lids = 0.9;
      gloom = 0.3;
      hang(k, dt, 3, 1);
      break;
    case 'prowl':
      up = HOLD.shade;
      hang(k, dt, 2, 0.6);
      break;
    case 'hunt':
      up = HOLD.shade;
      pitch = HOLD.nose * 0.8;
      hang(k, dt, 2, 0, 16, 4);
      break;
    case 'bite': {
      // The tips of its teeth are through the water all round at once, and stand higher and higher as long as she has.
      const e = clamp01(p / k.signs);
      up = HOLD.shade + (HOLD.teeth - 4.4 - HOLD.shade) * smooth(e / 0.24) + 4.4 * Math.max(0, (e - 0.18) / 0.82);
      rise = [20, 60];
      jaw = 1;
      gape = [1, 2];
      pitch = HOLD.nose + HOLD.wide;
      turn = [2, 4];
      lids = 1;
      gloom = k.late ? 0.4 : 0.35;
      back(k, dt);
      break;
    }
    case 'snap':
      up = HOLD.shut;
      rise = [70, 700];
      pitch = HOLD.nose;
      turn = [14, 200];
      jaw = 0;
      gape = [9, 120];
      lids = 0.5;
      back(k, dt);
      break;
    case 'spit':
      up = HOLD.shut + 1;
      rise = [8, 12];
      pitch = HOLD.nose - 0.25;
      jaw = p < 1.3 ? 0.34 + 0.12 * Math.sin(p * 9) : 0.95;
      gape = p < 1.3 ? [2, 14] : [7, 60];
      lids = p < 1.3 ? 0.35 : 1;
      back(k, dt);
      break;
    case 'up':
      // (It comes down off its nose, slowly, blowing.)
      up = -0.6 + 0.6 * Math.sin(k.t * 0.9);
      rise = [4, 2];
      pitch = 0.2 + 0.03 * Math.sin(k.t * 0.9);
      jaw = 0.4 + 0.08 * Math.sin(k.t * 1.4);
      lids = 0.55;
      gloom = 0.2;
      hang(k, dt, 2, 0.9, 13);
      break;
    case 'gag': {
      const hard = Math.max(0, 1 - p / 5);
      up = 0.6 * Math.abs(Math.sin(k.t * 2.6)) * hard;
      rise = [8, 9];
      pitch = 0.42 + 0.1 * Math.sin(k.t * 2.6) * hard;
      jaw = 0.6 + 0.2 * Math.sin(k.t * 3.4) * hard;
      gape = [2, 9];
      lids = p < 1.2 ? 1 : 0.25;
      gloom = 0.1;
      hang(k, dt, 2.5, 0.7 + 0.3 * Math.sin(k.t * 17), 12);
      break;
    }
    case 'dark':
      // (Itself just under, its lamp low over the water before it, steady: that is what she sees coming.)
      up = HOLD.swims;
      gloom = 1;
      lids = 0.75;
      jaw = 0.6;
      l.x = k.x + Math.sin(k.yaw) * HOLD.lead;
      l.z = k.z + Math.cos(k.yaw) * HOLD.lead;
      l.y = HOLD.low - 14 * (1 - smooth((p - 1.2) / 1.6)) + 0.12 * Math.sin(k.t * 1.2);
      l.yaw = k.yaw;
      l.tilt = toward(l.tilt, -0.12, 3, dt);
      l.roll = toward(l.roll, 0, 3, dt);
      l.lit = clamp01((p - 1.6) / 0.6) * 1.2;
      break;
    case 'rear':
      up = 1;
      pitch = p > HOLD.rear - 1.6 ? 0.45 : 0.1;
      jaw = p > HOLD.rear - 1.6 ? 0.6 : 0.05;
      lids = 1;
      hang(k, dt, 2, 1);
      break;
    case 'suck': {
      const open = clamp01((HOLD.suck - p) / 0.7);
      // (Thrown back, so that she looks down its throat.)
      up = 2.4;
      pitch = 0.2 + 0.52 * open;
      jaw = open;
      gape = [0.8, 2];
      lids = 1;
      hang(k, dt, 3, 1, 16, 9);
      break;
    }
    case 'rage':
      up = HOLD.tall;
      pitch = 0.25;
      jaw = 0.1;
      lids = 1;
      gloom = 0.45;
      hang(k, dt, 3, 1.1);
      break;
    case 'swim':
      up = 1 + 0.5 * Math.sin(k.t * 0.9);
      pitch = 0.04 * Math.sin(k.t * 0.9 + 1);
      jaw = 0.1;
      lids = 0.85;
      hang(k, dt, 2, 1);
      break;
    case 'aimc':
      // (It rears back on her and opens.)
      up = 4;
      pitch = 0.3;
      jaw = 0.25 + 0.6 * clamp01(p / k.signs);
      lids = 1;
      hang(k, dt, 3, 1.1, 17, 4);
      break;
    case 'charge':
      up = 0.4;
      rise = [9, 14];
      pitch = 0.02;
      turn = [0.8, 1.6];
      jaw = 1;
      lids = 1;
      hang(k, dt, 8, 1.1, 17, 2);
      break;
    case 'sink':
    case 'leaving':
      // (Its face last, its lamp after it.)
      rise = [4.4, 1.5];
      pitch = 0.34;
      jaw = 0.05;
      lids = 0.6;
      if (k.phase === 'leaving') gloom = 0;
      hang(k, dt, 1.6, 0.8);
      break;
    case 'dying': {
      up = p < 2.6 ? 8 : HOLD.deep - 8;
      rise = p < 2.6 ? [7, 7] : [4.6, 1.8];
      pitch = p < 2.4 ? 0.5 : 1.1;
      turn = [0.35, 0.35];
      jaw = p < 3 ? 1 : 0.55;
      gape = [1.5, 4];
      lids = p < 2.2 ? 1 : 0.15;
      gloom = 0;
      break;
    }
  }
  if (k.phase !== 'loom') {
    [k.up, k.v.up] = heave(k.up, k.v.up, up, rise[0], rise[1], dt);
    [k.pitch, k.v.pitch] = heave(k.pitch, k.v.pitch, pitch, turn[0], turn[1], dt);
  }
  [k.jaw, k.v.jaw] = heave(k.jaw, k.v.jaw, jaw, gape[0], gape[1], dt);
  k.jaw = clamp01(k.jaw);
  k.lids = toward(k.lids, lids, k.phase === 'loom' ? 1.6 : 6, dt);
  k.angry = k.phase !== 'out' && k.phase !== 'loom' && k.phase !== 'dying';
  k.gloom += Math.max(-dt / 2.2, Math.min(dt / 1.3, gloom - k.gloom));
}
/** Its lamp trails up behind its head while its mouth is turned to the sky. */
function back(k: Hold, dt: number): void {
  const l = k.lure;
  l.x = toward(l.x, k.x - Math.sin(k.yaw) * 19, 2.5, dt);
  l.z = toward(l.z, k.z - Math.cos(k.yaw) * 19, 2.5, dt);
  l.y = toward(l.y, k.up + 9, 2.5, dt);
  l.tilt = toward(l.tilt, -0.35, 2, dt);
  l.roll = toward(l.roll, 0, 2, dt);
  l.lit = toward(l.lit, 0.5, 3, dt);
}

/** One as it lies in wait under a light at (x, z), `back` behind it: its lamp is the light on the rock. */
export function lying(x: number, z: number, yaw: number, back = 0): Hold {
  return { phase: 'out', pt: 0, t: 0, x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, yaw, up: HOLD.shade, pitch: 0.75, jaw: 0, lids: 0, angry: false, lure: { x, y: 0, z, yaw: 0, tilt: 0, roll: 0, lit: 1 }, signs: 0, late: false, v: { up: 0, pitch: 0, jaw: 0 }, gloom: 0 };
}
