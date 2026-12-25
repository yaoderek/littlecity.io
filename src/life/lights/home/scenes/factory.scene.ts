// The Factory (Home 19): `?empire=new&ready=factory`. The chapter 2 town with a working Brickworks, two Factories bought and
// laid as the build bar lays them, one at each level, and the gold in hand for another.

import { fitView, isTall } from '@/app/ready/fit';
import { defineScene } from '@/app/ready/scene';
import { row } from '@/app/ready/works-lots';

let round: [number, number, number][] = [];

export default defineScene({
  id: 'factory',
  name: 'The Factory',
  sees: 'By the town: two Factories, as first built and at level 2 (a third, taller chimney and a hoist over the bay), their flywheels turning and bricks riding the belts. Click one for its card. The Factory is on the build bar, with the gold for one in hand.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 150000, blocks: 200 });
    while (st.feedFire());
    st.look();
    const at = row(st, 'factory', [1, 2], 5);
    row(st, 'brickworks', [1], 4, at.cells);
    st.tick(65);
    st.grant({ setGold: st.e.specials().find((x) => x.piece === 'factory')!.price + 200, setBlocks: 60 });
    round = at.round;
    return { x: at.x, z: at.z, zoom: 3 };
  },
  up({ view }) {
    if (view && isTall()) fitView(view, round, { left: 14, right: 62, top: 76, bottom: 230 });
  },
});
