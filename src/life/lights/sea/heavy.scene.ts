// `?empire=new&ready=heavy`: a heavy sea (Sea, order 03). The fitted first boat one column inside her lamp's
// end, her bow straight out into the dark, the helm taken: hold W and within a few seconds she is past it, in
// long swells and whitecaps, pitching, taking water.

import { defineScene } from '@/app/ready/scene';
import { lampOf } from '@/empire/lights/sea/water';
import { fitted, seaSpot } from './scenes';

export default defineScene({
  id: 'heavy',
  name: 'A heavy sea',
  sees: 'At the helm one column inside the lamp\'s end, bow outward, the lamp a small glow. Hold W: swells, whitecaps, she pitches and rides lower, two of the crew bail.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const at = seaSpot(st, seed, lampOf('first') - 1, 'out');
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
