// Dolphins that speed her up (Sea 36). Derek, 2026-12-22: "Make dolphins give you a speed boost." Pure; drawn by the sea's
// life (../../life/sealife.show.ts).
//
// A sight the deck deals her under way on mild or warm water: a pod comes in from her side, shoots ahead and rides at her
// bow. While it stays with her and she keeps way on, she sails DOLPHINS.faster quicker, eased in and out over a second
// (`rush` 0 to 1, `pace` her pace's share: ../../start.ts lays it on her). It stays about DOLPHINS.ride seconds; held on a
// steady course its time runs out more slowly, so up to DOLPHINS.most. Then it races off ahead and is gone.
//
// Never in a fight: none comes with an armed foe near, and it is off at once when one is. No ball is ever laid on it: it is
// no foe, and is claimed as none.
//
// Nothing is saved but when the last pod left (seconds of play), so a save closed and opened is not met by another at once.

import { rand } from '@/core/rand';
import { waterWarmth } from '@/core/warmth';
import { defineRules } from '@/empire/lights/shared/content';
import { joinDeck, soughtInDeck, type Her } from '../deck/deck.rules';
import { bagOf, fightNear, num, smooth, Way, wet } from '../kit/beast';

export const DOLPHINS = {
  /** Her pace with them, more; seconds it takes to come on, and to go. */
  faster: 0.3,
  ease: 1,
  /** Seconds coming in, and going. */
  come: 3.6,
  go: 5,
  /** Seconds they stay; on a steady course (she turns less than `turn` degrees a second) each second counts this much; never longer than. */
  ride: 20,
  steady: 0.45,
  turn: 8,
  most: 45,
  /** Under way at least this (columns a second) for them to come, and for her to be carried along. */
  way: 0.9,
  /** Lying still this long, they go (a scene's stay longer: she starts there lying still). */
  idle: 8,
  idleScene: 70,
  /** Colder water than this has none. */
  cold: -0.35,
  /** Seconds of play from one pod to the next (between), less in warm water. */
  again: [100, 200] as readonly [number, number],
  warm: 0.35,
  warmShare: 0.6,
  /** (Home 44) And this much of it while she hunts for them. */
  sought: 0.4,
  /** Dolphins in a pod (between). */
  n: [2, 3] as readonly [number, number],
} as const;

/** A pod with her now (not saved). */
export interface PodNow {
  /** Pods met this sitting, this one included. */
  n: number;
  t: number;
  /** +1 from starboard, −1 from port; how many of them. */
  side: 1 | -1;
  count: number;
  /** Seconds they will stay yet, and have ridden. */
  left: number;
  ridden: number;
  /** Seconds since they began to go (null: not yet). */
  going: number | null;
  idle: number;
  forced: boolean;
}

export interface Dolphins {
  readonly now: Readonly<PodNow> | null;
  /** They ride at her bow now. */
  readonly riding: boolean;
  /** 0 to 1: how far she is carried along with them, eased (the wake, the spray, the view). */
  readonly rush: number;
  /** Her pace times this (1 to 1 + DOLPHINS.faster). */
  readonly pace: number;
}

export default defineRules<{ last: number | null }, Dolphins>({
  name: 'dolphins',
  read: (saved) => {
    const last = num(bagOf(saved).last, NaN);
    return { last: Number.isFinite(last) ? last : null };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s, way = new Way();
    let pod: PodNow | null = null, met = 0, on = 0;
    const riding = (): boolean => !!pod && pod.going === null && pod.t >= DOLPHINS.come;
    const rest = (x: number, z: number): number => {
      const [a, b] = DOLPHINS.again;
      return (a + (b - a) * rand(seed, 'dolphins', Math.floor(bag.last ?? 0), 'again')) * (waterWarmth(x, z) > DOLPHINS.warm ? DOLPHINS.warmShare : 1) * (soughtInDeck(ctx, 'dolphins') ? DOLPHINS.sought : 1);
    };
    const good = (x: number, z: number): boolean => waterWarmth(x, z) >= DOLPHINS.cold && wet(ctx, x, z, 2);

    joinDeck(ctx, {
      name: 'dolphins',
      may(_at, her, prepared) {
        if (her.kind === 'dinghy' || !good(her.x, her.z) || fightNear(ctx, her)) return false;
        return prepared === true || (way.speed >= DOLPHINS.way && (bag.last === null || s.played - bag.last >= rest(her.x, her.z)));
      },
      begin() {
        met++;
        const r = (k: string): number => rand(seed, 'dolphins', Math.floor(s.played), met, k);
        pod = { n: met, t: 0, side: r('side') < 0.5 ? -1 : 1, count: DOLPHINS.n[0] + Math.floor(r('n') * (DOLPHINS.n[1] - DOLPHINS.n[0] + 1)), left: DOLPHINS.ride, ridden: 0, going: null, idle: 0, forced: way.speed < DOLPHINS.way };
      },
      step(dt, her: Readonly<Her>) {
        const p = pod;
        if (!p) return false;
        p.t += dt;
        if (p.going !== null) {
          p.going += dt;
          if (p.going < DOLPHINS.go) return true;
          pod = null;
          bag.last = s.played;
          return false;
        }
        if (way.speed < DOLPHINS.way * 0.6) p.idle += dt;
        else {
          p.idle = 0;
          p.forced = false;
          if (riding()) {
            p.ridden += dt;
            p.left -= dt * (way.turn < DOLPHINS.turn ? DOLPHINS.steady : 1);
          }
        }
        if (p.left <= 0 || p.ridden >= DOLPHINS.most || p.idle > (p.forced ? DOLPHINS.idleScene : DOLPHINS.idle) || waterWarmth(her.x, her.z) < DOLPHINS.cold || fightNear(ctx, her)) p.going = 0;
        return true;
      },
      off() {
        if (pod) pod.going ??= 0;
      },
      cut() {
        if (pod) bag.last = s.played;
        pod = null;
      },
      always(dt, her) {
        way.step(dt, her);
        const to = her.helm && riding() && way.speed >= DOLPHINS.way ? 1 : 0;
        on = to > on ? Math.min(1, on + dt / DOLPHINS.ease) : Math.max(to, on - dt / DOLPHINS.ease);
        // (Her helm left, nothing carries her.)
        if (!her.helm) on = 0;
      },
    });

    return {
      api: {
        get now() {
          return pod;
        },
        get riding() {
          return riding();
        },
        get rush() {
          return smooth(on);
        },
        get pace() {
          return 1 + DOLPHINS.faster * smooth(on);
        },
      },
    };
  },
});
