// Many Factories (Home 47): `?empire=new&ready=many-factories`. The chapter 2 town, made rich: five Factories spread about it with
// houses round them, the gold for more, and a Factory in her hand.
import { pickUp } from '@/app/ready/ground';
import { defineScene } from '@/app/ready/scene';
import { row } from '@/app/ready/works-lots';
import { housesRound } from '@/app/ready/houses-round';

export default defineScene({
  id: 'many-factories',
  name: 'Five Factories, and a sixth in hand',
  sees: 'Five Factories spread about the town, houses round each. The sixth is in your hand: the bar says what it costs (each Factory adds the same again, and no other building is dearer for it), the pointer what it makes with the houses near.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 200000, blocks: 600 });
    while (st.feedFire());
    st.look();
    const works = row(st, 'brickworks', [1], 4);
    const at = row(st, 'factory', [1, 1, 1, 1, 1], 7, works.cells);
    housesRound(st, 'factory', 6);
    st.tick(65);
    st.grant({ setGold: 30000, setBlocks: 300 });
    return { x: at.x, z: at.z, zoom: 1.9 };
  },
  up: () => pickUp('factory'),
});
