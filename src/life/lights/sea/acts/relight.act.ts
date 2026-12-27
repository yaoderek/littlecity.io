// Light it: any dark light she lies off whose place is won (a fort's is won by beating its nation: no target here).
// "Light it", E does it, free: the lamp catches at once (../../lighthouses/lighting.show.ts is the moment). A place
// still held is no target: its guard is what she sees there; nor is the Fallen Tower while its lantern is still in the air.

import { contentOf } from '@/empire/lights/shared/content';
import lines from '@/life/lights/lighthouses/chain.lines';
import fallenTower from '@/life/lights/lighthouses/fallen-tower/fallen-tower.rules';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';

/** The forts' lights of each world (they never change). */
const fortsOf = new WeakMap<object, Set<string>>();

export default defineAct({
  name: 'relight',
  first: true,
  targets(w) {
    let forts = fortsOf.get(w.empire);
    if (!forts) fortsOf.set(w.empire, (forts = new Set(w.empire.lighthouses().filter((l) => l.kind === 'fort').map((l) => l.id))));
    const fallen = contentOf(w.empire, fallenTower), rising = fallen?.flying() ? fallen.place?.id : null;
    return w.finds
      .filter((f) => f.kind === 'beacon' && f.id !== rising && !forts.has(f.id) && w.status(f.id).found && !w.status(f.id).done && !w.empire.relightBlock(f.id))
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1.7 }));
  },
  word: () => lines.line('chain.light'),
  can: (w, target) => w.voyage.reached?.id === target.id && w.voyage.offersRelight(),
  do: (w, target) => w.voyage.reached?.id === target.id && w.voyage.relight() === null,
});
