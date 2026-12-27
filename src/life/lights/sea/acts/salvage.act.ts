// Salvage: the stand of good timber, from her boat: E takes its Blocks. (Sea 50) A wreck is no longer asked for here: she sails
// close by it and what is in her comes up by itself (../wrecks).

import { t } from '@/i18n';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';

export default defineAct({
  name: 'salvage',
  first: true,
  targets: (w) =>
    w.finds
      .filter((f) => f.kind === 'timber' && w.status(f.id).found && !w.status(f.id).done)
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1.6 })),
  word: () => t('Salvage'),
  can: (w, target) => w.empire.salvageWhy(target.id) === null,
  do(w, target) {
    const f = w.finds.find((q) => q.id === target.id);
    if (!f || w.empire.salvageWhy(f.id) !== null) return false;
    return w.empire.salvage(f.id) !== null;
  },
});
