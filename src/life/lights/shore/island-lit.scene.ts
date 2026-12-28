// `?empire=new&ready=island-lit` (World 24): over the first dead lighthouse's island, dark. Four seconds after the page is
// up its lamp is lit (the rules' own relight), and the light takes the whole island and a band of the water round it.

import { defineScene } from '@/app/ready/scene';

/** Seconds after the page is up that the lamp is lit. */
const LIT_AT = 4;
let id = 'beacon';

export default defineScene({
  id: 'island-lit',
  name: 'An island won lights the water round it',
  sees: 'From above, the first dead lighthouse on its island in the dark. Four seconds in it is lit: its light takes the whole island and the water round it, along the shore, with no line across the land.',
  from: 'voyage',
  make({ st, look }) {
    const { fire } = st.g.plan.landing;
    const dead = st.g.plan.finds.filter((f) => f.kind === 'beacon').sort((a, b) => Number(b.id === 'beacon') - Number(a.id === 'beacon') || Math.hypot(a.x - fire.x, a.z - fire.z) - Math.hypot(b.x - fire.x, b.z - fire.z))[0];
    if (!dead) return look;
    id = dead.id;
    st.field.look(dead.x, dead.z, 40);
    st.e.found(dead.id);
    st.look();
    return { x: dead.x + 0.5, z: dead.z + 0.5, zoom: 1.4 };
  },
  up(lc) {
    setTimeout(() => void lc.lights?.relight(id), LIT_AT * 1000);
  },
});
