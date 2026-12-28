// The giant crab (Sea 36), risen in the shallows under a shore, a sandbar or a reef. Pure.
//
// Shut in its shell, a ball rings off it. To throw it must open: it lifts its claws, a rock between them, and where the rock
// will come down is drawn on the water; turn out of that, and shoot while the claws are up (long enough for a ball laid as
// they lift). Struck open, it drops the rock. Three to five balls. Sail on and it sinks back.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { inSight } from '@/empire/lights/shared/births';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import { joinDeck, type Her } from '../deck/deck.rules';
import { inRound, lobAt, Teller, type Lob, type Told } from '../kit/acts';
import { bagOf, BEAST, clamp01, coin, fightNear, grow, gunsAboard, Hail, harbour, helmCraft, nibble, TAU, Way, wet, whole, wildWater, wrap } from '../kit/beast';

export const CRAB = {
  hits: [3, 5] as readonly [number, number],
  r: 1.15,
  tall: 2,
  /** Seconds it takes to rise and to sink, shut in its shell between throws (by `grow`), with its claws up, thrown and open yet, reeling. */
  rise: 2,
  sinks: 2.4,
  shut: [3.4, 2.2] as readonly [number, number],
  lift: 2.6,
  open: 0.8,
  reel: 1.3,
  dies: 4.6,
  /** The rock: seconds in the air, the round it strikes, part of a hit. */
  flies: 1.9,
  /** Seconds before it throws that the landing is chosen and drawn. */
  marks: 0.9,
  round: 1.35,
  rock: 0.75,
  /** From this strong it throws two. */
  two: 0.55,
  /** It throws at her within this; left this far off for `bored` seconds, it sinks. */
  reach: 19,
  bored: 5,
  lost: 40,
  most: 130,
} as const;

export type CrabPhase = 'rise' | 'shut' | 'lift' | 'open' | 'reel' | 'dead' | 'sink';
export interface CrabNow {
  n: number;
  t: number;
  x: number;
  z: number;
  /** The way it faces. */
  yaw: number;
  hits: number;
  taken: number;
  phase: CrabPhase;
  pt: number;
  strong: number;
  rocks: Lob[];
  bored: number;
}
export type CrabTold = Told<'up' | 'lift' | 'throw' | 'clang' | 'hit' | 'fall' | 'struck' | 'dead'>;
export interface Crab {
  readonly now: Readonly<CrabNow> | null;
  readonly told: readonly CrabTold[];
  readonly beaten: number;
}
const between = (r: readonly [number, number], t: number): number => r[0] + (r[1] - r[0]) * t;

/** Water within a few columns of the shore, open to seaward, ahead of her: where a crab may stand. */
export function shoreNear(ctx: Ctx, her: Readonly<Her>, at: Readonly<{ x: number; z: number }>, seen = false): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null, bd = Infinity;
  // (Sea 52: as far off as the deck asks, and never where she would see it come up.)
  const from = Math.hypot(at.x - her.x, at.z - her.z), far = Math.max(30, from + 15), most = Math.max(17, from);
  const [fx, fz] = directionOf(her.heading);
  for (let r = 0; r <= 15; r += 1.5) {
    const n = Math.max(1, Math.round(r * 3));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, x = Math.floor(at.x + Math.sin(a) * r) + 0.5, z = Math.floor(at.z + Math.cos(a) * r) + 0.5, dx = x - her.x, dz = z - her.z, d = Math.hypot(dx, dz);
      if (d < 11 || d > far || dx * fx + dz * fz < d * 0.4 || !wet(ctx, x, z, 1)) continue;
      // Land behind it, two to four columns off; none on the side toward her.
      const s = Math.atan2(dx, dz);
      let land = false, clear = true;
      for (const o of [-1, -0.5, 0, 0.5, 1]) {
        land ||= [2, 3, 4].some((q) => !wet(ctx, x + Math.sin(s + o) * q, z + Math.cos(s + o) * q, 0));
        clear &&= [2, 5, 8].every((q) => wet(ctx, x - Math.sin(s + o * 0.5) * q, z - Math.cos(s + o * 0.5) * q, 0));
      }
      if (land && clear && Math.abs(d - most) < bd && (seen || !inSight(ctx, x, z, CRAB.tall, CRAB.r))) [best, bd] = [{ x, z }, Math.abs(d - most)];
    }
  }
  return best;
}

export default defineRules<{ met: number; beaten: number }, Crab>({
  name: 'crab',
  read: (v) => ({ met: whole(bagOf(v).met), beaten: whole(bagOf(v).beaten) }),
  install({ ctx, bag, seed }) {
    const teller = new Teller<CrabTold['what']>(ctx), way = new Way();
    const hail = new Hail();
    /** She has been by it; this far off she has sailed on. */
    let met = false, lost: number = CRAB.lost;
    let now: CrabNow | null = null, claims: FoeClaim[] = [], spot: { x: number; z: number } | null = null;
    const up = (k: CrabNow): boolean => k.phase !== 'dead' && k.phase !== 'sink' && !(k.phase === 'rise' && k.pt < CRAB.rise * 0.6);
    const open = (k: CrabNow): boolean => k.phase === 'lift' || k.phase === 'open' || k.phase === 'reel';
    const reclaim = (): void => {
      claims = now && up(now) ? [{ id: `crab-${now.n}`, x: now.x, z: now.z, r: CRAB.r, hits: now.hits, taken: now.taken, afloat: true, passes: true }] : [];
    };
    const go = (k: CrabNow, p: CrabPhase): void => {
      k.phase = p;
      k.pt = 0;
    };
    ctx.claimFoes('crab', () => claims, (id) => {
      const k = now;
      if (!k || id !== `crab-${k.n}` || !up(k)) return;
      if (!open(k)) {
        teller.tell('clang', k.x, k.z);
        return;
      }
      k.taken++;
      // (What it held it drops.)
      k.rocks = k.rocks.filter((q) => q.t >= q.hold);
      if (k.taken >= k.hits) {
        go(k, 'dead');
        bag.beaten++;
        teller.tell('dead', k.x, k.z, { gold: coin(ctx, k.x, k.z, at(PAY.beasts.crab, stageOf(ctx.s, k.x, k.z))) });
      } else {
        go(k, 'reel');
        teller.tell('hit', k.x, k.z);
      }
      reclaim();
      ctx.emit('changed', null);
    });
    joinDeck(ctx, {
      name: 'crab',
      fight: true,
      still: true,
      tall: CRAB.tall,
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || gunsAboard(ctx, helmCraft(ctx, her)) < 1 || !wildWater(ctx, at.x, at.z, her, BEAST.near)) return false;
        if (!prepared && fightNear(ctx, her)) return false;
        const p = shoreNear(ctx, her, at, prepared);
        if (!p || !wildWater(ctx, p.x, p.z, her, BEAST.near)) return false;
        spot = p;
        return true;
      },
      begin(at, her) {
        bag.met++;
        const p = (spot && Math.hypot(spot.x - at.x, spot.z - at.z) < 16 ? spot : shoreNear(ctx, her, at, true)) ?? at, strong = grow(ctx, her);
        now = { n: bag.met, t: 0, x: p.x, z: p.z, yaw: Math.atan2(her.x - p.x, her.z - p.z), hits: Math.round(between(CRAB.hits, clamp01(strong + (rand(seed, 'crab', bag.met) - 0.5) * 0.3))), taken: 0, phase: 'rise', pt: 0, strong, rocks: [], bored: 0 };
        [met, lost] = [false, Math.max(CRAB.lost, Math.hypot(p.x - her.x, p.z - her.z) + 15)];
        hail.begin();
        reclaim();
      },
      step(dt, her) {
        const k = now;
        if (!k) return false;
        k.t += dt;
        k.pt += dt;
        const craft = helmCraft(ctx, her), d = Math.hypot(her.x - k.x, her.z - k.z);
        for (const q of k.rocks) {
          q.t += dt;
          if (q.t < q.T) continue;
          const hit = inRound(her, q.x, q.z, q.r) && !goneOf(ctx, craft);
          if (hit) nibble(ctx, craft, CRAB.rock);
          teller.tell(hit ? 'struck' : 'fall', q.x, q.z);
        }
        if (k.rocks.some((q) => q.t >= q.T)) k.rocks = k.rocks.filter((q) => q.t < q.T);
        // It keeps its face to her (shut, side on to her: only shell).
        if (k.phase !== 'dead' && k.phase !== 'sink') k.yaw = wrap(k.yaw + wrap(Math.atan2(her.x - k.x, her.z - k.z) - k.yaw) * (1 - Math.exp(-3 * dt)));
        if (hail.now(ctx, dt, her, k.x, k.z, CRAB.tall)) teller.tell('up', k.x, k.z, { first: bag.met === 1 });
        // (Laid far ahead it lies shut till she is by.)
        met ||= d < CRAB.reach + 8;
        k.bored = met && d > CRAB.reach + 3 ? k.bored + dt : 0;
        if (k.phase !== 'dead' && k.phase !== 'sink' && (d > lost || k.bored > CRAB.bored || k.t > CRAB.most || harbour(ctx, her.x, her.z, her) || fightNear(ctx, her) || goneOf(ctx, craft))) go(k, 'sink');
        switch (k.phase) {
          case 'rise':
            if (k.pt >= CRAB.rise) go(k, 'shut');
            break;
          case 'shut':
            if (k.pt >= between(CRAB.shut, k.strong) && d < CRAB.reach) {
              go(k, 'lift');
              teller.tell('lift', k.x, k.z);
            }
            break;
          case 'lift':
            if (k.pt >= CRAB.lift - CRAB.marks && !k.rocks.some((q) => q.t < q.hold)) {
              const two = k.strong >= CRAB.two, T = CRAB.marks + CRAB.flies;
              k.rocks.push(lobAt(k, her, way, CRAB.round, T, two ? -1.3 : 0, CRAB.marks));
              if (two) k.rocks.push(lobAt(k, her, way, CRAB.round, T + 0.35, 1.5, CRAB.marks));
            }
            if (k.pt >= CRAB.lift) {
              go(k, 'open');
              teller.tell('throw', k.x, k.z);
            }
            break;
          case 'open':
            if (k.pt >= CRAB.open) go(k, 'shut');
            break;
          case 'reel':
            if (k.pt >= CRAB.reel) go(k, 'shut');
            break;
          default:
        }
        reclaim();
        if ((k.phase === 'dead' && k.pt >= CRAB.dies) || (k.phase === 'sink' && k.pt >= CRAB.sinks)) {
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
        if (now && now.phase !== 'dead' && now.phase !== 'sink') go(now, 'sink');
        if (now) now.rocks = [];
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
