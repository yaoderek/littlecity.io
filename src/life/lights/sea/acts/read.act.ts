// Read: a bottle with a chart in it, bobbing on the water. Lifted aboard and read, it pays its gold and shows a
// far shore on the map. Nothing is needed for it.

import { t } from '@/i18n';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';

export default defineAct({
  name: 'read',
  first: true,
  targets: (w) =>
    w.finds
      .filter((f) => f.kind === 'fragment' && w.status(f.id).found && !w.status(f.id).done)
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1 })),
  word: () => t('Pick it up'),
  can: () => true,
  do: (w, target) => w.town(target.id),
});
