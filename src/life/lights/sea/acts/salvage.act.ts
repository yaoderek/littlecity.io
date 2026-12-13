// Salvage: a wreck on her reef (a settler rows across and brings her crates back) or the stand of good timber.
// Both need the grapnel aboard; without it the word says so.

import { t } from '@/i18n';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';
import lines from './acts.lines';

export default defineAct({
  name: 'salvage',
  targets: (w) =>
    w.finds
      .filter((f) => (f.kind === 'wreck' || f.kind === 'timber') && w.status(f.id).found && !w.status(f.id).done)
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: f.kind === 'wreck' ? 2.4 : 1.6 })),
  word: (w, target) => (w.empire.salvageWhy(target.id) === 'no-grapnel' ? lines.line('acts.no-grapnel') : t('Salvage')),
  can: (w, target) => w.empire.salvageWhy(target.id) === null,
  do(w, target) {
    const f = w.finds.find((q) => q.id === target.id);
    if (!f || w.empire.salvageWhy(f.id) !== null) return false;
    // (The wreck's crates are rowed back and paid as they come alongside; the timber is paid where it stands.)
    return f.kind === 'wreck' ? w.town(f.id) : w.empire.salvage(f.id) !== null;
  },
});
