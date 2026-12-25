// Mend: the old empire's ruins near the shore. Once a light reaches them the town's builders come with their
// scaffolding and the mended building is the player's; in the dark the word says what is lacking.

import { t } from '@/i18n';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct, type ActTarget, type ActWorld } from './act';
import { BY_RUIN } from '../../finds/finds';
import { lackLine } from '../../ruins/names';
import { ruinsOf } from '../../ruins/ruins.rules';
import lines from './acts.lines';

/** (Home 35) A ruin that was a building of its own is mended from her ship: what lacks of it now. */
const lackOf = (w: ActWorld, id: string) => ruinsOf(w.empire)?.lack(id, true) ?? null;
const whatOf = (w: ActWorld, id: string) => w.finds.find((f) => f.id === id)?.what;
const lit = (w: ActWorld, t: ActTarget): boolean => w.mist(Math.floor(t.x), Math.floor(t.z)) >= 2;

export default defineAct({
  name: 'mend',
  targets: (w) =>
    w.finds
      .filter((f) => f.kind === 'ruin' && w.status(f.id).found && !w.status(f.id).done)
      .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: f.what ? BY_RUIN : FIND_REACH, r: f.what ? 3 : 1.8 })),
  word: (w, target) => (whatOf(w, target.id) ? lackLine(lackOf(w, target.id) === 'blocks' ? 'blocks' : null, ruinsOf(w.empire)?.cost(target.id) ?? 0) : lit(w, target) ? t('Mend') : lines.line('acts.no-light')),
  can: (w, target) => (whatOf(w, target.id) ? lackOf(w, target.id) === null : lit(w, target)),
  do: (w, target) => (!!whatOf(w, target.id) || lit(w, target)) && w.town(target.id),
});
