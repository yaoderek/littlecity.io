// `?empire=new&ready=warned-frigate` (Fighting 45): a frigate of hers just out of reach of the Sea Wall's guns.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { offWonder } from '../../wonders/world-tree.scene';
import { inTheDay } from '../day';
import fleet from '../fleet/fleet.rules';

type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };

export default defineScene({
  id: 'warned-frigate',
  name: 'Warning shots at a frigate',
  sees: "At the helm of her frigate by day, the Sea Wall ahead, just out of reach of its guns. Hold W: its first shots fall short of her. Turn away and she gets away whole. Strike one of its towers instead and the warning is over: all its guns fire in earnest, as hard as ever.",
  from: 'voyage',
  make(kit) {
    const { st, state } = kit;
    inTheDay(state);
    // WRITTEN: a frigate among her ships.
    const s = st.e.snapshot() as Record<string, unknown> & { ships: Ship[] };
    const id = Math.max(0, ...s.ships.map((x) => x.id)) + 1;
    s.ships.push({ id, kind: 'frigate', state: 'idle', startedAt: 0, yard: s.ships[0]?.yard ?? '', route: null });
    (s as { nextShip?: number }).nextShip = id + 1;
    st.e = st.fresh(s);
    st.look();
    const look = offWonder(kit, 'sea-wall', 48, -50);
    if (!look) return kit.look;
    const { x, z, heading } = state.voyage as { x: number; z: number; heading: number };
    state.voyage = { craft: id, ships: { [String(id)]: { x, z, heading } } };
    contentOf(st.e, fleet)?.lay(id, x, z, heading);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
