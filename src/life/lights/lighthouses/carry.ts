// "Carry up" (Lighthouses 05): the word for a lighthouse that still wants what she has aboard.
//
// Lying off it, the sea's pill reads "Carry up 2 casks" where the relight's would (the sea's shell, out of the
// helm), and at the helm it is the ring's word for that lighthouse before "Relight …": the act itself is one of
// the sea's, found by its file name (Lighthouses 05b: src/life/lights/sea/acts/carry-up.act.ts).
import lines from './price.lines';

/** The pill's word for what would be carried up now. */
export function carryWord(what: { oil: number; blocks: number }): string {
  if (what.oil > 0 && what.blocks > 0) return lines.line('price.carry-both');
  return what.oil > 0 ? lines.line('price.carry-oil', { n: what.oil }) : lines.line('price.carry-blocks', { n: what.blocks });
}
