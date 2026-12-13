// "Carry up" (Lighthouses 05, here since 05b): the act for a lighthouse that still wants what she has aboard.
//
// At the helm it is the ring's word for that lighthouse before "Relight …" (acts are offered in the order of
// their names, and the relight's own act offers nothing it can do while things are owed). The doing is the
// voyage's errand (`carryUp`): a settler rows it ashore, takes it up on his shoulder and sets it down by the
// working stage at the tower's foot. A world with no carrying at all (a test's) offers nothing.
import { t } from '@/i18n';
import { carryWord } from '@/life/lights/lighthouses/carry';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';

export default defineAct({
  name: 'carry-up',
  targets(w) {
    const offer = w.voyage.offersCarry?.() ?? null;
    const f = offer ? w.finds.find((q) => q.id === offer.id) : null;
    return f ? [{ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1.7 }] : [];
  },
  word: (w) => carryWord(w.voyage.offersCarry?.() ?? { oil: 0, blocks: 0 }),
  can: (w, target) => w.voyage.offersCarry?.()?.id === target.id,
  do(w, target) {
    if (w.voyage.offersCarry?.()?.id !== target.id) return false;
    const why = w.voyage.carryUp?.() ?? 'none';
    if (why === 'moving') w.tell(t('Let her lie still first'));
    return why === null;
  },
});
