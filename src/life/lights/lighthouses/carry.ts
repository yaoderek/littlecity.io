// "Carry up" (Lighthouses 05): the word and the act for a lighthouse that still wants what she has aboard.
//
// Lying off it, the sea's pill reads "Carry up 2 casks" where the relight's would (the sea's shell, out of the
// helm), and at the helm it is the ring's word for that lighthouse before "Relight …" (the shell puts this act
// first; the relight's own act offers nothing it can do while things are owed). The doing is the voyage's
// errand (`carryUp`): a settler rows it ashore and sets it down at the tower's foot.
import { t } from '@/i18n';
import type { Voyage } from '@/empire/voyage/voyage';
import { defineAct, type ActWorld } from '@/life/lights/sea/acts/act';
import { FIND_REACH } from '@/world/big/finds';
import lines from './price.lines';

/** The pill's word for what would be carried up now. */
export function carryWord(what: { oil: number; blocks: number }): string {
  if (what.oil > 0 && what.blocks > 0) return lines.line('price.carry-both');
  return what.oil > 0 ? lines.line('price.carry-oil', { n: what.oil }) : lines.line('price.carry-blocks', { n: what.blocks });
}

/** The voyage as this act reads it (the acts' own world names less of it; a test's may have no carrying at all). */
const voyageOf = (w: ActWorld): Partial<Pick<Voyage, 'offersCarry' | 'carryUp'>> => w.voyage as Partial<Pick<Voyage, 'offersCarry' | 'carryUp'>>;

export const carryAct = defineAct({
  name: 'carry-up',
  targets(w) {
    const offer = voyageOf(w).offersCarry?.() ?? null;
    const f = offer ? w.finds.find((q) => q.id === offer.id) : null;
    return f ? [{ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1.7 }] : [];
  },
  word: (w) => carryWord(voyageOf(w).offersCarry?.() ?? { oil: 0, blocks: 0 }),
  can: (w, target) => voyageOf(w).offersCarry?.()?.id === target.id,
  do(w, target) {
    if (voyageOf(w).offersCarry?.()?.id !== target.id) return false;
    const why = voyageOf(w).carryUp?.() ?? 'none';
    if (why === 'moving') w.tell(t('Let her lie still first'));
    return why === null;
  },
});
