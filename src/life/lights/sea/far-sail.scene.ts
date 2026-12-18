// `?empire=new&ready=far-sail` (Sea 33, Derek 2026-12-18: "You should just be able to sail, honestly, infinitely"):
// the fitted first boat at the helm far out in the unexplored mist, FAR_SAIL.dark columns past lit water (before
// Sea 33 she foundered at 53), her bow straight on out, her explored lane behind her back to home. Hold W: she sails
// on, nothing slows, warns or turns her, and the mist clears either side of her track as she goes.

import { defineScene } from '@/app/ready/scene';
import { sightOf, sweep } from '@/empire/voyage/voyage';
import { fitted, homeBerth, seaSpot } from './scenes';

/** Columns past lit water she lies, and open water ahead of her bow. */
export const FAR_SAIL = { dark: 75, ahead: 30 } as const;

export default defineScene({
  id: 'far-sail',
  name: 'Sailing on into the mist',
  sees: 'At the helm far out in unexplored mist, 75 columns past lit water, her bow outward and her explored lane behind her. Hold W: she sails on; no note, no arrow, no heavy sea; the mist clears along her track.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const at = seaSpot(st, seed, FAR_SAIL.dark, 'out', FAR_SAIL.ahead);
    if (!at) return look;
    // Her lane from her berth, as wide as she explores sailing it.
    const berth = homeBerth(st, seed);
    sweep(st.field, { x: berth.x, z: berth.z }, { x: at.x, z: at.z }, sightOf('first'));
    st.look();
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
