// The camera of this moment, told to the rule for where things come into being (./births.rules.ts), first of all each frame. Owner: Sea.
import { contentOf } from '@/empire/lights/shared/content';
import { eyeSight, SIGHT, type Sight } from '@/empire/lights/shared/births';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { filmHolds } from '@/life/lights/films/hold';
import { seaOf } from '@/life/lights/sea/show';
import { appView, type AppView } from '@/life/lights/view';
import type { EyePose } from '@/render/api';
import births from './births.rules';

/** Columns in from the cloud's edge that it hides nothing. */
const EDGE = 5;

/** The view from above (the town's, the map's): flat, so three points say where every other falls. */
function flatSight(view: AppView, w: number, h: number, x0: number, z0: number): Sight | null {
  const on = view.worldToScreen;
  if (!on) return null;
  const at = (x: number, y: number, z: number) => on.call(view, [x, y, z]);
  const o = at(x0, 0, z0), ex = at(x0 + 10, 0, z0), ey = at(x0, 10, z0), ez = at(x0, 0, z0 + 10);
  const by = (p: readonly number[]): [number, number] => [(p[0]! - o[0]) / 10 / w, (p[1]! - o[1]) / 10 / h];
  const [xu, xv] = by(ex), [yu, yv] = by(ey), [zu, zv] = by(ez), px = Math.hypot(yu * w, yv * h) * (800 / h);
  return { across: SIGHT.edge, up: SIGHT.edge, at: (x, y, z) => ({ u: o[0] / w + (x - x0) * xu + y * yu + (z - z0) * zu, v: o[1] / h + (x - x0) * xv + y * yv + (z - z0) * zv, px: Math.max(px, Math.abs(xu * w) * (400 / h)) }) };
}

export function sightNow(): Sight | null {
  const view = appView(), c = view?.canvas;
  if (!view || !c?.clientWidth || !c.clientHeight) return null;
  const eye = (view.getEyeCamera?.() ?? null) as EyePose | null;
  return eye ? eyeSight(eye, c.clientWidth / c.clientHeight) : flatSight(view, c.clientWidth, c.clientHeight, 0, 0);
}

export default defineSystem<{ stage: LifeStage }>({
  id: 'lights.births',
  order: -100,
  create: (ctx) => ({ stage: ctx.stage }),
  update(st) {
    const e = empireOf(st.stage);
    if (!e) return;
    const s = sightNow(), known = seaOf(st.stage)?.seen;
    // (Under the cloud, and well under it: its edge is soft, and is rolled back as she comes.)
    if (s && known) s.mist = (x, z) => !known(x, z) && !known(x + EDGE, z) && !known(x - EDGE, z) && !known(x, z + EDGE) && !known(x, z - EDGE);
    contentOf(e, births)?.told(s, filmHolds());
  },
});
