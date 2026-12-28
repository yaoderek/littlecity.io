// Haul it up (Sea 42): at the X of the treasure map in hand, E brings up what lies there (../treasure). The last map's X has
// no chest: there her bell is rung.

import { contentOf } from '@/empire/lights/shared/content';
import { GREAT } from '../treasure/maps';
import lines from '../treasure/treasure.lines';
import treasure from '../treasure/treasure.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'treasure',
  // (Only once she lies at the X, where it is done once: a pier or a wreck beside it took E.)
  first: true,
  targets(w) {
    const t = contentOf(w.empire, treasure), s = t?.up ? t.spot(t.up.id) : null;
    // (Offered at its own reach, from her: the rules' `canDig`.)
    return t && s && t.canDig(w.voyage.boat.x, w.voyage.boat.z) ? [{ id: 'treasure-x', x: s.x, z: s.z, reach: 40, r: 2.2 }] : [];
  },
  word: (w) => lines.line(contentOf(w.empire, treasure)?.up === GREAT ? 'treasure.call' : 'treasure.dig'),
  can: () => true,
  do: (w) => contentOf(w.empire, treasure)?.dig(w.voyage.boat.x, w.voyage.boat.z) != null,
});
