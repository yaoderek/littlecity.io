// Money she can feel (Home 40): `?empire=new&ready=coin-heap`. The town of `take-back`, by its fire, with the 100,000 gold
// block on the bar and in her hand, open ground to set it on, and the wheat field ripe a while beside it.
// WRITTEN: how long the ripe field has waited (its worth goes on swelling: ../../../../empire/lights/home/rules.ts).

import { keyX, keyZ } from '@/core/grid';
import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { takeBackTown } from '@/app/ready/take-back-town';

export default defineScene({
  id: 'coin-heap',
  name: 'A heap of coins',
  sees: 'The 100,000 gold block in her hand: set it down anywhere and the coins pour out, pile up in stacks and run to the count one after another. Beside it a ripe wheat field: tap its bubble for a good handful.',
  from: 'shipyard-town',
  make(kit) {
    const { st } = kit, look = takeBackTown(kit);
    for (let i = 0; i < 300 && !st.e.ripe().some((r) => r.key.startsWith('wheat-field')); i++) st.tick(1);
    const s = st.e.snapshot() as { swell: Record<string, { play: number; away: number }> };
    for (const r of st.e.ripe()) s.swell[r.key] = { play: 600, away: 0 };
    st.e = st.fresh(s);
    st.look();
    const r = st.e.ripe().find((q) => q.key.startsWith('wheat-field')) ?? st.e.ripe()[0];
    return r ? { x: keyX(r.at) + 0.5, z: keyZ(r.at) + 0.5, zoom: 2.4 } : look;
  },
  up(lc: SceneHandle) {
    (lc as SceneHandle & { ui?: { tray?: { select(item: string): void } } }).ui?.tray?.select('goldblock');
  },
});
