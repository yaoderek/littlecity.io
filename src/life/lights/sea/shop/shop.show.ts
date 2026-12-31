// The Shop answers Life 01's question, has she a net (src/life/lights/sea/fishing/net.ts `answerHasNet`): the ship at the helm has
// one fitted. Nothing is drawn: the Shop itself is the ship's card (src/ui/lights/dock.ts), the pieces on her are the dress's
// (src/life/lights/ships/dress.ts). (Home 44: what to buy is no mission; its two rows are gone.) Owner: Sea.

import { hasNet } from '@/empire/lights/sea/gear';
import { shipKey } from '@/empire/lights/sea/upgrades';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import shop from './shop.rules';
import { answerHasNet } from '../fishing/net';

interface State {
  stage: LifeStage;
  on: boolean;
}

export default defineSystem<State>({
  id: 'lights.sea.shop',
  create: (ctx) => ({ stage: ctx.stage, on: false }),
  update(st) {
    if (st.on) return;
    st.on = true;
    // (Life 01) Has she a net: the ship at the helm (null: the first boat) has one fitted.
    answerHasNet((ship) => {
      const e = empireOf(st.stage);
      return !!e && hasNet(contentOf(e, shop)?.bag, shipKey(ship ?? 'first'));
    });
  },
  dispose(st) {
    answerHasNet(null);
    st.on = false;
  },
});
