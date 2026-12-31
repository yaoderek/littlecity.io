// How the Colossus moves (World 18): what each moment of its fight asks of its whole body, eased as a thing that heavy goes. Pure.
//
// Nothing here changes what the fight does (./colossus.rules.ts): its ball, its feet and its chains are where the rules have
// them, and the body goes after them. Every part of the pose runs after what is wanted of it at a rate of its own.

import { easeInOut, easeOut } from '@/life/motion/ease';
import { clamp01, wrap } from '../fights';
import { BODY, REST, type Pose } from './bones';
import { COLOSSUS, type ColossusNow } from './colossus.rules';
import { bent } from './hand';
import { PLACE } from './place';

/** How high a foot lifts (world units). */
export const LIFT = 2.7;
/** Its ankle's height with that foot down in the water. */
const DEEP = 2.3;

type Turn = Exclude<keyof Pose, 'fist' | 'liftWest' | 'liftEast' | 'stepWest' | 'stepEast' | 'hand' | 'wrist'>;
/** How fast each goes after what is wanted (a second): the hips slowest, the lids at once. */
const RATE: Record<Turn, number> = { px: 2.2, py: 3.2, pz: 2.2, hipRoll: 2.2, hipYaw: 2.2, pitch: 2.8, roll: 2.6, yaw: 3, nod: 3, turn: 2.6, tilt: 2.4, lids: 12, wrath: 5 };
const TURNS = Object.keys(RATE) as Turn[];
const want: Pose = { ...REST, fist: [0, 0, 0] };

export const awakeIn = (k: Readonly<ColossusNow>): boolean => k.phase !== 'asleep' && k.phase !== 'won' && k.phase !== 'free';
export const atRest = (): Pose => ({ ...REST, ...ASLEEP, fist: [...REST.fist], stepWest: [0, 0], stepEast: [0, 0] });
const ASLEEP: Partial<Pose> = { nod: 0.4, turn: 0.1, tilt: 0.05, pitch: 0.06, lids: 0, wrath: -0.9 };

/** The way to (x, z) from its middle, to its west (radians; 0: straight out to sea). */
const bearing = (x: number, z: number): number => Math.atan2(PLACE.middle.x - x, PLACE.middle.z - z);
const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

/**
 * Its pose for this frame, into `p` (which it was in the frame before). `her`: the ship it looks at, or null. `blink`: its eyes are
 * shut for a blink. `at once`: no easing (it was not drawn a moment ago).
 */
export function act(p: Pose, k: Readonly<ColossusNow>, her: Readonly<{ x: number; z: number }> | null, t: number, dt: number, blink: boolean, atOnce = false): Pose {
  const w = Object.assign(want, REST, { fist: want.fist }), awake = awakeIn(k);
  const ball = bearing(k.ball.x, k.ball.z);
  let quick = 1;
  if (k.phase === 'asleep') Object.assign(w, ASLEEP);
  else {
    // On its feet: its weight goes slowly from hip to hip.
    const sway = Math.sin(t * 0.7);
    w.px = 0.3 * sway;
    w.hipRoll += 0.03 * sway;
    w.pitch = 0.02 + 0.015 * Math.sin(t * 1.1);
    w.lids = awake ? 0.76 : 0.74;
    w.wrath = awake ? 0.8 : 0;
    // Every chain it has broken it is wilder: it heaves for breath, hunched, its eyes wide.
    if (awake) {
      const rage = (k.chains.west >= 1 ? 1 : 0) + (k.chains.east >= 1 ? 1 : 0) + (k.chains.wrist >= 1 ? 1 : 0), breath = Math.sin(t * (1.5 + 0.7 * rage));
      w.pitch += rage * (0.05 + 0.03 * breath);
      w.py += rage * (0.18 * breath - 0.25);
      w.lids += 0.1 * rage;
      w.wrath = Math.min(1, 0.8 + 0.1 * rage);
      quick = 1 + 0.3 * rage;
    }
  }
  const left = k.signs > 0 ? clamp01(k.pt / k.signs) : 0;
  switch (k.phase) {
    case 'wake': {
      // It fills its chest, its head comes up, its eyes open.
      const up = easeInOut(clamp01((k.pt - 0.5) / 1.4)), over = Math.sin(clamp01((k.pt - 1.1) / 1.7) * Math.PI);
      w.nod = 0.4 - 0.3 * up - 0.35 * over;
      w.pitch = 0.06 * (1 - up) - 0.13 * over;
      w.py = 0.35 * over;
      w.lids = 0.76 * easeInOut(clamp01((k.pt - 0.5) / 0.9)) + 0.24 * over;
      w.wrath = 2 * up - 1;
      break;
    }
    case 'watch':
    case 'haul':
      w.yaw = within(ball * 0.3, 0.3);
      if (k.phase === 'haul') w.pitch = -0.1;
      break;
    case 'sweep-sign':
      // Wound up behind its ball.
      w.yaw = within(ball * 0.75, 0.62);
      w.hipYaw = within(ball * 0.25, 0.2);
      w.pitch = -0.07;
      w.py = -0.4 * left;
      w.wrath = 1;
      w.lids = 0.62;
      break;
    case 'sweep':
      w.yaw = within(ball * 0.85, 0.7);
      w.hipYaw = within(ball * 0.35, 0.28);
      w.pitch = 0.2;
      w.py = -0.7;
      w.px = -within(ball, 1) * 0.8;
      w.wrath = 1;
      quick = 3;
      break;
    case 'slam-sign':
      w.yaw = within(ball * 0.6, 0.5);
      w.pitch = -0.15 * left;
      w.py = 0.25 * left;
      w.nod = 0.3;
      w.wrath = 1;
      w.lids = 0.62;
      break;
    case 'slam':
      w.yaw = within(ball * 0.6, 0.5);
      w.pitch = 0.3;
      w.py = -0.9;
      quick = 4;
      break;
    case 'lies':
      // Spent: bent over the ball it cannot lift yet.
      w.yaw = within(ball * 0.6, 0.5);
      w.pitch = 0.24 + 0.02 * Math.sin(t * 2.2);
      w.py = -0.7;
      w.roll += 0.05;
      w.wrath = 0.3;
      break;
    case 'stamp-sign': {
      // Its weight onto the other leg, the knee up.
      const s = k.foot === 'west' ? 1 : -1, up = easeInOut(clamp01(k.pt / (k.signs * 0.6)));
      w.px = 1.5 * s * up;
      w.py = -0.15 * up;
      w.hipRoll = REST.hipRoll - 0.13 * s * up;
      w.roll = REST.roll + 0.16 * s * up;
      w.pitch = 0.05;
      w.wrath = 1;
      w.lids = 0.62;
      quick = 1.5;
      break;
    }
    case 'stamp': {
      const fell = Math.exp(-k.pt * 3.2);
      w.py = -1.1 * fell;
      w.pitch = 0.16 * fell;
      w.wrath = 1;
      quick = 3;
      break;
    }
    case 'grab-sign':
    case 'grab':
    case 'held': {
      const b = bent(k);
      if (!b) break;
      // Down on its haunches between its feet, its face over the water, its hand out before it.
      const out = clamp01((-b.z - 8) / 15), side = b.x + 5;
      w.py = -14 * b.u;
      w.pz = (3 - 4.5 * out) * b.u;
      w.px = within(side * 0.42, 5) * b.u + w.px * (1 - b.u);
      w.pitch = 1.32 * b.u;
      w.yaw = within(-side * 0.035, 0.32) * b.u;
      w.roll *= 1 - b.u;
      w.hipRoll *= 1 - b.u;
      if (b.z > 0) {
        // Back between its legs: sat right down over the water, its head hung to look through them, its hand after her.
        w.py = -13.6 * b.u;
        w.pz = (3 + 4 * clamp01(b.z / 12)) * b.u;
        w.px = within(b.x * 0.3, 2) * b.u;
        w.pitch = 1.72 * b.u;
        w.yaw = 0;
      }
      w.wrath = 1;
      w.lids = 0.85;
      quick = k.phase === 'held' ? 3 : 1.9;
      if (k.phase === 'held' && !k.hauled) {
        // It looks at what it has, its head on one side, then on the other; then draws back to throw.
        const u = clamp01((k.pt - COLOSSUS.grab.lifts) / COLOSSUS.grab.looks), back = clamp01((k.pt - COLOSSUS.grab.lifts - COLOSSUS.grab.looks + COLOSSUS.grab.winds) / COLOSSUS.grab.winds);
        w.tilt = 0.24 * Math.cos(u * Math.PI * 1.4);
        w.lids = 0.74 - 0.24 * clamp01((u - 0.45) * 4);
        w.pitch += 0.1 * (1 - b.u) - 0.28 * back;
        w.yaw += 0.5 * back;
      }
      break;
    }
    case 'thrown':
      w.pitch = (k.hauled ? 1.15 : 0.42) * Math.exp(-Math.max(0, k.pt - 0.35) * 1.6);
      w.yaw = -0.35 * Math.exp(-k.pt);
      w.py = -0.9;
      w.wrath = 1;
      w.lids = 1;
      quick = 5;
      break;
    case 'dropped':
      // Stung: its hand snatched back.
      w.pitch = -0.24;
      w.yaw = 0.35;
      w.nod = -0.2;
      w.lids = 0.15;
      quick = 5;
      break;
    case 'tread-sign':
    case 'tread': {
      // It looks down between its feet, its weight goes over, and a foot comes off its stone after her.
      const s = k.foot === 'west' ? 1 : -1, on = k.phase === 'tread' ? 1 - easeInOut(clamp01((k.pt - COLOSSUS.tread.falls - COLOSSUS.tread.stands) / COLOSSUS.tread.back)) : 0;
      const q = k.tread, f = q ? BODY.ankles[k.foot] : null, near = clamp01(k.pt / (k.signs * 0.5));
      w.px = (k.phase === 'tread' ? on * 0.5 : near * 1.4) * s;
      w.py = -6.2 * on - 0.6 * near;
      if (q && f) w.pz = within((q.z - PLACE.middle.z - f[2]) * 0.3, 3) * on;
      w.hipRoll = REST.hipRoll - 0.12 * s;
      // (Bent right over, to see her between its legs: its cloak swings up behind it, out of her sight.)
      w.pitch = 0.5 + 0.75 * (k.phase === 'tread' ? on : near);
      w.nod = 0.42;
      w.wrath = 1;
      w.lids = 0.75;
      quick = k.phase === 'tread' ? 7 : 2;
      break;
    }
    case 'hurl-sign': {
      // Down to its west foot, a handful of the headland torn up; then up, turned back behind it, to throw. (After a ship behind it: round over its shoulder.)
      const hid = (k.stones[0]?.z ?? 0) > PLACE.middle.z, down = easeInOut(clamp01(left / 0.34)) * (1 - easeInOut(clamp01((left - 0.44) / 0.3))), back = easeInOut(clamp01((left - 0.6) / 0.35));
      w.py = -12.5 * down - 0.5 * back;
      w.px = -3 * down;
      w.pitch = 1.2 * down - (hid ? 0.05 : 0.24) * back;
      w.roll = REST.roll * (1 - down) - 0.1 * down;
      w.yaw = 0.3 * down + (hid ? 0.95 : 0.55) * back;
      w.hipYaw = REST.hipYaw + (hid ? 0.45 : 0.1) * back;
      w.wrath = 1;
      w.lids = 0.7;
      quick = 2.6;
      break;
    }
    case 'hurl': {
      const hid = (k.stones[0]?.z ?? 0) > PLACE.middle.z, gone = Math.exp(-Math.max(0, k.pt - 0.4) * 1.5);
      w.pitch = (hid ? -0.3 : 0.45) * gone;
      w.yaw = (hid ? 1.25 : -0.4) * gone;
      w.hipYaw = REST.hipYaw + (hid ? 0.5 : -0.1) * gone;
      w.py = -0.9 * gone;
      w.wrath = 1;
      w.lids = 1;
      quick = 5;
      break;
    }
    case 'roar': {
      const up = 1 - easeInOut(clamp01((k.pt - COLOSSUS.roars + 0.45) / 0.45));
      // Reared back a moment; then down on her, its face over the water, shaking with it.
      const rear = Math.sin(clamp01(k.pt / 0.5) * Math.PI), down = easeInOut(clamp01((k.pt - 0.35) / 0.45)) * up;
      w.pitch = -0.3 * rear + (1.25 + 0.03 * Math.sin(t * 40)) * down;
      w.nod = -0.3 * rear - 0.85 * down;
      w.py = -13 * down;
      w.pz = 1.5 * down;
      w.lids = 0.9;
      w.wrath = 1;
      quick = 4;
      break;
    }
    case 'whirl': {
      // Its whole body goes round under its arm.
      const a = bearing(k.ball.x, k.ball.z), much = 0.5 + 0.5 * left;
      w.pitch = -0.05 + 0.15 * Math.cos(a) * much;
      w.roll = REST.roll + 0.17 * Math.sin(a) * much;
      w.px = -1.2 * Math.sin(a) * much;
      w.py = -0.6 * much;
      w.lids = 1;
      w.wrath = 1;
      quick = 4;
      break;
    }
    case 'reel': {
      // Struck to the heart of it: thrown back, and caught.
      const gone = Math.exp(-k.pt * 1.1);
      w.px = -1.3 * Math.cos(k.pt * 3.4) * gone;
      w.py = -0.5 * gone;
      w.pitch = -0.22 * Math.cos(k.pt * 2.6) * gone;
      w.roll = REST.roll + 0.2 * Math.sin(k.pt * 3.4) * gone;
      w.nod = -0.1 + 0.35 * clamp01(k.pt / 2.2);
      w.lids = 0.35;
      w.wrath = -0.6;
      quick = 2.2;
      break;
    }
    case 'free': {
      // Its arm to the sky, its chest open; then it bows to her, deep, and holds it.
      const up = easeInOut(clamp01((k.pt - 0.3) / 1.4)) * (1 - easeInOut(clamp01((k.pt - 2.6) / 1.1)));
      const down = easeInOut(clamp01((k.pt - 2.7) / 1.2)) * (1 - easeInOut(clamp01((k.pt - COLOSSUS.frees + 0.9) / 1.4)));
      w.pitch = -0.16 * up + 0.52 * down;
      w.py = 0.3 * up - 1.3 * down;
      w.pz = 1.5 * down;
      w.nod = -0.3 * up + 0.5 * down;
      w.wrath = 0;
      w.lids = down > 0.5 ? 0.1 : 1;
      break;
    }
    default:
      break;
  }
  // Its head after her, as far as a neck goes.
  if (her && k.phase !== 'asleep' && !(k.phase === 'free' && k.pt > 2.6)) {
    const dx = her.x - PLACE.middle.x, dz = her.z - PLACE.middle.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
    if (awake || d < 70) {
      let to = wrap(bearing(her.x, her.z) - p.yaw - p.hipYaw);
      if (dz > -2) to *= 0.45;
      w.turn = within(to, 0.85);
      if (k.phase === 'grab-sign' || k.phase === 'grab' || k.phase === 'held') w.nod = (k.grab?.z ?? 0) > PLACE.middle.z && k.phase !== 'held' ? 0.35 * clamp01(p.pitch) : Math.max(-0.95, 0.35 - p.pitch);
      else if (k.phase !== 'wake' && k.phase !== 'reel' && k.phase !== 'roar' && k.phase !== 'dropped' && k.phase !== 'tread-sign' && k.phase !== 'tread') w.nod = Math.min(0.42, Math.atan2(38, d) * 0.42) - p.pitch * 0.6;
    }
  }
  if (blink) w.lids = 0;
  for (const n of TURNS) p[n] = atOnce ? w[n] : p[n] + (w[n] - p[n]) * (1 - Math.exp(-RATE[n] * (n === 'lids' ? 1 : quick) * dt));
  for (const side of ['west', 'east'] as const) {
    let up = 0;
    if (k.phase === 'stamp-sign' && k.foot === side) up = LIFT * easeOut(clamp01(k.pt / (k.signs * 0.7))) * (1 - clamp01((k.pt - k.signs + 0.13) / 0.13) ** 2);
    const step = side === 'west' ? p.stepWest : p.stepEast;
    step[0] = step[1] = 0;
    if (k.tread && k.foot === side) {
      // Up off its stone and out over her; down through the water; back.
      const T = COLOSSUS.tread, a = BODY.ankles[side], sign = k.phase === 'tread-sign';
      const on = sign ? easeInOut(clamp01(k.pt / (k.signs * 0.6))) : 1 - easeInOut(clamp01((k.pt - T.falls - T.stands) / T.back));
      const fell = sign ? 0 : clamp01(k.pt / T.falls) ** 2 * on, high = sign ? 3.4 * easeOut(clamp01(k.pt / (k.signs * 0.35))) : Math.max(3.4 * (1 - fell) * on, 3 * Math.sin(on * Math.PI));
      step[0] = (k.tread.x - PLACE.middle.x - a[0]) * on;
      step[1] = (k.tread.z - PLACE.middle.z - a[2]) * on;
      up = high + (DEEP - a[1]) * fell;
    }
    if (side === 'west') p.liftWest = up;
    else p.liftEast = up;
  }
  return p;
}
