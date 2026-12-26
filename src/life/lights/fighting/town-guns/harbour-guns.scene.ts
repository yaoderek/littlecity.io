// `?empire=new&ready=harbour-guns` (Fighting 40): her harbour with a gun of each step along the shore and a Mortar behind them,
// gold to spend on the next, and Red Sails brigs in sight after a minute.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import tools from '../tools/tools.rules';
import { raise, spotAt } from '../raiders/scenes';
import { comes, guarded } from '../town-attack/scenes';

export default defineScene({
  id: 'harbour-guns',
  name: 'Guns for the harbour',
  sees: 'By day: a Cannon, a Long gun, a Great gun and a Mortar by the pier, and 12,000 gold. Point at one: its reach shows on the water and its tag says "Upgrade". Click, and the new barrel is hoisted on. Red Sails are seen after a minute: the guns fire by themselves.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const pier = pierOf(st), shore = guarded(st, pier, { houses: 6 });
    // (WRITTEN: the guns, as `guarded` writes a Cannon.)
    (['cannon', 'longgun', 'greatgun'] as const).forEach((kind, i) => raise(st, kind, spotAt(st, shore, 1.5 + i * 1.6, 1, pier)));
    raise(st, 'mortar', spotAt(st, shore, 5.5, 1, pier));
    // (The first raid's tools are hers and shown: no lesson talks over the guns.)
    const own = contentOf(st.e, tools);
    own?.gift();
    own?.teach();
    st.grant({ setGold: 12_000, setBlocks: 40 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.5 };
  },
  up: ({ lights }) => void setTimeout(() => comes(lights, 'shelling', 15), 60_000),
});
