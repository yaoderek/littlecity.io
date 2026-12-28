// Light it: any dark light she lies off whose place is won (a fort's is won by beating its nation: no target here).
// "Light it", E does it, free: the lamp catches at once (../../lighthouses/lighting.show.ts is the moment). A place
// still held is no target: its guard is what she sees there; nor is the Fallen Tower while its lantern is still in the air.

import { slotOfLight, wonderAround } from '@/empire/lights/lighthouses/around';
import { contentOf } from '@/empire/lights/shared/content';
import wonderTask from '@/life/lights/fighting/wonder-task/wonder-task.rules';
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
    // (Wonders 02) A wonder is lit from anywhere close round it, if lighting it is what is left to do: one that was held
    // lights by itself (../../fighting/wonder-task).
    const b = w.voyage.boat, task = contentOf(w.empire, wonderTask)?.at(b.x, b.z), wonder = (id: string): boolean => slotOfLight(id) !== null;
    const round = (id: string): boolean => wonderAround(id, b.x, b.z) && task?.kind === 'light' && task.light === id;
    const fallen = contentOf(w.empire, fallenTower), rising = fallen?.flying() ? fallen.place?.id : null;
    return w.finds
      .filter((f) => f.kind === 'beacon' && f.id !== rising && !forts.has(f.id) && (wonder(f.id) ? round(f.id) : w.status(f.id).found) && !w.status(f.id).done && !w.empire.relightBlock(f.id))
      // (Only the word: no ring is as big as a wonder.)
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, r: 1.7, ...(round(f.id) ? { reach: Infinity, bare: true } : { reach: FIND_REACH }) }));
  },
  word: () => lines.line('chain.light'),
  can: (w, target) => (w.voyage.light ?? w.voyage.reached)?.id === target.id && w.voyage.offersRelight(),
  do: (w, target) => (w.voyage.light ?? w.voyage.reached)?.id === target.id && w.voyage.relight() === null,
});
