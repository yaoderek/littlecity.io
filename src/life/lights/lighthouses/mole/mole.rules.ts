// The Mole Light (docs/studio/areas/lighthouses.md): a light on a survivor town's harbour mole
// (src/world/big/lighthouses.ts puts it there: the farther of the second and third towns). No goal of hers and nothing
// to do at it: the town keeps it dark, and lights it by itself as she joins the empire.
//
// Its bag (`state.content.mole`) holds nothing: the lights and the neighbours' bag keep everything that is saved.

import type { LighthousePlace, Town } from '@/empire/lights-api';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { MOLE } from '@/empire/lights/lighthouses/tuning';
import { defineRules } from '@/empire/lights/shared/content';

/** The town whose mole it stands on: of the towns after the first, the one nearest it (null: no place, or none). */
export function moleTownOf(place: Pick<LighthousePlace, 'x' | 'z'> | null, towns: readonly Town[]): Town | null {
  if (!place) return null;
  let best: Town | null = null, bd = Infinity;
  for (const t of towns.slice(1)) {
    const d = Math.hypot(t.x - place.x, t.z - place.z);
    if (d < bd) {
      best = t;
      bd = d;
    }
  }
  return best;
}

export default defineRules<object, LighthouseHandle>({
  name: 'mole',
  read: () => ({}),
  install({ ctx }) {
    // (Never won by hand: E is never offered at it.)
    const me = ctx.claimLighthouse({ n: MOLE, name: 'mole', won: () => false });
    return {
      api: me,
      tick() {
        if (me.state() === 'lit') return false;
        const place = me.place;
        const town = moleTownOf(place, ctx.townList);
        return !!place && !!town && ctx.townOf(town.id).joined === true && ctx.lightUp(place.id) !== null;
      },
    };
  },
});
