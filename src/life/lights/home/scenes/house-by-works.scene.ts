// A house by the works (Home 47): `?empire=new&ready=house-by-works`. One Sawpit and a House in her hand: near the Sawpit the
// pointer says the Blocks a minute it adds.
import { pickUp } from '@/app/ready/ground';
import { defineScene } from '@/app/ready/scene';
import { row } from '@/app/ready/works-lots';

export default defineScene({
  id: 'house-by-works',
  name: 'A house near the Sawpit',
  sees: 'One Sawpit and a House in your hand. Hold the House near the Sawpit: the pointer says how many more Blocks a minute it makes. Set it down and the Sawpit’s card and the count at the top say the same. Four houses are the most it uses.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 20000, blocks: 100 });
    while (st.feedFire());
    st.look();
    const at = row(st, 'sawpit', [1], 5);
    st.tick(5);
    st.grant({ setGold: 400, setBlocks: 20 });
    return { x: at.x, z: at.z, zoom: 3.8 };
  },
  up: () => pickUp('house'),
});
