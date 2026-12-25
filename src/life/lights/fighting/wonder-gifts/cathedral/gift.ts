// The Drowned Cathedral gives up its bell: it comes up streaming out of the water by the door and floats there, glowing (Fighting 33).
import { DOOR } from '../../wonder-fights/cathedral/place';
import type { WonderGift } from '../gift';

export default { wonder: 'cathedral', gift: 'drowned-bell', after: 3, lasts: 5.5, from: DOOR } satisfies WonderGift;
