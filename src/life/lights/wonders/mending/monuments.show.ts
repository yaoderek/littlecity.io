// A broken monument's own buildings stand again (Fighting 38), a few at a time from the ground up, while its drawn tower
// goes up (../../lighthouses/fall). Owner: World.

import { keyY, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { flownOn } from '@/life/lights/sea/missile/pilot';
import { mischiefOf } from '@/life/mischief/director';
import monuments from './monuments.rules';

/** Every so many seconds, so many buildings at least; a great one goes up in about so many rounds. */
const PACE = { every: 0.5, buildings: 3, rounds: 18 } as const;

export default defineSystem<{ stage: LifeStage; in: number; share: number }>({
  id: 'lights.wonders.mending',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, in: 0, share: 0 }),
  update(st, dt) {
    if ((st.in -= dt) > 0) return;
    st.in = PACE.every;
    const e = empireOf(st.stage) as unknown as Empire | null, m = e && contentOf(e, monuments);
    if (!m?.down.length || flownOn(st.stage)) return;
    const d = mischiefOf(st.stage), shape = d.town;
    if (!shape || d.blowing) return;
    const ids = new Set<number>(), now: (readonly [CellKey, number])[] = [];
    const broken = m.broken();
    if (!broken.length) return void (st.share = 0);
    st.share = Math.max(st.share, PACE.buildings, Math.ceil(new Set(broken.map((c) => shape.structureAt.get(c[0]))).size / PACE.rounds));
    for (const c of [...broken].sort((a, b) => keyY(a[0]) - keyY(b[0]))) {
      const id = shape.structureAt.get(c[0]);
      if (id === undefined || (!ids.has(id) && ids.size >= st.share)) continue;
      ids.add(id);
      now.push(c);
    }
    if (now.length) d.mendSoon(now);
  },
});
