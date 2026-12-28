// The Sirens' Shell at work (Sea 55). Owner: Sea. Pure.
//
// What they did to her fleet, done to theirs: sung through (G), one enemy ship within CALL.reach of her, the one she points at or else the
// nearest, falls to dreaming. For CALL.lasts seconds it leaves its line and comes drifting to the song, its guns laid wide. Then the shell
// wants CALL.rest seconds. One ship, but from farther off than the Angler's lamp reaches, and longer. A ship of her fleet sings by herself.
// A giant, a fort or a beast does not hear it.
import { enemy, foeById, foesOf, type Foe, type SeenShip } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { entranced } from '../angler/beckon';
import { shipsWith } from '../gift';
import type { Power } from '../power';

export const CALL = { reach: 38, points: 7, lasts: 11, rest: 24, pace: 2.1, stops: 8, turn: 60, giant: 90 } as const;

export interface Called {
  ship: string;
  foe: string;
  /** Seconds of play: sung, and over. */
  at: number;
  till: number;
}

export function calling(ctx: Ctx): Power & { readonly called: Readonly<Called> | null; step(dt: number): boolean } {
  let now: Called | null = null;
  const rests = new Map<string, number>();
  const fits = (o: SeenShip, f: Foe): boolean => enemy(f) && f.afloat && !f.passes && f.heading !== null && f.taken < f.hits && f.hits <= CALL.giant && Math.hypot(f.x - o.x, f.z - o.z) <= CALL.reach;
  const nearest = (o: SeenShip, x: number, z: number, within: number): Foe | null => {
    let best: Foe | null = null, d = within;
    for (const f of foesOf(ctx)) {
      const q = Math.hypot(f.x - x, f.z - z);
      if (q <= d && fits(o, f)) [best, d] = [f, q];
    }
    return best;
  };
  const ready = (key: string): number => (now?.ship === key ? 0 : 1 - Math.min(1, Math.max(0, (rests.get(key) ?? -Infinity) - ctx.s.played) / CALL.rest));
  const sing = (o: SeenShip, p: { x: number; z: number } | null): boolean => {
    const f = (p && nearest(o, p.x, p.z, CALL.points)) || nearest(o, o.x, o.z, CALL.reach);
    if (!f) return false;
    now = { ship: o.key, foe: f.id, at: ctx.s.played, till: ctx.s.played + CALL.lasts };
    rests.set(o.key, now.till + CALL.rest);
    return true;
  };
  return {
    get called() {
      return now;
    },
    now: (o) => ({ ready: ready(o.key), on: now?.ship === o.key }),
    use(o, p) {
      if (now || ready(o.key) < 1) return 'wait';
      return sing(o, p) ? 'ok' : 'no';
    },
    step(dt) {
      const ships = shipsWith(ctx, 'sirens-shell');
      if (now) {
        const o = ships.find((q) => q.key === now!.ship), f = foeById(ctx, now.foe);
        if (o && f && f.taken < f.hits && ctx.s.played < now.till) {
          entranced(ctx, o, f, CALL, dt);
          return false;
        }
        now = null;
        return true;
      }
      for (const o of ships) if (!o.helm && ready(o.key) >= 1 && sing(o, null)) return true;
      return false;
    },
  };
}
