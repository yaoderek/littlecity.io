// The Floating Isles let go of an anchor that holds up: a little isle rides on its chain (Fighting 33).
import { HUNG, LIT } from '../../wonder-fights/floating-isles/place';
import type { WonderGift } from '../gift';

const top = HUNG[LIT]!;
export default { wonder: 'floating-isles', gift: 'sky-anchor', after: 2, lasts: 6, from: { x: top.x, z: top.z } } satisfies WonderGift;
