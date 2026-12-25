// `?empire=new&ready=first-raid-tools` (Fighting 37): her first raid from the sea; as its film is back she is given one
// lightning, one bomb and one Big One, and shown the first two on their ships.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from '../town-attack/scenes';

export default defineScene({
  id: 'first-raid-tools',
  name: 'The first raid: your first tools',
  sees: 'By day the first raiders’ ships are seen, and the view flies to them and back. Then Lightning, a Bomb and the Big One fly to the bar, and the hand points: Tools, Lightning, “Strike their ship”. Click the glowing ship: the bolt splits its mast. Then the bomb: “Drop it on the next one”.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 6 });
    st.grant({ setGold: 900, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 32),
});
