// When the Mortar for her town is on the bar (Fighting 40). Owner: Fighting. Pure.
import type { LightsState } from '../shared/state';
import { isUnlocked } from '../sea/unlocks';

/** Once two raids have come, or she may build a frigate, whichever is first; one of hers keeps it there. */
export const mortarDue = (s: LightsState): boolean => s.raid.count >= 2 || isUnlocked(s, 'frigate') || (s.bought.specials.mortar ?? 0) > 0 || (s.owned.mortar ?? 0) > 0;
