// `?empire=new&ready=open-sea`: mid-way out (Slice 01c, "seen through the mist"). The fitted first boat at the helm
// in the open sea between home and the middle sea, her bow to the south: the Star Fortress and the Colossus stand over
// the mist ahead, plain shapes softened by distance. Nothing about the mist is written but her own way out, seen, and a
// little lit water round her. (World 15: the near sea's own water, where it lies now, block (1,1).)

import { defineScene } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted } from './scenes';

/** Where she lies (columns), and the bearing she looks along (radians from east, toward south). */
export const AT = { x: 436, z: 456 } as const;
export const BEARING = (85 * Math.PI) / 180;

export default defineScene({
  id: 'open-sea',
  name: 'The open sea',
  sees: 'At the helm mid-way out from home, her bow to the south: the Star Fortress and the Colossus stand over the mist, softened by distance.',
  from: 'voyage',
  make({ st, state, look }) {
    fitted(st);
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
    const heading = headingOf(Math.cos(BEARING), Math.sin(BEARING));
    for (let r = 0; r <= 12; r++) {
      for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
        const x = AT.x + dx + 0.5, z = AT.z + dz + 0.5;
        if (!hullFits(solid, x, z, heading)) continue;
        // Her way out, seen as she sailed it.
        const fx = st.fire.x + 0.5, fz = st.fire.z + 0.5;
        const steps = Math.ceil(Math.hypot(x - fx, z - fz) / 4);
        for (let i = 0; i <= steps; i++) st.field.look(Math.round(fx + ((x - fx) * i) / steps), Math.round(fz + ((z - fz) * i) / steps));
        // Her water lit a little (a sea light of the Sea rules' own, as the wonders' scenes have): out here her
        // lamp alone would founder her before the picture is looked at.
        st.e.addSeaLight({ id: 'open-sea', x: Math.floor(x), z: Math.floor(z), reach: 12 });
        st.look();
        state.voyage = { x, z, heading };
        return { x, z, zoom: 2.4, on: 'boat' };
      }
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
