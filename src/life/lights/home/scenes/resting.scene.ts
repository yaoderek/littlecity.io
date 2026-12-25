// The town at rest (Home 33): `?empire=new&ready=resting`. The chapter 2 town, nothing touched for three minutes and more
// (WRITTEN): gold and Blocks come at a quarter, and the count says so. The first touch, a pointer moved, brings it all back.
import { defineScene } from '@/app/ready/scene';
import { IDLE } from '@/empire/lights/shared/tuning';

export default defineScene({
  id: 'resting',
  name: 'The town at rest',
  sees: 'The town left alone for three minutes: by the gold, “resting”, and the gold a second at a quarter. Move the mouse: it is gone, and the town pays in full again.',
  from: 'town',
  make({ st, look }) {
    const s = st.e.snapshot() as { played: number; lastTouch: number | null };
    s.lastTouch = s.played - IDLE.after - 20;
    st.e = st.fresh(s);
    st.look();
    return look;
  },
});
