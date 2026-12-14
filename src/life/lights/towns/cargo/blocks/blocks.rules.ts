// Blocks, a trader's cargo (Neighbours 02; today's first deal): she brings a lot of 10 to 20 blocks to sell at
// half the first bought block's price each, however many the player has bought: the cheapest blocks in the game.
// Her crate is pale deal wood with a block stencilled on it (drawn by order 04).
//
// Its bag (`state.content.blocks`) holds nothing: a deal lives in her call (the trader's state).

import { defineCargo } from '@/empire/lights/neighbours/slots';
import { sellBlocks } from '@/empire/lights/neighbours/towns';

/** A lot of `min` to `max` blocks, at `share` of the player's first block's price for that many. */
export const BLOCKS = { min: 10, max: 20, share: 0.5 } as const;

export default defineCargo({
  name: 'blocks',
  way: 'brings',
  good: 'blocks',
  deal: (k) => sellBlocks(k.seed, k.call, k.blockPrice, BLOCKS),
  crate: { wood: '#dbb183', mark: 'block' },
});
