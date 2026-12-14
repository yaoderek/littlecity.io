// (Neighbours 04) The trader's crates of blocks, counted one way for her deck, her crew and the Blocks tile. Pure.
// Owner: Towns.
//
//   blocks bought     crates on her deck (1 to 4: a crate a five), carried up to the pile by the fire one by one;
//                     each crate set down sends CARDS_A_CRATE cards to the Blocks tile, which rises as they land.

/** Cards that fly to the Blocks tile from each crate set down by the fire. */
export const CARDS_A_CRATE = 2;

/** Crates a lot of `blocks` comes in: a crate a five, one to four. */
export function cratesOf(blocks: number): number {
  return Math.max(1, Math.min(4, Math.ceil(blocks / 5)));
}

/** Cards a lot of `blocks` sends to the Blocks tile, all its crates set down. */
export function crateCards(blocks: number): number {
  return cratesOf(blocks) * CARDS_A_CRATE;
}
