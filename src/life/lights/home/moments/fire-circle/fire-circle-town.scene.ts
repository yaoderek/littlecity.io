// The fire circle in a grown town: `?empire=new&ready=fire-circle-town`. The chapter 2 town ('town'), played
// on to its next dusk and a little into the night: everyone comes out to the fire and sits on logs and
// crates, one plays a fiddle, a child chases the sparks; as the night deepens they go in one door at a time.

import { defineScene } from '@/app/ready/scene';
import { FIRST_DARK, SKY_DAY } from '@/empire/lights/sky';

export default defineScene({
  id: 'fire-circle-town',
  name: 'Fire circle: the town',
  sees: 'Chapter 2 town at nightfall: a dozen people round the fire on logs and crates, a fiddler, a child chasing sparks; later they go in one at a time.',
  from: 'town',
  make({ st }) {
    // A few seconds into the night (FIRST_DARK: when a new game's first night falls; every SKY_DAY after it).
    const at = FIRST_DARK + 4;
    const next = Math.ceil((st.play - at) / SKY_DAY) * SKY_DAY + at;
    st.tickTo(next);
    return { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: 2.9 };
  },
});
