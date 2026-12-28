// The old turtle (Sea 36): the size of an islet, trees on its back, a chest among them. Pure.
//
// It is nobody's foe and is claimed as none. Come alongside slowly and lie by it a moment, and it lets her take the chest;
// come at it fast and it is startled: it goes under, trees and all, and that is that. It gives once. Then it swims off.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { defineRules } from '@/empire/lights/shared/content';
import { hullFrom } from '../../../fighting/serpent/dodge';
import { joinDeck } from '../deck/deck.rules';
import { swim, Teller, type Swimmer, type Told } from '../kit/acts';
import { bagOf, BEAST, coin, fightNear, grow, Hail, harbour, TAU, toward, Way, wet, whole, wildWater, wrap } from '../kit/beast';

export const TURTLE = {
  /** Its shell's half width (columns), and its slow swim. */
  half: 2.7,
  swim: 0.35,
  rises: 4,
  dives: 5,
  /** Alongside: her side within this of its shell, slower than `slow`, for so long. */
  by: 2.4,
  slow: 1.5,
  waits: 1.4,
  /** Startled: within this of its shell, faster than this. */
  near: 1.7,
  fast: 2.7,
  /** It stays this long after it has given. */
  after: 10,
  lost: 48,
  most: 120,
} as const;

export type TurtlePhase = 'rise' | 'float' | 'given' | 'dive';
export interface TurtleNow extends Swimmer {
  n: number;
  t: number;
  phase: TurtlePhase;
  pt: number;
  strong: number;
  /** 0 to 1: how long she has lain by it. */
  by: number;
  startled: boolean;
  /** Its head turned to her (radians off its bow). */
  look: number;
}
export type TurtleTold = Told<'up' | 'gift' | 'startled' | 'dive'>;
export interface OldTurtle {
  readonly now: Readonly<TurtleNow> | null;
  readonly told: readonly TurtleTold[];
  readonly gifts: number;
}

export default defineRules<{ met: number; gifts: number }, OldTurtle>({
  name: 'old-turtle',
  read: (v) => ({ met: whole(bagOf(v).met), gifts: whole(bagOf(v).gifts) }),
  install({ ctx, bag, seed }) {
    const teller = new Teller<TurtleTold['what']>(ctx), way = new Way();
    const hail = new Hail();
    let now: TurtleNow | null = null, lost: number = TURTLE.lost;
    const go = (k: TurtleNow, p: TurtlePhase): void => {
      k.phase = p;
      k.pt = 0;
    };
    joinDeck(ctx, {
      name: 'old-turtle',
      still: true,
      tall: 1.6,
      wide: 2,
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || !wildWater(ctx, at.x, at.z, her, BEAST.near) || !wet(ctx, at.x, at.z, 6)) return false;
        return prepared === true || !fightNear(ctx, her);
      },
      begin(at, her) {
        bag.met++;
        now = { n: bag.met, t: 0, x: at.x, z: at.z, yaw: rand(seed, 'old-turtle', bag.met) * TAU, v: 0, phase: 'rise', pt: 0, strong: grow(ctx, her), by: 0, startled: false, look: 0 };
        lost = Math.max(TURTLE.lost, Math.hypot(at.x - her.x, at.z - her.z) + 15);
        hail.begin();
      },
      step(dt, her) {
        const k = now;
        if (!k) return false;
        k.t += dt;
        k.pt += dt;
        const off = Math.hypot(k.x - her.x, k.z - her.z), side = hullFrom(her.kind, her.x, her.z, her.heading, k.x, k.z) - TURTLE.half;
        if (hail.now(ctx, dt, her, k.x, k.z, 1.6)) teller.tell('up', k.x, k.z, { first: bag.met === 1 });
        if (k.phase !== 'dive') {
          swim(ctx, k, k.x + Math.sin(k.yaw + 0.05) * 6, k.z + Math.cos(k.yaw + 0.05) * 6, side < TURTLE.by + 1 ? 0.05 : TURTLE.swim, 0.2, dt);
          const to = off < 16 ? Math.max(-0.9, Math.min(0.9, wrap(Math.atan2(her.x - k.x, her.z - k.z) - k.yaw))) : 0;
          k.look = toward(k.look, to, 1.6, dt);
          // It gives way to her, slowly, as she lies against it.
          if (side < 0.5) {
            const a = Math.atan2(k.x - her.x, k.z - her.z), s = (0.5 - side) * Math.min(1, dt * 4);
            if (wet(ctx, k.x + Math.sin(a) * (s + 2), k.z + Math.cos(a) * (s + 2), 1)) [k.x, k.z] = [k.x + Math.sin(a) * s, k.z + Math.cos(a) * s];
          }
          if ((k.phase === 'float' || k.phase === 'rise') && side < TURTLE.near && way.speed > TURTLE.fast) {
            k.startled = true;
            teller.tell('startled', k.x, k.z);
            go(k, 'dive');
          } else if (off > lost || k.t > TURTLE.most || (k.phase === 'given' && k.pt > TURTLE.after) || harbour(ctx, her.x, her.z, her) || fightNear(ctx, her)) {
            teller.tell('dive', k.x, k.z);
            go(k, 'dive');
          }
        }
        if (k.phase === 'rise' && k.pt >= TURTLE.rises) go(k, 'float');
        if (k.phase === 'float') {
          k.by = side < TURTLE.by && way.speed < TURTLE.slow ? k.by + dt / TURTLE.waits : Math.max(0, k.by - dt);
          if (k.by >= 1) {
            bag.gifts++;
            teller.tell('gift', k.x, k.z, { gold: coin(ctx, k.x, k.z, at(PAY.beasts.turtle, stageOf(ctx.s, k.x, k.z))) });
            ctx.emit('changed', null);
            go(k, 'given');
          }
        }
        if (k.phase === 'dive' && k.pt >= TURTLE.dives) {
          now = null;
          return false;
        }
        return true;
      },
      cut() {
        now = null;
      },
      off() {
        if (now && now.phase !== 'dive') go(now, 'dive');
      },
      always(dt, her) {
        way.step(dt, her);
        teller.trim();
      },
    });
    return {
      api: {
        get now() {
          return now;
        },
        get told() {
          return teller.list;
        },
        get gifts() {
          return bag.gifts;
        },
      },
    };
  },
});
