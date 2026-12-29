// Whatever harms the ship at the helm is felt in the view (Fighting 52), by the share of her hull it took: a ball, an arm, a
// ram, the Sirens' song, a shark's bite. One place for all of it: the duel counts her harm (`harm`), this sees it grow. A
// harder jolt already going is left alone (./shake.ts). Another ship taken at the helm, or mending, is no blow. Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import duel from '../duel/duel.rules';
import { harmShake, shakeView } from './shake';

interface State {
  stage: LifeStage;
  ship: string;
  harm: number;
}

export default defineSystem<State>({
  id: 'lights.fighting.harm-shake',
  // (After the rules' step.)
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, ship: '', harm: 0 }),
  update(st) {
    const voyage = seaOf(st.stage)?.voyage, e = voyage?.helm ? empireOf(st.stage) : null, d = e ? contentOf(e, duel) : null;
    if (!voyage || !d) return void (st.ship = '');
    const { kind, ship } = voyage.craft, craft = { kind, ship }, id = `${kind}:${ship ?? ''}`, harm = d.harm(craft);
    const took = id === st.ship ? harm - st.harm : 0;
    st.ship = id;
    st.harm = harm;
    if (took > 1e-6) shakeView(st.stage, harmShake(took / d.hull(craft).of));
  },
});
