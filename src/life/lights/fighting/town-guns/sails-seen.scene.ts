// `?empire=new&ready=sails-seen` (Home 41): some minutes before her first raid. No gun stands yet.
import { pierOf } from '@/app/lights-ready';
import { tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { FIGHTING_BAG } from '@/empire/lights/fighting/raids';
import { noCannon } from '../raiders/scenes';
import { guarded } from '../town-attack/scenes';

export default defineScene({
  id: 'sails-seen',
  name: 'Sails before the first raid',
  sees: 'By day, her first raid some four minutes off. At the top: “Sails were seen to the …”. In the Missions: “Place a Cannon by the shore”. Click it: the Cannon is in your hand and the good places glow. The raid comes after that.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    noCannon(st);
    const shore = guarded(st, pierOf(st), { houses: 6 });
    // (WRITTEN: no raid yet; the first near.)
    const snap = st.e.snapshot() as { raid: { count: number; nextAt: number | null }; content: Record<string, Record<string, unknown> | undefined> };
    Object.assign(snap.raid, { count: 0, nextAt: st.play + 240 });
    snap.content[FIGHTING_BAG] = { ...snap.content[FIGHTING_BAG], sailedAt: 0, sighted: undefined };
    delete snap.content['town-guns'];
    st.e = st.fresh(snap);
    st.look();
    st.grant({ setGold: 700, setBlocks: 20 });
    tellSea(st);
    return { x: shore.x + 0.5, z: shore.z + 0.5, zoom: 1.35 };
  },
});
