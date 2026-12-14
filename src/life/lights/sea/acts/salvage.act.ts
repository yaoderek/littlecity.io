// Salvage: a wreck on her reef (her boat rows across and brings her crates back) or the stand of good timber.
// Both need the grapnel aboard; without it the word says so. (Sea 17) A wreck is never offered while her boat is
// away or a foe's ring lies on her, and when no road for the boat is clear the word says so and E does nothing.
// (Its reach stays the finds' own, where "Sail there" brings her: from its edge E to the pay is 8.1 s at worst,
// ../../finds/road.test.ts; the time is in the rowing round, not in the distance.)

import { t } from '@/i18n';
import { contentOf } from '@/empire/lights/shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { noRoad, salvageAway } from '@/life/lights/finds/rowing';
import { FIND_REACH } from '@/world/big/finds';
import { defineAct, type ActWorld } from './act';
import lines from './acts.lines';

/** A foe's ring lies on her now. */
const underFire = (w: ActWorld): boolean => (contentOf(w.empire, duel)?.rings().length ?? 0) > 0;

export default defineAct({
  name: 'salvage',
  targets: (w) =>
    salvageAway() !== null
      ? []
      : w.finds
          .filter((f) => (f.kind === 'wreck' || f.kind === 'timber') && w.status(f.id).found && !w.status(f.id).done && !(f.kind === 'wreck' && underFire(w)))
          .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: FIND_REACH, r: f.kind === 'wreck' ? 2.4 : 1.6 })),
  word: (w, target) => (w.empire.salvageWhy(target.id) === 'no-grapnel' ? lines.line('acts.no-grapnel') : noRoad(target.id) ? lines.line('acts.no-road') : t('Salvage')),
  can: (w, target) => w.empire.salvageWhy(target.id) === null && !noRoad(target.id),
  do(w, target) {
    const f = w.finds.find((q) => q.id === target.id);
    if (!f || w.empire.salvageWhy(f.id) !== null || noRoad(f.id)) return false;
    // (The wreck's crates are rowed back and paid as they come alongside; the timber is paid where it stands.)
    return f.kind === 'wreck' ? w.town(f.id) : w.empire.salvage(f.id) !== null;
  },
});
