// Her watcher (Neighbours 06): `?empire=new&ready=red-sails-watch`. From the Red Sails' coast (chapter 6, noticed a
// little before, her first assault not yet come): seen from the player's own shore, one red longship lying to on
// the edge of the light, her sail half set, until her first raid. On the map her fort and her sail.

import { defineScene } from '@/app/ready/scene';
import { watchWay } from '@/life/lights/nations/start';

export default defineScene({
  id: 'red-sails-watch',
  name: 'The Red Sails watching',
  sees: 'Chapter 6, by day, from your own shore: one red longship lying to on the edge of your light, her sail half set, watching the town.',
  from: 'redsails',
  make({ st, look }) {
    const n = st.g.plan.nations?.[0];
    if (!n) return look;
    const fire = { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
    // (Where she lies: her way's end toward the town, as the nations' life lays it: the first water of the light.)
    const p = watchWay(st.g.terrain.height, st.g.plan.size, st.field.bytes, n.mouth, { x: st.fire.x, z: st.fire.z });
    const end = p ? p.way.at(p.way.length) : { x: n.x, z: n.z };
    return { x: fire.x + (end.x - fire.x) * 0.7, z: fire.z + (end.z - fire.z) * 0.7, zoom: 1.6 };
  },
});
