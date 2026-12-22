// Raise the Fallen Tower: off its headland, each E swings one of its fallen pieces up onto the walls (Lighthouses 10;
// ../../lighthouses/fallen-tower). Four, and it stands whole and may be lit (./relight.act.ts). Free.

import { contentOf } from '@/empire/lights/shared/content';
import fallenTower, { COURSES } from '@/life/lights/lighthouses/fallen-tower/fallen-tower.rules';
import lines from '@/life/lights/lighthouses/fallen-tower/fallen-tower.lines';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';

export default defineAct({
  name: 'raise',
  targets(w) {
    const me = contentOf(w.empire, fallenTower);
    const at = me?.place;
    if (!me || !at || me.up() >= COURSES || !w.status(at.id).found) return [];
    return [{ id: at.id, x: at.x + 0.5, z: at.z + 0.5, reach: FIND_REACH, r: 1.7 }];
  },
  word: () => lines.line('fallen-tower.raise'),
  can: () => true,
  do: (w) => contentOf(w.empire, fallenTower)?.raise() ?? false,
});
