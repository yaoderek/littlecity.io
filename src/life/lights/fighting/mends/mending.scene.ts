// `?empire=new&ready=mending` (Sea 48): two hurt cogs of hers, one at the home pier, one sailing by a little way out.
import { tellSea } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { homeBerth } from '@/life/lights/sea/scenes';
import { farFrom } from '@/life/lights/sea/moor/leave-far.scene';
import fleet from '../fleet/fleet.rules';

/** Hits each has taken (a cog has four). */
const HURT = 3;

export default defineScene({
  id: 'mending',
  name: 'Ships mend',
  sees: 'Two hurt cogs. The one at your pier is hammered whole in ten seconds; the one sailing out mends slowly by herself, whole in two minutes. Point at either to see her bar fill.',
  from: 'fleet',
  make({ st, seed, look }) {
    const berth = homeBerth(st, seed), near = farFrom(st, seed, 22, 150, 215), far = farFrom(st, seed, 90, 150, 215);
    const cogs = contentOf(st.e, fleet)!.ships().filter((s) => s.ship !== 'first');
    // WRITTEN: both have been in a fight.
    const s = st.e.snapshot() as unknown as { content: Record<string, Record<string, unknown>> };
    s.content.duel = { ...s.content.duel, hits: { [cogs[0]!.key]: HURT, [cogs[1]!.key]: HURT } };
    st.e = st.fresh(s as unknown as Record<string, unknown>);
    // (An order to sail wants the sea.)
    tellSea(st);
    const f = contentOf(st.e, fleet)!;
    if (near && far) {
      f.lay(cogs[1]!.ship, near.x, near.z, near.heading);
      f.send(cogs[1]!.ship, far.x, far.z);
    }
    return near ? { ...look, x: (berth.x + near.x) / 2, z: (berth.z + near.z) / 2, zoom: 2.6 } : look;
  },
});
