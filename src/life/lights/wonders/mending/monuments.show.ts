// A broken monument's town goes up again (Fighting 38): the scaffolding a few buildings at a time, and the town's own
// builders see it through (src/life/mischief/director.ts, `mendTick`). Its drawn tower: ../../lighthouses/fall. Owner: World.

import type { CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { flownOn } from '@/life/lights/sea/missile/pilot';
import { mischiefOf } from '@/life/mischief/director';
import { ruinMending } from '@/world/damage';
import monuments from './monuments.rules';

/** Every so many seconds, so many buildings. */
const PACE = { every: 0.8, buildings: 6 } as const;

export default defineSystem<{ stage: LifeStage; in: number }>({
  id: 'lights.wonders.mending',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, in: 0 }),
  update(st, dt) {
    if ((st.in -= dt) > 0) return;
    st.in = PACE.every;
    const e = empireOf(st.stage) as unknown as Empire | null, m = e && contentOf(e, monuments);
    if (!m?.down.length || flownOn(st.stage)) return;
    const d = mischiefOf(st.stage), shape = d.town;
    if (!shape || d.busy) return;
    const firsts = new Map<number, CellKey>();
    for (const c of m.broken()) {
      const id = shape.structureAt.get(c);
      if (id === undefined || firsts.has(id) || ruinMending(shape.world.blocks.get(c)?.ruin)) continue;
      firsts.set(id, c);
      if (firsts.size >= PACE.buildings) break;
    }
    if (firsts.size) d.autoMendAll([...firsts.values()]);
  },
});
