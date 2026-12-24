// The tug's rope (Sea 43), drawn from ./tow.rules.ts: from her hook to the bow of the ship she tows, taut as she pulls and
// hanging in the water as she waits. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Ropes } from '@/life/lights/fighting/harpooners/ropes.draw';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { HOOK } from '@/parts/actors/ships/boats/towboat/towboat';
import { seaOf } from '../../show';
import tow, { TOW } from './tow.rules';

interface State {
  stage: LifeStage;
  ropes: Ropes | null;
  up: boolean;
}

const on = (m: readonly number[], x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! });

export default defineSystem<State>({
  id: 'lights.sea.tug-tow',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, ropes: null, up: false }),
  update(st) {
    const e = empireOf(st.stage), t = e ? contentOf(e, tow) : null;
    const her = t?.on ? seaOf(st.stage)?.voyage?.craft.ship : null, ship = t?.ship;
    const a = typeof her === 'number' ? drawnHull(st.stage, her) : null, b = ship?.id != null ? drawnHull(st.stage, ship.id) : null;
    if (!a || !b) {
      if (st.up) {
        st.ropes!.begin();
        st.ropes!.end();
        st.up = false;
      }
      return;
    }
    const ropes = (st.ropes ??= new Ropes(st.stage, 14));
    const bow = b.rig.hull.z(0.94, 0.4), p = on(a.m, 0, HOOK.y, a.rig.hull.z(HOOK.t, 0.3)), q = on(b.m, 0, b.rig.hull.rail(0.94), bow);
    const slack = Math.max(0, TOW.rope - Math.hypot(q.x - p.x, q.z - p.z) + 0.4);
    ropes.begin();
    ropes.lay(p, { ...q, y: Math.max(SEA_Y + 0.1, q.y) }, 0.12 + slack * 0.35, { n: 14, wide: 1.4 });
    ropes.end();
    st.up = true;
  },
  dispose(st) {
    st.ropes?.release();
  },
});
