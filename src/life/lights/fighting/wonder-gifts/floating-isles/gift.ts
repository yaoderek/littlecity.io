// The Floating Isles let a ship down on a chain, her own small isle over her (Fighting 31).
import { HUNG, LIT } from '../../wonder-fights/floating-isles/place';
import type { WonderGift } from '../gift';

const top = HUNG[LIT]!;
export default { wonder: 'floating-isles', gift: 'isleship', after: 4, lasts: 9, from: { x: top.x, z: top.z } } satisfies WonderGift;
