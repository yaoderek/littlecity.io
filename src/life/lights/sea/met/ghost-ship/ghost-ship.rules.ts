// The ghost ship (Sea 36), in a fog of its own, once she has a fleet to be hunted (GHOST.least). Pure.
//
// Watch it down a gun and it thins to nothing: her aim held on it GHOST.stare seconds and it is gone, to come out of the fog
// on another side. But to fire it must be there: its lantern flares, it is solid, and where its ball comes down is drawn on
// the water. Turn out of that and shoot back while it stands. Fog closes her sight while it is by; sailed clear of, it lets go.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { hullsRound, mayLie } from '@/empire/lights/fighting/hulls';
import { headingOf, type HullBox } from '@/empire/voyage/sailing';
import { fleetStrength, shipsOwned } from '../../../fighting/kraken/fair';
import { joinDeck } from '../deck/deck.rules';
import { inRound, lobAt, swim, Teller, type Lob, type Swimmer, type Told } from '../kit/acts';
import { bagOf, BEAST, clamp01, coin, fightNear, grow, gunsAboard, Hail, harbour, helmCraft, nibble, Way, wet, whole, wildWater } from '../kit/beast';

export const GHOST = {
  /** Her fleet's strength (../../../fighting/kraken/fair.ts) before it is ever met. */
  least: 5,
  hits: [3, 6] as readonly [number, number],
  r: 1.5,
  /** Where it sails about her, and how fast. */
  ring: 8,
  sails: 2.8,
  turns: 1,
  /** Seconds her aim may rest on it (within `under` columns) before it goes; seconds gone. */
  stare: 1.6,
  under: 2.6,
  gone: 2.8,
  /** Seconds between its shots (by `grow`); solid before the ball is away; solid after. */
  every: [6, 4.2] as readonly [number, number],
  flares: 1.3,
  stands: 2.6,
  /** Its ball: seconds in the air, its round, part of a hit. */
  flies: 1.9,
  round: 1.3,
  ball: 0.75,
  sight: 17,
  comes: 3,
  leaves: 3.5,
  dies: 5.5,
  lost: 40,
  most: 170,
} as const;

export type GhostPhase = 'come' | 'sail' | 'flare' | 'stand' | 'gone' | 'dead' | 'leave';
export interface GhostNow extends Swimmer {
  n: number;
  t: number;
  phase: GhostPhase;
  pt: number;
  hits: number;
  taken: number;
  strong: number;
  dir: 1 | -1;
  /** Seconds her aim has rested on it; till its next shot. */
  stared: number;
  wait: number;
  balls: Lob[];
}
export type GhostTold = Told<'up' | 'fade' | 'back' | 'flare' | 'shot' | 'fall' | 'struck' | 'hit' | 'dead'>;
export interface Ghost {
  readonly now: Readonly<GhostNow> | null;
  readonly told: readonly GhostTold[];
  readonly beaten: number;
  /** Where her aim lies on the water now (null: nowhere). */
  aimed(p: { x: number; z: number } | null): void;
}

/** Her hull (columns). */
const LONG = 4.6, BEAM = 1.3;

export default defineRules<{ met: number; beaten: number }, Ghost>({
  name: 'ghost-ship',
  read: (v) => ({ met: whole(bagOf(v).met), beaten: whole(bagOf(v).beaten) }),
  install({ ctx, bag, seed }) {
    const teller = new Teller<GhostTold['what']>(ctx), way = new Way();
    const hail = new Hail();
    let now: GhostNow | null = null, claims: FoeClaim[] = [], aim: { x: number; z: number } | null = null;
    const go = (k: GhostNow, p: GhostPhase): void => {
      k.phase = p;
      k.pt = 0;
    };
    const boxOf = (x: number, z: number, yaw: number): HullBox => ({ x, z, heading: headingOf(Math.sin(yaw), Math.cos(yaw)), long: LONG, beam: BEAM });
    const there = (k: GhostNow): boolean => k.phase === 'sail' || k.phase === 'flare' || k.phase === 'stand';
    const reclaim = (): void => {
      const k = now;
      claims = k && there(k) ? [{ id: `ghost-ship-${k.n}`, x: k.x, z: k.z, r: GHOST.r, hits: k.hits, taken: k.taken, afloat: true, heading: headingOf(Math.sin(k.yaw), Math.cos(k.yaw)), long: LONG, passes: true }] : [];
    };
    ctx.claimFoes('ghost-ship', () => claims, (id) => {
      const k = now;
      if (!k || id !== `ghost-ship-${k.n}` || !there(k)) return;
      k.taken++;
      if (k.taken >= k.hits) {
        go(k, 'dead');
        bag.beaten++;
        teller.tell('dead', k.x, k.z, { gold: coin(ctx, k.x, k.z, at(PAY.beasts.ghost, stageOf(ctx.s, k.x, k.z))) });
      } else teller.tell('hit', k.x, k.z);
      reclaim();
      ctx.emit('changed', null);
    });
    joinDeck(ctx, {
      name: 'ghost-ship',
      fight: true,
      tall: 4,
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || gunsAboard(ctx, helmCraft(ctx, her)) < 1 || !wildWater(ctx, at.x, at.z, her, BEAST.near) || !wet(ctx, her.x, her.z, 12) || !wet(ctx, at.x, at.z, 5)) return false;
        return prepared === true || (fleetStrength(shipsOwned(ctx.s)) >= GHOST.least && !fightNear(ctx, her));
      },
      begin(at, her) {
        bag.met++;
        const strong = grow(ctx, her), dir: 1 | -1 = rand(seed, 'ghost-ship', bag.met) < 0.5 ? -1 : 1;
        // (Sea 52: out of the fog where the deck laid it, out of her sight.)
        const { x, z } = at;
        now = { n: bag.met, t: 0, x, z, yaw: Math.atan2(her.x - x, her.z - z) + dir * 1.5, v: GHOST.sails, phase: 'come', pt: 0, hits: Math.round(GHOST.hits[0] + (GHOST.hits[1] - GHOST.hits[0]) * clamp01(strong)), taken: 0, strong, dir, stared: 0, wait: 3, balls: [] };
        hail.begin();
        reclaim();
      },
      step(dt, her) {
        const k = now;
        if (!k) return false;
        k.t += dt;
        k.pt += dt;
        const craft = helmCraft(ctx, her), d = Math.hypot(k.x - her.x, k.z - her.z);
        if (hail.now(ctx, dt, her, k.x, k.z, 4)) teller.tell('up', k.x, k.z, { first: bag.met === 1 });
        for (const q of k.balls) {
          q.t += dt;
          if (q.t < q.T) continue;
          const hit = inRound(her, q.x, q.z, q.r) && !goneOf(ctx, craft);
          if (hit) nibble(ctx, craft, GHOST.ball);
          teller.tell(hit ? 'struck' : 'fall', q.x, q.z);
        }
        if (k.balls.some((q) => q.t >= q.T)) k.balls = k.balls.filter((q) => q.t < q.T);
        if (k.phase !== 'dead' && k.phase !== 'leave') {
          if (d > GHOST.lost || k.t > GHOST.most || harbour(ctx, her.x, her.z, her) || goneOf(ctx, craft) || fightNear(ctx, her)) go(k, 'leave');
          else {
            const place = Math.atan2(k.x - her.x, k.z - her.z) + k.dir * 0.6, far = d > GHOST.ring + 4;
            const v = k.phase === 'gone' ? 9 : k.phase === 'stand' || k.phase === 'flare' ? GHOST.sails * 0.5 + way.speed * 0.8 : (far ? GHOST.sails * 1.7 : GHOST.sails) + way.speed * 0.7;
            swim(ctx, k, her.x + way.x + Math.sin(place) * GHOST.ring, her.z + way.z + Math.cos(place) * GHOST.ring, v, k.phase === 'gone' ? 4 : GHOST.turns, dt, (x, z, yaw) => {
              // (Sea 37) Round every hull, seen or not: she never fades back into one.
              const me = boxOf(k.x, k.z, k.yaw);
              return mayLie(me, boxOf(x, z, yaw), hullsRound(ctx, `foe:ghost-ship-${k.n}`, me, 3));
            });
          }
        } else k.v *= Math.exp(-0.8 * dt);
        const on = !!aim && Math.hypot(aim.x - k.x, aim.z - k.z) < GHOST.under;
        k.stared = k.phase === 'sail' && on ? k.stared + dt : Math.max(0, k.stared - dt * 0.7);
        switch (k.phase) {
          case 'come':
            if (k.pt >= GHOST.comes) go(k, 'sail');
            break;
          case 'sail':
            k.wait -= dt;
            if (k.stared >= GHOST.stare) {
              k.stared = 0;
              go(k, 'gone');
              teller.tell('fade', k.x, k.z);
            } else if (k.wait <= 0 && d < 15) {
              k.balls.push(lobAt(k, her, way, GHOST.round, GHOST.flares + GHOST.flies, 0, GHOST.flares));
              go(k, 'flare');
              teller.tell('flare', k.x, k.z);
            }
            break;
          case 'flare':
            // (Its ball leaves from where it is by then.)
            for (const q of k.balls) if (q.t < q.hold) [q.x0, q.z0] = [k.x, k.z];
            if (k.pt >= GHOST.flares) {
              go(k, 'stand');
              teller.tell('shot', k.x, k.z);
            }
            break;
          case 'stand':
            if (k.pt >= GHOST.stands) {
              k.wait = GHOST.every[0] + (GHOST.every[1] - GHOST.every[0]) * k.strong;
              go(k, 'sail');
            }
            break;
          case 'gone':
            if (k.pt >= GHOST.gone) {
              k.wait = Math.min(k.wait, 2.2);
              go(k, 'sail');
              teller.tell('back', k.x, k.z);
            }
            break;
          default:
        }
        reclaim();
        if ((k.phase === 'dead' && k.pt >= GHOST.dies) || (k.phase === 'leave' && k.pt >= GHOST.leaves)) {
          now = null;
          reclaim();
          return false;
        }
        return true;
      },
      effect: () => ({ sight: now && now.phase !== 'dead' && now.phase !== 'leave' ? GHOST.sight : null }),
      cut() {
        now = null;
        reclaim();
      },
      off() {
        if (now && now.phase !== 'dead' && now.phase !== 'leave') go(now, 'leave');
        if (now) now.balls = [];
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
        aimed(p) {
          aim = p;
        },
      },
    };
  },
});
