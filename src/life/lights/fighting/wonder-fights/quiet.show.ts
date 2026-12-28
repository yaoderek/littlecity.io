// While a great foe is fought only the fight speaks (Fighting 25): a wonder awake, the kraken, the serpent. No passing line but the
// fight's own is said (no whale told of, no lack of a net: ../../tag/passing.ts), and the place's own name stands down
// (../../sea/start.ts asks `inGreatFight`). Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { hushPassing } from '../../tag/passing';
import squadrons from '../foes/squadrons/squadrons.rules';
import harpooners from '../harpooners/harpooners.rules';
import kraken from '../kraken/kraken.rules';
import serpent from '../serpent/serpent.rules';
import wonderFights from './wonder-fights.rules';

/** Whose lines are the fight's: the foes' own, and what becomes of her ships. */
const OWN = /^(kraken|serpent|colossus|isles|cathedral|sea-duel|harpooners|warships)/;
export const ofTheFight = (key: string): boolean => OWN.test(key);

/** A great foe is up and fighting her now. */
export function inGreatFight(stage: LifeStage): boolean {
  const e = empireOf(stage);
  if (!e) return false;
  if (contentOf(e, wonderFights)?.awake) return true;
  const s = contentOf(e, serpent)?.now, k = contentOf(e, kraken)?.now;
  // (Fighting 27) The Harpooners, once they have seen her.
  const h = contentOf(e, harpooners)?.hunt;
  if (h?.roused && !h.ending) return true;
  const w = contentOf(e, squadrons)?.now;
  if (w?.roused && !w.ending) return true;
  return (!!s && !s.ending) || (!!k && !k.ending);
}

export default defineSystem<{ stage: LifeStage }>({
  id: 'lights.fighting.quiet',
  order: 29,
  create(ctx) {
    hushPassing(ctx.stage, (key) => !ofTheFight(key) && inGreatFight(ctx.stage), 'fight');
    return { stage: ctx.stage };
  },
  update() {},
  dispose: (st) => hushPassing(st.stage, null, 'fight'),
});
