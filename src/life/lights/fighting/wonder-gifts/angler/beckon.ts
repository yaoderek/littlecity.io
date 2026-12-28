// The Angler's Lamp at work (Fighting 50). Owner: Fighting. Pure.
//
// The Angler's own trick, played back: she lights it (G), and up to BECKON.most enemy ships within BECKON.reach of her can look at
// nothing else for BECKON.lasts seconds: they come straight for it, slowly, and what they fire goes wide. Then it is dark and wants
// BECKON.rest seconds. A ship of her fleet lights it herself. A giant, a fort or a beast is not taken in: it takes one to know one.
import { dazeFoe, enemy, foeById, foesOf, moveFoe, slowFoe, type Foe, type SeenShip } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { headingOf } from '@/empire/voyage/sailing';
import { shipsWith } from '../gift';
import type { Power } from '../power';

export const BECKON = { reach: 26, most: 3, lasts: 9, rest: 24, pace: 1.7, stops: 7, turn: 70, giant: 90 } as const;

export interface Beckoned {
  ship: string;
  /** Seconds of play: lit, and dark again. */
  at: number;
  till: number;
  foes: readonly string[];
}

/** (The Sirens' shell asks it too) A foe that dreams: it turns to her and comes, slowly, and its guns are laid wide. */
export function entranced(ctx: Ctx, o: Readonly<{ x: number; z: number }>, f: Foe, how: Readonly<{ pace: number; stops: number; turn: number }>, dt: number): void {
  if (f.heading === null) return;
  dazeFoe(ctx, f.id, ctx.s.played + 0.5);
  slowFoe(ctx, f.id, 0.1, ctx.s.played + 0.4);
  const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, off = ((((headingOf(dx, dz) - f.heading) % 360) + 540) % 360) - 180, go = d > how.stops + (f.long ?? 4) / 2 ? how.pace * dt : 0;
  const x = f.x + (dx / d) * go, z = f.z + (dz / d) * go, open = ctx.isWater?.(Math.floor(x + (dx / d) * 3), Math.floor(z + (dz / d) * 3)) ?? true;
  moveFoe(ctx, f.id, open ? x : f.x, open ? z : f.z, f.heading + Math.max(-how.turn * dt, Math.min(how.turn * dt, off)));
}

export function beckoning(ctx: Ctx): Power & { readonly lit: Readonly<Beckoned> | null; step(dt: number): boolean } {
  let lit: Beckoned | null = null;
  const rests = new Map<string, number>();
  const fits = (o: SeenShip, f: Foe): boolean => enemy(f) && f.afloat && !f.passes && f.heading !== null && f.taken < f.hits && f.hits <= BECKON.giant && Math.hypot(f.x - o.x, f.z - o.z) <= BECKON.reach;
  const ready = (key: string): number => (lit?.ship === key ? 0 : 1 - Math.min(1, Math.max(0, (rests.get(key) ?? -Infinity) - ctx.s.played) / BECKON.rest));
  const light = (o: SeenShip): boolean => {
    const foes = foesOf(ctx).filter((f) => fits(o, f)).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z)).slice(0, BECKON.most).map((f) => f.id);
    if (!foes.length) return false;
    lit = { ship: o.key, at: ctx.s.played, till: ctx.s.played + BECKON.lasts, foes };
    rests.set(o.key, lit.till + BECKON.rest);
    return true;
  };
  return {
    get lit() {
      return lit;
    },
    now: (o) => ({ ready: ready(o.key), on: lit?.ship === o.key }),
    use(o) {
      if (lit || ready(o.key) < 1) return 'wait';
      return light(o) ? 'ok' : 'no';
    },
    step(dt) {
      const t = ctx.s.played, ships = shipsWith(ctx, 'anglers-lamp');
      if (lit) {
        const o = ships.find((q) => q.key === lit!.ship);
        if (!o || t >= lit.till) {
          lit = null;
          return true;
        }
        for (const id of lit.foes) {
          const f = foeById(ctx, id);
          if (f && f.taken < f.hits) entranced(ctx, o, f, BECKON, dt);
        }
        return false;
      }
      for (const o of ships) if (!o.helm && ready(o.key) >= 1 && light(o)) return true;
      return false;
    },
  };
}
