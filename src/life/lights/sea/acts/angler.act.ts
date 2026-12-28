// (Fighting 50) A light nobody has claimed: she claims it from close by, as any. Owner: Fighting.
import { contentOf } from '@/empire/lights/shared/content';
import lines from '@/life/lights/fighting/angler/angler.lines';
import angler, { BAIT } from '@/life/lights/fighting/angler/angler.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'angler',
  first: true,
  targets(w) {
    const b = contentOf(w.empire, angler)?.bait;
    return b ? [{ id: `angler-bait-${b.n}`, x: b.x, z: b.z, r: 1.7, reach: BAIT.reach }] : [];
  },
  word: (w) => lines.line(`angler.act-${contentOf(w.empire, angler)?.bait?.shape ?? 'light'}`),
  can: (w) => contentOf(w.empire, angler)?.near(w.voyage.boat.x, w.voyage.boat.z) ?? false,
  do: (w) => contentOf(w.empire, angler)?.claim() ?? false,
});
