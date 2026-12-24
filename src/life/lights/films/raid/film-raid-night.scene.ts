// `?empire=new&ready=film-raid-night` (Slice 06): the first attack on her town comes after dark, and she is at the helm in her harbour.
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { comes, guarded, tillNight } from '../../fighting/town-attack/scenes';

export default defineScene({
  id: 'film-raid-night',
  name: 'Film: the first attack, by night',
  sees: 'At the helm in her harbour at night: black sloops are seen, and their film plays: they come out of the fog, her people turn and look, the alarm bell is rung, and from over their heads what is coming. Then the helm exactly as she left it, twelve seconds before they come in.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillNight(st);
    const shore = guarded(st, pierOf(st), { towers: 1, houses: 4 });
    st.grant({ setGold: 400, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: (lc) => {
    // (The town is still being laid out: asked again till she has it.)
    let left = 100;
    const ask = (): void => {
      if (lc.sea?.takeHelm() || --left <= 0) setTimeout(() => comes(lc.lights, 'night', 12), 2500);
      else setTimeout(ask, 100);
    };
    ask();
  },
});
