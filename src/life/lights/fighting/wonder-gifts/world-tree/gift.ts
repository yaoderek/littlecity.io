// The World Tree lets its heart fall: it floats down on to the water, glowing, leaves turning after it (Fighting 33).
import { slotOf } from '@/world/big/chart';
import type { WonderGift } from '../gift';

const s = slotOf('world-tree')!;
export default { wonder: 'world-tree', gift: 'living-heart', after: 2.5, lasts: 5.5, from: { x: s.x, z: s.z } } satisfies WonderGift;
