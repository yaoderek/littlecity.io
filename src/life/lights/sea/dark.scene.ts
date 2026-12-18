// `?empire=new&ready=dark`: the dark seen from lit water (Sea, order 03). The fitted first boat at the edge of
// home's lit water, her bow to the next dead lighthouse, the helm taken: its dark tower stands above the mist
// ahead with its birds; drag to look astern and home's fire glows on the cloud.

import { defineScene } from '@/app/ready/scene';
import { fitted, seaSpot } from './scenes';

export default defineScene({
  id: 'dark',
  name: 'The dark ahead',
  sees: 'At the helm at the edge of home\'s lit water: a dead beacon\'s dark tower above the mist ahead, birds round its head. Look round to home: its fire\'s glow. Hold W: she sails on into the mist (Sea 33).',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const at = seaSpot(st, seed, -1, 'beacon');
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
