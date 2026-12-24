// `?empire=new&ready=film-raid` (Slice 06): the first attack from the sea on her town is seen, and its film plays.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from '../../fighting/town-attack/scenes';

export default defineScene({
  id: 'film-raid',
  name: 'Film: the first attack on her town',
  sees: 'In her harbour town by day: Red Sails are seen, and at once their film plays: prows come out of the mist, her people turn and look, the alarm bell is rung, and from over their heads what is coming. Any key skips. Then the town as she had it, the bell still ringing: they lie off for twelve seconds more before they come in.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 4 });
    st.grant({ setGold: 400, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 12),
});
