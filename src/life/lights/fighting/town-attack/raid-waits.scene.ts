// `?empire=new&ready=raid-waits` (Fighting 42): her fleet is out and a raid is due. Nothing comes till she sails home.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { byDay } from '@/life/lights/ships/scenes/yard-kit';
import { homeBerth, seaSpot } from '@/life/lights/sea/scenes';
import { headingOf } from '@/empire/voyage/sailing';
import { BACK } from './fleet-home';
import { guarded } from './scenes';

export default defineScene({
  id: 'raid-waits',
  name: 'Raids wait for your fleet',
  sees: 'At the helm out at sea, a raid due in ten seconds. Nothing comes while you are out here, however long. Sail home: one line says raiders may come in about three minutes, and then they do.',
  from: 'shipyard-town',
  make({ st, state, seed, look }) {
    tillDay(st);
    guarded(st, pierOf(st), { houses: 4, cannons: 1 });
    st.grant({ setGold: 1200, setBlocks: 12 });
    const snap = st.e.snapshot() as { raid: { count: number; nextAt: number | null } };
    Object.assign(snap.raid, { count: Math.max(2, snap.raid.count), nextAt: st.play + 10 });
    st.e = st.fresh(snap);
    st.look();
    tellSea(st);
    const at = seaSpot(st, seed, 2.6 * BACK - 18, 'out', 12);
    if (!at) return look;
    const berth = homeBerth(st, seed), heading = headingOf(berth.x - at.x, berth.z - at.z);
    // (WRITTEN: her first boat out there, at its helm, her bow toward home, her ships lying by it.)
    contentOf(st.e, fleet)?.ships().forEach((s, i) => s.ship !== 'first' && contentOf(st.e, fleet)!.lay(s.ship, at.x + 5 * (i + 1), at.z, heading));
    state.voyage = { x: at.x, z: at.z, heading };
    return { x: at.x, z: at.z, zoom: 2.2, on: 'boat' };
  },
  up: (lc) => {
    byDay(lc);
    lc.sea?.takeHelm();
  },
});
