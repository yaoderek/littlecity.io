// Home 05b's prepared scene: `?empire=new&ready=dusk`. The first evening a minute before nightfall: one roof by
// the fire and the whole dusk still to come down (gold, then rose at the sea's edge, then the night's indigo
// and plum), so the first night can be watched from its start. `ready=night` opens when the dusk is over.

import { defineScene } from '@/app/ready/scene';
import { FIRST_DARK } from '@/empire/lights/sky';
import { firstRoof } from '../home/scenes/second-block.scene';

/** Seconds before nightfall the scene opens: the dusk's whole length. */
export const BEFORE_DARK = 60;

export default defineScene({
  id: 'dusk',
  name: 'The first dusk',
  sees: 'One roof by the fire, a minute before the first night falls: the light goes gold, then rose at the sea, then indigo, and the spars are offered when it is dark.',
  from: 'night',
  make({ st, look }) {
    // The first evening again from its start (the night's scene is already past the dusk), with its one roof.
    firstRoof(st);
    st.tickTo(FIRST_DARK - BEFORE_DARK);
    return look;
  },
});
