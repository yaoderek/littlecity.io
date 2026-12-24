// Raise the Fallen Tower: off its headland, one E pays its price and its fallen pieces swing up onto the walls, one after
// another (Lighthouses 10, Home 30; ../../lighthouses/fallen-tower). Whole, it may be lit (./relight.act.ts). Short of gold
// the word stays and E says so.

import { contentOf } from '@/empire/lights/shared/content';
import fallenTower, { COURSES, RAISE_PRICE } from '@/life/lights/lighthouses/fallen-tower/fallen-tower.rules';
import lines from '@/life/lights/lighthouses/fallen-tower/fallen-tower.lines';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';
import towns from './towns.lines';

export default defineAct({
  name: 'raise',
  targets(w) {
    const me = contentOf(w.empire, fallenTower);
    const at = me?.place;
    if (!me || !at || me.up() >= COURSES || !w.status(at.id).found) return [];
    return [{ id: at.id, x: at.x + 0.5, z: at.z + 0.5, reach: FIND_REACH, r: 1.7 }];
  },
  word: () => lines.line('fallen-tower.raise', { gold: RAISE_PRICE }),
  can: () => true,
  do(w) {
    if (contentOf(w.empire, fallenTower)?.raise()) return true;
    if (w.empire.gold < RAISE_PRICE) w.tell(towns.line('towns.join-short'));
    return false;
  },
});
