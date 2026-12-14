// The Red Sails as only they are seen (Neighbours 06): the moment they notice the player's light, their line told
// once, large, over their fort's great beacon: "The Red Sails have seen your light". The rest of them (the fort,
// the harbour, the horn, the sails shaken out, the watcher lying off the player's light) is the nations' own
// drawing (../nations.system.ts, ../start.ts) from this folder's rules.

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { sayAtSea } from '@/life/lights/sea/show';
import { nationsOf } from '../show';
import lines from './red-sails.lines';
import redSails from './red-sails.rules';
import './red-sails.css';

/** Seconds the line stands (its CSS fades it over the same). */
export const TOLD = 6;
/** World units over the beacon's foot it stands. */
const OVER = 3.5;

interface State {
  stage: LifeStage;
  /** Told for the moment playing now (set again only by a new moment). */
  told: boolean;
}

export default defineSystem<State>({
  id: 'lights.nation-red-sails',
  create: (ctx) => ({ stage: ctx.stage, told: false }),
  update(st) {
    const show = nationsOf(st.stage);
    const moment = show?.moment.get(redSails.nation.id);
    if (moment === undefined) {
      st.told = false;
      return;
    }
    if (st.told) return;
    st.told = true;
    const empire = empireOf(st.stage);
    const n = show!.nations.find((x) => x.id === redSails.nation.id);
    if (!empire || !n || !contentOf(empire, redSails)) return;
    sayAtSea({ ui: 'nation-noticed', text: lines.line('nation-red-sails.noticed'), x: n.beacon.x, y: n.beacon.y + OVER, z: n.beacon.z, life: TOLD, name: true }, st.stage);
  },
});
