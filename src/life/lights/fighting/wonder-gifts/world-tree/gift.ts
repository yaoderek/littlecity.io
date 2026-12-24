// The World Tree drops a seed on the water, and it grows into a ship (Fighting 31).
import { slotOf } from '@/world/big/chart';
import type { WonderGift } from '../gift';

const s = slotOf('world-tree')!;
export default { wonder: 'world-tree', gift: 'greenship', after: 2.5, lasts: 9, from: { x: s.x, z: s.z } } satisfies WonderGift;
