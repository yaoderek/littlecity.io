// The manta ray (Sea 36): as broad as a ship, and peaceful. Pure.
//
// It comes up from astern, glides along beneath her, wheels wide and comes under again; sailed over at speed it takes fright
// and leaps clear out of the sea. It never begins a fight: no fleet fires on it, no ring marks it. Shot by her own hand, it
// turns on her: it goes under, its shadow marked where it will come down, leaps, and falls flat there. It lies winded on the
// water after: that is when to shoot. (Not an enemy till then: its claim is of the `sea`, as a friendly town's ship is.)

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { joinDeck } from '../deck/deck.rules';
import { inRound, sailsTo, swim, Teller, type Swimmer, type Told } from '../kit/acts';
import { bagOf, BEAST, clamp01, coin, fightNear, grow, Hail, harbour, helmCraft, nibble, Way, wet, whole, wildWater } from '../kit/beast';

export const MANTA = {
  /** Its glide with her, the seconds it stays, how wide it wheels. */
  glide: 3.2,
  turns: 1.1,
  stays: 46,
  leaves: 5,
  wheel: 9,
  /** Sailed over within this at more than this pace, it leaps; not again for so long. */
  over: 2.6,
  fright: 2.6,
  rest: 14,
  leap: 1.7,
  high: 2.6,
  /** Shot: the hits it takes, its mark's round, seconds marked before it falls there, winded after, circling between. */
  hits: [4, 6] as readonly [number, number],
  round: 2.3,
  mark: 2.8,
  winded: 3.4,
  circles: 2.6,
  slam: 0.75,
  r: 1.5,
  dies: 5,
  lost: 44,
  most: 150,
} as const;

export type MantaPhase = 'glide' | 'leap' | 'circle' | 'mark' | 'winded' | 'dead' | 'leave';
export interface MantaNow extends Swimmer {
  n: number;
  t: number;
  phase: MantaPhase;
  pt: number;
  hits: number;
  taken: number;
  angry: boolean;
  strong: number;
  side: 1 | -1;
  /** Wheeling wide of her (else going under). */
  wide: boolean;
  rest: number;
  /** Where it will come down, and from where it leaps. */
  mark: { x: number; z: number; x0: number; z0: number } | null;
}
export type MantaTold = Told<'up' | 'leap' | 'splash' | 'angry' | 'mark' | 'slam' | 'struck' | 'hit' | 'dead'>;
export interface Manta {
  readonly now: Readonly<MantaNow> | null;
  readonly told: readonly MantaTold[];
  readonly beaten: number;
}

export default defineRules<{ met: number; beaten: number }, Manta>({
  name: 'manta',
  read: (v) => ({ met: whole(bagOf(v).met), beaten: whole(bagOf(v).beaten) }),
  install({ ctx, bag, seed }) {
    const teller = new Teller<MantaTold['what']>(ctx), way = new Way();
    const hail = new Hail();
    let now: MantaNow | null = null, claims: FoeClaim[] = [];
    const go = (k: MantaNow, p: MantaPhase): void => {
      k.phase = p;
      k.pt = 0;
    };
    const reclaim = (): void => {
      const k = now;
      claims = k && k.phase !== 'dead' && k.phase !== 'leave' ? [{ id: `manta-${k.n}`, x: k.x, z: k.z, r: MANTA.r, hits: k.hits, taken: k.taken, afloat: true, heading: headingOf(Math.sin(k.yaw), Math.cos(k.yaw)), passes: true, ...(k.angry ? {} : { town: 'sea' }) }] : [];
    };
    ctx.claimFoes('manta', () => claims, (id) => {
      const k = now;
      if (!k || id !== `manta-${k.n}` || k.phase === 'dead' || k.phase === 'leave') return;
      k.taken++;
      if (!k.angry) {
        k.angry = true;
        teller.tell('angry', k.x, k.z);
        go(k, 'circle');
      }
      if (k.taken >= k.hits) {
        k.mark = null;
        go(k, 'dead');
        bag.beaten++;
        teller.tell('dead', k.x, k.z, { gold: coin(ctx, k.x, k.z, at(PAY.beasts.manta, stageOf(ctx.s, k.x, k.z))) });
      } else teller.tell('hit', k.x, k.z);
      reclaim();
      ctx.emit('changed', null);
    });
    joinDeck(ctx, {
      name: 'manta',
      tall: 1,
      wide: 2,
      // (A sight, till she makes a fight of it.)
      get fight() {
        return now?.angry === true;
      },
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || !wildWater(ctx, at.x, at.z, her, BEAST.near) || !wet(ctx, her.x, her.z, 9) || !wet(ctx, at.x, at.z, 5)) return false;
        return prepared === true || !fightNear(ctx, her);
      },
      begin(at, her) {
        bag.met++;
        const strong = grow(ctx, her), side: 1 | -1 = rand(seed, 'manta', bag.met, 'side') < 0.5 ? -1 : 1;
        // (Sea 52: where the deck laid it, out of her sight; it glides up to her.)
        const { x, z } = at;
        now = { n: bag.met, t: 0, x, z, yaw: Math.atan2(her.x - x, her.z - z), v: MANTA.glide, phase: 'glide', pt: 0, hits: Math.round(MANTA.hits[0] + (MANTA.hits[1] - MANTA.hits[0]) * clamp01(strong)), taken: 0, angry: false, strong, side, wide: false, rest: 7, mark: null };
        hail.begin();
        reclaim();
      },
      step(dt, her) {
        const k = now;
        if (!k) return false;
        k.t += dt;
        k.pt += dt;
        k.rest -= dt;
        const craft = helmCraft(ctx, her), [fx, fz] = directionOf(her.heading), d = Math.hypot(k.x - her.x, k.z - her.z);
        if (hail.now(ctx, dt, her, k.x, k.z, 1)) teller.tell('up', k.x, k.z, { first: bag.met === 1 });
        if (k.phase !== 'dead' && k.phase !== 'leave' && k.phase !== 'leap' && (d > MANTA.lost || k.t > (k.angry ? MANTA.most : MANTA.stays) || harbour(ctx, her.x, her.z, her) || goneOf(ctx, craft) || (!k.angry && fightNear(ctx, her)))) {
          k.mark = null;
          go(k, 'leave');
        }
        switch (k.phase) {
          case 'glide': {
            // Under her from astern to well ahead, then wheeling wide to one side and letting her sail by, and under again.
            const along = (k.x - her.x) * fx + (k.z - her.z) * fz, pace = way.speed;
            if (!k.wide && along > 9) [k.wide, k.side] = [true, k.side === 1 ? -1 : 1];
            else if (k.wide && along < -8) k.wide = false;
            const on = along + 5, over = k.wide ? k.side * MANTA.wheel : 0;
            swim(ctx, k, her.x + fx * on - fz * over, her.z + fz * on + fx * over, k.wide ? Math.max(1.4, pace * 0.62) : Math.max(MANTA.glide, pace * 1.35), MANTA.turns, dt);
            if (k.rest <= 0 && d < MANTA.over && way.speed > MANTA.fright) {
              k.rest = MANTA.rest;
              go(k, 'leap');
              teller.tell('leap', k.x, k.z);
            }
            break;
          }
          case 'leap': {
            // Clear of her side as it goes up.
            const a = Math.atan2(fx, fz) - k.side * 1.1;
            swim(ctx, k, k.x + Math.sin(a) * 9, k.z + Math.cos(a) * 9, 5.4, 2.6, dt);
            if (k.pt >= MANTA.leap) {
              teller.tell('splash', k.x, k.z);
              go(k, 'glide');
            }
            break;
          }
          case 'circle': {
            const place = Math.atan2(k.x - her.x, k.z - her.z) + k.side * 0.8;
            swim(ctx, k, her.x + way.x * 0.7 + Math.sin(place) * MANTA.wheel, her.z + way.z * 0.7 + Math.cos(place) * MANTA.wheel, MANTA.glide * 1.6 + way.speed * 0.3, 2.4, dt);
            if (k.pt >= MANTA.circles) {
              const at = sailsTo(her, way, (t) => t >= MANTA.mark);
              if (!wet(ctx, at.x, at.z, 1)) break;
              k.mark = { x: at.x, z: at.z, x0: k.x, z0: k.z };
              go(k, 'mark');
              teller.tell('mark', at.x, at.z);
            }
            break;
          }
          case 'mark': {
            // Down it goes, then up in one long leap onto the mark.
            const m = k.mark!, u = clamp01((k.pt - (MANTA.mark - MANTA.leap)) / MANTA.leap);
            k.yaw = Math.atan2(m.x - m.x0, m.z - m.z0);
            [k.x, k.z] = [m.x0 + (m.x - m.x0) * u, m.z0 + (m.z - m.z0) * u];
            if (k.pt < MANTA.mark) break;
            const hit = inRound(her, m.x, m.z, MANTA.round);
            if (hit) nibble(ctx, craft, MANTA.slam);
            teller.tell(hit ? 'struck' : 'slam', m.x, m.z);
            k.mark = null;
            k.v = 0.4;
            go(k, 'winded');
            break;
          }
          case 'winded':
            swim(ctx, k, k.x + Math.sin(k.yaw) * 5, k.z + Math.cos(k.yaw) * 5, 0.5, 0.3, dt);
            if (k.pt >= MANTA.winded) go(k, 'circle');
            break;
          case 'leave': {
            const a = Math.atan2(k.x - her.x, k.z - her.z);
            swim(ctx, k, k.x + Math.sin(a) * 9, k.z + Math.cos(a) * 9, MANTA.glide * 1.4, 1.4, dt);
            break;
          }
          default:
            k.v *= Math.exp(-2 * dt);
        }
        reclaim();
        if ((k.phase === 'dead' && k.pt >= MANTA.dies) || (k.phase === 'leave' && k.pt >= MANTA.leaves)) {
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
        if (!now || now.phase === 'dead' || now.phase === 'leave') return;
        now.mark = null;
        go(now, 'leave');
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
