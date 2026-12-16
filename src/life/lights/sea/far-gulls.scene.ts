// `?empire=new&ready=far-gulls` (Sea 25): the gulls over a town far from home, seen but not lit, fly. The voyage scene
// with the nearest survivor town's water explored (as her boat would have seen it), the view on its harbour: its gulls
// wheel over the docks and the water, as home's do. (Before, every gull of a far town hung still in the air.)

import { defineScene } from '@/app/ready/scene';
import { SAIL_SIGHT } from '@/empire/voyage/voyage';
import { homeBerth } from './scenes';

export default defineScene({
  id: 'far-gulls',
  name: 'Gulls over a far town',
  sees: 'A survivor town in the mist, seen but not lit, from close by: its gulls wheel over its harbour, never frozen in the air.',
  from: 'voyage',
  make({ st, seed, look }) {
    const b = homeBerth(st, seed);
    const town = [...(st.g.plan.towns ?? [])].sort((p, q) => Math.hypot(p.berth.x - b.x, p.berth.z - b.z) - Math.hypot(q.berth.x - b.x, q.berth.z - b.z))[0];
    if (!town) return look;
    st.field.look(town.berth.x, town.berth.z, SAIL_SIGHT);
    return { x: town.berth.x, z: town.berth.z, zoom: 2.2 };
  },
});
