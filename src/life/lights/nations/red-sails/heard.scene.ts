// Heard of first (Neighbours 06): `?empire=new&ready=red-sails-heard`. From the trader's scene (chapter 4), the first
// survivor town hailed (the rules' own hail: met, +5, neutral), so she has warned of red sails; the Red Sails
// placed and not yet noticed. The camera up on the map between home and their side of the mist: her smudge.

import { defineScene } from '@/app/ready/scene';
import { neighboursOf } from '@/empire/lights/neighbours/rules';

export default defineScene({
  id: 'red-sails-heard',
  name: 'Red sails heard of',
  sees: 'Chapter 4, a survivor town just hailed (she warns of red sails); the map up between home and the far sea, a soft red smudge on the mist where the Red Sails lie.',
  from: 'trader',
  make({ st, look }) {
    const town = st.g.plan.towns?.[0];
    const n = st.g.plan.nations?.[0];
    if (!town || !n) return look;
    neighboursOf(st.e).hail(town.id);
    const fire = { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
    return { x: (fire.x + n.waters.x) / 2, z: (fire.z + n.waters.z) / 2, zoom: 0.33 };
  },
});
