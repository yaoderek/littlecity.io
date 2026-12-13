// Mend: the old empire's ruins near the shore. Once a light reaches them the town's builders come with their
// scaffolding and the mended building is the player's; in the dark the word says what is lacking.

import { t } from '@/i18n';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct } from './act';
import lines from './acts.lines';

export default defineAct({
  name: 'mend',
  targets: (w) =>
    w.finds
      .filter((f) => f.kind === 'ruin' && w.status(f.id).found && !w.status(f.id).done)
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: 1.8 })),
  word: (w, target) => (w.mist(Math.floor(target.x), Math.floor(target.z)) >= 2 ? t('Mend') : lines.line('acts.no-light')),
  can: (w, target) => w.mist(Math.floor(target.x), Math.floor(target.z)) >= 2,
  do: (w, target) => w.mist(Math.floor(target.x), Math.floor(target.z)) >= 2 && w.town(target.id),
});
