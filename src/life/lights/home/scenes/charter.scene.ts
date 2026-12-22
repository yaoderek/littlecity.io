// A settlement's charter (Home 18, part 2): `?empire=new&ready=charter`. Her harbour in chapter 5, and over the water, on the
// island of the relit beacon, a pier, five cottages, a sawpit and a brickworks of hers: the brickworks founded a settlement,
// and its standard hangs undyed. WRITTEN: gold to change her mind with.

import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { settle, tellSea, tillDay } from '@/app/ready/harbour-town';

export default defineScene({
  id: 'charter',
  name: 'A settlement’s charter',
  sees: 'A second town of hers on the beacon’s island, an undyed standard by its brickworks: “Choose a charter”. Take one: the cloth drops in its colour and a pennant goes up on every roof. Click the standard to change it.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const s = settle(st);
    st.grant({ setGold: 1500, setBlocks: 40 });
    tellSea(st);
    return s ? { x: s.town.x, z: s.town.z, zoom: 3 } : { ...pierOf(st), zoom: 2 };
  },
});
