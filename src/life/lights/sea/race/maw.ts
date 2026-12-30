// The Maw's kraken (Sea 44, race 4), written out beforehand: which arm rises, rears and comes down where as she comes to each point of
// the line, and when its head bursts up in the middle of the pool. The same beats every race, so it can be learnt; each blow read
// `rear` seconds ahead in the kraken's own red signs (../../fighting/kraken/kraken.signs.ts). It is no foe: it cannot be shot. What
// it does is worked out here and drawn by the kraken's own body (./maw.draw.ts). Pure. Owner: Sea.

import type { HullBox } from '@/empire/voyage/sailing';
import { headingOf } from '@/empire/voyage/sailing';
import { KRAKEN, signOf, type Arm, type ArmPhase, type KrakenNow } from '../../fighting/kraken/kraken.rules';
import type { P2 } from './course';

/** A blow once she is `on` points along the line: an arm comes down toward a point, or sweeps from one bearing to another (radians, (sin, cos) on the water). `lies`: seconds it lies there. */
export type Blow = { on: number; to: P2; lies?: number } | { on: number; sweep: readonly [from: number, to: number] };
/** An arm: its foot on the water, when it rises and goes under (points along the line). It may rise more than once. */
export interface Limb {
  foot: P2;
  up: readonly (readonly [on: number, till: number])[];
  blows: readonly Blow[];
}
export interface Maw {
  /** How big it is (1: the first boat's kraken). */
  size: number;
  /** The middle of the pool: where its head bursts up, and when; and when its blood is up (its signs a little shorter). */
  head: P2 & { on: number };
  angry: number;
  limbs: readonly Limb[];
}

export interface MawRun {
  /** As the kraken's own drawing takes it. */
  readonly now: KrakenNow;
  /** What a hull meets: the arms' feet, and an arm lying across the water. */
  hulls(): HullBox[];
  /** What a wary captain steers round: those, and where an arm is about to come down (small rounds along it). */
  shun(): HullBox[];
  /** On for a tick, she `at` points along the line, looking at her; who of `boats` was struck. */
  step(dt: number, at: number, her: P2, boats: readonly P2[]): number[];
}

const SHOWN: readonly ArmPhase[] = ['up', 'rear', 'slam', 'lie', 'lift', 'coil', 'sweep'];
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Seconds from an arm's rearing to its coming down. */
export const tellOf = (b: Blow, angry: boolean): number => ('to' in b ? KRAKEN.rear : KRAKEN.coil) * (angry ? KRAKEN.angry.sign : 1);

export function startMaw(m: Maw): MawRun {
  const z = m.size, { head } = m;
  const arms: Arm[] = m.limbs.map((l, i) => ({ i, x: l.foot.x, z: l.foot.z, phase: 'wait', pt: 0, taken: 0, hitAt: -Infinity, yaw: 0, aim: null, sweep: null, fresh: false, moved: false, holds: null }));
  const k: KrakenNow = {
    n: -44, t: 0, arms, armOf: 3, severs: 1, size: z, ending: null, endAt: 0, attacks: 0, attack: null, last: null, ink: null, turning: null, angry: null, echo: null, shore: false, stuck: 0, spear: null, speared: false,
    head: { x: head.x, z: head.z, phase: 'under', pt: 0, taken: 0, of: 10, hitAt: -Infinity, yaw: 0, lane: null, next: null, roamed: 0, sated: false, more: false, ducks: 0, ballAt: -Infinity },
  };
  const next = m.limbs.map(() => 0), lies = m.limbs.map((): number => KRAKEN.lie), was = new Map<Arm, Set<number>>();
  const set = (a: Arm, phase: ArmPhase): void => void ([a.phase, a.pt] = [phase, 0]);
  const along = (a: Arm, s: number): P2 => {
    const d = Math.hypot(a.aim!.x - a.x, a.aim!.z - a.z) || 1;
    return { x: a.x + ((a.aim!.x - a.x) / d) * s, z: a.z + ((a.aim!.z - a.z) / d) * s };
  };
  return {
    now: k,
    hulls() {
      const out: HullBox[] = [];
      for (const a of arms) {
        if (!SHOWN.includes(a.phase)) continue;
        out.push({ x: a.x, z: a.z, heading: 0, long: 1.1 * z, beam: 1.1 * z });
        if (a.phase !== 'lie' || !a.aim) continue;
        const long = KRAKEN.long * z, mid = along(a, long / 2 + 0.3);
        out.push({ ...mid, heading: headingOf(a.aim.x - a.x, a.aim.z - a.z), long: long - 0.8, beam: 0.8 * z });
      }
      return out;
    },
    shun() {
      const out: HullBox[] = [];
      for (const a of arms) {
        if (SHOWN.includes(a.phase) || a.phase === 'rise') out.push({ x: a.x, z: a.z, heading: 0, long: 1.6 * z, beam: 1.6 * z });
        if (a.phase === 'coil' || a.phase === 'sweep') out.push({ x: a.x, z: a.z, heading: 0, long: KRAKEN.sweepReach * z * 1.9, beam: KRAKEN.sweepReach * z * 1.9 });
        if (a.aim && (a.phase === 'rear' || a.phase === 'slam' || a.phase === 'lie')) for (let s = 1.5; s < KRAKEN.long * z; s += 1.4) out.push({ ...along(a, s), heading: 0, long: 2.4, beam: 2.4 });
      }
      return out;
    },
    step(dt, at, her, boats) {
      const hit: number[] = [];
      k.t += dt;
      if (k.angry === null && at >= m.angry) k.angry = k.t;
      const sign = signOf(k), h = k.head;
      h.pt += dt;
      h.yaw += wrap(Math.atan2(her.x - h.x, her.z - h.z) - h.yaw) * Math.min(1, dt * 2.5);
      if (h.phase === 'under' && at >= head.on) [h.phase, h.pt] = ['burst', 0];
      else if (h.phase === 'burst' && h.pt >= KRAKEN.burst) [h.phase, h.pt] = ['lurk', 0];
      k.attack = null;
      arms.forEach((a, i) => {
        const l = m.limbs[i]!, up = l.up.some(([on, till]) => at >= on && at < till), b = l.blows[next[i]!];
        a.pt += dt;
        switch (a.phase) {
          case 'wait':
            if (up) {
              a.yaw = Math.atan2(her.x - a.x, her.z - a.z);
              set(a, 'rise');
            }
            break;
          case 'rise':
            if (a.pt >= KRAKEN.rise) set(a, 'up');
            break;
          case 'up':
            a.yaw += wrap(Math.atan2(her.x - a.x, her.z - a.z) - a.yaw) * Math.min(1, dt * 2);
            if (b && at >= b.on) {
              next[i]!++;
              k.attacks++;
              if ('to' in b) {
                a.aim = { ...b.to };
                lies[i] = b.lies ?? KRAKEN.lie;
                set(a, 'rear');
              } else {
                a.sweep = { from: b.sweep[0], to: b.sweep[1], at: b.sweep[0], hit: [] };
                was.set(a, new Set());
                set(a, 'coil');
              }
            } else if (!up) set(a, 'dive');
            break;
          case 'rear':
            a.yaw += wrap(Math.atan2(a.aim!.x - a.x, a.aim!.z - a.z) - a.yaw) * Math.min(1, dt * 5);
            if (a.pt >= KRAKEN.rear * sign) set(a, 'slam');
            break;
          case 'slam':
            if (a.pt < KRAKEN.slam) break;
            boats.forEach((o, n) => {
              const e = along(a, 1), ux = e.x - a.x, uz = e.z - a.z, on = (o.x - a.x) * ux + (o.z - a.z) * uz, off = Math.abs((o.x - a.x) * -uz + (o.z - a.z) * ux);
              if (on > 0 && on < KRAKEN.long * z + 0.4 && off < KRAKEN.blow * Math.sqrt(z)) hit.push(n);
            });
            set(a, 'lie');
            break;
          case 'lie':
            if (a.pt >= lies[i]!) set(a, 'lift');
            break;
          case 'lift':
            if (a.pt < KRAKEN.lift) break;
            a.aim = null;
            set(a, 'up');
            break;
          case 'coil':
            if (a.pt >= KRAKEN.coil * sign) set(a, 'sweep');
            break;
          case 'sweep': {
            const s = a.sweep!, from = s.at, u = Math.min(1, a.pt / KRAKEN.sweep), done = was.get(a)!;
            s.at = s.from + (s.to - s.from) * u * u * (3 - 2 * u);
            boats.forEach((o, n) => {
              const d = Math.hypot(o.x - a.x, o.z - a.z), g = Math.atan2(o.x - a.x, o.z - a.z), p = wrap(g - from), q = wrap(g - s.at);
              if (done.has(n) || d > KRAKEN.sweepReach * z + 0.4 || p >= 0 === q >= 0 || Math.abs(p) + Math.abs(q) > Math.PI) return;
              done.add(n);
              hit.push(n);
            });
            if (u < 1) break;
            a.yaw = s.at;
            a.aim = { x: a.x + Math.sin(s.at) * 4, z: a.z + Math.cos(s.at) * 4 };
            a.sweep = null;
            set(a, 'lift');
            break;
          }
          case 'dive':
            if (a.pt >= KRAKEN.dive) set(a, 'wait');
            break;
          default:
            break;
        }
        if (a.phase === 'rear' || a.phase === 'slam') k.attack = 'slam';
        else if (a.phase === 'coil' || a.phase === 'sweep') k.attack = 'sweep';
      });
      return hit;
    },
  };
}
