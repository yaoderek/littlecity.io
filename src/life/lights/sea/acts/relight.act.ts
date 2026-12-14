// Relight: any dead lighthouse of the chain she lies off (a fort's is won by beating its nation, not bought:
// it is no target here). The word is the act, that lighthouse's name and its own price ("Relight Wreckers' Rock
// · 1,200 gold": the chain's lines, src/life/lights/lighthouses/chain.ts); she must lie still, and a settler
// rows ashore with a lantern and climbs to the lamp (the voyage's errand, where the rules take the gold).

import { t } from '@/i18n';
import { relightTakes, relightWord } from '@/life/lights/lighthouses/chain';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct, type ActWorld } from './act';

/** What relighting this one costs: its own price in the chain, else the next one's. */
export const priceOf = (w: Pick<ActWorld, 'empire'>, id: string): number => w.empire.lighthousePrice(id)?.gold ?? w.empire.beaconPrice;

const blocksNot = (w: Pick<ActWorld, 'empire'>, id: string): boolean => {
  const block = w.empire.relightBlock(id);
  return block === null || block === 'gold';
};

/** The forts' lighthouses of each world (they never change). */
const fortsOf = new WeakMap<object, Set<string>>();

export default defineAct({
  name: 'relight',
  targets(w) {
    let forts = fortsOf.get(w.empire);
    if (!forts) fortsOf.set(w.empire, (forts = new Set(w.empire.lighthouses().filter((l) => l.kind === 'fort').map((l) => l.id))));
    return w.finds
      // What the chain will not do now is no target (as the voyage's `offersRelight`): a light guarded by a want not
      // yet carried (the Mole Light) leaves her pier's word to the give. Short of gold it is one (the price shows).
      .filter((f) => f.kind === 'beacon' && !forts.has(f.id) && w.status(f.id).found && !w.status(f.id).done && blocksNot(w, f.id))
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1.7 }));
  },
  word: (w, target) => relightWord(w.empire, target.id, priceOf(w, target.id)) ?? t('Relight · {gold} gold', { gold: priceOf(w, target.id) }),
  can: (w, target) => w.voyage.reached?.id === target.id && w.voyage.offersRelight() && w.empire.gold >= priceOf(w, target.id),
  do(w, target) {
    if (w.voyage.reached?.id !== target.id) return false;
    const why = w.voyage.relight();
    if (why === 'gold') w.tell(relightTakes(w.empire, target.id, priceOf(w, target.id)) ?? t('Relighting the beacon takes {gold} gold', { gold: priceOf(w, target.id) }));
    else if (why === 'moving') w.tell(t('Let her lie still first'));
    return why === null;
  },
});
