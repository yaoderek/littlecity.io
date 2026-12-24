// `?empire=new&ready=boatyard` (Sea 43): a Boatyard of hers at the shore, built up to its third level, a sloop and a catamaran
// of hers lying off it and gold for the next boat; one more in hand's reach on the Buildings tab.
import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ, DIR4 } from '@/core/grid';
import { byDay } from '../../../ships/scenes/yard-kit';
import { layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';

export default defineScene({
  id: 'boatyard',
  name: 'The Boatyard',
  sees: 'By day at the shore: a cream boathouse with a sea-green roof, its round door open on a slip, boats bottom up and sails drying on the Docks beside it, three pennants on its staff. Click it for its card: the sloop, the catamaran and the explorer, each with a price she can pay. The Boatyard is on the Buildings tab too.',
  from: 'voyage',
  make({ st, look }) {
    const y = layBoatyard(st, st.fire.x, st.fire.z, 3);
    if (!y) return look;
    writtenBoats(st, ['sloop', 'catamaran']);
    st.grant({ setGold: 4000, setBlocks: 60 });
    const [ax, az] = DIR4[y.rot]!;
    return { x: keyX(y.at) + ax, z: keyZ(y.at) + az, zoom: 3.2 };
  },
  up: (lc) => byDay(lc),
});
