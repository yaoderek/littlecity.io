// `?empire=new&ready=raid-big` (Fighting 03b): a raid on a town of 64. From the trader's scene: her deals done,
// houses raised round the fire for 64, played to midday until a raid (not the first) sets out 5 s after the page
// opens: two longships, eight raiders, no defence.

import { defineScene } from '@/app/ready/scene';
import { raidAtMidday, raise, spotAt } from '../fighting/raiders/scenes';
import { beachOf, dealsDone } from './raid-scenes';

/** The town's people, and so its raid: one raider for every eight, two longships for eight. */
const PEOPLE = 64;

export default defineScene({
  id: 'raid-big',
  name: 'A raid on a town of 64',
  sees: 'Midday, a town of 64: the bell 5 s after it opens, two longships with eight raiders off the shore; no defence.',
  from: 'trader',
  make({ st }) {
    dealsDone(st);
    // Houses (two by two, three storeys: six people each) round the fire until the town holds them all.
    for (let d = 4, tries = 0; st.e.homes < PEOPLE && tries < 40; tries++, d += 0.7) raise(st, 'house', spotAt(st, st.fire, d, 2), 3, 2);
    raidAtMidday(st, () => {}, 5);
    // WRITTEN: her people and her raids so far (what the days the scene skips bring: boats of settlers for the
    // houses, the first raid seen off). The rules' snapshot is made again with them.
    const snap = st.e.snapshot() as { people: number; raid: { count: number } };
    snap.people = PEOPLE;
    snap.raid.count = Math.max(1, snap.raid.count);
    st.e = st.fresh(snap);
    st.grant({ setGold: 300, setBlocks: 12 });
    st.e.touched(st.play);
    const beach = beachOf(st) ?? { x: st.fire.x, z: st.fire.z };
    return { x: beach.x + 0.5, z: beach.z + 0.5, zoom: 2.4 };
  },
});
