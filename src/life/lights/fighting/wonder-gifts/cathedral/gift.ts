// The Drowned Cathedral gives its bell ship: she rises streaming out of the water by its door while the bells peal (Fighting 31).
import { DOOR } from '../../wonder-fights/cathedral/place';
import type { WonderGift } from '../gift';

export default { wonder: 'cathedral', gift: 'bellship', after: 3, lasts: 8, from: DOOR } satisfies WonderGift;
