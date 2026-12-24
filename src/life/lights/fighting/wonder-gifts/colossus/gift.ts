// The Colossus, free, tosses her its bronze fist: it comes down on her bow (Fighting 31). Only its middle is asked of its fight.
import { PLACE } from '../../wonder-fights/colossus/place';
import type { WonderGift } from '../gift';

export default { wonder: 'colossus', gift: 'fist', after: 5, lasts: 4.5, from: PLACE.middle } satisfies WonderGift;
