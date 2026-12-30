// The ports' deeds among the missions (World 26): once she has talked to a port and while she is in its waters, the one thing
// to do there, with its gold, till it is done. Owner: World.

import type { Empire } from '@/empire/lights-api';
import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import { defineSystem, type LifeStage } from '@/life/api';
import { sayKept } from '@/life/lights/sea/acts/gun.show';
import { seaOf } from '@/life/lights/sea/show';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { townsAtSea } from '../hail';
import jobs from '../../sea/jobs/jobs.lines';
import lines from './deeds.lines';
import deeds from './deeds.rules';

/** Columns from it within which it is a mission. */
const NEAR = 80;
/** ... and within which it leads them. */
const BY = 30;

export default defineSystem<{ stage: LifeStage; off: (() => void) | null; said: number; back: (() => void)[] }>({
  id: 'lights.deeds',
  order: 60,
  create: (ctx) => ({ stage: ctx.stage, off: null, said: 0, back: [] }),
  update(st) {
    const e = empireOf(st.stage) as Empire | null, d = e && contentOf(e, deeds);
    const nameOf = (id: string): string => townsAtSea()?.towns.find((t) => t.id === id)?.name ?? '';
    for (; d && st.said < d.brought.length; st.said++) {
      const t = townsAtSea()?.towns.find((q) => q.id === d.brought[st.said]);
      if (t) sayKept(st.back, st.stage, { ui: 'deeds-brought', text: jobs.line('jobs.delivered'), x: t.berth.x, y: SEA_Y + 3, z: t.berth.z, life: 4 });
    }
    st.off ??= addTodos(st.stage, () => {
      const e = empireOf(st.stage) as Empire | null, d = e && contentOf(e, deeds), b = seaOf(st.stage)?.voyage?.boat, towns = townsAtSea()?.towns ?? [];
      if (!e || !d || !b) return [];
      const met = new Set(e.towns().filter((t) => t.met).map((t) => t.id)), out: TodoLine[] = [];
      for (const t of towns) {
        if (!t.deed || !d.pays(t.id) || !met.has(t.id)) continue;
        const r = d.run(t.id), to = r?.aboard ? towns.find((q) => q.id === r.to) : null, at = to ? { x: to.berth.x, z: to.berth.z } : t.deed, off = Math.hypot(b.x - at.x, b.z - at.z);
        if (!to && off > NEAR) continue;
        const text = to ? jobs.line('jobs.todo-carry', { to: to.name }) : lines.line(`deeds.${t.id}` as Parameters<typeof lines.line>[0], r ? { to: nameOf(r.to) } : {});
        out.push({ id: `deed-${t.id}`, text, picture: r ? 'dock' : 'compass', at, lead: off < BY, isDone: () => d.done(t.id) });
      }
      return out;
    });
  },
  dispose(st) {
    st.off?.();
    for (const f of st.back) f();
  },
});
