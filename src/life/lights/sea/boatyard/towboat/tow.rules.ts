// The tug's tow (Sea 43): she takes a hurt ship of hers on a rope and brings it home. Pure. Owner: Sea.
//
//   take     F at her helm: of her own ships within TOW.reach, the worst hurt is made fast
//   on tow   it is drawn along behind her, its bow TOW.rope columns from her stern, whatever it was doing; no enemy sees it; her crew mend it
//            as in a harbour (MENDS.port seconds from nearly sunk to whole), in a fight as out of one
//   let go   F again; or she leaves the helm, sinks, or the rope parts (TOW.parts columns)
// Drawn by ./tow.show.ts. Nothing is saved: a town opened again has the ship lying where it was let go.

import { atHelmOf, craftKey, goneOf, hideShips, shipsSeen, type SeenShip } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf, turnFrom } from '@/empire/voyage/sailing';
import { boxOfShip, hullLeft, mendShip } from '../../../fighting/duel/duel.rules';
import { gripShip } from '../../../fighting/kraken/held';
import { MENDS } from '../../../fighting/mends/mends.rules';

export const TOW = { reach: 11, rope: 1.5, parts: 18, spin: 60 } as const;

export interface Tow {
  /** She is at a tug's helm. */
  readonly has: boolean;
  /** A ship of hers lies near enough to take, or is on the rope. */
  readonly can: boolean;
  /** Where the ship lies that she would take, or null. */
  readonly near: Readonly<{ x: number; z: number }> | null;
  /** The ship on the rope (its key, `cog-3`), or null. */
  readonly on: string | null;
  /** Where the ship on the rope lies now. */
  readonly ship: Readonly<{ x: number; z: number; heading: number; kind: string; id: number | null }> | null;
  toggle(): boolean;
  /** Hits mended on tow so far (tests, the drawing's sparks). */
  readonly mended: number;
}

export default defineRules<Record<string, never>, Tow>({
  name: 'tug-tow',
  read: () => ({}),
  install({ ctx }) {
    let on: string | null = null, quiet = 0, mended = 0;
    let ship: SeenShip | null = null;
    const her = () => {
      const h = atHelmOf(ctx);
      return h?.craft?.kind === 'towboat' && !goneOf(ctx, h.craft) ? h : null;
    };
    hideShips(ctx, 'tug-tow', (key) => key === on);
    const others = (): SeenShip[] => shipsSeen(ctx, true).filter((o) => !o.helm && !goneOf(ctx, o.craft));
    const hurt = (o: SeenShip): number => {
      const h = hullLeft(ctx, o.craft);
      return h && h.of > 0 ? h.hits / h.of : 0;
    };
    const near = (): SeenShip | null => {
      const h = her();
      if (!h) return null;
      let best: SeenShip | null = null, score = -Infinity;
      for (const o of others()) {
        const d = Math.hypot(o.x - h.x, o.z - h.z);
        const w = hurt(o) * 10 - d / TOW.reach;
        if (d <= TOW.reach && w > score) [best, score] = [o, w];
      }
      return best;
    };
    const letGo = (): void => {
      if (on) gripShip(ctx, on, null);
      [on, ship, quiet] = [null, null, 0];
    };
    return {
      tick(dt) {
        if (on === null) return false;
        const h = her(), o = h && others().find((q) => q.key === on);
        if (!h || !o || Math.hypot(o.x - h.x, o.z - h.z) > TOW.parts) {
          letGo();
          return true;
        }
        ship = o;
        // Drawn along behind her: it comes no nearer than the rope is long, and its bow swings to her.
        const long = TOW.rope + boxOfShip(o).long / 2;
        const [fx, fz] = directionOf(h.heading), ax = h.x - fx * 1.6, az = h.z - fz * 1.6;
        const dx = ax - o.x, dz = az - o.z, d = Math.hypot(dx, dz) || 1e-6, pull = Math.max(0, d - long);
        const off = turnFrom(o.heading, headingOf(dx, dz));
        gripShip(ctx, on, { x: o.x + (dx / d) * pull, z: o.z + (dz / d) * pull, spin: Math.max(-TOW.spin, Math.min(TOW.spin, off * 2)) * Math.min(1, d / long) });
        // (Sea 48: as in a harbour.)
        if ((quiet += dt) >= MENDS.port / (hullLeft(ctx, o.craft)?.of ?? 4)) {
          quiet = 0;
          if (mendShip(ctx, o.craft, 1)) {
            mended++;
            return true;
          }
        }
        return false;
      },
      api: {
        get has() {
          return her() !== null;
        },
        get can() {
          return on !== null || near() !== null;
        },
        get near() {
          return near();
        },
        get on() {
          return on;
        },
        get ship() {
          return ship && { x: ship.x, z: ship.z, heading: ship.heading, kind: ship.craft.kind, id: ship.craft.ship };
        },
        get mended() {
          return mended;
        },
        toggle() {
          if (on !== null) {
            letGo();
            return true;
          }
          const o = near();
          if (!o) return false;
          [on, ship, quiet] = [craftKey(o.craft), o, 0];
          return true;
        },
      },
    };
  },
});
