// The Kraken's Arm (Fighting 33). Owner: Fighting. Pure.
//
// The two arms let go of her sides, go under, and come up round an enemy ship near her: it is held where it lies for SEIZE.holds
// seconds, squeezed every SEIZE.every, and lays its guns wide. Then they come home and want SEIZE.rest seconds before they can do it
// again. At the helm she sends them at the enemy she points at (else the nearest); a ship of her fleet sends them herself. A giant,
// a fort or a beast is too great for them.
import { dazeFoe, enemy, foeById, foesOf, moveFoe, slowFoe, strikeFoe, type Foe, type SeenShip } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { shipsWith } from '../gift';
import type { Power } from '../power';

export const SEIZE = { reach: 11, points: 5, holds: 5.5, every: 1, first: 1, hits: 2, rest: 16, giant: 90 } as const;

export interface Seized {
  ship: string;
  foe: string;
  /** Where it is held, and how it lay. */
  x: number;
  z: number;
  heading: number;
  long: number;
  beam: number;
  /** Seconds of play: seized, let go. */
  at: number;
  till: number;
  /** Times it was squeezed, and whether it went down in them. */
  squeezed: number;
  sunk: boolean;
}

export function seizing(ctx: Ctx, picked: () => string | null): Power & { readonly seized: Readonly<Seized> | null; step(): boolean } {
  let hold: Seized | null = null;
  const rests = new Map<string, number>();
  const fits = (o: SeenShip, f: Foe): boolean =>
    enemy(f) && f.afloat && !f.passes && f.heading !== null && f.taken < f.hits && f.hits <= SEIZE.giant && Math.hypot(f.x - o.x, f.z - o.z) <= SEIZE.reach;
  const nearest = (o: SeenShip, x: number, z: number, within: number): Foe | null => {
    let best: Foe | null = null, d = within;
    for (const f of foesOf(ctx)) {
      const q = Math.hypot(f.x - x, f.z - z);
      if (q <= d && fits(o, f)) [best, d] = [f, q];
    }
    return best;
  };
  const ready = (key: string): number => (hold?.ship === key ? 0 : 1 - Math.min(1, Math.max(0, (rests.get(key) ?? -Infinity) - ctx.s.played) / SEIZE.rest));
  const seize = (o: SeenShip, f: Foe): void => {
    hold = { ship: o.key, foe: f.id, x: f.x, z: f.z, heading: f.heading!, long: f.long ?? 4, beam: f.beam ?? 1.6, at: ctx.s.played, till: ctx.s.played + SEIZE.holds, squeezed: 0, sunk: false };
    rests.set(o.key, hold.till + SEIZE.rest);
  };
  return {
    get seized() {
      return hold;
    },
    now: (o) => ({ ready: ready(o.key), on: hold?.ship === o.key }),
    use(o, p) {
      if (hold || ready(o.key) < 1) return 'wait';
      const f = (p && nearest(o, p.x, p.z, SEIZE.points)) || nearest(o, o.x, o.z, SEIZE.reach);
      if (!f) return 'no';
      seize(o, f);
      return 'ok';
    },
    step() {
      const t = ctx.s.played, ships = shipsWith(ctx, 'krakens-arm');
      if (hold) {
        const h = hold, f = foeById(ctx, h.foe);
        if (!ships.some((o) => o.key === h.ship)) hold = null;
        else if (!f || f.taken >= f.hits) {
          // (It is beaten in their grip: they hold on a moment, then go home.)
          if (!h.sunk) [h.sunk, h.till] = [true, Math.min(h.till, t + 0.7)];
          if (t >= h.till) hold = null;
        } else if (t >= h.till) hold = null;
        else {
          slowFoe(ctx, h.foe, 0.1, t + 0.4);
          dazeFoe(ctx, h.foe, t + 0.8);
          moveFoe(ctx, h.foe, h.x, h.z, h.heading);
          if (t < h.at + SEIZE.first + h.squeezed * SEIZE.every) return false;
          h.squeezed++;
          for (let i = 0; i < SEIZE.hits; i++) if (!strikeFoe(ctx, h.foe)) break;
          return true;
        }
        return hold === null;
      }
      for (const o of ships) {
        if (o.helm || ready(o.key) < 1) continue;
        const p = picked(), pf = p ? foeById(ctx, p) : undefined, f = pf && fits(o, pf) ? pf : nearest(o, o.x, o.z, SEIZE.reach);
        if (!f) continue;
        seize(o, f);
        return true;
      }
      return false;
    },
  };
}
