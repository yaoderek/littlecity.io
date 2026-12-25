// `?empire=new&ready=bolt-on-ship` (Fighting 37): brigs coming in on her town and the tools held: a bolt, a bomb, the Big One.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { comes, guarded } from '../town-attack/scenes';
import tools from './tools.rules';

export default defineScene({
  id: 'bolt-on-ship',
  name: 'Lightning, bomb and Big One on ships',
  sees: 'Raiders’ brigs come in by day, and three lightnings, two bombs and a Big One are in Tools. Point one at a ship: it glows; click. Lightning takes a third of it, its mast and its pace; the bomb sinks a small ship; the Big One clears the bay, and whatever of yours stands too near.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    const shore = guarded(st, pierOf(st), { houses: 6 });
    const api = contentOf(st.e, tools);
    api?.gift();
    api?.teach();
    st.grant({ setGold: 5000, setBlocks: 12 });
    for (const p of ['lightning', 'lightning', 'bomb'] as const) st.e.buyPower(p);
    st.grant({ setGold: 3000, setBlocks: 12 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
  up: ({ lights }) => comes(lights, 'shelling', 3),
});
