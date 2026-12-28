// A merchant's cargo (Home 38, ../jobs/jobs.rules.ts): E at the merchant's boat takes the load aboard; at the boat that waits
// for it, E unloads it and is paid.
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { portName } from '../jobs/jobs.show';
import lines from '../jobs/jobs.lines';
import missions from '../../frame/missions.rules';
import jobs, { JOBS } from '../jobs/jobs.rules';
import { defineAct } from './act';

const [LONG] = drawnHullOf('cog');

export default defineAct({
  name: 'cargo',
  targets: (w) => {
    // (Sea 52: once its boat lies there; it may be on its way in. One that sailed in lies a little off its very place.)
    const j = contentOf(w.empire, jobs), at = j?.merchant(), m = at && j!.boats.find((b) => b.lies && Math.hypot(b.x - at.x, b.z - at.z) < 2);
    // (Home 42) A load brought here, or the mission she picked: E is for that, not for the town's own word ("Ask it to join: 1,000 gold").
    const first = !!j?.cargo?.aboard || !!contentOf(w.empire, missions)?.id?.startsWith('show-jobs-cargo');
    return m ? [{ id: 'jobs-merchant', first, x: m.x, z: m.z, reach: JOBS.reach, r: 1, long: LONG, heading: m.heading }] : [];
  },
  word: (w) => {
    const c = contentOf(w.empire, jobs)?.cargo;
    return c ? lines.line(c.aboard ? 'jobs.unload' : 'jobs.load', { to: portName(w.empire, c.to), n: c.gold }) : '';
  },
  can: (w) => !!contentOf(w.empire, jobs)?.cargo,
  do: (w) => contentOf(w.empire, jobs)?.act() ?? false,
});
