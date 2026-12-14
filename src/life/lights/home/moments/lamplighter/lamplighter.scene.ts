// The lamplighter: `?empire=new&ready=lamplighter`. The chapter 2 town ('town') with its Flag raised (the real
// edit, as chapter 3's scene raises it), played on to its next dusk: the lamplighter comes out of her door with
// her pole and walks the paths from lamp to lamp, each catching as she touches it; the rest wait dark.

import { TOWN } from '@/app/lights-ready';
import { defineScene } from '@/app/ready/scene';
import { SKY_DAY, SKY_START_BEFORE_DUSK } from '@/empire/lights/sky';

export default defineScene({
  id: 'lamplighter',
  name: 'The lamplighter',
  sees: 'Chapter 2 town after the Flag, as dusk begins: the lamplighter walks the paths with her pole and lights the lamps one by one; those she has not reached are dark.',
  from: 'town',
  make({ st }) {
    st.build(TOWN.filter((p) => p.phase === 'flag'));
    st.look();
    // Some way into the next dusk, as the lamps would begin to glow (every SKY_DAY after the first, which begins SKY_START_BEFORE_DUSK in).
    const next = Math.ceil((st.play - SKY_START_BEFORE_DUSK) / SKY_DAY) * SKY_DAY + SKY_START_BEFORE_DUSK + 24;
    st.tickTo(next);
    const plaza = st.colsOf(TOWN.find((p) => p.id === 'plaza')!)[0]!;
    return { x: plaza[0] + 1, z: plaza[1] + 2, zoom: 4.6 };
  },
});
