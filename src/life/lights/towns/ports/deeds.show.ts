// The ports' deeds among the missions (World 26): once she has talked to a port and while she is in its waters, the one thing
// to do there, with its gold, till it is done. Owner: World.

import type { Empire } from '@/empire/lights-api';
import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import { defineSystem, type LifeStage } from '@/life/api';
import { sayKept } from '@/life/lights/sea/acts/gun.show';
import { burstOn } from '@/life/lights/sea/firework/told';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { seaOf } from '@/life/lights/sea/show';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { townsAtSea } from '../hail';
import jobs from '../../sea/jobs/jobs.lines';
import lines from './deeds.lines';
import deeds, { FIGHTS, type Deeds } from './deeds.rules';

/** Columns from it within which it is a mission. */
const NEAR = 80;
/** ... and within which it leads them. */
const BY = 30;

interface Rocket { wait: number; x: number; y: number; z: number; n: number; size: number }

/** A fight's round begun: the horns over the arena. Won: the crowd in it, and rockets over it, more for the last. */
function rounds(st: { stage: LifeStage; heard: number; rockets: Rocket[] }, d: Deeds, dt: number): void {
  for (; st.heard < d.fought.length; st.heard++) {
    const { id, n, won } = d.fought[st.heard]!, t = townsAtSea()?.towns.find((q) => q.id === id), of = FIGHTS[id]!.tiers.length;
    if (!t) continue;
    const at = { x: t.berth.x, z: t.berth.z - 14 }, near = { x: t.berth.x, z: t.berth.z };
    if (!won) {
      soundAt(st.stage, 'war-horn', near, { gain: 0.9 });
      soundAt(st.stage, 'cheer', near, { wait: 1.6, gain: 0.8 });
      continue;
    }
    for (let i = 0; i < 2 + n; i++) soundAt(st.stage, 'cheer', near, { wait: 0.3 + i * 1.3, gain: 1, rate: 0.92 + 0.08 * (i % 3) });
    if (n >= of) momentOf(st.stage, 'light');
    const many = n >= of ? 9 : 2 + n;
    for (let i = 0; i < many; i++) st.rockets.push({ wait: 0.8 + i * 0.65, x: at.x + 15 * Math.sin(i * 2.4), y: 7 + 2.5 * Math.cos(i * 1.7), z: at.z + 7 * Math.cos(i * 2.4), n: i + 1, size: n >= of ? 1.25 : 0.9 });
  }
  for (const r of st.rockets) if ((r.wait -= dt) <= 0) burstOn(st.stage, { foe: null, near: [], breaks: false, x: r.x, y: r.y, z: r.z, dir: [0, -1], struck: null, n: r.n, size: r.size });
  if (st.rockets.length) st.rockets = st.rockets.filter((r) => r.wait > 0);
}

export default defineSystem<{ stage: LifeStage; off: (() => void) | null; said: number; back: (() => void)[]; heard: number; rockets: Rocket[] }>({
  id: 'lights.deeds',
  order: 60,
  create: (ctx) => ({ stage: ctx.stage, off: null, said: 0, back: [], heard: 0, rockets: [] }),
  update(st, dt) {
    const e = empireOf(st.stage) as Empire | null, d = e && contentOf(e, deeds);
    const boat = seaOf(st.stage)?.voyage?.boat;
    const nameOf = (id: string): string => townsAtSea()?.towns.find((t) => t.id === id)?.name ?? '';
    // (Over her ship: the town's own tag stands at its berth.)
    for (; d && boat && st.said < d.brought.length; st.said++) sayKept(st.back, st.stage, { ui: 'deeds-brought', text: jobs.line('jobs.delivered'), x: boat.x, y: SEA_Y + 3.4, z: boat.z, life: 4 });
    if (d) rounds(st, d, dt);
    st.off ??= addTodos(st.stage, () => {
      const e = empireOf(st.stage) as Empire | null, d = e && contentOf(e, deeds), b = seaOf(st.stage)?.voyage?.boat, towns = townsAtSea()?.towns ?? [];
      if (!e || !d || !b) return [];
      const met = new Set(e.towns().filter((t) => t.met).map((t) => t.id)), out: TodoLine[] = [];
      for (const t of towns) {
        if (!t.deed || !d.pays(t.id) || !met.has(t.id)) continue;
        const r = d.run(t.id), to = r?.aboard ? towns.find((q) => q.id === r.to) : null, f = d.round(t.id), at = to ? { x: to.berth.x, z: to.berth.z } : (f?.ship ?? t.deed), off = Math.hypot(b.x - at.x, b.z - at.z);
        if (!to && off > NEAR) continue;
        const text = to ? jobs.line('jobs.todo-carry', { to: to.name }) : lines.line(`deeds.${t.id}` as Parameters<typeof lines.line>[0], f ? { n: f.n, of: f.of } : r ? { to: nameOf(r.to) } : {});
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
