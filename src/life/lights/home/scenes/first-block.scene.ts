// Home 06a2's prepared scene: `?empire=new&ready=first-block`. The morning after the first sale: the gold count
// on the bar, the Stall selling, and her gold a few seconds short of one Block's price. The page that opens sees
// the price tag arrive on the Blocks tile and the note "Gold buys Blocks. Buy one."; she buys one.

import { defineScene } from '@/app/ready/scene';
import { overTown, PAST_STALL, stallTown } from './first-sale.scene';
import { pastMarks } from './settlers.scene';

/** Seconds before she can afford one Block at which the scene opens. */
export const BEFORE_BLOCK = 6;

export default defineScene({
  id: 'first-block',
  name: 'The first Block bought',
  sees: 'Chapter 2, the first sale made: the gold count on the bar and no price on the Blocks tile. In about six seconds her gold reaches one Block\'s price: the tile grows its price tag, the note says "Gold buys Blocks. Buy one.", and a click on the tile buys it.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    // On until the Stall's steady sales have brought her one Block's price (the rules' own price, read as the
    // bar reads it: never a number written here), then back to BEFORE_BLOCK seconds before that coin (the
    // rules' own snapshot of that moment, as the first sale's scene goes back).
    const short = (by: number): boolean => st.e.gold + st.e.rate * by < st.e.blockPrice(1);
    for (let i = 0; i < 3600 && (st.e.gold <= 0 || short(BEFORE_BLOCK + 8)); i++) st.tick(1);
    const was: { snap: unknown; play: number; clock: number }[] = [];
    for (let i = 0; i < 400 && st.e.gold < st.e.blockPrice(1); i++) {
      was.push({ snap: JSON.parse(JSON.stringify(st.e.snapshot())), play: st.play, clock: st.clock });
      st.tick(0.25);
    }
    const back = was[Math.max(0, was.length - BEFORE_BLOCK * 4)];
    if (back && st.e.gold >= st.e.blockPrice(1)) {
      st.e = st.fresh(back.snap);
      st.play = back.play;
      st.clock = back.clock;
      st.look();
    }
    st.grant({ setBlocks: 2 });
    pastMarks(state, [...PAST_STALL, 'stall-earns']);
    return overTown(st, built, stall, look);
  },
});
