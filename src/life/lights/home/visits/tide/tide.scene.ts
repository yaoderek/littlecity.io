// The tide gives back, prepared: `?empire=new&ready=tide`. The chapter 2 town ('town'), its firsts reached, the
// tide called and come: the first piece owed (the barrel) lies glinting on the wet sand below the fire, its
// paper tag over it. Tap it: it is carried up, a coin rises.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import tide from './tide.rules';

export default defineScene({
  id: 'tide',
  name: 'The tide gives back',
  sees: 'Chapter 2 town by day: a barrel lies glinting on the wet sand below the fire with a paper tag "A barrel washed in". Tap it: it is carried up the beach and a coin rises (+30 gold). The next piece comes at a later dawn.',
  from: 'town',
  make({ st, look }) {
    contentOf(st.e, tide)?.visits.bring('tide');
    return { ...look, x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: 2.6 };
  },
});
