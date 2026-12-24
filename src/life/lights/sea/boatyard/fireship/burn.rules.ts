// The fire ship's one voyage (Sea 43): lit, let go, and gone. Pure. Owner: Sea.
//
//   light    F at her helm, an enemy within BURN.near: she burns, and runs BURN.pace times as fast; her crew hold the helm to the last moment
//   goes up  when her hull meets an enemy's, or after BURN.fuse seconds: every enemy hull within BURN.radius loses BURN.hurt of
//            its hits, never fewer than BURN.least, and burns on (as fire shot sets a ship burning); ships of her own in it
//            take BURN.own hits
//   spent    she is gone for good: her crew are home (or at the helm of the next ship), as after any sinking
// Drawn by ./burn.show.ts. Nothing is saved: she is lit and gone in seconds.

import { atHelmOf, burnFoe, enemy, foesOf, goneOf, shipsSeen, strikeFoe } from '@/empire/lights/fighting/foes';
import { GEAR_FX } from '@/empire/lights/sea/gear';
import { defineRules } from '@/empire/lights/shared/content';
import { drawnHullOf, hullGap, type HullBox } from '@/empire/voyage/sailing';
import { boxOfFoe, boxOfShip, hurtShip } from '../../../fighting/duel/duel.rules';

export const BURN = { fuse: 9, pace: 1.3, touch: 0.35, radius: 5.5, hurt: 0.5, least: 9, own: 4, burns: 9, near: 32 } as const;

export interface Blaze {
  x: number;
  z: number;
  at: number;
  foes: string[];
}

export interface Burn {
  readonly has: boolean;
  /** She burns: seconds since she was lit, or null. */
  readonly lit: number | null;
  /** An enemy lies near enough to be worth her: she cannot be lit by mistake in an empty sea. */
  readonly can: boolean;
  light(): boolean;
  /** Where one went up, the last few seconds'. */
  readonly blazes: readonly Blaze[];
}

export default defineRules<Record<string, never>, Burn>({
  name: 'fire-ship',
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    let lit: number | null = null, ship: number | null = null;
    let blazes: Blaze[] = [];
    const her = () => {
      const h = atHelmOf(ctx);
      return h?.craft?.kind === 'fireship' && !goneOf(ctx, h.craft) ? h : null;
    };
    const goesUp = (h: { x: number; z: number; heading: number; craft?: { kind: string; ship: number | null } }): void => {
      const at: HullBox = { x: h.x, z: h.z, heading: h.heading, long: 0.5, beam: 0.5 };
      const hurt: string[] = [];
      for (const f of foesOf(ctx)) {
        if (!enemy(f) || !f.afloat || hullGap(boxOfFoe(f), at) > BURN.radius) continue;
        const n = Math.max(BURN.least, Math.ceil(f.hits * BURN.hurt));
        for (let i = 0; i < n; i++) if (!strikeFoe(ctx, f.id)) break;
        burnFoe(ctx, f.id, GEAR_FX.fire.every, s.played + BURN.burns);
        hurt.push(f.id);
      }
      for (const o of shipsSeen(ctx, true)) if (!o.helm && !goneOf(ctx, o.craft) && hullGap(boxOfShip(o), at) <= BURN.radius) hurtShip(ctx, o.craft, BURN.own);
      blazes.push({ x: h.x, z: h.z, at: s.played, foes: hurt });
      lit = ship = null;
      hurtShip(ctx, h.craft!, 99);
      ctx.emit('changed', null);
    };
    return {
      tick(dt) {
        if (blazes.length && blazes[0]!.at < s.played - 8) blazes = blazes.filter((b) => b.at >= s.played - 8);
        if (lit === null) return false;
        const h = her();
        // (She is left burning: she goes up where she lies, with nobody aboard. The helm of another ship is no way to keep her.)
        if (!h || h.craft!.ship !== ship) {
          lit = ship = null;
          return false;
        }
        lit += dt;
        const [long, beam] = drawnHullOf('fireship'), mine: HullBox = { x: h.x, z: h.z, heading: h.heading, long, beam };
        const meets = foesOf(ctx).some((f) => enemy(f) && f.afloat && !f.passes && Math.hypot(f.x - h.x, f.z - h.z) < 14 && hullGap(boxOfFoe(f), mine) <= BURN.touch);
        if (!meets && lit < BURN.fuse) return false;
        goesUp(h);
        return true;
      },
      api: {
        get has() {
          return her() !== null;
        },
        get lit() {
          return lit;
        },
        get can() {
          const h = her();
          return h !== null && lit === null && foesOf(ctx).some((f) => enemy(f) && f.afloat && Math.hypot(f.x - h.x, f.z - h.z) <= BURN.near);
        },
        light() {
          const h = her();
          if (!h || !this.can) return false;
          [lit, ship] = [0, h.craft!.ship];
          return true;
        },
        get blazes() {
          return blazes;
        },
      },
    };
  },
});
