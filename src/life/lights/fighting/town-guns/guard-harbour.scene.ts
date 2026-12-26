// `?empire=new&ready=guard-harbour` (Fighting 40): the mission from its start. Her first raid is just over and its tools were
// shown; no gun stands yet, and she has the raid's prize.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import tools from '../tools/tools.rules';
import { noCannon } from '../raiders/scenes';
import { guarded } from '../town-attack/scenes';

export default defineScene({
  id: 'guard-harbour',
  name: 'Guard your harbour',
  sees: 'By day, the first raid over: “Place a Cannon by the shore” in the Missions. Click it: the Cannon is in your hand and the good places glow. Then “Upgrade your Cannon”: the hand is over it, click its tag. A minute later a light brig comes and your gun sinks it. After that, a Mortar.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    noCannon(st);
    const shore = guarded(st, pierOf(st), { houses: 6 });
    const api = contentOf(st.e, tools);
    api?.gift();
    api?.teach();
    api?.setGuard('wanted');
    // (WRITTEN: her first raid, over; the next far off till the mission brings it.)
    const snap = st.e.snapshot() as { raid: { count: number; nextAt: number | null } };
    Object.assign(snap.raid, { count: Math.max(1, snap.raid.count), nextAt: st.play + 1200 });
    st.e = st.fresh(snap);
    st.look();
    st.grant({ setGold: 700, setBlocks: 20 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
});
