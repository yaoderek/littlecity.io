// The submersible under water (Sea 43). Pure. Owner: Sea.
//
//   down     F at her helm: she goes under. No enemy sees her, no ball finds her; she sails beneath every hull
//   the air  she has DIVE.air seconds of it; it comes back DIVE.fills times as fast once she is up. None left, she comes up
//   charges  passing beneath an enemy she leaves a charge on its keel: DIVE.fuse seconds, then DIVE.hits hits. One a hull every
//            DIVE.again seconds; none while she is up
// Drawn by ./dive.show.ts; the voyage leaves other hulls out of her way while she is down. Nothing is saved: she opens afloat.

import { atHelmOf, craftKey, enemy, foeById, foesOf, goneOf, hideShips, strikeFoe } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { hullGap, type HullBox } from '@/empire/voyage/sailing';
import { boxOfFoe } from '../../../fighting/duel/duel.rules';

export const DIVE = { air: 22, fills: 2.5, least: 4, fuse: 1.6, hits: 6, again: 9, kept: 6 } as const;

export interface Charge {
  foe: string;
  x: number;
  z: number;
  laid: number;
  /** When it went off, or null: not yet. */
  blew: number | null;
}

export interface Dive {
  readonly has: boolean;
  readonly down: boolean;
  /** Air left, 0 to 1. */
  readonly air: number;
  toggle(): boolean;
  readonly charges: readonly Charge[];
}

export default defineRules<Record<string, never>, Dive>({
  name: 'dive',
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    let down: string | null = null, air = 1;
    let charges: Charge[] = [];
    const last = new Map<string, number>();
    const her = () => {
      const h = atHelmOf(ctx);
      return h?.craft?.kind === 'submersible' && !goneOf(ctx, h.craft) ? h : null;
    };
    hideShips(ctx, 'dive', (key) => key === down);
    return {
      tick(dt) {
        let changed = false;
        const h = her();
        if (down !== null && (!h || craftKey(h.craft!) !== down)) down = null;
        if (down === null) air = Math.min(1, air + (dt * DIVE.fills) / DIVE.air);
        else if ((air -= dt / DIVE.air) <= 0) [air, down] = [0, null];
        if (down !== null && h) {
          const me: HullBox = { x: h.x, z: h.z, heading: h.heading, long: 1.6, beam: 0.6 };
          for (const f of foesOf(ctx)) {
            if (!enemy(f) || !f.afloat || Math.hypot(f.x - h.x, f.z - h.z) > 12 || s.played - (last.get(f.id) ?? -Infinity) < DIVE.again) continue;
            if (hullGap(boxOfFoe(f), me) > 0.05) continue;
            last.set(f.id, s.played);
            charges.push({ foe: f.id, x: h.x, z: h.z, laid: s.played, blew: null });
          }
        }
        for (const c of charges) {
          if (c.blew !== null) continue;
          const f = foeById(ctx, c.foe);
          if (f) [c.x, c.z] = [f.x, f.z];
          if (s.played - c.laid < DIVE.fuse) continue;
          c.blew = s.played;
          if (f) for (let i = 0; i < DIVE.hits; i++) if (!strikeFoe(ctx, c.foe)) break;
          changed = true;
        }
        if (charges.length && charges[0]!.laid < s.played - DIVE.kept) charges = charges.filter((c) => c.laid >= s.played - DIVE.kept);
        return changed;
      },
      api: {
        get has() {
          return her() !== null;
        },
        get down() {
          return down !== null;
        },
        get air() {
          return air;
        },
        toggle() {
          const h = her();
          if (!h) return false;
          if (down !== null) {
            down = null;
            return true;
          }
          if (air * DIVE.air < DIVE.least) return false;
          down = craftKey(h.craft!);
          return true;
        },
        get charges() {
          return charges;
        },
      },
    };
  },
});
