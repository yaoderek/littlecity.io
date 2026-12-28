// The squall as it is seen (Sea 51): dark, heaving water under it, told to the sea's shader (../../hostile/wild.ts), a grey
// bank of rain-dark weather as she comes under it, and one line as it comes, so that she may steer round it. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import type { WeatherSignal } from '@/life/season';
import { empireOf } from '@/life/lights/empire';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { tellWild } from '../../hostile/wild';
import lines from './squall.lines';
import squall, { type SquallNow } from './squall.rules';

interface State {
  stage: LifeStage;
  said: Readonly<SquallNow> | null;
  on: number;
  told: boolean;
}

export default defineSystem<State>({
  id: 'lights.sea.squall',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, said: null, on: 0, told: false }),
  update(st, dt, signals: Signals) {
    const e = empireOf(st.stage), rules = e ? contentOf(e, squall) : null, now = rules?.now ?? null, v = seaOf(st.stage)?.voyage;
    if (now || st.told) tellWild('squall', now ? [{ x: now.x, z: now.z, r: now.r + 2, k: 0.9 * now.k }] : []);
    st.told = !!now;
    if (now && now !== st.said && v?.helm) {
      st.said = now;
      sayAtSea({ ui: 'squall-coming', text: lines.line('squall.coming'), x: now.x, y: SEA_Y + 3, z: now.z, life: 5 }, st.stage);
    }
    const want = now && v?.helm ? rules!.depth(v.boat.x, v.boat.z) : 0;
    st.on += (want - st.on) * Math.min(1, dt / 1.2);
    const w = (signals as { weather?: WeatherSignal }).weather;
    if (st.on > 0.01 && w && !Object.isFrozen(w)) {
      w.cloud = Math.max(w.cloud, st.on);
      w.rain = Math.max(w.rain, st.on * 0.9);
      w.gust = Math.max(w.gust, st.on);
    }
  },
  dispose: () => tellWild('squall', []),
});
