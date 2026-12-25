// The Serpent's Crest (Fighting 33). Owner: Fighting. Pure.
//
// She dashes: DASH.lasts seconds at DASH.pace times her pace, straight on (her helm hardly answers: DASH.turn), a wave standing up off
// both her bows. Every enemy hull it washes over is struck DASH.hits times, thrown aside, and lays its guns wide for DASH.daze seconds.
// Then the crest rests DASH.rest seconds. At the helm on her word; a ship of her fleet dashes at an enemy that lies ahead of her.
import { dazeFoe, enemy, foeById, foesOf, moveFoe, slowFoe, strikeFoe, type SeenShip } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import { shipsWith } from '../gift';
import type { Power } from '../power';

export const DASH = { lasts: 1.9, pace: 3.4, turn: 0.22, wave: 3.6, hits: 3, throws: 2.4, over: 0.7, daze: 4, rest: 9, ahead: 13, cone: 0.9, giant: 90 } as const;

export interface Dash {
  ship: string;
  at: number;
  till: number;
  /** The enemies it washed over: which way each was thrown, and when. */
  washed: { foe: string; dx: number; dz: number; at: number; gone: number }[];
}

export function dashing(ctx: Ctx): Power & { readonly dash: Readonly<Dash> | null; rush(ship: string): boolean; step(dt: number): boolean } {
  let dash: Dash | null = null;
  const rests = new Map<string, number>();
  const ready = (key: string): number => (dash?.ship === key && ctx.s.played < dash.till ? 0 : 1 - Math.min(1, Math.max(0, (rests.get(key) ?? -Infinity) - ctx.s.played) / DASH.rest));
  const go = (key: string): void => {
    dash = { ship: key, at: ctx.s.played, till: ctx.s.played + DASH.lasts, washed: [] };
    rests.set(key, dash.till + DASH.rest);
  };
  const on = (key: string): boolean => !!dash && dash.ship === key && ctx.s.played < dash.till;
  return {
    get dash() {
      return dash;
    },
    rush: on,
    now: (o: SeenShip) => ({ ready: ready(o.key), on: on(o.key) }),
    use(o) {
      if (ready(o.key) < 1) return 'wait';
      go(o.key);
      return 'ok';
    },
    step(dt) {
      const t = ctx.s.played, ships = shipsWith(ctx, 'serpents-crest');
      let changed = false;
      if (dash) {
        const d = dash, o = ships.find((q) => q.key === d.ship);
        if (o && t < d.till) {
          const [fx, fz] = directionOf(o.heading);
          for (const f of foesOf(ctx)) {
            if (!enemy(f) || !f.afloat || f.passes || f.taken >= f.hits || d.washed.some((w) => w.foe === f.id)) continue;
            const dx = f.x - o.x, dz = f.z - o.z, along = dx * fx + dz * fz, off = dx * fz - dz * fx;
            if (Math.abs(off) > DASH.wave + (f.beam ?? 1) / 2 || along < -2 || along > 5 + (f.long ?? 1) / 2) continue;
            const s = off >= 0 ? 1 : -1;
            d.washed.push({ foe: f.id, dx: fz * s, dz: -fx * s, at: t, gone: 0 });
            for (let i = 0; i < DASH.hits; i++) if (!strikeFoe(ctx, f.id)) break;
            dazeFoe(ctx, f.id, t + DASH.daze);
            slowFoe(ctx, f.id, 0.4, t + DASH.daze);
            changed = true;
          }
        }
        for (const w of d.washed) {
          const f = w.gone < DASH.throws ? foeById(ctx, w.foe) : undefined;
          if (!f || f.heading === null || f.hits > DASH.giant || f.taken >= f.hits) continue;
          const step = Math.min(DASH.throws - w.gone, (DASH.throws / DASH.over) * dt), x = f.x + w.dx * step, z = f.z + w.dz * step;
          w.gone += step;
          if (ctx.isWater?.(Math.floor(x + w.dx), Math.floor(z + w.dz)) ?? true) moveFoe(ctx, f.id, x, z, f.heading);
        }
        if (t > d.till + 2) dash = null;
      }
      if (!dash)
        for (const o of ships) {
          if (o.helm || ready(o.key) < 1) continue;
          const [fx, fz] = directionOf(o.heading);
          if (!foesOf(ctx).some((f) => {
            const d = Math.hypot(f.x - o.x, f.z - o.z);
            return enemy(f) && f.afloat && !f.passes && f.taken < f.hits && f.hits <= DASH.giant && d > 5 && d < DASH.ahead && ((f.x - o.x) * fx + (f.z - o.z) * fz) / d > DASH.cone;
          })) continue;
          go(o.key);
          changed = true;
          break;
        }
      return changed;
    },
  };
}
