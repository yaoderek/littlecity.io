// The Sawpit (Home 19b): `?empire=new&ready=sawpit`. The chapter 2 town, then three of them bought and laid as the build bar
// lays them, side by side at their three levels among trees, and the gold in hand for one more to turn (R) and place.

import { fitView, isTall } from '@/app/ready/fit';
import { defineScene } from '@/app/ready/scene';
import { row } from '@/app/ready/works-lots';

let round: [number, number, number][] = [];

export default defineScene({
  id: 'sawpit',
  name: 'The Sawpit',
  sees: 'By the town’s trees: three Sawpits at levels 1, 2 and 3 (a loading crane, then the wind engine over the shed). Click one for its card. Pick the Sawpit on the build bar, press R to turn it, and place it by three trees: it costs gold.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 20000, blocks: 200 });
    while (st.feedFire());
    st.look();
    const at = row(st, 'sawpit', [1, 2, 3], 3);
    st.tick(65);
    st.grant({ setGold: st.e.specials().find((x) => x.piece === 'sawpit')!.price + 200, setBlocks: 30 });
    round = at.round;
    return { x: at.x, z: at.z, zoom: 3.4 };
  },
  up({ view }) {
    if (view && isTall()) fitView(view, round, { left: 14, right: 62, top: 76, bottom: 230 });
  },
});
