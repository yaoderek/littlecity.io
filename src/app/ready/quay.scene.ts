// `?empire=new&ready=quay`: an idle cog saved inside the player's quay (Sea 16d). The route scene, then the pier
// lengthened with Docks right where the idle cog lies: the save has her inside the pier. She is drawn in open water
// from the first frame (or glides there), never through the Docks.

import { defineScene } from './scene';
import { quayPlace } from './ships';

export default defineScene({
  id: 'quay',
  name: 'An idle cog saved inside the quay',
  sees: 'The shipyard town, its pier lengthened by Docks over the place the idle cog lies at; she is drawn clear of them in open water, never through them.',
  from: 'route',
  make({ st, look }) {
    const q = quayPlace(st);
    if (!q) return look;
    // Docks under her: three long and two wide, along her length (she lies across the quay's water-to-open line).
    const ax = -q.dz, az = q.dx;
    for (let i = -1; i <= 1; i++)
      for (let k = 0; k <= 1; k++) {
        const x = Math.floor(q.x + ax * i * 1.2 + q.dx * k), z = Math.floor(q.z + az * i * 1.2 + q.dz * k);
        try {
          st.b.block('dock', x, 0, z);
        } catch {
          // (A column the world refuses: left as water.)
        }
      }
    st.look();
    return { x: q.x, z: q.z, zoom: 3.0 };
  },
});
