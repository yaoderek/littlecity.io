// Which stock a tray item draws on (design 6.1), and the land tools' rank. Owner: Interface. Pure.
//
// The ledger's `stockOf(piece)` (src/empire/census.ts) is the same table for pieces; this one also answers
// for the tray's tools (none) so the tray can ask about any button.

import type { PowerId, StockId } from '@/empire/api';
import type { ItemId } from '../pieces';

/** The six pieces that draw on Blocks: the Auto block becomes any of them by itself. */
const BLOCKS: readonly string[] = ['auto', 'house', 'tower', 'lighthouse', 'arch', 'dock'];
const ONE_EACH: readonly StockId[] = ['stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag'];

/** The stock a tray item places from, or null for a tool (Change, Paint, Erase, the land tools, the powers). */
export function stockOfItem(item: ItemId | string): StockId | null {
  if (BLOCKS.includes(item)) return 'blocks';
  return (ONE_EACH as readonly string[]).includes(item) ? (item as StockId) : null;
}

/** Raise, Dig and Level come with Town rank (design 6.4). */
export const LAND_RANK = 3;

/** The Mischief tools Empire keeps, as powers (design 6.7): UFO and the Raid tool are not among them. */
export function powerOfItem(item: ItemId | string): PowerId | null {
  return item === 'hand' || item === 'mallet' || item === 'mend' || item === 'torch' || item === 'bomb' || item === 'nuke' ? item : null;
}
