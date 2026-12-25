// `?empire=new&ready=send-home` (Home 32.5): her three cogs left lying 60 columns out, nobody at a helm, the ship's card
// open on Fleet. "Send all home", or one row's "Send home": they sail in by themselves and moor at their berths.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { openDockCard } from '@/life/lights/ships/dock-scenes';
import { homeBerth } from '@/life/lights/sea/scenes';
import { farFrom } from '@/life/lights/sea/moor/leave-far.scene';
import { sightOf, sweep } from '@/empire/voyage/voyage';
import fleet from './fleet.rules';
import { astern } from './scenes';

export default defineScene({
  id: 'send-home',
  name: 'Send home',
  sees: 'Her three cogs lie 60 columns out. The card is open on Fleet: click "Send all home", or a row\'s "Send home". They sail in and moor by themselves.',
  from: 'fleet',
  make({ st, seed, look }) {
    const at = farFrom(st, seed, 60), f = contentOf(st.e, fleet);
    if (!at || !f) return look;
    const berth = homeBerth(st, seed);
    sweep(st.field, { x: berth.x, z: berth.z }, { x: at.x, z: at.z }, sightOf('cog'));
    st.look();
    const spots = [at, ...astern(st, at.x, at.z, at.heading, 2, 4, 6)];
    f.ships().filter((s) => s.ship !== 'first').forEach((s, i) => spots[i] && f.lay(s.ship, spots[i]!.x, spots[i]!.z, at.heading));
    return { x: (at.x + berth.x) / 2, z: (at.z + berth.z) / 2, zoom: 0.9 };
  },
  up: (lc) => openDockCard(lc, (d) => d.openFleet()),
});
