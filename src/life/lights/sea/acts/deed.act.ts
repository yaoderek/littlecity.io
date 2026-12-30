// The one thing to do at a port of the far sea (World 26): E at her pier, and the first time she is greeted with it (`deedTarget`,
// ../../towns/hail.ts); done, again on the water where it is seen from (../../towns/ports/deeds.rules.ts). A run's
// load is taken aboard there, and unloaded at the pier of the port it goes to.

import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { contentOf } from '@/empire/lights/shared/content';
import lines from '@/life/lights/towns/ports/deeds.lines';
import deeds, { DEEDS, FIGHTS, RUNS } from '@/life/lights/towns/ports/deeds.rules';
import { deedTarget, hailTown, townsAtSea } from '@/life/lights/towns/hail';
import jobs from '../jobs/jobs.lines';
import { defineAct, type ActTarget } from './act';

type Key = Parameters<typeof lines.line>[0];
const idOf = (t: ActTarget): string => t.id.slice('deed:'.length);

export default defineAct({
  name: 'deed',
  targets(w) {
    const d = contentOf(w.empire, deeds), towns = townsAtSea()?.towns ?? [];
    if (!d) return [];
    const met = new Set(w.empire.towns().filter((t) => t.met).map((t) => t.id));
    return towns.flatMap((t): ActTarget[] => {
      const id = `deed:${t.id}`, r = d.run(t.id), to = r?.aboard ? towns.find((q) => q.id === r.to) : null;
      // (A load brought here: E is for that, before the town's own word.)
      if (to) return [{ id, first: true, x: to.berth.x + 0.5, z: to.berth.z + 0.5, reach: 7, r: 2.4 }];
      const now = deedTarget(w, t);
      if (now) return [now];
      return t.deed && d.done(t.id) && met.has(t.id) && !RUNS[t.id] && !d.round(t.id) && !FIGHTS[t.id] ? [{ id, x: t.deed.x, z: t.deed.z, reach: 5, r: 2.4 }] : [];
    });
  },
  word(w, t) {
    const id = idOf(t), r = contentOf(w.empire, deeds)?.run(id);
    if (r?.aboard) return jobs.line('jobs.unload', { n: DEEDS[id]!.gold });
    const f = contentOf(w.empire, deeds)?.round(id);
    return lines.line(`deeds.${id}` as Key, f ? { n: f.n, of: f.of } : r ? { to: townsAtSea()?.towns.find((q) => q.id === r.to)?.name ?? '' } : {});
  },
  can: () => true,
  do(w, t) {
    const d = contentOf(w.empire, deeds), id = idOf(t);
    if (!neighboursOf(w.empire).hailed(id)) hailTown(w, id);
    if (d?.round(id)) {
      const at = townsAtSea()?.towns.find((q) => q.id === id)?.deed ?? t;
      d.fight(id, at.x, at.z);
      return true;
    }
    if (!d?.run(id)) return d?.begin(id) ?? false;
    d.carry(id, w.voyage.boat.x, w.voyage.boat.z);
    townsAtSea()?.bell();
    return true;
  },
});
