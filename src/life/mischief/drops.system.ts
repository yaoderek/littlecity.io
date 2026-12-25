// Steps what falls when what it stood on goes (./drops.ts). Owner: Mischief.

import { defineSystem } from '../api';
import { mischiefOf } from './director';
import { dropsOf, type Drops } from './drops';
import { Fittings } from './fittings';

export default defineSystem<{ d: Drops; f: Fittings; off: () => void }>({
  id: 'mischief.drops',
  // (Before the shows that ask: they are told of the town after it.)
  order: 9,
  create: (ctx) => {
    const d = dropsOf(ctx.stage);
    return { d, f: new Fittings(ctx), off: mischiefOf(ctx.stage).on((e) => { if (e.type === 'blast') d.bang(e.blast.point[0], e.blast.point[2]); }) };
  },
  sync(st, next) {
    st.d.town(next.shape);
    st.f.town(next);
  },
  update(st, dt) {
    st.f.step();
    st.d.step(dt);
  },
  dispose(st) {
    st.off();
    st.d.dispose();
  },
});
