// `?empire=new&ready=film-raid-map` (Slice 08): the first attack comes, a siege, while she has the map open.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded } from '../../fighting/town-attack/scenes';

export default defineScene({
  id: 'film-raid-map',
  name: 'Film: the first attack, seen from the map',
  sees: 'The whole map is open: an armada is seen off her town, and in one move the view comes down out of the map to its ships, holds them as they come on, and rises back to the map exactly as she had it.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillDay(st);
    const shore = guarded(st, pierOf(st), { cannons: 2, houses: 6 });
    st.grant({ setGold: 400, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights, view }) => {
    setTimeout(() => {
      const c = view?.getCamera();
      if (c) view?.setCamera({ ...c, zoom: 0.05 });
      // (She has looked at it a moment: it is painted.)
      setTimeout(() => comes(lights, 'siege', 14), 2500);
    }, 2500);
  },
});
