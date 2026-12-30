// The ports' deeds among the missions (World 26): once she has talked to a port and while she is in its waters, the one thing
// to do there, with its gold, till it is done. Owner: World.

import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import { defineSystem, type LifeStage } from '@/life/api';
import { seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { townsAtSea } from '../hail';
import lines from './deeds.lines';
import deeds from './deeds.rules';

/** Columns from it within which it is a mission. */
const NEAR = 80;
/** ... and within which it leads them. */
const BY = 30;

export default defineSystem<{ stage: LifeStage; off: (() => void) | null }>({
  id: 'lights.deeds',
  order: 60,
  create: (ctx) => ({ stage: ctx.stage, off: null }),
  update(st) {
    st.off ??= addTodos(st.stage, () => {
      const e = empireOf(st.stage), d = e && contentOf(e, deeds), b = seaOf(st.stage)?.voyage?.boat;
      if (!e || !d || !b) return [];
      const met = new Set(e.towns().filter((t) => t.met).map((t) => t.id));
      return (townsAtSea()?.towns ?? []).flatMap((t) =>
        t.deed && d.pays(t.id) && met.has(t.id) && Math.hypot(b.x - t.deed.x, b.z - t.deed.z) < NEAR ? [{ id: `deed-${t.id}`, text: lines.line(`deeds.${t.id}` as Parameters<typeof lines.line>[0]), picture: 'compass', at: t.deed, lead: Math.hypot(b.x - t.deed.x, b.z - t.deed.z) < BY, isDone: () => d.done(t.id) }] : [],
      );
    });
  },
  dispose: (st) => st.off?.(),
});
