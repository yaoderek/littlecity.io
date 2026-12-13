// Home 06b3's prepared scene: `?empire=new&ready=first-mill`. The morning the first chain is built: the first
// sale made, the first Block bought, and the Stall's own gold a few seconds short of the Windmill's price (the
// rules' price, earned tick by tick: no gold is granted). The page that opens is asked for the wheat field,
// then the Windmill, the Plaza square and the bakery, without the six minutes of saving a played morning has.

import { defineScene } from '@/app/ready/scene';
import { overTown, PAST_STALL, stallTown } from './first-sale.scene';
import { pastMarks } from './settlers.scene';

/** Seconds of the Stall's earning short of the Windmill's price at which the scene opens. */
export const BEFORE_MILL = 20;

export default defineScene({
  id: 'first-mill',
  name: 'The Windmill saved for',
  sees: 'Chapter 2, the first Block bought and the Windmill\'s price nearly saved. The note asks for four Garden squares on marked ground, names the wait ("A Windmill costs … gold."), then in about twenty seconds asks for the Windmill, a Plaza square against it and a House against the plaza: each on a marked square of her own ground.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    for (let i = 0; i < 3600 && st.e.gold < st.e.blockPrice(1); i++) st.tick(1);
    st.e.buyBlocks(1);
    const price = (): number => st.e.specials().find((s) => s.piece === 'windmill')?.price ?? 0;
    for (let i = 0; i < 3600 && st.e.gold + st.e.rate * BEFORE_MILL < price(); i++) st.tick(1);
    // (The Blocks a played morning holds here: the headless hours above fell more trees than a player's seven minutes.)
    st.grant({ setBlocks: 7 });
    pastMarks(state, [...PAST_STALL, 'stall-earns', 'buy-block']);
    return overTown(st, built, stall, look);
  },
});
