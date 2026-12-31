// The hunts among the Missions (Home 44), and what their rules cannot see by themselves (./hunts.rules.ts): the whale and the
// seals are only drawn; how near she is to a ray, how deep in a storm; what there still is to find in her waters. Owner: Home.

import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { stageWith, waterAt } from '@/empire/lights/sea/pay';
import { waterWarmth } from '@/core/warmth';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf, landingOf } from '@/life/lights/empire';
import towers from '@/life/lights/fighting/towers/towers.rules';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import ashore from '../ashore/ashore.rules';
import roughSea from '../hostile/rough-sea/rough-sea.rules';
import whirlpool from '../hostile/whirlpool/whirlpool.rules';
import { sealifeBy } from '../life/sealife.show';
import dolphins from '../met/dolphins/dolphins.rules';
import manta from '../met/manta/manta.rules';
import squall from '../met/squall/squall.rules';
import { seaOf } from '../show';
import wrecks from '../wrecks/wrecks.rules';
import lines from './hunts.lines';
import hunts, { type Hunt } from './hunts.rules';

type Key = Parameters<typeof lines.line>[0];
/** "Sink 3 ships: 1 of 3". */
export function huntText(h: Hunt): string {
  const one = `hunts.${h.k}-one`;
  if (h.of === 1) return lines.line((ONES.has(h.k) ? one : `hunts.${h.k}`) as Key, { n: 1 });
  return lines.line('hunts.count', { what: lines.line(`hunts.${h.k}` as Key, { n: h.of }), have: h.have, of: h.of });
}
const ONES: ReadonlySet<string> = new Set(['fish', 'wrecks', 'towers', 'swordfish']);

/** Seconds between two looks round at what is left to find. */
const ROUND = 2;
/** Water this cold has seals on its shores (../life/between.ts `seals`). */
const COLD = 0.05;

interface State {
  stage: LifeStage;
  off: (() => void) | null;
  t: number;
}

export default defineSystem<State>({
  id: 'lights.sea.hunts',
  order: 49,
  create: (ctx) => ({ stage: ctx.stage, off: null, t: 0 }),
  update(st, dt) {
    const e = empireOf(st.stage), api = e && contentOf(e, hunts);
    if (!e || !api) return;
    st.off ??= addTodos(st.stage, () => {
      const now = empireOf(st.stage), h = now && contentOf(now, hunts);
      return h ? h.on.map((q): TodoLine => ({ id: `hunt-${q.k}-${q.n}`, text: huntText(q), picture: `hunt-${q.k}`, hint: lines.line(`hunts.${q.k}-how` as Key), isDone: () => h.done(q.n) })) : [];
    });
    const v = seaOf(st.stage)?.voyage, b = v?.boat;
    if ((st.t -= dt) <= 0 && b) {
      st.t = ROUND;
      const fire = landingOf(st.stage)?.fire ?? b, stage = stageWith((e as Partial<Empire>).ships?.() ?? []), near = (p: { x: number; z: number }): boolean => waterAt(Math.hypot(p.x - fire.x, p.z - fire.z)) <= stage;
      const t = contentOf(e, towers), chests = contentOf(e, ashore)?.stops.filter((q) => q.what === 'chest') ?? [], opened = chests.filter((q) => contentOf(e, ashore)!.done(q.id)).length;
      api.around({
        towers: t?.all().filter((p) => !t.taken(p.id) && near(p)).length ?? 0,
        wrecks: contentOf(e, wrecks)?.standing.filter(near).length ?? 0,
        chests: chests.filter((q) => near(q) && !contentOf(e, ashore)!.done(q.id)).length,
        opened,
        cold: waterWarmth(b.x, b.z) < COLD,
      });
    }
    if (!v?.helm || !b) return api.look(dt, null);
    const ray = contentOf(e, manta)?.now, pod = contentOf(e, dolphins);
    api.look(dt, {
      x: b.x,
      z: b.z,
      ...sealifeBy(st.stage, b.x, b.z),
      manta: ray && !ray.angry && ray.phase === 'glide' ? Math.hypot(ray.x - b.x, ray.z - b.z) : null,
      dolphins: pod?.riding === true,
      storm: Math.max(contentOf(e, squall)?.depth(b.x, b.z) ?? 0, contentOf(e, roughSea)?.stormAt(b.x, b.z) ?? 0),
      pull: contentOf(e, whirlpool)?.flowAt(b.x, b.z)?.u ?? 0,
    });
  },
  dispose(st) {
    st.off?.();
    st.off = null;
  },
});
