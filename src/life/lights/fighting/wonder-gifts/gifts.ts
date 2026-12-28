// The wonders that give something, one row each from its own folder (Fighting 31, 33). Owner: Fighting. Pure.
import angler from './angler/gift';
import colossus from './colossus/gift';
import cathedral from './cathedral/gift';
import floatingIsles from './floating-isles/gift';
import kraken from './kraken/gift';
import serpent from './serpent/gift';
import sirens from './sirens/gift';
import worldTree from './world-tree/gift';
import type { WonderGift } from './gift';

export const WONDER_GIFTS: readonly WonderGift[] = [worldTree, cathedral, floatingIsles, colossus, kraken, serpent, angler, sirens];
