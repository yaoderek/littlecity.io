// (Fighting 50) A light nobody has claimed: she claims it as any, the word on it from well off; nothing else wakes it. Owner: Fighting.
import { contentOf } from '@/empire/lights/shared/content';
import lines from '@/life/lights/fighting/angler/angler.lines';
import angler, { BAIT } from '@/life/lights/fighting/angler/angler.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'angler',
  first: true,
  keyed: true,
  targets(w) {
    const b = contentOf(w.empire, angler)?.bait;
    return b ? [{ id: `angler-bait-${b.n}`, x: b.x, z: b.z, r: 4.6, reach: BAIT.reach }] : [];
  },
  word: (w) => lines.line(`angler.act-${contentOf(w.empire, angler)?.bait?.shape ?? 'light'}`),
  can: (w) => contentOf(w.empire, angler)?.near(w.voyage.boat.x, w.voyage.boat.z) ?? false,
  do: (w) => contentOf(w.empire, angler)?.claim() ?? false,
});
