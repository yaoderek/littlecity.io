// The container port at work (Home 46): `?empire=new&ready=container-port`. Her harbour in chapter 5 with a dry dock and a
// container port on its water, two container ships built in the dock (WRITTEN: their gold), a cog and a galleon at the quay.

import { defineScene } from '@/app/ready/scene';
import { launchAll, layBoxes, tellSea, tillDay } from '@/app/ready/harbour-town';
import { pierOf } from '@/app/lights-ready';
import { setDown } from '@/app/ready/works-lots';
import { keyX, keyZ } from '@/core/grid';
import { TRIP } from '../port/trip';

export default defineScene({
  id: 'container-port',
  name: 'The container port',
  sees: 'Two container ships work from the port: one lies under the cranes being unloaded, and as she is empty 1,000 gold pours in on the quay; the other sails out and back. Click the port, the dry dock or a ship.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'galleon']);
    tillDay(st);
    tellSea(st);
    const at = pierOf(st);
    for (const kind of ['marketpost', 'greatmarket', 'drydock'] as const) setDown(st, kind, at);
    tellSea(st);
    layBoxes(st, 2);
    // (On till the first of them has just come alongside.)
    const [port] = st.e.realm.ports(), [first] = st.e.ships().filter((s) => s.kind === 'freighter');
    for (let i = 0; i < 4 * 300; i++) {
      const k = (first && st.e.realm.trip(first.id)) ?? 0;
      if (k > TRIP.in + 0.01 && k < TRIP.in + 0.05) break;
      // (Someone is playing: a town left alone rests, and earns a quarter.)
      if (i % 40 === 0) st.e.touched(st.play);
      st.tick(0.25);
    }
    st.grant({ setGold: 9200, setBlocks: 340 });
    tellSea(st);
    const q = port && st.e.realm.quayOf(port.first);
    return q === undefined ? { ...at, zoom: 2 } : { x: keyX(q) + 0.5, z: keyZ(q) + 0.5, zoom: 2.4 };
  },
});
