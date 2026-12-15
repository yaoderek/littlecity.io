// Salvage: a wreck on her reef or the stand of good timber. Both need the grapnel aboard; without it the word
// says so. (Slice 02) There is no salvage boat: E alongside the wreck takes its crates at once (paid there, the
// coin rising from the wreck), as wreckage sailed through is taken (../../fighting/wreckage). A wreck is never
// offered while a foe's ring lies on her. (Its reach stays the finds' own, where "Sail there" brings her.)

import { t } from '@/i18n';
import { contentOf } from '@/empire/lights/shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct, type ActWorld } from './act';
import lines from './acts.lines';

/** A foe's ring lies on her now. */
const underFire = (w: ActWorld): boolean => (contentOf(w.empire, duel)?.rings().length ?? 0) > 0;

export default defineAct({
  name: 'salvage',
  targets: (w) =>
    w.finds
      .filter((f) => (f.kind === 'wreck' || f.kind === 'timber') && w.status(f.id).found && !w.status(f.id).done && !(f.kind === 'wreck' && underFire(w)))
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: f.kind === 'wreck' ? 2.4 : 1.6 })),
  word: (w, target) => (w.empire.salvageWhy(target.id) === 'no-grapnel' ? lines.line('acts.no-grapnel') : t('Salvage')),
  can: (w, target) => w.empire.salvageWhy(target.id) === null,
  do(w, target) {
    const f = w.finds.find((q) => q.id === target.id);
    if (!f || w.empire.salvageWhy(f.id) !== null) return false;
    return w.empire.salvage(f.id) !== null;
  },
});
