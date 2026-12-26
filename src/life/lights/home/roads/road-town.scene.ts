// `?empire=new&ready=road-town` (Home 39): a Counting house at the head of a street, nine houses on it, one more just off it, and
// the Path in her hand: roads bring customers.
import { keyX, keyZ } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import blockKinds from '@/life/lights/home/block-kinds/block-kinds.rules';
import { openGround, pickUp } from '@/app/ready/ground';
import { defineScene } from '@/app/ready/scene';
import { PAST_ORCHARD } from '@/app/ready/start/quiet-start.scene';
import { cellsOfKind } from '@/world/standing';
import { layWorks, lotFor } from '@/app/ready/works-lots';

const W = 19, D = 9;

export default defineScene({
  id: 'road-town',
  name: 'A street that feeds the Counting house',
  sees: 'The Path is in your hand, so the street glows and each house on it shows a small light; by the Counting house stands “9 houses by road: +45%”. One house stands off the street: lay two squares of Path to it and +5% lifts off the Counting house. Then set a House down anywhere along the street.',
  from: 'shipyard-town',
  make({ st, state }) {
    const { x, y, z } = openGround(st, W, D), house = (hx: number, hz: number, tall = 1): void => {
      for (let i = 0; i < tall; i++) st.b.block('house', hx, y + i, hz);
    };
    st.grant({ setGold: 9000, setBlocks: 300 });
    const lot = lotFor(st, 'countinghouse', x + 2, z + 2, { reach: 3 });
    if (!lot) throw new Error('no lot for the Counting house');
    layWorks(st, lot);
    const cells = cellsOfKind(st.b.world, 'countinghouse');
    const street = Math.max(...cells.map(keyZ)) + 1, from = Math.min(...cells.map(keyX)), after = Math.max(...cells.map(keyX)) + 2;
    st.b.path([from, street], [x + W - 2, street]);
    // (Most on the far side, so the street is seen; one on the near side at either end.)
    for (let i = 0; i < 7; i++) house(after + i * 2, street - 1, 1 + (i % 2));
    house(from, street + 1);
    house(x + W - 2, street + 1);
    // One not joined yet: two squares off the street.
    house(x + 9, street + 3);
    contentOf(st.e, blockKinds)?.unlock(['path']);
    st.look();
    st.tick(1);
    st.grant({ setGold: 600, setBlocks: 40 });
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD], off: false };
    return { x: x + W / 2, z: street + 0.5, zoom: 2.9 };
  },
  up: () => pickUp('path'),
});
