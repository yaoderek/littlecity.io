// Sharks round a wreck (Sea 36). Pure.
//
// A boat's broken hull adrift, and two to four fins going round it. Sail by and they only look: they come round her for a
// while and go back. Stop, and one turns on her: its fin rises, its lane is drawn, it rushes. So keep way on; or stop on
// purpose, let one come, and shoot it as it lines up. Two balls each. With the last one gone the wreck's stores float free
// (../../../fighting/wreckage: sail through them).

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { hullFrom } from '../../../fighting/serpent/dodge';
import { leaveWreck } from '../../../fighting/wreckage/wreckage.rules';
import { joinDeck } from '../deck/deck.rules';
import { laneTo, runLane, swim, Teller, type Lane, type Swimmer, type Told } from '../kit/acts';
import { bagOf, BEAST, clamp01, coin, fightNear, grow, gunsAboard, Hail, harbour, helmCraft, nibble, TAU, Way, wet, whole, wildWater, wrap } from '../kit/beast';

export const SHARK = {
  n: [2, 4] as readonly [number, number],
  hits: 2,
  /** Their ring round the wreck and round her, and how fast they swim it. */
  wreck: 3.6,
  ring: 7.2,
  swim: 3,
  turns: 2.6,
  /** She within this of the wreck, they come round her; past `leash` from it they go back. */
  minds: 17,
  leash: 34,
  /** Slower than this for so long, she has stopped. */
  still: 1.1,
  waits: 1.2,
  /** Its sign, its rush (by `grow`), its half width, how far past her; its bite, part of a hit. */
  sign: 2.4,
  rush: [8.5, 11] as readonly [number, number],
  width: 0.55,
  past: 6,
  bite: 0.5,
  between: [3.2, 2] as readonly [number, number],
  away: 3,
  r: 0.8,
  dies: 4,
  leaves: 3,
  lost: 52,
  most: 160,
} as const;

export type SharkPhase = 'ring' | 'turn' | 'rush' | 'past' | 'dead' | 'gone';
export interface Shark extends Swimmer {
  i: number;
  taken: number;
  phase: SharkPhase;
  pt: number;
  /** Seconds since it was last hit. */
  hurt: number;
  lane: Lane | null;
}
export interface Pack {
  n: number;
  t: number;
  all: Shark[];
  wreck: { x: number; z: number; yaw: number };
  strong: number;
  dir: 1 | -1;
  /** They are round her. */
  round: boolean;
  wait: number;
  /** Seconds the wreck has been sinking, or null; seconds they have been leaving, or null. */
  sinks: number | null;
  going: number | null;
}
export type SharkTold = Told<'up' | 'turn' | 'rush' | 'bite' | 'hit' | 'dead' | 'stores'>;
export interface Sharks {
  readonly now: Readonly<Pack> | null;
  readonly told: readonly SharkTold[];
  readonly beaten: number;
}
const between = (r: readonly [number, number], t: number): number => r[0] + (r[1] - r[0]) * t;

export default defineRules<{ met: number; beaten: number }, Sharks>({
  name: 'sharks',
  read: (v) => ({ met: whole(bagOf(v).met), beaten: whole(bagOf(v).beaten) }),
  install({ ctx, bag, seed }) {
    const teller = new Teller<SharkTold['what']>(ctx), way = new Way();
    let now: Pack | null = null, claims: FoeClaim[] = [], still = 0, lost: number = SHARK.lost;
    const hail = new Hail();
    const alive = (f: Shark): boolean => f.phase !== 'dead' && f.phase !== 'gone';
    const reclaim = (): void => {
      claims = now && now.going === null ? now.all.filter(alive).map((f) => ({ id: `sharks-${now!.n}-${f.i}`, x: f.x, z: f.z, r: SHARK.r, hits: SHARK.hits, taken: f.taken, afloat: true, heading: headingOf(Math.sin(f.yaw), Math.cos(f.yaw)), passes: true })) : [];
    };
    const go = (f: Shark, p: SharkPhase): void => {
      f.phase = p;
      f.pt = 0;
    };
    ctx.claimFoes('sharks', () => claims, (id) => {
      const k = now, f = k?.all.find((q) => `sharks-${k.n}-${q.i}` === id);
      if (!k || !f || !alive(f)) return;
      f.taken++;
      f.hurt = 0;
      f.lane = null;
      k.wait = Math.max(k.wait, between(SHARK.between, k.strong));
      if (f.taken >= SHARK.hits) {
        go(f, 'dead');
        bag.beaten++;
        teller.tell('dead', f.x, f.z, { i: f.i, gold: coin(ctx, f.x, f.z, at(PAY.beasts.shark, stageOf(ctx.s, f.x, f.z))) });
        if (!k.all.some(alive)) {
          k.sinks = 0;
          leaveWreck(ctx, k.wreck.x, k.wreck.z, { gold: at(PAY.beasts.sharkStore, stageOf(ctx.s, k.wreck.x, k.wreck.z)), blocks: 3 });
          teller.tell('stores', k.wreck.x, k.wreck.z);
        }
      } else {
        // (Hurt, it breaks off and is a while coming back.)
        go(f, 'past');
        teller.tell('hit', f.x, f.z, { i: f.i });
      }
      reclaim();
      ctx.emit('changed', null);
    });
    joinDeck(ctx, {
      name: 'sharks',
      fight: true,
      still: true,
      tall: 1.6,
      wide: SHARK.wreck,
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || gunsAboard(ctx, helmCraft(ctx, her)) < 1 || !wildWater(ctx, at.x, at.z, her, BEAST.near) || !wet(ctx, at.x, at.z, 6)) return false;
        return prepared === true || !fightNear(ctx, her);
      },
      begin(at, her) {
        bag.met++;
        const strong = grow(ctx, her), r = (...k: (string | number)[]): number => rand(seed, 'sharks', bag.met, ...k);
        const n = Math.round(between(SHARK.n, clamp01(strong + (r('n') - 0.5) * 0.4)));
        const dir: 1 | -1 = r('dir') < 0.5 ? -1 : 1;
        const all: Shark[] = Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU + r(i) * 0.6;
          return { i, x: at.x + Math.sin(a) * SHARK.wreck, z: at.z + Math.cos(a) * SHARK.wreck, yaw: a + (dir * Math.PI) / 2, v: SHARK.swim, taken: 0, phase: 'ring', pt: 0, hurt: 9, lane: null };
        });
        still = 0;
        now = { n: bag.met, t: 0, all, wreck: { x: at.x, z: at.z, yaw: r('yaw') * TAU }, strong, dir, round: false, wait: 1.5, sinks: null, going: null };
        lost = Math.max(SHARK.lost, Math.hypot(at.x - her.x, at.z - her.z) + 15);
        hail.begin();
        reclaim();
      },
      step(dt, her) {
        const k = now;
        if (!k) return false;
        k.t += dt;
        const craft = helmCraft(ctx, her), w = k.wreck, off = Math.hypot(her.x - w.x, her.z - w.z), up = k.all.filter(alive);
        if (hail.now(ctx, dt, her, w.x, w.z, 1.6)) teller.tell('up', w.x, w.z, { first: bag.met === 1 });
        // The wreck gives way to her as she noses into it.
        const close = hullFrom(her.kind, her.x, her.z, her.heading, w.x, w.z);
        if (close < 1.7) {
          const a = Math.atan2(w.x - her.x, w.z - her.z), s = (1.7 - close) * Math.min(1, dt * 6);
          if (wet(ctx, w.x + Math.sin(a) * s, w.z + Math.cos(a) * s, 1)) [w.x, w.z] = [w.x + Math.sin(a) * s, w.z + Math.cos(a) * s];
        }
        if (!k.round && off < SHARK.minds) k.round = true;
        if (k.round && off > SHARK.leash) k.round = false;
        if (k.going === null && (off > lost || k.t > SHARK.most || harbour(ctx, her.x, her.z, her) || fightNear(ctx, her)) && up.length) {
          k.going = 0;
          k.sinks ??= 0;
          for (const f of up) f.lane = null;
        }
        if (k.going !== null) k.going += dt;
        if (k.sinks !== null) k.sinks += dt;
        still = way.speed < SHARK.still ? still + dt : 0;
        const busy = up.some((f) => f.phase === 'turn' || f.phase === 'rush');
        if (!busy) k.wait -= dt;
        if (k.going === null && k.round && !busy && k.wait <= 0 && still >= SHARK.waits && !goneOf(ctx, craft)) {
          let best: Shark | null = null, bd = Infinity;
          for (const f of up) {
            const d = Math.hypot(f.x - her.x, f.z - her.z);
            if (f.phase !== 'ring' || d < 4.5 || d > 12 || d >= bd) continue;
            const l = laneTo(ctx, f, her, way, SHARK.sign, between(SHARK.rush, k.strong), SHARK.past);
            if (l) [best, bd, f.lane] = [f, d, l];
          }
          for (const f of up) if (f !== best && f.phase === 'ring') f.lane = null;
          if (best) {
            go(best, 'turn');
            teller.tell('turn', best.x, best.z, { i: best.i });
          } else k.wait = 0.3;
        }
        for (const f of k.all) {
          f.pt += dt;
          f.hurt += dt;
          if (f.phase === 'dead') {
            f.v *= Math.exp(-2 * dt);
            if (f.pt < 0.9) f.yaw = wrap(f.yaw + 1.6 * k.dir * dt);
            if (f.pt >= SHARK.dies) f.phase = 'gone';
            continue;
          }
          if (f.phase === 'gone') continue;
          if (k.going !== null) {
            const a = Math.atan2(f.x - her.x, f.z - her.z);
            swim(ctx, f, f.x + Math.sin(a) * 8, f.z + Math.cos(a) * 8, SHARK.swim * 1.6, SHARK.turns, dt);
            continue;
          }
          if (f.phase === 'turn') {
            const l = f.lane!, a = Math.atan2(l.x1 - l.x0, l.z1 - l.z0);
            f.v = 0;
            f.yaw = wrap(f.yaw + wrap(a - f.yaw) * Math.min(1, dt * 6));
            if (f.pt < SHARK.sign) continue;
            f.yaw = a;
            go(f, 'rush');
            teller.tell('rush', f.x, f.z, { i: f.i });
          } else if (f.phase === 'rush') {
            const how = runLane(f.lane!, f, her, between(SHARK.rush, k.strong), f.pt, dt, SHARK.width + 0.45);
            if (how === 'on') continue;
            if (how === 'struck') {
              nibble(ctx, craft, SHARK.bite);
              teller.tell('bite', f.x, f.z, { i: f.i });
              f.yaw = wrap(f.yaw + k.dir * 2.2);
              f.v = 1.5;
            }
            f.lane = null;
            k.wait = between(SHARK.between, k.strong);
            go(f, 'past');
          } else {
            // Round the wreck, or round her; just after a rush, wider.
            const c = k.round ? her : w, r0 = k.round ? SHARK.ring : SHARK.wreck, r = f.phase === 'past' ? r0 + 3 : r0 + 0.5 * Math.sin(k.t * 0.7 + f.i * 2);
            const lead = k.round ? 0.7 : 0, place = Math.atan2(f.x - c.x, f.z - c.z) + k.dir * 0.75;
            const far = Math.hypot(f.x - c.x, f.z - c.z) > r + 3;
            swim(ctx, f, c.x + way.x * lead + Math.sin(place) * r, c.z + way.z * lead + Math.cos(place) * r, far ? SHARK.swim * 1.7 + way.speed * 0.4 : SHARK.swim + (k.round ? way.speed * 0.3 : 0), SHARK.turns, dt);
            if (f.phase === 'past' && f.pt >= SHARK.away) go(f, 'ring');
          }
        }
        reclaim();
        if ((k.going !== null && k.going >= SHARK.leaves) || (k.sinks !== null && k.sinks >= SHARK.dies + 1.5 && !up.length)) {
          now = null;
          reclaim();
          return false;
        }
        return true;
      },
      cut() {
        now = null;
        reclaim();
      },
      off() {
        if (!now || now.going !== null) return;
        now.going = 0;
        now.sinks ??= 0;
        for (const f of now.all) f.lane = null;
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
        get beaten() {
          return bag.beaten;
        },
      },
    };
  },
});
